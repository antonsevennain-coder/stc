import { Router } from 'express';
import { getDashboardController } from '../controllers/dashboardController.js';

export const dashboardRoutes = Router();

dashboardRoutes.get('/dashboard', getDashboardController);