import * as db from './db';
import * as log from './logger';
import * as orders from '../shop/orders';
import * as deposits from '../shop/deposits';
import * as am from '../shop/am';
import * as notify from '../shop/notify';
import * as monitor from '../shop/monitor';
import * as heartbeat from './heartbeat';
import { scheduledBackupTick } from './telegram-backup';
import { config } from './config';

let timer: NodeJS.Timeout | undefined;
let janitor: NodeJS.Timeout | undefined;
let watcher: NodeJS.Timeout | undefined;
let backupTimer: NodeJS.Timeout | undefined;
let busy = false;
let busySince = 0;

const HUNG_MS = 5 * 60e3;
const SWEEPS: [string, () => Promise<void>][] = [
  ['orders', orders.sweep],
  ['deposits', deposits.sweep],
  ['am', am.sweep],
  ['notify', notify.sweep],
];

async function tick() {
  if (!config.premku.apiKey && !config.smtp.enabled) {
    heartbeat.beat();
    return;
  }
  if (busy) {
    if (Date.now() - busySince < HUNG_MS) return;
    log.error('worker: tick sebelumnya macet >5 menit, dilanjutkan paksa');
  }
  busy = true;
  busySince = Date.now();
  const mine = busySince;
  heartbeat.beat();
  for (const [name, fn] of SWEEPS) {
    try {
      await fn();
    } catch (e: any) {
      log.error('worker error', { sweep: name, msg: e?.message });
    }
  }
  if (busySince === mine) busy = false;
  heartbeat.beat();
}

async function cleanup() {
  try {
    const now = new Date();
    await db.query('DELETE FROM sessions WHERE expires_at < ?', [now]);
    await db.query('DELETE FROM password_resets WHERE expires_at < ?', [new Date(now.getTime() - 864e5)]);
    await db.query('DELETE FROM webhook_events WHERE created_at < ?', [new Date(now.getTime() - 30 * 864e5)]);
    await db.query("DELETE FROM audit_log WHERE created_at < ? AND action IN ('login_failed','twofa_failed')", [
      new Date(now.getTime() - 90 * 864e5),
    ]);
  } catch (e: any) {
    log.error('cleanup error', { msg: e?.message });
  }
}

function start() {
  heartbeat.markStarted();
  // Lazy intervals without eager startup DB probes
  timer = setInterval(tick, 60e3);
  janitor = setInterval(cleanup, 6 * 3600e3);
  watcher = setInterval(() => {
    if (config.premku.apiKey) monitor.check();
  }, 5 * 60e3);
  backupTimer = setInterval(() => {
    scheduledBackupTick();
  }, 3600e3);

  timer.unref();
  janitor.unref();
  watcher.unref();
  backupTimer.unref();
}

function stop() {
  clearInterval(timer);
  clearInterval(janitor);
  clearInterval(watcher);
  clearInterval(backupTimer);
}

export { start, stop };
