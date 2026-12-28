'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const args = process.argv.slice(2);
const force = args.includes('--force');
const rawDomain = (args.find((a) => !a.startsWith('-')) || 'premku.wanspace.biz.id').trim().toLowerCase();
const domain = rawDomain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(domain)) {
  console.error('Format domain tidak valid. Contoh: node scripts/setup-env.js premku.wanspace.biz.id');
  process.exit(1);
}

const targetPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(targetPath) && !force) {
  console.error('File .env sudah ada. Gunakan --force jika memang ingin menimpanya (DATA_KEY lama akan terganti!).');
  process.exit(1);
}

const sessionSecret = crypto.randomBytes(48).toString('base64url');
const dataKey = crypto.randomBytes(32).toString('hex');

const content = [
  '# Dibuat oleh scripts/setup-env.js untuk self-host Cloudflare Tunnel',
  'NODE_ENV=production',
  'PORT=3000',
  'BIND_HOST=0.0.0.0',
  `APP_URL=https://${domain}`,
  `ALLOWED_HOSTS=${domain}`,
  'BEHIND_CLOUDFLARE=true',
  'TRUST_PROXY=1',
  'TRUSTED_PROXY_IPS=',
  '',
  '# Kunci acak unik (JANGAN dibagikan atau di-commit ke Git)',
  `SESSION_SECRET=${sessionSecret}`,
  `DATA_KEY=${dataKey}`,
  '',
  '# Isi kredensial PostgreSQL server Anda',
  'SQL_HOST=127.0.0.1',
  'SQL_USER=',
  'SQL_PASSWORD=',
  'SQL_DB_NAME=',
  'SQL_ADMIN_USER=',
  'SQL_ADMIN_PASSWORD=',
  '',
  '# Admin awal',
  'ADMIN_USERNAME=admin',
  'ADMIN_EMAIL=saominaja@gmail.com',
  'ADMIN_PASSWORD=',
  'ADMIN_REQUIRE_2FA=false',
  'ADMIN_ALLOWED_IPS=',
  '',
  '# Premku API',
  'PREMKU_BASE=https://premku.com/api',
  'PREMKU_API_KEY=',
  'PREMKU_API_SECRET=',
  'ORDER_TTL_MIN=5',
  'IMAGE_HOSTS=cdn.premku.com',
  '',
  '# Auto-Backup Telegram 24 Jam',
  'TELEGRAM_BOT_TOKEN=',
  'TELEGRAM_CHAT_ID=',
  'BACKUP_INTERVAL_HOURS=24',
  '',
  '# Opsional: Google OAuth / SMTP / Cloudflare Turnstile',
  'GOOGLE_CLIENT_ID=',
  'GOOGLE_CLIENT_SECRET=',
  'SMTP_HOST=',
  'SMTP_PORT=587',
  'SMTP_SECURE=false',
  'SMTP_USER=',
  'SMTP_PASS=',
  'SMTP_FROM=',
  'TURNSTILE_SITE_KEY=',
  'TURNSTILE_SECRET_KEY=',
  '',
  '# Logging',
  'LOG_FORMAT=pretty',
  'LOG_COLOR=true',
  'LOG_STATIC=false',
  '',
].join('\n');

fs.writeFileSync(targetPath, content, { mode: 0o600, encoding: 'utf8' });
console.log(`File .env dibuat di ${targetPath} (mode 0600) untuk domain https://${domain}`);
console.log('Lengkapi SQL_*, PREMKU_API_*, dan TELEGRAM_* langsung di file .env server Anda.');
