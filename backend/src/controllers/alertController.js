import { getAlerts, resolveAlert } from '../services/alertService.js';

export async function getAlertsController(req, res, next) {
  try {
    res.json(await getAlerts(req.query.status, req.user));
  } catch (error) {
    next(error);
  }
}

export async function resolveAlertController(req, res, next) {
  try {
    res.json(await resolveAlert(req.params.id, req.user, { resolutionNote: req.body.resolutionNote }));
  } catch (error) {
    next(error);
  }
}