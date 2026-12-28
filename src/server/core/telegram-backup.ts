import * as crypto from 'crypto';
import * as db from './db';
import { config } from './config';
import * as log from './logger';

export interface BackupRecord {
  id: number;
  status: string;
  filename: string;
  rowCount: number;
  byteSize: number;
  checksum: string | null;
  encrypted: boolean;
  errorMsg: string | null;
  trigger: string;
  createdAt: string;
}

const BACKUP_TABLES = [
  'settings',
  'products',
  'users',
  'orders',
  'deposits',
  'ledger',
  'am_orders',
  'audit_log',
  'alert_state',
] as const;

/** Encrypt payload using AES-256-GCM with DATA_KEY so backups never expose sensitive fields if leaked. */
function encryptPayload(plainJson: string): { buffer: Buffer; checksum: string } {
  const key = Buffer.from(config.dataKey, 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainJson, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const envelope = Buffer.from(
    JSON.stringify({
      format: 'nivo-pg-backup-v1',
      alg: 'aes-256-gcm',
      iv: iv.toString('base64'),
      tag: tag.toString('base64'),
      data: encrypted.toString('base64'),
    }),
    'utf8',
  );
  const checksum = crypto.createHash('sha256').update(envelope).digest('hex');
  return { buffer: envelope, checksum };
}

function redactUserRow(row: Record<string, any>): Record<string, any> {
  const copy = { ...row };
  delete copy.password_hash;
  delete copy.totp_secret_enc;
  return copy;
}

export async function runTelegramBackup(trigger: 'scheduled' | 'manual' = 'manual'): Promise<BackupRecord> {
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `nivo-pg-backup-${ts}.enc.json`;

  if (!config.telegram.enabled) {
    const msg = 'TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diatur di environment server.';
    if (trigger === 'manual') {
      const ins = await db.query<db.Write>(
        'INSERT INTO backup_logs (status, filename, row_count, byte_size, encrypted, error_msg, trigger) VALUES (?,?,?,?,?,?,?)',
        ['skipped', filename, 0, 0, true, msg, trigger],
      );
      return {
        id: ins.insertId,
        status: 'skipped',
        filename,
        rowCount: 0,
        byteSize: 0,
        checksum: null,
        encrypted: true,
        errorMsg: msg,
        trigger,
        createdAt: new Date().toISOString(),
      };
    }
    throw new Error(msg);
  }

  let rowCount = 0;
  try {
    const tables: Record<string, unknown[]> = {};
    for (const tbl of BACKUP_TABLES) {
      const rows = await db.query<Record<string, any>[]>(`SELECT * FROM ${tbl}`);
      const safeRows = tbl === 'users' ? rows.map(redactUserRow) : rows;
      tables[tbl] = safeRows;
      rowCount += safeRows.length;
    }

    const payload = JSON.stringify({
      exportedAt: new Date().toISOString(),
      engine: 'postgresql',
      tableCounts: Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])),
      tables,
    });

    const { buffer, checksum } = encryptPayload(payload);
    const caption = [
      'Nivo Premium Backup Otomatis (PostgreSQL)',
      `Waktu: ${new Date().toISOString()}`,
      `Total Baris: ${rowCount}`,
      `Ukuran: ${(buffer.length / 1024).toFixed(1)} KB`,
      `SHA-256: ${checksum.slice(0, 16)}...`,
      `Enkripsi: AES-256-GCM (kredensial password/2FA disaring)`,
    ].join('\n');

    const form = new FormData();
    form.append('chat_id', config.telegram.chatId);
    form.append('caption', caption);
    form.append('document', new Blob([new Uint8Array(buffer)], { type: 'application/json' }), filename);

    const res = await fetch(`https://api.telegram.org/bot${config.telegram.botToken}/sendDocument`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Telegram API HTTP ${res.status}: ${body.slice(0, 120)}`);
    }

    const ins = await db.query<db.Write>(
      'INSERT INTO backup_logs (status, filename, row_count, byte_size, checksum, encrypted, error_msg, trigger) VALUES (?,?,?,?,?,?,?,?)',
      ['success', filename, rowCount, buffer.length, checksum, true, null, trigger],
    );
    log.info('backup Telegram berhasil dikirim', { filename, rowCount, bytes: buffer.length, trigger });
    return {
      id: ins.insertId,
      status: 'success',
      filename,
      rowCount,
      byteSize: buffer.length,
      checksum,
      encrypted: true,
      errorMsg: null,
      trigger,
      createdAt: new Date().toISOString(),
    };
  } catch (err: any) {
    const rawMsg = String(err?.message || 'Backup gagal').slice(0, 200);
    const redacted = config.telegram.botToken ? rawMsg.split(config.telegram.botToken).join('[REDACTED]') : rawMsg;
    const isTgHttp = redacted.startsWith('Telegram API HTTP ');
    const safeMsg = isTgHttp ? redacted : 'Gagal menyiapkan atau mengirim backup ke Telegram.';
    log.error('backup Telegram gagal', { msg: redacted, trigger });
    await db
      .query(
        'INSERT INTO backup_logs (status, filename, row_count, byte_size, encrypted, error_msg, trigger) VALUES (?,?,?,?,?,?,?)',
        ['failed', filename, rowCount, 0, true, safeMsg, trigger],
      )
      .catch(() => {});
    throw new Error(safeMsg);
  }
}

export async function listBackupLogs(limit = 15): Promise<BackupRecord[]> {
  try {
    const rows = await db.query<Record<string, any>[]>(
      'SELECT id, status, filename, row_count, byte_size, checksum, encrypted, error_msg, trigger, created_at FROM backup_logs ORDER BY id DESC LIMIT ?',
      [Math.min(50, Math.max(1, limit))],
    );
    return rows.map((r) => ({
      id: Number(r.id),
      status: String(r.status),
      filename: String(r.filename),
      rowCount: Number(r.row_count || 0),
      byteSize: Number(r.byte_size || 0),
      checksum: r.checksum ? String(r.checksum) : null,
      encrypted: Boolean(r.encrypted),
      errorMsg: r.error_msg ? String(r.error_msg) : null,
      trigger: String(r.trigger || 'scheduled'),
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function scheduledBackupTick(): Promise<void> {
  if (!config.telegram.enabled) return;
  try {
    const last = await db.one<{ created_at: Date }>(
      "SELECT created_at FROM backup_logs WHERE status = 'success' ORDER BY id DESC LIMIT 1",
    );
    const intervalMs = config.telegram.intervalHours * 3600e3;
    if (last && Date.now() - new Date(last.created_at).getTime() < intervalMs) return;
    await runTelegramBackup('scheduled');
  } catch (e: any) {
    log.warn('jadwal backup Telegram dilewati', { msg: e?.message });
  }
}
