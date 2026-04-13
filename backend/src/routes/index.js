import { Router } from 'express';
import { auditRoutes } from './auditRoutes.js';
import { alertRoutes } from './alertRoutes.js';
import { authRoutes } from './authRoutes.js';
import { dashboardRoutes } from './dashboardRoutes.js';
import { healthRoutes } from './healthRoutes.js';
import { patientRoutes } from './patientRoutes.js';
import { userRoutes } from './userRoutes.js';
import { workflowRoutes } from './workflowRoutes.js';

export const publicRouter = Router();
export const apiRouter = Router();

publicRouter.use(healthRoutes);
publicRouter.use(authRoutes);

apiRouter.use(dashboardRoutes);
apiRouter.use(patientRoutes);
apiRouter.use(alertRoutes);
apiRouter.use(workflowRoutes);
apiRouter.use(userRoutes);
apiRouter.use(auditRoutes);