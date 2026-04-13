import { Router } from 'express';
import {
	getSyncLogsController,
	getWorkflowController,
	getWorkflowLiveFeedController,
	markWorkflowNotificationsReadController,
	streamWorkflowLiveFeedController,
	updateSyncLogStatusController,
} from '../controllers/workflowController.js';
import { authorizeRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { markWorkflowNotificationsReadSchema, updateSyncLogStatusSchema } from '../validators/workflowSchemas.js';

export const workflowRoutes = Router();

workflowRoutes.get('/sync-logs', authorizeRoles('superadmin', 'admin', 'rs', 'puskesmas'), getSyncLogsController);
workflowRoutes.patch('/sync-logs/:id/status', authorizeRoles('superadmin', 'puskesmas', 'rs'), validate(updateSyncLogStatusSchema), updateSyncLogStatusController);
workflowRoutes.get('/workflow', authorizeRoles('superadmin', 'admin', 'rs', 'puskesmas'), getWorkflowController);
workflowRoutes.get('/workflow/live-feed', authorizeRoles('superadmin', 'admin'), getWorkflowLiveFeedController);
workflowRoutes.get('/workflow/live-stream', authorizeRoles('superadmin', 'admin'), streamWorkflowLiveFeedController);
workflowRoutes.patch('/workflow/notifications/read', authorizeRoles('superadmin', 'admin'), validate(markWorkflowNotificationsReadSchema), markWorkflowNotificationsReadController);