import * as crypto from 'crypto';
import { route } from '@/server/http/api';
import { ok } from '@/server/http/http';
import { AppError } from '@/server/core/errors';
import * as db from '@/server/core/db';
import * as sec from '@/server/auth/security';
import * as auth from '@/server/auth/auth';
import { audit } from '@/server/core/audit';
import { adminAuth } from '@/lib/firebase-admin';
import { lim } from '@/server/http/limits';

export const config = { api: { bodyParser: false } };

function makeUsername(email: string, uid: string): string {
  const local = (email.split('@')[0] || 'user')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 12);
  const suffix = crypto.createHash('sha256').update(uid).digest('hex').slice(0, 6);
  const base = local.length >= 3 ? local : 'usr';
  return `${base}_${suffix}`.slice(0, 20);
}

export default route({ method: 'POST', csrf: false, limits: [lim.login] }, async (req, res) => {
  const hdr = String(req.headers.authorization || '');
  if (!hdr.startsWith('Bearer ')) {
    throw new AppError(401, 'unauthorized', 'Token autentikasi tidak ditemukan.');
  }
  const idToken = hdr.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    throw new AppError(401, 'unauthorized', 'Token autentikasi tidak valid.');
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(idToken);
  } catch {
    throw new AppError(401, 'unauthorized', 'Token Google tidak valid atau sudah kedaluwarsa.');
  }

  const uid = decoded.uid;
  const email = String(decoded.email || '').trim().toLowerCase();
  if (!email) throw new AppError(400, 'missing_email', 'Akun Google tidak memiliki email terverifikasi.');
  if (decoded.email_verified !== true) throw new AppError(403, 'email_unverified', 'Email Google belum terverifikasi.');
  const name = String(decoded.name || email.split('@')[0] || 'Pengguna').slice(0, 80);

  const ownerEmail = (process.env.INITIAL_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'saominaja@gmail.com').trim().toLowerCase();

  let user = await db.one<{ id: number; uid: string | null; username: string; email: string; name: string; role: string; status: string; balance: number; totp_enabled: number }>(
    'SELECT id, uid, username, email, name, role, status, balance, totp_enabled FROM users WHERE uid = ? OR email = ? LIMIT 1',
    [uid, email],
  );

  if (user) {
    if (user.status !== 'active') throw new AppError(403, 'disabled', 'Akun ini dinonaktifkan. Hubungi admin.');
    if (user.uid && user.uid !== uid) {
      throw new AppError(409, 'account_conflict', 'Email ini sudah terhubung dengan akun lain.');
    }
    const existingAdmin = user.role === 'admin' ? user : await db.one<{ id: number }>("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
    const nextRole = !existingAdmin && email === ownerEmail ? 'admin' : user.role;
    await db.query('UPDATE users SET uid = COALESCE(uid, ?), role = ?, last_login_at = NOW(), updated_at = NOW() WHERE id = ?', [uid, nextRole, user.id]);
    user = { ...user, role: nextRole };
  } else {
    const username = makeUsername(email, uid);
    const randomPw = await sec.hashPassword(`${sec.randomToken(32)}Aa1`);
    // Atomic check inside transaction ensures only the verified owner email gets initial admin when none exists.
    user = await db.tx(async (t) => {
      const hasAdmin = await t.one<{ id: number }>("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
      const role = !hasAdmin && email === ownerEmail ? 'admin' : 'user';
      await t.query(
        `INSERT INTO users (uid, username, email, name, password_hash, role, status, balance, last_login_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'active', 0, NOW(), NOW())
         ON CONFLICT (uid) DO UPDATE SET name = EXCLUDED.name, last_login_at = NOW(), updated_at = NOW()`,
        [uid, username, email, name, randomPw, role],
      );
      const found = await t.one<{ id: number; uid: string | null; username: string; email: string; name: string; role: string; status: string; balance: number; totp_enabled: number }>(
        'SELECT id, uid, username, email, name, role, status, balance, totp_enabled FROM users WHERE uid = ? LIMIT 1',
        [uid],
      );
      if (!found) throw new AppError(500, 'server_error', 'Gagal menyimpan data pengguna.');
      return found;
    });
  }

  await auth.startSession(req, res, user.id, user.role);
  await audit(user.id, 'login_firebase', req);
  return ok(res, { redirect: user.role === 'admin' ? '/admin' : '/dashboard' });
});
