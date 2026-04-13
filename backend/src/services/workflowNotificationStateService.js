import { getDb } from '../db/client.js';

const WORKFLOW_NOTIFICATION_SCOPE = 'workflow';

function safeJsonParseArray(value) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string' && item.trim()) : [];
  } catch {
    return [];
  }
}

function mapWorkflowNotificationState(row, fallbackUserId) {
  return {
    userId: row?.user_id ?? Number(fallbackUserId),
    scope: row?.scope || WORKFLOW_NOTIFICATION_SCOPE,
    readSignatures: safeJsonParseArray(row?.read_signatures),
    updatedAt: row?.updated_at || '',
  };
}

export async function getWorkflowNotificationState(userId) {
  const db = await getDb();
  const row = await db.get(
    `SELECT * FROM workflow_notification_state
     WHERE user_id = ? AND scope = ?
     LIMIT 1`,
    [Number(userId), WORKFLOW_NOTIFICATION_SCOPE],
  );

  return mapWorkflowNotificationState(row, userId);
}

export async function updateWorkflowNotificationState(userId, payload) {
  const db = await getDb();
  const updatedAt = new Date().toISOString();
  const readSignatures = Array.isArray(payload?.readSignatures)
    ? Array.from(new Set(payload.readSignatures.filter((item) => typeof item === 'string' && item.trim()))).slice(0, 100)
    : [];

  await db.run(
    `INSERT INTO workflow_notification_state (user_id, scope, read_signatures, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, scope)
     DO UPDATE SET read_signatures = EXCLUDED.read_signatures, updated_at = EXCLUDED.updated_at`,
    [Number(userId), WORKFLOW_NOTIFICATION_SCOPE, JSON.stringify(readSignatures), updatedAt],
  );

  return getWorkflowNotificationState(userId);
}