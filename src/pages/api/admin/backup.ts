import { adminRoute } from '@/server/http/api';
import { ok } from '@/server/http/http';
import { audit } from '@/server/core/audit';
import { config as appConfig } from '@/server/core/config';
import { listBackupLogs, runTelegramBackup } from '@/server/core/telegram-backup';

export const config = { api: { bodyParser: false } };

export default adminRoute({ method: ['GET', 'POST'] }, async (req, res) => {
  if (req.method === 'GET') {
    const logs = await listBackupLogs(20);
    return ok(res, {
      configured: appConfig.telegram.enabled,
      intervalHours: appConfig.telegram.intervalHours,
      logs,
    });
  }
  const result = await runTelegramBackup('manual');
  await audit(req.user.id, 'telegram_backup', req, { status: result.status, rows: result.rowCount });
  return ok(res, { backup: result });
});
