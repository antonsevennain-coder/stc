import { getDb } from '../db/client.js';

const BACKEND_ALERT_SCOPE = 'backend_alerts';

function mapNotificationState(row, fallbackUserId, fallbackPatientId) {
  return {
    userId: row?.user_id ?? Number(fallbackUserId),
    patientId: row?.patient_id ?? Number(fallbackPatientId),
    scope: row?.scope || BACKEND_ALERT_SCOPE,
    lastReadBackendAlertId: Number(row?.last_read_alert_id || 0),
    updatedAt: row?.updated_at || '',
  };
}

export async function getPatientNotificationState(userId, patientId) {
  const db = await getDb();
  const row = await db.get(
    `SELECT * FROM patient_notification_state
     WHERE user_id = ? AND patient_id = ? AND scope = ?
     LIMIT 1`,
    [Number(userId), Number(patientId), BACKEND_ALERT_SCOPE],
  );

  return mapNotificationState(row, userId, patientId);
}

export async function updatePatientNotificationState(userId, patientId, payload) {
  const db = await getDb();
  const updatedAt = new Date().toISOString();
  await db.run(
    `INSERT INTO patient_notification_state (user_id, patient_id, scope, last_read_alert_id, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id, patient_id, scope)
     DO UPDATE SET last_read_alert_id = EXCLUDED.last_read_alert_id, updated_at = EXCLUDED.updated_at`,
    [
      Number(userId),
      Number(patientId),
      BACKEND_ALERT_SCOPE,
      Number(payload.lastReadBackendAlertId || 0),
      updatedAt,
    ],
  );

  return getPatientNotificationState(userId, patientId);
}