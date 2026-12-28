import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').unique(),
    username: text('username').notNull().unique(),
    email: text('email').notNull().unique(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').notNull().default('user'),
    status: text('status').notNull().default('active'),
    balance: bigint('balance', { mode: 'number' }).notNull().default(0),
    failedLogins: integer('failed_logins').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    totpSecretEnc: text('totp_secret_enc'),
    totpEnabled: integer('totp_enabled').notNull().default(0),
    totpLastStep: bigint('totp_last_step', { mode: 'number' }),
    googleSub: text('google_sub').unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_users_username').on(t.username),
    uniqueIndex('uq_users_email').on(t.email),
    uniqueIndex('uq_users_google_sub').on(t.googleSub),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    ip: text('ip'),
    ua: text('ua'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('uq_sessions_token').on(t.tokenHash),
    index('ix_sessions_user').on(t.userId),
    index('ix_sessions_exp').on(t.expiresAt),
    index('ix_sessions_seen').on(t.lastSeenAt),
  ],
);

export const passwordResets = pgTable(
  'password_resets',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_resets_token').on(t.tokenHash),
    index('ix_resets_user').on(t.userId, t.createdAt),
  ],
);

export const settings = pgTable('settings', {
  k: text('k').primaryKey(),
  v: text('v'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const media = pgTable('media', {
  id: text('id').primaryKey(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  data: text('data').notNull(),
  createdBy: integer('created_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    premkuId: integer('premku_id').unique(),
    name: text('name').notNull(),
    category: text('category').notNull().default('Aplikasi Premium'),
    description: text('description'),
    imageUrl: text('image_url'),
    cost: bigint('cost', { mode: 'number' }).notNull().default(0),
    price: bigint('price', { mode: 'number' }).notNull().default(0),
    priceLocked: integer('price_locked').notNull().default(0),
    stock: integer('stock').notNull().default(0),
    stockSyncedAt: timestamp('stock_synced_at', { withTimezone: true }),
    active: integer('active').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_products_slug').on(t.slug),
    uniqueIndex('uq_products_premku').on(t.premkuId),
    index('ix_products_list').on(t.active, t.category),
  ],
);

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNo: text('order_no').notNull().unique(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id),
    productName: text('product_name').notNull(),
    qty: integer('qty').notNull(),
    unitPrice: bigint('unit_price', { mode: 'number' }).notNull(),
    total: bigint('total', { mode: 'number' }).notNull(),
    payMethod: text('pay_method').notNull(),
    status: text('status').notNull().default('pending'),
    idemKey: text('idem_key').notNull(),
    premkuRef: text('premku_ref').notNull().unique(),
    premkuInvoice: text('premku_invoice'),
    payInvoice: text('pay_invoice').unique(),
    payQr: text('pay_qr'),
    payUnique: integer('pay_unique').notNull().default(0),
    amountDue: bigint('amount_due', { mode: 'number' }).notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    accountsEnc: text('accounts_enc'),
    failReason: text('fail_reason'),
    refundedAt: timestamp('refunded_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    lastCheckAt: timestamp('last_check_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    notifiedAt: timestamp('notified_at', { withTimezone: true }),
    notifyTries: integer('notify_tries').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_orders_no').on(t.orderNo),
    uniqueIndex('uq_orders_idem').on(t.userId, t.idemKey),
    uniqueIndex('uq_orders_ref').on(t.premkuRef),
    uniqueIndex('uq_orders_pay_invoice').on(t.payInvoice),
    index('ix_orders_user').on(t.userId, t.createdAt),
    index('ix_orders_status').on(t.status, t.expiresAt),
    index('ix_orders_user_status').on(t.userId, t.status, t.id),
  ],
);

export const deposits = pgTable(
  'deposits',
  {
    id: serial('id').primaryKey(),
    depositNo: text('deposit_no').notNull().unique(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    uniqueCode: integer('unique_code').notNull().default(0),
    amountDue: bigint('amount_due', { mode: 'number' }).notNull().default(0),
    payInvoice: text('pay_invoice').unique(),
    qr: text('qr'),
    status: text('status').notNull().default('pending'),
    idemKey: text('idem_key').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    creditedAt: timestamp('credited_at', { withTimezone: true }),
    lastCheckAt: timestamp('last_check_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_deposits_no').on(t.depositNo),
    uniqueIndex('uq_deposits_idem').on(t.userId, t.idemKey),
    uniqueIndex('uq_deposits_pay_invoice').on(t.payInvoice),
    index('ix_deposits_user').on(t.userId, t.createdAt),
    index('ix_deposits_status').on(t.status, t.expiresAt),
  ],
);

export const ledger = pgTable(
  'ledger',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id),
    type: text('type').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    balanceAfter: bigint('balance_after', { mode: 'number' }).notNull(),
    refType: text('ref_type').notNull(),
    refId: text('ref_id').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_ledger_ref').on(t.refType, t.refId, t.type),
    index('ix_ledger_user').on(t.userId, t.createdAt),
  ],
);

export const amOrders = pgTable(
  'am_orders',
  {
    id: serial('id').primaryKey(),
    orderNo: text('order_no').notNull().unique(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id),
    kind: text('kind').notNull(),
    email: text('email'),
    qty: integer('qty').notNull().default(1),
    unitPrice: bigint('unit_price', { mode: 'number' }).notNull(),
    total: bigint('total', { mode: 'number' }).notNull(),
    status: text('status').notNull().default('processing'),
    idemKey: text('idem_key').notNull(),
    premkuInvoice: text('premku_invoice'),
    resultEnc: text('result_enc'),
    failReason: text('fail_reason'),
    refundedAt: timestamp('refunded_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_am_no').on(t.orderNo),
    uniqueIndex('uq_am_idem').on(t.userId, t.idemKey),
    index('ix_am_user').on(t.userId, t.createdAt),
    index('ix_am_status').on(t.status),
  ],
);

export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: serial('id').primaryKey(),
    dedupeKey: text('dedupe_key').notNull().unique(),
    event: text('event').notNull(),
    refId: text('ref_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('uq_webhook_dedupe').on(t.dedupeKey)],
);

export const auditLog = pgTable(
  'audit_log',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id'),
    action: text('action').notNull(),
    ip: text('ip'),
    meta: text('meta'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('ix_audit_user').on(t.userId, t.createdAt),
    index('ix_audit_action').on(t.action, t.createdAt),
  ],
);

export const recoveryCodes = pgTable(
  'recovery_codes',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    codeHash: text('code_hash').notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('uq_recovery').on(t.userId, t.codeHash)],
);

export const alertState = pgTable('alert_state', {
  k: text('k').primaryKey(),
  state: text('state').notNull().default('ok'),
  fingerprint: text('fingerprint'),
  lastSentAt: timestamp('last_sent_at', { withTimezone: true }),
  detail: text('detail'),
  since: timestamp('since', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const backupLogs = pgTable('backup_logs', {
  id: serial('id').primaryKey(),
  status: text('status').notNull(),
  filename: text('filename').notNull(),
  rowCount: integer('row_count').notNull().default(0),
  byteSize: integer('byte_size').notNull().default(0),
  checksum: text('checksum'),
  encrypted: boolean('encrypted').notNull().default(true),
  errorMsg: text('error_msg'),
  trigger: text('trigger').notNull().default('scheduled'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
