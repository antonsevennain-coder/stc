import { getDb } from '../db/client.js';

function mapAuditLog(row) {
  return {
    id: row.id,
    actorUserId: row.actor_user_id,
    actorUsername: row.actor_username,
    actorRole: row.actor_role,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    detail: row.detail,
    status: row.status,
    createdAt: row.created_at,
  };
}

function normalizeActionPrefix(value) {
  const normalized = String(value || '').trim().toLowerCase().replace(/\.\*$/, '').replace(/\.$/, '');
  return normalized;
}

function buildIsoDateBoundary(dateValue, endOfDay = false) {
  if (!dateValue) {
    return '';
  }

  if (!endOfDay) {
    return new Date(`${dateValue}T00:00:00.000Z`).toISOString();
  }

  const nextDay = new Date(`${dateValue}T00:00:00.000Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return nextDay.toISOString();
}

export async function addAuditLog({
  actorUserId = null,
  actorUsername = null,
  actorRole = null,
  action,
  entityType,
  entityId = null,
  detail,
  status = 'SUCCESS',
}) {
  const db = await getDb();
  const createdAt = new Date().toISOString();
  const result = await db.run(
    `INSERT INTO audit_logs (
      actor_user_id, actor_username, actor_role, action, entity_type, entity_id, detail, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [actorUserId, actorUsername, actorRole, action, entityType, entityId, detail, status, createdAt],
  );

  return mapAuditLog({
    id: result.lastID,
    actor_user_id: actorUserId,
    actor_username: actorUsername,
    actor_role: actorRole,
    action,
    entity_type: entityType,
    entity_id: entityId,
    detail,
    status,
    created_at: createdAt,
  });
}

export async function getAuditLogs(limit = 100) {
  const params = typeof limit === 'object' && limit !== null ? limit : { limit };
  const db = await getDb();
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(params.pageSize || params.limit) || 50));
  const normalizedSearch = String(params.search || '').trim().toLowerCase();
  const normalizedStatus = String(params.status || '').trim().toUpperCase();
  const normalizedActionPrefix = normalizeActionPrefix(params.actionPrefix);
  const dateFromBoundary = buildIsoDateBoundary(String(params.dateFrom || '').trim(), false);
  const dateToBoundary = buildIsoDateBoundary(String(params.dateTo || '').trim(), true);
  const whereClauses = [];
  const whereParams = [];

  if (normalizedSearch) {
    const searchTerm = `%${normalizedSearch}%`;
    whereClauses.push(`(
      LOWER(COALESCE(detail, '')) LIKE ?
      OR LOWER(COALESCE(actor_username, '')) LIKE ?
      OR LOWER(COALESCE(actor_role, '')) LIKE ?
      OR LOWER(COALESCE(action, '')) LIKE ?
      OR LOWER(COALESCE(entity_type, '')) LIKE ?
      OR LOWER(COALESCE(entity_id, '')) LIKE ?
      OR LOWER(COALESCE(status, '')) LIKE ?
    )`);
    whereParams.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (normalizedActionPrefix) {
    whereClauses.push('LOWER(action) LIKE ?');
    whereParams.push(`${normalizedActionPrefix}.%`);
  }

  if (normalizedStatus) {
    whereClauses.push('status = ?');
    whereParams.push(normalizedStatus);
  }

  if (dateFromBoundary) {
    whereClauses.push('created_at >= ?');
    whereParams.push(dateFromBoundary);
  }

  if (dateToBoundary) {
    whereClauses.push('created_at < ?');
    whereParams.push(dateToBoundary);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const totalRow = await db.get(`SELECT COUNT(*) AS total FROM audit_logs ${whereSql}`, whereParams);
  const total = Number(totalRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const offset = (currentPage - 1) * pageSize;
  const rows = await db.all(`SELECT * FROM audit_logs ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`, [...whereParams, pageSize, offset]);

  return {
    items: rows.map(mapAuditLog),
    meta: {
      total,
      page: currentPage,
      pageSize,
      totalPages,
      hasPreviousPage: currentPage > 1,
      hasNextPage: currentPage < totalPages,
    },
  };
}
