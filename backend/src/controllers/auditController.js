import { getAuditLogs } from '../services/auditLogService.js';

export async function getAuditLogsController(req, res, next) {
  try {
    res.json(await getAuditLogs(req.query));
  } catch (error) {
    next(error);
  }
}
