import { getDb, withTransaction } from '../db/client.js';
import { buildPatientScopeClause, canViewerAccessPatient } from './accessScopeService.js';
import { publishPatientLiveFeed } from './patientLiveFeedStreamService.js';
import { publishWorkflowLiveFeed } from './workflowLiveFeedStreamService.js';
import { addSyncLog } from './syncLogService.js';

function parseStoredArray(value) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapAlert(row) {
  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patient_name,
    level: row.level,
    message: row.message,
    source: row.source,
    actionType: row.action_type || 'FOLLOW_UP',
    recommendedAction: row.recommended_action || '',
    escalationTarget: row.escalation_target || '',
    recipients: parseStoredArray(row.recipients),
    timestamp: row.timestamp,
    createdAt: row.created_at || '',
    status: row.status,
    resolutionNote: row.resolution_note || '',
    resolvedBy: row.resolved_by || '',
    resolvedAt: row.resolved_at || '',
  };
}

export async function getAlerts(status, viewer = null) {
  const db = await getDb();
  const { clause, params } = buildPatientScopeClause(viewer, 'patients');
  const whereParts = [];
  const queryParams = [];

  if (clause) {
    whereParts.push(clause);
    queryParams.push(...params);
  }

  if (status) {
    whereParts.push('alerts.status = ?');
    queryParams.push(status);
  }

  const rows = await db.all(
    `SELECT alerts.*
     FROM alerts
     INNER JOIN patients ON patients.id = alerts.patient_id
     ${whereParts.length > 0 ? `WHERE ${whereParts.join(' AND ')}` : ''}
     ORDER BY alerts.id DESC`,
    queryParams,
  );

  return rows.map(mapAlert);
}

export async function resolveAlert(alertId, viewer = null, { resolutionNote = '' } = {}) {
  const note = String(resolutionNote || '').trim();

  // Dijaga juga di lapis layanan agar pemanggil selain rute HTTP tidak bisa melewatinya.
  if (note.length < 10) {
    const error = new Error('Catatan tindakan wajib diisi minimal 10 karakter sebelum alert ditutup');
    error.status = 400;
    throw error;
  }

  const resolvedBy = viewer?.name || viewer?.username || 'Petugas';
  const resolvedAt = new Date().toISOString();

  const result = await withTransaction(async (db) => {
    const row = await db.get(
      `SELECT alerts.*, patients.follow_up_facility, patients.source_hospital
       FROM alerts
       INNER JOIN patients ON patients.id = alerts.patient_id
       WHERE alerts.id = ?`,
      [Number(alertId)],
    );
    if (!row) {
      const error = new Error('Alert tidak ditemukan');
      error.status = 404;
      throw error;
    }

    if (!canViewerAccessPatient(viewer, row)) {
      const error = new Error('Anda tidak memiliki akses ke alert ini');
      error.status = 403;
      throw error;
    }

    if (row.status === 'RESOLVED') {
      const error = new Error('Alert ini sudah ditutup sebelumnya');
      error.status = 409;
      throw error;
    }

    await db.run(
      'UPDATE alerts SET status = ?, resolution_note = ?, resolved_by = ?, resolved_at = ? WHERE id = ?',
      ['RESOLVED', note, resolvedBy, resolvedAt, Number(alertId)],
    );
    const ringkasan = note.length > 140 ? `${note.slice(0, 137)}...` : note;
    await addSyncLog(db, {
      from: 'Puskesmas',
      to: 'Sistem CDSS',
      type: 'ALERT_RESOLVED',
      patientId: row.patient_id,
      patient: row.patient_name,
      detail: `Alert ${row.level} ditutup oleh ${resolvedBy}. Tindakan: ${ringkasan}`,
    });

    return {
      ...mapAlert(row),
      status: 'RESOLVED',
      resolutionNote: note,
      resolvedBy,
      resolvedAt,
    };
  });

  await publishPatientLiveFeed(result.patientId);
  await publishWorkflowLiveFeed();
  return result;
}