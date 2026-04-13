import { Router } from 'express';
import { getAuditLogsController } from '../controllers/auditController.js';
import { authorizeRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { getAuditLogsSchema } from '../validators/auditSchemas.js';

export const auditRoutes = Router();

auditRoutes.use(authorizeRoles('superadmin', 'admin'));
auditRoutes.get('/audit-logs', validate(getAuditLogsSchema), getAuditLogsController);
