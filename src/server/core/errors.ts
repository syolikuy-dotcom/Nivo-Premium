export class AppError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

export const isDup = (e: any, key?: string): boolean => {
  if (!e) return false;
  const code = e.code || e.cause?.code;
  if (code !== '23505' && code !== 'ER_DUP_ENTRY') return false;
  if (!key) return true;
  const meta = `${e.constraint || ''} ${e.cause?.constraint || ''} ${e.detail || ''} ${e.cause?.detail || ''} ${e.sqlMessage || ''}`;
  return meta.includes(key);
};
