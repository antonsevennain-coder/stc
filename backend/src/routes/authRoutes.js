import { Router } from 'express';
import { changePasswordController, loginController, logoutController, meController, refreshController, updateOwnProfileController } from '../controllers/authController.js';
import { authenticateRequest } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, loginSchema, logoutSchema, refreshSchema, updateOwnProfileSchema } from '../validators/authSchemas.js';

export const authRoutes = Router();

authRoutes.post('/auth/login', validate(loginSchema), loginController);
authRoutes.post('/auth/refresh', validate(refreshSchema), refreshController);
authRoutes.post('/auth/logout', validate(logoutSchema), logoutController);
authRoutes.post('/auth/change-password', authenticateRequest, validate(changePasswordSchema), changePasswordController);
authRoutes.get('/auth/me', authenticateRequest, meController);
authRoutes.patch('/auth/me', authenticateRequest, validate(updateOwnProfileSchema), updateOwnProfileController);