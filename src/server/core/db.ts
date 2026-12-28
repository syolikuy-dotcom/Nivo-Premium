import type { PoolClient, QueryResult } from 'pg';
import { pool } from '../../db/index';

export type Row = Record<string, any>;
export interface Write {
  affectedRows: number;
  insertId: number;
  rows?: Row[];
}
export interface Executor {
  query<T = any>(sql: string, params?: unknown[]): Promise<T>;
  one<T = Row>(sql: string, params?: unknown[]): Promise<T | null>;
}

const TABLES_WITH_ID = new Set([
  'users',
  'sessions',
  'password_resets',
  'products',
  'orders',
  'deposits',
  'ledger',
  'am_orders',
  'webhook_events',
  'audit_log',
  'recovery_codes',
  'backup_logs',
]);

/** Convert `?` placeholders (outside single-quoted strings) to PostgreSQL `$1, $2, ...`, expanding arrays for `IN (?)`. */
export function toPgSql(sql: string, params: unknown[] = []): { text: string; values: unknown[] } {
  const values: unknown[] = [];
  let idx = 0;
  let out = '';
  let inQuote = false;
  let i = 0;

  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'") {
      out += ch;
      if (inQuote && sql[i + 1] === "'") {
        out += "'";
        i += 2;
        continue;
      }
      inQuote = !inQuote;
      i += 1;
      continue;
    }
    if (!inQuote && ch === '?') {
      const val = params[idx++];
      if (Array.isArray(val)) {
        if (val.length === 0) {
          out += 'NULL';
        } else {
          const ph: string[] = [];
          for (const item of val) {
            values.push(item);
            ph.push(`$${values.length}`);
          }
          out += ph.join(',');
        }
      } else {
        values.push(val);
        out += `$${values.length}`;
      }
      i += 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return { text: out, values };
}

function maybeAddReturning(sql: string): string {
  const trimmed = sql.trim().replace(/;+$/, '');
  const m = trimmed.match(/^INSERT\s+INTO\s+"?([a-zA-Z_][a-zA-Z0-9_]*)"?/i);
  if (!m) return trimmed;
  if (/\bRETURNING\b/i.test(trimmed)) return trimmed;
  if (/\bON\s+CONFLICT\b/i.test(trimmed)) return trimmed;
  if (TABLES_WITH_ID.has(m[1].toLowerCase())) return `${trimmed} RETURNING id`;
  return trimmed;
}

function sanitizeDbError(err: any): Error {
  const code = err?.code;
  const constraint = err?.constraint ? String(err.constraint) : '';
  console.error('[db] query error:', { code, constraint, message: err?.message });
  if (code === '23505') {
    const dup = new Error('Data sudah terdaftar.', { cause: err }) as Error & { code: string; constraint: string };
    dup.code = '23505';
    dup.constraint = constraint;
    return dup;
  }
  if (code === '23503') {
    const fk = new Error('Data terkait tidak ditemukan.', { cause: err }) as Error & { code: string };
    fk.code = '23503';
    return fk;
  }
  return new Error('Terjadi kesalahan database. Silakan coba lagi nanti.', { cause: err });
}

function normalizeResult(res: QueryResult, isRead: boolean): any {
  if (isRead) return res.rows as Row[];
  const insertId = res.rows && res.rows[0] && res.rows[0].id !== undefined ? Number(res.rows[0].id) : 0;
  return { affectedRows: res.rowCount ?? 0, insertId, rows: res.rows as Row[] } as Write;
}

const isReadSql = (sql: string): boolean => /^\s*(SELECT|WITH|SHOW|EXPLAIN)\b/i.test(sql) || /\bRETURNING\b/i.test(sql);

function makeExecutor(runner: { query(text: string, values?: unknown[]): Promise<QueryResult> }): Executor {
  return {
    async query<T = any>(sql: string, params: unknown[] = []): Promise<T> {
      const converted = toPgSql(sql, params);
      const read = /^\s*(SELECT|WITH|SHOW|EXPLAIN)\b/i.test(converted.text);
      const text = read ? converted.text : maybeAddReturning(converted.text);
      try {
        const res = await runner.query(text, converted.values);
        return normalizeResult(res, read || (isReadSql(converted.text) && !/^INSERT\b/i.test(converted.text.trim()))) as T;
      } catch (err) {
        throw sanitizeDbError(err);
      }
    },
    async one<T = Row>(sql: string, params: unknown[] = []): Promise<T | null> {
      const converted = toPgSql(sql, params);
      try {
        const res = await runner.query(converted.text, converted.values);
        return (res.rows[0] as T) || null;
      } catch (err) {
        throw sanitizeDbError(err);
      }
    },
  };
}

const base = makeExecutor(pool);
export { pool };
export const query = base.query;
export const one = base.one;

export async function tx<T>(fn: (t: Executor) => Promise<T>): Promise<T> {
  const client: PoolClient = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(makeExecutor(client));
    await client.query('COMMIT');
    return out;
  } catch (e) {
    try {
      await client.query('ROLLBACK');
    } catch {
      /* ignore rollback error */
    }
    throw e;
  } finally {
    client.release();
  }
}
