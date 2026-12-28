import * as fs from 'fs';
import * as crypto from 'crypto';
import * as dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const flag = (def: boolean) => z.preprocess((v) => (v === undefined ? def : /^(1|true|yes|on)$/i.test(String(v))), z.boolean());

const g = globalThis as Record<string, any>;
if (!g.__nivoEphemeralSecrets) {
  g.__nivoEphemeralSecrets = {
    sessionSecret: crypto.randomBytes(32).toString('base64url'),
    dataKey: crypto.randomBytes(32).toString('hex'),
  };
}

const schema = z.object({
  NODE_ENV: z.string().default('production'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  APP_URL: z.string().url().optional(),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(1),
  BIND_HOST: z.string().default('0.0.0.0'),
  TRUSTED_PROXY_IPS: z.string().default(''),
  SESSION_SECRET: z.string().min(32, 'minimal 32 karakter').optional(),
  DATA_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/, 'harus 64 karakter hex').optional(),
  PREMKU_BASE: z.string().url().default('https://premku.com/api'),
  PREMKU_API_KEY: z.string().default(''),
  PREMKU_API_SECRET: z.string().default(''),
  TELEGRAM_BOT_TOKEN: z.string().default(''),
  TELEGRAM_CHAT_ID: z.string().default(''),
  BACKUP_INTERVAL_HOURS: z.coerce.number().int().min(1).max(168).default(24),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: flag(false),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  SMTP_FROM: z.string().default(''),
  ORDER_TTL_MIN: z.coerce.number().int().min(2).max(60).default(5),
  IMAGE_HOSTS: z.string().default('cdn.premku.com'),
  BEHIND_CLOUDFLARE: flag(false),
  ALLOWED_HOSTS: z.string().default(''),
  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),
  TURNSTILE_SITE_KEY: z.string().default(''),
  TURNSTILE_SECRET_KEY: z.string().default(''),
  ADMIN_ALLOWED_IPS: z.string().default(''),
  ADMIN_USERNAME: z.string().default('admin'),
  ADMIN_EMAIL: z.string().default(''),
  ADMIN_PASSWORD: z.string().default(''),
  ADMIN_REQUIRE_2FA: flag(false),
  LOG_STATIC: flag(false),
  LOG_FORMAT: z.string().default('pretty'),
  LOG_COLOR: flag(true),
});

const raw: Record<string, string | undefined> = { ...process.env, PORT: process.env.SERVER_PORT || process.env.PORT };
for (const k of Object.keys(raw)) if (raw[k] === '') delete raw[k];

const parsed = schema.safeParse(raw);
if (!parsed.success) {
  console.error('Konfigurasi environment tidak valid:');
  for (const i of parsed.error.issues) console.error(` - ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}
const e = parsed.data;
const sqlConfigured = Boolean(process.env['SQL_HOST'] && process.env['SQL_USER'] && process.env['SQL_PASSWORD'] && process.env['SQL_DB_NAME']);
const appUrl = (e.APP_URL || `http://localhost:${e.PORT}`).replace(/\/+$/, '');

// Keep sslCa unused check clean if legacy env exists
void fs;

export const config = Object.freeze({
  env: e.NODE_ENV,
  isProd: e.NODE_ENV === 'production',
  port: e.PORT,
  appUrl,
  appHost: new URL(appUrl).host,
  secureCookies: appUrl.startsWith('https://'),
  trustProxy: e.TRUST_PROXY,
  bindHost: e.BIND_HOST,
  trustedProxies: e.TRUSTED_PROXY_IPS.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean),
  db: { configured: sqlConfigured, ssl: false, sslVerify: false, host: process.env['SQL_HOST'] || '' },
  sessionSecret: e.SESSION_SECRET || g.__nivoEphemeralSecrets.sessionSecret,
  dataKey: e.DATA_KEY || g.__nivoEphemeralSecrets.dataKey,
  premku: { base: e.PREMKU_BASE.replace(/\/+$/, ''), apiKey: e.PREMKU_API_KEY, apiSecret: e.PREMKU_API_SECRET },
  telegram: {
    botToken: e.TELEGRAM_BOT_TOKEN,
    chatId: e.TELEGRAM_CHAT_ID,
    intervalHours: e.BACKUP_INTERVAL_HOURS,
    enabled: Boolean(e.TELEGRAM_BOT_TOKEN && e.TELEGRAM_CHAT_ID),
  },
  smtp: { host: e.SMTP_HOST, port: e.SMTP_PORT, secure: e.SMTP_SECURE, user: e.SMTP_USER, pass: e.SMTP_PASS, from: e.SMTP_FROM, enabled: Boolean(e.SMTP_HOST && e.SMTP_FROM) },
  orderTtlMin: e.ORDER_TTL_MIN,
  imageHosts: e.IMAGE_HOSTS.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
  behindCloudflare: e.BEHIND_CLOUDFLARE,
  allowedHosts: [new URL(appUrl).host.toLowerCase(), ...e.ALLOWED_HOSTS.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)],
  turnstile: { siteKey: e.TURNSTILE_SITE_KEY, secret: e.TURNSTILE_SECRET_KEY, enabled: Boolean(e.TURNSTILE_SITE_KEY && e.TURNSTILE_SECRET_KEY) },
  google: { clientId: e.GOOGLE_CLIENT_ID, secret: e.GOOGLE_CLIENT_SECRET, enabled: Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET) },
  adminIps: e.ADMIN_ALLOWED_IPS.split(',').map((s) => s.trim()).filter(Boolean),
  admin: { username: e.ADMIN_USERNAME, email: e.ADMIN_EMAIL, password: e.ADMIN_PASSWORD, require2fa: e.ADMIN_REQUIRE_2FA },
  log: { statics: e.LOG_STATIC, json: e.LOG_FORMAT === 'json', color: e.LOG_COLOR },
});
