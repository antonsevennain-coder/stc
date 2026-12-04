import { Router } from 'express';
import { getAlertsController, resolveAlertController } from '../controllers/alertController.js';
import { authorizeRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { resolveAlertSchema, alertQuerySchema } from '../validators/alertSchemas.js';

export const alertRoutes = Router();

alertRoutes.get('/alerts', validate(alertQuerySchema), getAlertsController);
alertRoutes.patch('/alerts/:id/resolve', authorizeRoles('superadmin', 'puskesmas'), validate(resolveAlertSchema), resolveAlertController);