import * as log from './logger';

/**
 * Schema database PostgreSQL dikelola melalui Drizzle Kit (src/db/schema.ts & src/db/drizzle.config.ts).
 * Tidak ada koneksi eager / DDL otomatis saat server start.
 */
async function run(): Promise<void> {
  log.info('skema PostgreSQL dikelola oleh Drizzle Kit');
}

export { run };
