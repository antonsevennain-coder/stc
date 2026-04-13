import { getDb } from '../db/client.js';
import { buildPatientScopeClause, getViewerUnitName } from './accessScopeService.js';

function createTimestamp() {
  return new Date().toLocaleString('id-ID', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function normalizeValue(value) {
  return String(value || '').trim().toLowerCase();
}

function getDestinationHospitalName(destination) {
  const [hospitalName = ''] = String(destination || '').split(' - ');
  return hospitalName.trim();
}

function mapSyncLog(row) {
  return {
    id: row.id,
    patientId: row.patient_id ?? null,
    targetUserId: row.target_user_id ?? null,
    timestamp: row.timestamp,
    from: row.from_actor,
    to: row.to_actor,
    type: row.type,
    patient: row.patient,
    detail: row.detail,
    status: row.status,
  };
}

export async function addSyncLog(db, {
  from,
  to,
  type,
  patientId = null,
  targetUserId = null,
  patient,
  detail,
  status = 'SUCCESS',
}) {
  const timestamp = createTimestamp();
  const result = await db.run(
    'INSERT INTO sync_logs (timestamp, from_actor, to_actor, type, patient_id, target_user_id, patient, detail, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [timestamp, from, to, type, patientId ? Number(patientId) : null, targetUserId ? Number(targetUserId) : null, patient, detail, status],
  );

  return mapSyncLog({
    id: result.lastID,
    patient_id: patientId ? Number(patientId) : null,
    target_user_id: targetUserId ? Number(targetUserId) : null,
    timestamp,
    from_actor: from,
    to_actor: to,
    type,
    patient,
    detail,
    status,
  });
}

export async function getSyncLogs(viewer = null, patients = []) {
  const db = await getDb();
  if (!viewer?.role || ['superadmin', 'admin'].includes(viewer.role)) {
    const rows = await db.all('SELECT * FROM sync_logs ORDER BY id DESC');
    return rows.map(mapSyncLog);
  }

  let scopedPatients = patients;

  if (!Array.isArray(scopedPatients) || scopedPatients.length === 0) {
    const { clause, params } = buildPatientScopeClause(viewer, 'patients');
    const patientRows = await db.all(
      `SELECT id, name FROM patients${clause ? ` WHERE ${clause}` : ''}`,
      params,
    );
    scopedPatients = patientRows;
  }

  const patientIdSet = new Set((scopedPatients || []).map((patient) => Number(patient.id || 0)).filter(Boolean));
  const patientNameSet = new Set((scopedPatients || []).map((patient) => String(patient.name || '').trim()).filter(Boolean));
  const rows = await db.all('SELECT * FROM sync_logs ORDER BY id DESC');
  const viewerId = Number(viewer?.sub || viewer?.id || 0);

  return rows
    .map(mapSyncLog)
    .filter((item) => {
      if (viewer.role === 'kader' && viewerId > 0 && Number(item.targetUserId || 0) === viewerId) {
        return true;
      }

      return patientIdSet.has(Number(item.patientId || 0)) || patientNameSet.has(String(item.patient || '').trim());
    });
}

export async function updateSyncLogStatus(logId, payload, viewer = null) {
  const db = await getDb();
  const row = await db.get('SELECT * FROM sync_logs WHERE id = ?', [Number(logId)]);

  if (!row) {
    const error = new Error('Log sinkronisasi tidak ditemukan');
    error.status = 404;
    throw error;
  }

  if (viewer?.role === 'rs') {
    if (viewer?.profileSettings?.isUnitAdmin !== true) {
      const error = new Error('Hanya admin unit RS yang dapat memperbarui status rujukan');
      error.status = 403;
      throw error;
    }

    const viewerUnit = normalizeValue(getViewerUnitName(viewer));
    const destinationHospital = normalizeValue(getDestinationHospitalName(row.to_actor));

    if (row.type !== 'REFERRAL' || !viewerUnit || viewerUnit !== destinationHospital) {
      const error = new Error('Rujukan ini tidak dapat diperbarui oleh unit RS yang sedang login');
      error.status = 403;
      throw error;
    }
  }

  const statusNote = String(payload.statusNote || '').trim();
  const nextDetail = statusNote
    ? `${row.detail}${row.detail.includes('| Update:') ? '' : ` | Update: ${statusNote}`}`
    : row.detail;

  await db.run(
    'UPDATE sync_logs SET status = ?, detail = ? WHERE id = ?',
    [payload.status, nextDetail, Number(logId)],
  );

  return mapSyncLog({
    ...row,
    status: payload.status,
    detail: nextDetail,
  });
}