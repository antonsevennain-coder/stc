import { getDashboardData } from '../services/dashboardService.js';

export async function getDashboardController(req, res, next) {
  try {
    res.json(await getDashboardData(req.user));
  } catch (error) {
    next(error);
  }
}