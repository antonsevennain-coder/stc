import crypto from 'node:crypto';
import { getDb, withTransaction } from '../db/client.js';
import { DEFAULT_MEDICATION_ROUTE, getCanonicalMedicationRoute, getMedicationAdministrationCopy } from '../constants/medicationRoutes.js';
import { canViewerAccessPatient, getViewerUnitName, buildPatientScopeClause } from './accessScopeService.js';
import { getAlerts } from './alertService.js';
import { evaluateHealthData } from './cdss.js';
import { publishPatientLiveFeed } from './patientLiveFeedStreamService.js';
import { publishWorkflowLiveFeed } from './workflowLiveFeedStreamService.js';
import { getPatientNotificationState, updatePatientNotificationState } from './patientNotificationStateService.js';
import { addSyncLog, getSyncLogs } from './syncLogService.js';
import { hashPassword } from '../utils/passwordHash.js';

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

function stringifyStoredArray(value) {
  return JSON.stringify(Array.isArray(value) ? value.filter(Boolean) : []);
}

function parseStoredObject(value) {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function stringifyStoredObject(value) {
  return JSON.stringify(value && typeof value === 'object' && !Array.isArray(value) ? value : {});
}

function normalizeMedicationTracker(value) {
  const tracker = value && typeof value === 'object' && !Array.isArray(value) ? value : {};

  return Object.fromEntries(
    Object.entries(tracker).map(([key, entry]) => {
      const normalizedEntry = entry && typeof entry === 'object' && !Array.isArray(entry)
        ? entry
        : {};

      return [key, {
        taken: Boolean(normalizedEntry.taken),
        updatedAt: typeof normalizedEntry.updatedAt === 'string' ? normalizedEntry.updatedAt : new Date().toISOString(),
        dateKey: typeof normalizedEntry.dateKey === 'string' ? normalizedEntry.dateKey : '',
        medicationLabel: typeof normalizedEntry.medicationLabel === 'string' ? normalizedEntry.medicationLabel : '',
        medicationRoute: getCanonicalMedicationRoute(normalizedEntry.medicationRoute || DEFAULT_MEDICATION_ROUTE),
      }];
    }),
  );
}

function normalizeUnitName(value) {
  return String(value || '').trim().toLowerCase();
}

function addHoursToIso(isoString, hours) {
  const date = new Date(isoString);
  date.setHours(date.getHours() + Number(hours || 0));
  return date.toISOString();
}

function getExpeditedRequesterRoleLabel(actor = null) {
  if (actor?.role === 'kader') {
    return 'kader';
  }

  if (actor?.role === 'pasien' && actor?.profileSettings?.accountOwnerType === 'keluarga') {
    return 'keluarga';
  }

  if (actor?.role === 'pasien') {
    return 'pasien';
  }

  return String(actor?.role || 'operator').trim().toLowerCase() || 'operator';
}

function getExpeditedRequesterLabel(actor = null, patientRow = null) {
  const requesterRole = getExpeditedRequesterRoleLabel(actor);
  const fallbackName = patientRow?.caregiver_name || patientRow?.name || actor?.username || 'Pemohon';

  if (requesterRole === 'keluarga') {
    return String(actor?.displayName || patientRow?.caregiver_name || fallbackName).trim();
  }

  return String(actor?.displayName || actor?.username || patientRow?.name || fallbackName).trim();
}

function normalizeAccessAccountMode(value, payload = {}) {
  const normalized = String(value || '').trim().toLowerCase();
  if (['none', 'pasien', 'keluarga'].includes(normalized)) {
    return normalized;
  }

  return payload.caregiverName && payload.caregiverPhone ? 'keluarga' : 'pasien';
}

function slugifyUsernamePart(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function extractDigitSequence(value) {
  return String(value || '').replace(/\D/g, '').trim();
}

function getPortalUsernameIdentifier(mode, payload = {}) {
  const patientNik = extractDigitSequence(payload.nik);
  const patientPhone = extractDigitSequence(payload.phone);
  const caregiverPhone = extractDigitSequence(payload.caregiverPhone);

  if (mode === 'keluarga') {
    return caregiverPhone || patientNik || patientPhone || slugifyUsernamePart(payload.caregiverName).slice(0, 12);
  }

  return patientNik || patientPhone || slugifyUsernamePart(payload.name).slice(0, 12);
}

async function generateUniquePortalUsername(db, mode, payload = {}) {
  const identifier = getPortalUsernameIdentifier(mode, payload) || 'stc';
  const baseParts = [mode, identifier];
  const baseUsername = baseParts.filter(Boolean).join('-');

  let candidate = baseUsername;
  let counter = 2;

  while (await db.get('SELECT id FROM users WHERE username = ? LIMIT 1', [candidate])) {
    candidate = `${baseUsername}-${counter}`;
    counter += 1;
  }

  return candidate;
}

function generateTemporaryPortalPassword() {
  return `STC${crypto.randomInt(100000, 999999)}!`;
}

async function provisionDischargeAccessAccount(db, patientId, payload, actor = null, sourceHospital = '') {
  const accessAccountMode = normalizeAccessAccountMode(payload.accessAccountMode, payload);

  if (accessAccountMode === 'none') {
    return null;
  }

  if (accessAccountMode === 'keluarga' && (!String(payload.caregiverName || '').trim() || !String(payload.caregiverPhone || '').trim())) {
    const error = new Error('Akun keluarga membutuhkan nama dan nomor telepon pendamping');
    error.status = 400;
    throw error;
  }

  const existingLinkedAccount = await db.get('SELECT id, username, display_name FROM users WHERE patient_id = ? LIMIT 1', [Number(patientId)]);
  if (existingLinkedAccount) {
    return null;
  }

  const username = await generateUniquePortalUsername(db, accessAccountMode, payload);
  const temporaryPassword = generateTemporaryPortalPassword();
  const displayName = accessAccountMode === 'keluarga'
    ? `${String(payload.caregiverName || '').trim()} - Keluarga ${payload.name}`
    : payload.name;
  const profileSettings = {
    roleLabel: accessAccountMode === 'keluarga' ? 'Akun Keluarga Pasien' : 'Akun Pasien',
    accountOwnerType: accessAccountMode,
    linkedByDischarge: true,
    sourceHospital,
    unitName: payload.followUpFacility || getViewerUnitName(actor) || '',
  };

  const result = await db.run(
    `INSERT INTO users (
      username, display_name, password_hash, role, patient_id, must_change_password, is_active, profile_settings, created_at, updated_at
    ) VALUES (?, ?, ?, 'pasien', ?, 1, 1, ?, ?, ?)`,
    [
      username,
      displayName,
      hashPassword(temporaryPassword),
      Number(patientId),
      JSON.stringify(profileSettings),
      new Date().toISOString(),
      new Date().toISOString(),
    ],
  );

  return {
    id: result.lastID,
    role: 'pasien',
    mode: accessAccountMode,
    username,
    temporaryPassword,
    mustChangePassword: true,
    displayName,
  };
}

function mapPatientRow(row) {
  return {
    id: row.id,
    nik: row.nik,
    name: row.name,
    gender: row.gender || '',
    age: row.age,
    phone: row.phone,
    addressLine: row.address_line || '',
    addressVillage: row.address_village || '',
    addressDistrict: row.address_district || '',
    addressCity: row.address_city || '',
    addressPostalCode: row.address_postal_code || '',
    diagnosis: row.diagnosis,
    diagnosisDetail: row.diagnosis_detail || '',
    secondaryDiagnosis: row.secondary_diagnosis || '',
    laceScore: row.lace_score,
    laceComponents: parseStoredObject(row.lace_components),
    risk: row.risk,
    mrsDate: row.mrs_date,
    krsDate: row.krs_date,
    los: row.los,
    roomUnit: row.room_unit || '',
    doctorName: row.attending_physician || '',
    weight: row.weight,
    height: row.height,
    bmi: row.bmi,
    sys: row.sys,
    dia: row.dia,
    gds: row.gds,
    gdp: row.gdp,
    hba1c: row.hba1c,
    cholesterol: row.cholesterol,
    allergies: row.allergies || '',
    functionalStatus: row.functional_status || '',
    dischargeCondition: row.discharge_condition || '',
    caregiverName: row.caregiver_name || '',
    caregiverPhone: row.caregiver_phone || '',
    appointmentDate: row.appointment_date,
    appointmentTime: row.appointment_time,
    sourceHospital: row.source_hospital || '',
    followUpFacility: row.follow_up_facility || '',
    followUpOverrideReason: row.follow_up_override_reason || '',
    transportPlan: row.transport_plan || '',
    diet: row.diet,
    activityLimit: row.activity_limit,
    carePlan: row.care_plan || '',
    followUpNotes: row.follow_up_notes || '',
    followUpEducationNotes: row.follow_up_education_notes || '',
    comorbidities: parseStoredArray(row.comorbidities),
    procedures: parseStoredArray(row.procedures),
    dischargeChecklist: parseStoredArray(row.discharge_checklist),
    educationChecklist: parseStoredArray(row.education_checklist),
    workflowStatus: row.workflow_status || '',
    workflowNote: row.workflow_note || '',
    workflowUpdatedAt: row.workflow_updated_at || '',
    kaderVisitStatus: row.kader_visit_status || '',
    kaderVisitUpdatedAt: row.kader_visit_updated_at || '',
    assignedKaderUserId: row.assigned_kader_user_id ?? null,
    assignedKaderAt: row.assigned_kader_at || '',
    assignedKaderName: row.assigned_kader_name || row.assigned_kader_display_name || '',
    assignedKaderUsername: row.assigned_kader_username || '',
    medicationTracker: normalizeMedicationTracker(parseStoredObject(row.medication_tracker)),
    medicationTrackerUpdatedAt: row.medication_tracker_updated_at || '',
    selfCheckDraft: parseStoredObject(row.self_check_draft) || null,
    selfCheckDraftUpdatedAt: row.self_check_draft_updated_at || '',
    expeditedControlRequest: {
      status: row.expedited_control_status || '',
      requestedAt: row.expedited_control_requested_at || '',
      requestedByRole: row.expedited_control_requested_by_role || '',
      requestedByName: row.expedited_control_requested_by_name || '',
      reason: row.expedited_control_reason || '',
      preferredDate: row.expedited_control_preferred_date || '',
      slaHours: row.expedited_control_sla_hours ?? null,
      slaDueAt: row.expedited_control_sla_due_at || '',
      responseAt: row.expedited_control_response_at || '',
      responseByName: row.expedited_control_response_by_name || '',
      responseNote: row.expedited_control_response_note || '',
    },
    lastUpdate: row.last_update,
  };
}

function mapSelfCheckEntry(row) {
  return {
    id: row.id,
    patientId: row.patient_id,
    source: row.source,
    sys: row.sys,
    dia: row.dia,
    gds: row.gds,
    gdp: row.gdp,
    hba1c: row.hba1c,
    cholesterol: row.cholesterol,
    adherence: row.adherence,
    notes: row.notes || '',
    educationNotes: row.education_notes || '',
    symptoms: parseStoredArray(row.symptoms),
    alertCount: row.alert_count || 0,
    createdAt: row.created_at,
  };
}

function mapTherapyChange(row) {
  return {
    id: row.id,
    patientId: row.patient_id,
    sourceUnit: row.source_unit || 'Puskesmas',
    changeType: row.change_type || 'ADD_MEDICATION',
    medicationName: row.medication_name,
    dose: row.dose,
    freq: row.freq,
    time: row.time,
    duration: row.duration,
    route: getCanonicalMedicationRoute(row.route),
    educationNotes: row.education_notes || '',
    clinicalNotes: row.clinical_notes || '',
    createdByUserId: row.created_by_user_id ?? null,
    createdByUsername: row.created_by_username || '',
    createdAt: row.created_at,
  };
}

function mapVitalHistoryEntry(row) {
  return {
    date: row.date,
    sys: row.sys,
    dia: row.dia,
    gds: row.gds,
    gdp: row.gdp,
    hba1c: row.hba1c,
    cholesterol: row.cholesterol,
    sourceUnit: row.source_unit || '',
  };
}

function getDateKey(value) {
  return String(value || '').trim().slice(0, 10);
}

function deriveVitalSourceUnit(vitalRow, patient, selfCheckEntries) {
  if (String(vitalRow.source_unit || '').trim()) {
    return vitalRow.source_unit;
  }

  const vitalDateKey = getDateKey(vitalRow.date);
  const dischargeDateKey = getDateKey(patient.krsDate);

  if (vitalDateKey && dischargeDateKey && vitalDateKey === dischargeDateKey) {
    return patient.sourceHospital ? `${patient.sourceHospital} (RS discharge)` : 'RS discharge';
  }

  const exactSelfCheckMatch = selfCheckEntries.find((entry) => (
    getDateKey(entry.created_at) === vitalDateKey
      && Number(entry.sys) === Number(vitalRow.sys)
      && Number(entry.dia) === Number(vitalRow.dia)
      && Number(entry.gds) === Number(vitalRow.gds)
      && Number(entry.gdp ?? 0) === Number(vitalRow.gdp ?? 0)
        && Number(entry.cholesterol ?? 0) === Number(vitalRow.cholesterol ?? 0)
      && String(entry.source || '').trim()
  ));

  if (exactSelfCheckMatch?.source) {
    return exactSelfCheckMatch.source;
  }

  const sameDaySelfCheckMatch = selfCheckEntries.find((entry) => (
    getDateKey(entry.created_at) === vitalDateKey && String(entry.source || '').trim()
  ));

  if (sameDaySelfCheckMatch?.source) {
    return sameDaySelfCheckMatch.source;
  }

  return patient.followUpFacility || 'Puskesmas';
}

function mapMedicationCatalogEntry(row) {
  return {
    ...row,
    route: getCanonicalMedicationRoute(row.route),
    sourceLabel: row.source_label || 'RS discharge',
    addedByRole: row.added_by_role || '',
    addedAt: row.added_at || '',
    updatedAt: row.updated_at || '',
    isActive: row.is_active ?? true,
    stoppedAt: row.stopped_at || '',
    stoppedReason: row.stopped_reason || '',
  };
}

async function hydratePatient(db, row) {
  const patient = mapPatientRow(row);
  const medications = await db.all(
    `SELECT id, name, dose, freq, time, duration, route, source_label, added_by_role, added_at, updated_at,
            COALESCE(is_active, TRUE) AS is_active, stopped_at, stopped_reason
     FROM medications
     WHERE patient_id = ? AND COALESCE(is_active, TRUE) = TRUE
     ORDER BY id ASC`,
    [row.id],
  );
  const stoppedMedications = await db.all(
    `SELECT id, name, dose, freq, time, duration, route, source_label, added_by_role, added_at, updated_at,
            COALESCE(is_active, TRUE) AS is_active, stopped_at, stopped_reason
     FROM medications
     WHERE patient_id = ? AND COALESCE(is_active, TRUE) = FALSE
     ORDER BY COALESCE(stopped_at, updated_at, added_at) DESC, id DESC`,
    [row.id],
  );
  const warningSigns = await db.all('SELECT sign FROM warning_signs WHERE patient_id = ? ORDER BY id ASC', [row.id]);
  const vitalHistory = await db.all(
    'SELECT id, date, sys, dia, gds, gdp, hba1c, cholesterol, source_unit FROM vital_history WHERE patient_id = ? ORDER BY id ASC',
    [row.id],
  );
  const selfCheckEntries = await db.all(
    'SELECT id, source, sys, dia, gds, gdp, hba1c, cholesterol, created_at FROM self_check_entries WHERE patient_id = ? ORDER BY id DESC',
    [row.id],
  );
  const therapyChanges = await db.all(
    `SELECT id, patient_id, source_unit, change_type, medication_name, dose, freq, time, duration, route,
            education_notes, clinical_notes, created_by_user_id, created_by_username, created_at
     FROM patient_therapy_changes
     WHERE patient_id = ?
     ORDER BY created_at DESC, id DESC`,
    [row.id],
  );

  const normalizedVitalHistory = [];

  for (const vitalRow of vitalHistory) {
    const sourceUnit = deriveVitalSourceUnit(vitalRow, patient, selfCheckEntries);

    if (!String(vitalRow.source_unit || '').trim() && String(sourceUnit || '').trim()) {
      await db.run('UPDATE vital_history SET source_unit = ? WHERE id = ?', [sourceUnit, vitalRow.id]);
      vitalRow.source_unit = sourceUnit;
    }

    normalizedVitalHistory.push(mapVitalHistoryEntry(vitalRow));
  }

  return {
    ...patient,
    medications: medications.map(mapMedicationCatalogEntry),
    stoppedMedications: stoppedMedications.map(mapMedicationCatalogEntry),
    therapyChanges: therapyChanges.map(mapTherapyChange),
    warningSigns: warningSigns.map((item) => item.sign),
    vitalHistory: normalizedVitalHistory,
  };
}

async function hydratePatientWithAssignment(db, patientId, viewer = null) {
  const row = await db.get(
    `SELECT patients.*, users.username AS assigned_kader_username, users.display_name AS assigned_kader_display_name
     FROM patients
     LEFT JOIN users ON users.id = patients.assigned_kader_user_id
     WHERE patients.id = ?`,
    [Number(patientId)],
  );

  if (!row) {
    const error = new Error('Pasien tidak ditemukan');
    error.status = 404;
    throw error;
  }

  ensureViewerCanAccessPatient(viewer, row);
  return hydratePatient(db, row);
}

function ensureViewerCanAccessPatient(viewer, patient) {
  if (canViewerAccessPatient(viewer, patient)) {
    return;
  }

  const error = new Error('Anda tidak memiliki akses ke data pasien ini');
  error.status = 403;
  throw error;
}

async function getPatientRowOrThrow(db, patientId, viewer = null) {
  const row = await db.get('SELECT * FROM patients WHERE id = ?', [Number(patientId)]);
  if (!row) {
    const error = new Error('Pasien tidak ditemukan');
    error.status = 404;
    throw error;
  }

  ensureViewerCanAccessPatient(viewer, row);
  return row;
}

async function getKaderUserForAssignment(db, kaderUserId) {
  const row = await db.get(
    'SELECT id, username, display_name, role, profile_settings, is_active FROM users WHERE id = ? LIMIT 1',
    [Number(kaderUserId)],
  );

  if (!row || row.role !== 'kader' || row.is_active !== 1) {
    const error = new Error('Kader tujuan tidak ditemukan atau tidak aktif');
    error.status = 404;
    throw error;
  }

  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    profileSettings: parseStoredObject(row.profile_settings) || {},
  };
}

async function getUserSnapshotById(db, userId) {
  if (!userId) {
    return null;
  }

  const row = await db.get(
    'SELECT id, username, display_name FROM users WHERE id = ? LIMIT 1',
    [Number(userId)],
  );

  if (!row) {
    return null;
  }

  return {
    id: Number(row.id),
    username: row.username,
    displayName: row.display_name,
  };
}

function ensurePatientScopeAccess(viewer, patientId) {
  if (viewer?.role === 'pasien' && !viewer.patientId) {
    const error = new Error('Akun pasien belum ditautkan ke data pasien');
    error.status = 403;
    throw error;
  }

  if (viewer?.role === 'pasien' && Number(viewer.patientId) !== Number(patientId)) {
    const error = new Error('Akses pasien hanya diizinkan untuk data miliknya sendiri');
    error.status = 403;
    throw error;
  }
}

function computeRisk(laceScore) {
  if (laceScore >= 10) {
    return 'TINGGI';
  }
  if (laceScore >= 5) {
    return 'SEDANG';
  }
  return 'RENDAH';
}

// Kosong, null, 0, atau bukan angka berarti tidak diukur.
function nilaiTerukur(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return null;
  }
  const angka = Number(value);
  return Number.isFinite(angka) && angka !== 0 ? angka : null;
}

function normalizeNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function buildEvaluationSyncDetail(source, payload, generatedAlerts) {
  const note = String(payload.notes || '').trim().replace(/\s+/g, ' ');
  const compactNote = note ? note.slice(0, 140) : '';

  if (generatedAlerts.length > 0) {
    const alertSummary = `${generatedAlerts.length} alert baru: ${generatedAlerts.map((item) => item.level).join(', ')}`;
    return compactNote ? `${alertSummary} | ${compactNote}` : alertSummary;
  }

  if (compactNote) {
    return `${source}: ${compactNote}`;
  }

  return 'Parameter dalam batas aman';
}

function buildClosedSelfCheckSyncDetail(source, payload, generatedAlerts) {
  return `Monitoring mandiri pasca-penutupan | ${buildEvaluationSyncDetail(source, payload, generatedAlerts)}`;
}

function mergeWorkflowNote(currentNote, nextNote) {
  const normalizedCurrent = String(currentNote || '').trim();
  const normalizedNext = String(nextNote || '').trim();

  if (!normalizedNext) {
    return normalizedCurrent;
  }

  if (!normalizedCurrent) {
    return normalizedNext;
  }

  if (normalizedCurrent.includes(normalizedNext)) {
    return normalizedCurrent;
  }

  return `${normalizedCurrent} | ${normalizedNext}`;
}

function resolveClosedSelfCheckAutomation(generatedAlerts = []) {
  const levels = new Set(generatedAlerts.map((item) => String(item.level || '').trim().toUpperCase()).filter(Boolean));

  if (levels.has('MERAH')) {
    return {
      action: 'reopened',
      workflowStatus: 'followup_active',
      workflowNote: 'Workflow dibuka ulang otomatis dari self-check pasien pasca-penutupan karena alert MERAH terdeteksi.',
      syncDetail: 'Workflow otomatis dibuka kembali karena self-check pasien pasca-penutupan memicu alert MERAH.',
    };
  }

  if (levels.has('KUNING')) {
    return {
      action: 'manual_review',
      workflowStatus: 'closed',
      workflowNote: 'Perlu review manual Puskesmas dari self-check pasien pasca-penutupan karena alert KUNING terdeteksi.',
      syncDetail: 'Review manual diperlukan karena self-check pasien pasca-penutupan memicu alert KUNING.',
    };
  }

  return {
    action: 'recorded_only',
    workflowStatus: 'closed',
    workflowNote: '',
    syncDetail: '',
  };
}

async function addAlertCommunicationLogs(db, source, patientId, patientName, alert) {
  const recipients = Array.isArray(alert.recipients)
    ? Array.from(new Set(alert.recipients.map((item) => String(item || '').trim()).filter(Boolean)))
    : [];

  if (alert.actionType === 'REFER_TO_HOSPITAL' && alert.escalationTarget) {
    await addSyncLog(db, {
      from: source,
      to: alert.escalationTarget,
      type: 'REFERRAL',
      patientId,
      patient: patientName,
      detail: `${alert.message} | ${alert.recommendedAction || 'Rujukan klinis diaktifkan.'}`,
      status: 'PENDING_CONFIRMATION',
    });
  }

  for (const recipient of recipients) {
    await addSyncLog(db, {
      from: source,
      to: recipient,
      type: 'NOTIFICATION',
      patientId,
      patient: patientName,
      detail: `${alert.level}: ${alert.message}`,
      status: 'SENT',
    });
  }
}

export async function getPatients(viewer = null) {
  const db = await getDb();
  const { clause, params } = buildPatientScopeClause(viewer, 'patients');
  const rows = await db.all(
    `SELECT patients.*, users.username AS assigned_kader_username, users.display_name AS assigned_kader_display_name
     FROM patients
     LEFT JOIN users ON users.id = patients.assigned_kader_user_id
     ${clause ? `WHERE ${clause}` : ''}
     ORDER BY patients.id DESC`,
    params,
  );
  return Promise.all(rows.map((row) => hydratePatient(db, row)));
}

export async function getPatientById(patientId, viewer = null) {
  ensurePatientScopeAccess(viewer, patientId);
  const db = await getDb();
  return hydratePatientWithAssignment(db, patientId, viewer);
}

export async function getPatientSelfCheckEntries(patientId, viewer = null, options = {}) {
  ensurePatientScopeAccess(viewer, patientId);
  const db = await getDb();
  const limit = Number.isFinite(Number(options.limit)) ? Math.min(Math.max(Number(options.limit), 1), 50) : 20;
  const afterId = Number.isFinite(Number(options.afterId)) ? Number(options.afterId) : 0;
  const rows = afterId > 0
    ? await db.all(
      `SELECT * FROM self_check_entries
       WHERE patient_id = ? AND id > ?
       ORDER BY id DESC
       LIMIT ?`,
      [Number(patientId), afterId, limit],
    )
    : await db.all(
      `SELECT * FROM self_check_entries
       WHERE patient_id = ?
       ORDER BY id DESC
       LIMIT ?`,
      [Number(patientId), limit],
    );

  return rows.map(mapSelfCheckEntry);
}

export async function getPatientLiveFeed(patientId, viewer = null, options = {}) {
  ensurePatientScopeAccess(viewer, patientId);
  const patient = await getPatientById(patientId, viewer);
  const [allAlerts, allSyncLogs, selfCheckEntries, notificationState] = await Promise.all([
    getAlerts(undefined, viewer),
    getSyncLogs(viewer, [patient]),
    getPatientSelfCheckEntries(patientId, viewer, {
      limit: options.limit || 20,
      afterId: options.afterCheckInEntryId,
    }),
    getPatientNotificationState(viewer?.sub, patientId),
  ]);

  const afterAlertId = Number.isFinite(Number(options.afterAlertId)) ? Number(options.afterAlertId) : 0;
  const afterSyncLogId = Number.isFinite(Number(options.afterSyncLogId)) ? Number(options.afterSyncLogId) : 0;
  const patientAlerts = allAlerts.filter((entry) => Number(entry.patientId) === Number(patientId));
  const patientSyncLogs = allSyncLogs.filter((entry) => entry.patient === patient.name);

  return {
    patient,
    alerts: patientAlerts.filter((entry) => Number(entry.id) > afterAlertId),
    syncLogs: patientSyncLogs.filter((entry) => Number(entry.id) > afterSyncLogId),
    selfCheckEntries,
    notificationState,
    latestCursor: {
      alertId: Math.max(0, ...patientAlerts.map((entry) => Number(entry.id) || 0)),
      syncLogId: Math.max(0, ...patientSyncLogs.map((entry) => Number(entry.id) || 0)),
      selfCheckEntryId: Math.max(0, ...selfCheckEntries.map((entry) => Number(entry.id) || 0)),
    },
  };
}

export async function createDischarge(payload, actor = null) {
  const laceScore = normalizeNumber(payload.laceScore);
  const laceComponents = payload.laceComponents && typeof payload.laceComponents === 'object'
    ? {
        los: normalizeNumber(payload.laceComponents.los),
        acuteAdmission: normalizeNumber(payload.laceComponents.acuteAdmission),
        comorbidity: normalizeNumber(payload.laceComponents.comorbidity),
        emergencyVisits: normalizeNumber(payload.laceComponents.emergencyVisits),
        total: normalizeNumber(payload.laceComponents.total, laceScore),
      }
    : null;
  const weight = normalizeNumber(payload.weight);
  const height = normalizeNumber(payload.height);
  const bmi = normalizeNumber(payload.bmi, Number((weight / ((height / 100) * (height / 100) || 1)).toFixed(1)));
  const risk = computeRisk(laceScore);
  const workflowStatus = payload.workflowStatus || 'resume_completed';
  const workflowNote = payload.workflowNote || 'Resume discharge lengkap dan siap sinkronisasi';
  const sourceHospital = actor?.role === 'rs'
    ? getViewerUnitName(actor) || payload.sourceHospital || 'RS'
    : payload.sourceHospital || getViewerUnitName(actor) || 'RS';
  const dischargeSourceLabel = actor?.role === 'rs'
    ? sourceHospital
    : actor?.username
      ? `${sourceHospital} (${actor.username})`
      : sourceHospital;
  const dischargeTarget = payload.followUpFacility || 'Puskesmas';

  const dischargeResult = await withTransaction(async (db) => {
    const result = await db.run(
      `INSERT INTO patients (
        nik, name, age, phone, address_line, address_village, address_district, address_city, address_postal_code,
        diagnosis, diagnosis_detail, secondary_diagnosis, lace_score, lace_components, risk,
        mrs_date, krs_date, los, room_unit, attending_physician, weight, height, bmi, sys, dia,
        gds, gdp, hba1c, cholesterol, gender, allergies, functional_status, discharge_condition, caregiver_name,
        caregiver_phone, appointment_date, appointment_time, follow_up_facility, follow_up_override_reason, transport_plan,
        diet, activity_limit, care_plan, follow_up_notes, comorbidities, procedures,
        discharge_checklist, education_checklist, workflow_status, workflow_note, workflow_updated_at, source_hospital, last_update
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` ,
      [
        payload.nik,
        payload.name,
        normalizeNumber(payload.age),
        payload.phone,
        payload.addressLine,
        payload.addressVillage || '',
        payload.addressDistrict,
        payload.addressCity || 'Subang',
        payload.addressPostalCode || '',
        payload.diagnosis,
        payload.diagnosisDetail || '',
        payload.secondaryDiagnosis || '',
        laceScore,
        stringifyStoredObject(laceComponents),
        risk,
        payload.mrsDate,
        payload.krsDate,
        normalizeNumber(payload.los),
        payload.roomUnit || '',
        payload.doctorName || '',
        weight,
        height,
        bmi,
        normalizeNumber(payload.sys),
        normalizeNumber(payload.dia),
        normalizeNumber(payload.gds),
        payload.gdp ? Number(payload.gdp) : null,
        payload.hba1c ? Number(payload.hba1c) : null,
        payload.cholesterol ? Number(payload.cholesterol) : null,
        String(payload.gender || '').trim(),
        payload.allergies || '',
        payload.functionalStatus || '',
        payload.dischargeCondition || '',
        payload.caregiverName || '',
        payload.caregiverPhone || '',
        payload.appointmentDate,
        payload.appointmentTime,
        payload.followUpFacility || '',
        payload.followUpOverrideReason || '',
        payload.transportPlan || '',
        payload.diet,
        payload.activityLimit,
        payload.carePlan || '',
        payload.followUpNotes || '',
        stringifyStoredArray(payload.comorbidities),
        stringifyStoredArray(payload.procedures),
        stringifyStoredArray(payload.dischargeChecklist),
        stringifyStoredArray(payload.educationChecklist),
        workflowStatus,
        workflowNote,
        new Date().toISOString(),
        sourceHospital,
        new Date().toISOString().split('T')[0],
      ],
    );

    for (const medication of payload.medications || []) {
      await db.run(
        'INSERT INTO medications (patient_id, name, dose, freq, time, duration, route) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          result.lastID,
          medication.name,
          medication.dose,
          medication.freq,
          medication.time,
          medication.duration,
          getCanonicalMedicationRoute(medication.route),
        ],
      );
    }

    for (const sign of payload.warningSigns || []) {
      await db.run('INSERT INTO warning_signs (patient_id, sign) VALUES (?, ?)', [result.lastID, sign]);
    }

    for (const vital of payload.vitalHistory || []) {
      const vitalSourceUnit = String(vital.sourceUnit || dischargeSourceLabel || sourceHospital || 'RS discharge').trim();
      await db.run(
        'INSERT INTO vital_history (patient_id, date, sys, dia, gds, gdp, hba1c, cholesterol, source_unit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          result.lastID,
          vital.date,
          normalizeNumber(vital.sys),
          normalizeNumber(vital.dia),
          normalizeNumber(vital.gds),
          vital.gdp ? normalizeNumber(vital.gdp) : null,
          vital.hba1c ? Number(vital.hba1c) : null,
          vital.cholesterol ? Number(vital.cholesterol) : null,
          vitalSourceUnit,
        ],
      );
    }

    await addSyncLog(db, {
      from: dischargeSourceLabel,
      to: dischargeTarget,
      type: 'DISCHARGE',
      patientId: result.lastID,
      patient: payload.name,
      detail: `Pasien ${payload.name} di-discharge. Risiko: ${risk}, LACE: ${laceScore}${laceComponents ? ` (L${laceComponents.los}/A${laceComponents.acuteAdmission}/C${laceComponents.comorbidity}/E${laceComponents.emergencyVisits})` : ''}. Domisili ${payload.addressDistrict || '-'} -> ${payload.followUpFacility || '-'}${payload.followUpOverrideReason ? ` | Override: ${payload.followUpOverrideReason}` : ''}`,
    });

    const accessAccount = await provisionDischargeAccessAccount(db, result.lastID, payload, actor, sourceHospital);

    return {
      patientId: result.lastID,
      accessAccount,
    };
  });

  await publishWorkflowLiveFeed();
  const patient = await getPatientById(dischargeResult.patientId, actor);
  return dischargeResult.accessAccount
    ? { ...patient, accessAccount: dischargeResult.accessAccount }
    : patient;
}

export async function updatePatientWorkflowStatus(patientId, payload, actor = null) {
  const workflowNote = String(payload.workflowNote || '').trim();
  const actorLabel = actor?.role === 'puskesmas'
    ? `Puskesmas (${actor?.username || 'petugas'})`
    : `RS Workflow (${actor?.username || actor?.role || 'RS'})`;
  const shouldQueueReferral = payload.queueReferral && payload.workflowStatus === 'followup_active';
  const referralTarget = String(payload.referralTarget || '').trim() || 'IGD/RS';
  const referralDetail = String(payload.referralDetail || workflowNote || '').trim();

  const patient = await withTransaction(async (db) => {
    const row = await getPatientRowOrThrow(db, patientId, actor);
    const workflowUpdatedAt = new Date().toISOString();

    await db.run(
      `UPDATE patients
       SET workflow_status = ?, workflow_note = ?, workflow_updated_at = ?, last_update = ?
       WHERE id = ?`,
      [payload.workflowStatus, workflowNote, workflowUpdatedAt, new Date().toISOString().split('T')[0], Number(patientId)],
    );

    await addSyncLog(db, {
      from: actorLabel,
      to: 'Internal RS',
      type: 'WORKFLOW',
      patientId: Number(patientId),
      patient: row.name,
      detail: `Status workflow discharge diubah ke ${payload.workflowStatus}${workflowNote ? ` | ${workflowNote}` : ''}`,
    });

    if (shouldQueueReferral) {
      const existingReferral = await db.get(
        `SELECT * FROM sync_logs
         WHERE type = 'REFERRAL' AND patient = ? AND to_actor = ? AND status IN ('PENDING_CONFIRMATION', 'SENT', 'ACCEPTED_BY_HOSPITAL')
         ORDER BY id DESC
         LIMIT 1`,
        [row.name, referralTarget],
      );

      if (existingReferral) {
        const nextDetail = referralDetail || existingReferral.detail;
        await db.run(
          'UPDATE sync_logs SET detail = ?, status = ? WHERE id = ?',
          [nextDetail, payload.referralStatus || existingReferral.status || 'PENDING_CONFIRMATION', existingReferral.id],
        );
      } else {
        await addSyncLog(db, {
          from: actorLabel,
          to: referralTarget,
          type: 'REFERRAL',
          patientId: Number(patientId),
          patient: row.name,
          detail: referralDetail || `Rujukan manual diaktifkan ke ${referralTarget}`,
          status: payload.referralStatus || 'PENDING_CONFIRMATION',
        });
      }
    }

    return getPatientById(patientId);
  });

  await publishWorkflowLiveFeed();
  return patient;
}

export async function updatePatientKaderVisitStatus(patientId, payload, actor = null) {
  const kaderVisitUpdatedAt = new Date().toISOString();
  const actorLabel = actor?.role === 'kader'
    ? `Kader (${actor?.username || 'petugas'})`
    : `Koordinasi Kader (${actor?.username || actor?.role || 'operator'})`;

  const patient = await withTransaction(async (db) => {
    const row = await getPatientRowOrThrow(db, patientId, actor);

    await db.run(
      `UPDATE patients
       SET kader_visit_status = ?, kader_visit_updated_at = ?, last_update = ?
       WHERE id = ?`,
      [payload.kaderVisitStatus, kaderVisitUpdatedAt, new Date().toISOString().split('T')[0], Number(patientId)],
    );

    await addSyncLog(db, {
      from: actorLabel,
      to: 'Antrian Kader',
      type: 'WORKFLOW',
      patientId: Number(patientId),
      patient: row.name,
      detail: `Status kunjungan kader diubah ke ${payload.kaderVisitStatus}`,
    });

    return getPatientById(patientId);
  });

  await publishWorkflowLiveFeed();
  return patient;
}

export async function updatePatientKaderAssignment(patientId, payload, actor = null) {
  const assignmentUpdatedAt = new Date().toISOString();

  const patient = await withTransaction(async (db) => {
    const row = await getPatientRowOrThrow(db, patientId, actor);
    const currentFacility = String(row.follow_up_facility || '').trim();
    const previousAssignedKaderUserId = Number(row.assigned_kader_user_id || 0) || null;
    const previousAssignedKader = await getUserSnapshotById(db, previousAssignedKaderUserId);

    let assignedKaderUserId = null;
    let assignedKaderName = '';
    let assignedKaderUsername = '';

    if (payload.assignedKaderUserId) {
      const kaderUser = await getKaderUserForAssignment(db, payload.assignedKaderUserId);
      const kaderUnit = String(kaderUser.profileSettings?.unitName || '').trim();

      if (normalizeUnitName(currentFacility) && normalizeUnitName(kaderUnit) && normalizeUnitName(kaderUnit) !== normalizeUnitName(currentFacility)) {
        const error = new Error('Kader yang dipilih tidak berada pada unit Puskesmas tujuan pasien');
        error.status = 400;
        throw error;
      }

      if (actor?.role === 'puskesmas') {
        const actorUnit = getViewerUnitName(actor);
        if (normalizeUnitName(actorUnit) && normalizeUnitName(kaderUnit) && normalizeUnitName(actorUnit) !== normalizeUnitName(kaderUnit)) {
          const error = new Error('Petugas Puskesmas hanya dapat menugaskan kader dari unit yang sama');
          error.status = 403;
          throw error;
        }
      }

      assignedKaderUserId = Number(kaderUser.id);
      assignedKaderName = kaderUser.displayName || kaderUser.username;
      assignedKaderUsername = kaderUser.username;
    }

    await db.run(
      `UPDATE patients
       SET assigned_kader_user_id = ?, assigned_kader_at = ?, last_update = ?
       WHERE id = ?`,
      [
        assignedKaderUserId,
        assignedKaderUserId ? assignmentUpdatedAt : '',
        new Date().toISOString().split('T')[0],
        Number(patientId),
      ],
    );

    const syncLogSource = actor?.role === 'puskesmas'
      ? `Koordinator Puskesmas (${actor?.username || 'petugas'})`
      : `Koordinasi Kader (${actor?.username || actor?.role || 'operator'})`;

    if (previousAssignedKaderUserId && previousAssignedKaderUserId !== assignedKaderUserId) {
      await addSyncLog(db, {
        from: syncLogSource,
        to: previousAssignedKader?.displayName || previousAssignedKader?.username || 'Kader sebelumnya',
        targetUserId: previousAssignedKaderUserId,
        type: 'WORKFLOW',
        patientId: Number(patientId),
        patient: row.name,
        detail: assignedKaderUserId
          ? `Penugasan pasien dialihkan ke kader ${assignedKaderName}`
          : 'Penugasan kader dilepas dan menunggu penugasan ulang',
      });
    }

    if (assignedKaderUserId) {
      await addSyncLog(db, {
        from: syncLogSource,
        to: assignedKaderName,
        targetUserId: assignedKaderUserId,
        type: 'WORKFLOW',
        patientId: Number(patientId),
        patient: row.name,
        detail: previousAssignedKaderUserId && previousAssignedKaderUserId !== assignedKaderUserId
          ? `Pasien dialihkan ke daftar Anda sebagai kader ${assignedKaderName}`
          : `Pasien ditugaskan ke kader ${assignedKaderName}`,
      });
    } else if (!previousAssignedKaderUserId) {
      await addSyncLog(db, {
        from: syncLogSource,
        to: 'Antrian Kader',
        type: 'WORKFLOW',
        patientId: Number(patientId),
        patient: row.name,
        detail: 'Penugasan kader dilepas dan menunggu penugasan ulang',
      });
    }

    return hydratePatientWithAssignment(db, patientId, actor);
  });

  await publishWorkflowLiveFeed();
  return patient;
}

export async function backfillLegacyPatientAccessScope(payload, actor = null) {
  const nowIso = new Date().toISOString();
  const today = nowIso.split('T')[0];
  const requestedPatientIds = Array.from(new Set(
    Array.isArray(payload.patientIds)
      ? payload.patientIds.map((item) => Number(item)).filter((item) => Number.isInteger(item) && item > 0)
      : [],
  ));
  const fallbackFacility = String(payload.followUpFacility || '').trim();
  const shouldAssignKader = Number.isInteger(Number(payload.assignedKaderUserId)) && Number(payload.assignedKaderUserId) > 0;

  const result = await withTransaction(async (db) => {
    let kaderUser = null;

    if (shouldAssignKader) {
      kaderUser = await getKaderUserForAssignment(db, payload.assignedKaderUserId);
    }

    const whereParts = ["(COALESCE(patients.follow_up_facility, '') = '' OR patients.assigned_kader_user_id IS NULL)"];
    const params = [];

    if (requestedPatientIds.length > 0) {
      whereParts.push(`patients.id IN (${requestedPatientIds.map(() => '?').join(', ')})`);
      params.push(...requestedPatientIds);
    }

    const targetRows = await db.all(
      `SELECT patients.*
       FROM patients
       WHERE ${whereParts.join(' AND ')}
       ORDER BY patients.id ASC`,
      params,
    );

    const updatedPatients = [];
    const skippedPatients = [];

    for (const row of targetRows) {
      const currentFacility = String(row.follow_up_facility || '').trim();
      const currentAssignedKaderUserId = row.assigned_kader_user_id ?? null;
      const currentAssignedKaderAt = row.assigned_kader_at || '';
      const missingFacility = !currentFacility;
      const missingAssignment = !currentAssignedKaderUserId;

      let nextFacility = currentFacility;
      let nextAssignedKaderUserId = currentAssignedKaderUserId;
      let nextAssignedKaderAt = currentAssignedKaderAt;
      const skipReasons = [];

      if (missingFacility) {
        if (fallbackFacility) {
          nextFacility = fallbackFacility;
        } else {
          skipReasons.push('follow_up_facility kosong dan tidak ada nilai backfill');
        }
      }

      if (missingAssignment) {
        if (!shouldAssignKader) {
          skipReasons.push('assigned_kader_user_id kosong dan tidak ada kader backfill');
        } else {
          const kaderUnit = String(kaderUser?.profileSettings?.unitName || '').trim();
          const effectiveFacility = String(nextFacility || '').trim();

          if (normalizeUnitName(effectiveFacility) && normalizeUnitName(kaderUnit) && normalizeUnitName(effectiveFacility) !== normalizeUnitName(kaderUnit)) {
            skipReasons.push('unit kader backfill tidak sama dengan follow_up_facility pasien');
          } else {
            nextAssignedKaderUserId = Number(kaderUser.id);
            nextAssignedKaderAt = nowIso;
          }
        }
      }

      if (skipReasons.length > 0) {
        skippedPatients.push({
          id: row.id,
          name: row.name,
          reasons: skipReasons,
        });
        continue;
      }

      if (
        nextFacility === currentFacility
        && nextAssignedKaderUserId === currentAssignedKaderUserId
        && nextAssignedKaderAt === currentAssignedKaderAt
      ) {
        continue;
      }

      await db.run(
        `UPDATE patients
         SET follow_up_facility = ?, assigned_kader_user_id = ?, assigned_kader_at = ?, last_update = ?
         WHERE id = ?`,
        [nextFacility, nextAssignedKaderUserId, nextAssignedKaderAt, today, row.id],
      );

      updatedPatients.push(await hydratePatientWithAssignment(db, row.id, actor));
    }

    return {
      matchedCount: targetRows.length,
      updatedCount: updatedPatients.length,
      skippedCount: skippedPatients.length,
      updatedPatients,
      skippedPatients,
    };
  });

  if (result.updatedCount > 0) {
    await publishWorkflowLiveFeed();
  }

  return result;
}

export async function updatePatientMedicationTracker(patientId, payload, actor = null) {
  ensurePatientScopeAccess(actor, patientId);
  const medicationTrackerUpdatedAt = new Date().toISOString();
  const actorLabel = actor?.role === 'pasien'
    ? `Pasien (${actor?.username || 'mandiri'})`
    : `Monitoring Obat (${actor?.username || actor?.role || 'operator'})`;

  const result = await withTransaction(async (db) => {
    const row = await getPatientRowOrThrow(db, patientId, actor);
    const currentTracker = normalizeMedicationTracker(parseStoredObject(row.medication_tracker));

    currentTracker[payload.medicationKey] = {
      taken: Boolean(payload.taken),
      updatedAt: medicationTrackerUpdatedAt,
      dateKey: payload.dateKey,
      medicationLabel: payload.medicationLabel || '',
      medicationRoute: getCanonicalMedicationRoute(payload.medicationRoute || DEFAULT_MEDICATION_ROUTE),
    };

    const medicationCopy = getMedicationAdministrationCopy(payload.medicationRoute || DEFAULT_MEDICATION_ROUTE);

    await db.run(
      `UPDATE patients
       SET medication_tracker = ?, medication_tracker_updated_at = ?, last_update = ?
       WHERE id = ?`,
      [
        stringifyStoredObject(currentTracker),
        medicationTrackerUpdatedAt,
        new Date().toISOString().split('T')[0],
        Number(patientId),
      ],
    );

    const latestSyncLog = await addSyncLog(db, {
      from: actorLabel,
      to: 'Self Management Pasien',
      type: 'SYNC',
      patientId: Number(patientId),
      patient: row.name,
      detail: `${payload.medicationLabel || payload.medicationKey} ditandai ${payload.taken ? medicationCopy.positivePast : medicationCopy.negativePast} pada ${payload.dateKey}`,
      status: 'SENT',
    });

    const patient = await getPatientById(patientId, actor);
    return { patient, latestSyncLog };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

export async function addPatientTherapyChange(patientId, payload, actor = null) {
  ensurePatientScopeAccess(actor, patientId);
  const actorLabel = actor?.role === 'puskesmas'
    ? `Puskesmas (${actor?.username || 'petugas'})`
    : `Terapi (${actor?.username || actor?.role || 'operator'})`;
  const sourceUnit = getViewerUnitName(actor) || payload.sourceUnit || 'Puskesmas';
  const educationNotes = String(payload.educationNotes || '').trim();
  const clinicalNotes = String(payload.clinicalNotes || '').trim();

  const result = await withTransaction(async (db) => {
    const row = await getPatientRowOrThrow(db, patientId, actor);
    const currentWorkflowNote = String(row.workflow_note || '').trim();
    const now = new Date().toISOString();
    const lastUpdate = now.split('T')[0];
    const medications = Array.isArray(payload.medications) ? payload.medications : [];

    for (const medication of medications) {
      await db.run(
        `INSERT INTO medications (
          patient_id, name, dose, freq, time, duration, route, source_label, added_by_role, added_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(patientId),
          medication.name,
          medication.dose,
          medication.freq,
          medication.time,
          medication.duration,
          getCanonicalMedicationRoute(medication.route),
          sourceUnit,
          actor?.role || 'puskesmas',
          now,
        ],
      );

      await db.run(
        `INSERT INTO patient_therapy_changes (
          patient_id, source_unit, change_type, medication_name, dose, freq, time, duration, route,
          education_notes, clinical_notes, created_by_user_id, created_by_username, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(patientId),
          sourceUnit,
          'ADD_MEDICATION',
          medication.name,
          medication.dose,
          medication.freq,
          medication.time,
          medication.duration,
          getCanonicalMedicationRoute(medication.route),
          educationNotes,
          clinicalNotes,
          actor?.sub ? Number(actor.sub) : null,
          actor?.username || '',
          now,
        ],
      );
    }

    await db.run(
      `UPDATE patients
       SET follow_up_education_notes = ?, workflow_note = ?, workflow_updated_at = ?, last_update = ?
       WHERE id = ?`,
      [
        educationNotes,
        clinicalNotes || currentWorkflowNote || 'Terapi tambahan dari Puskesmas telah dicatat',
        now,
        lastUpdate,
        Number(patientId),
      ],
    );

    const medicationSummary = medications
      .map((medication) => `${medication.name} ${medication.dose}`.trim())
      .join(', ');

    const latestSyncLog = await addSyncLog(db, {
      from: actorLabel,
      to: 'Self Management Pasien',
      type: 'SYNC',
      patientId: Number(patientId),
      patient: row.name,
      detail: `Terapi Puskesmas ditambahkan: ${medicationSummary}${educationNotes ? ` | Edukasi: ${educationNotes}` : ''}`.slice(0, 240),
      status: 'SENT',
    });

    const patient = await getPatientById(patientId, actor);
    return { patient, latestSyncLog };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

async function getEditablePuskesmasMedicationRow(db, patientId, medicationId, actor = null) {
  const patientRow = await getPatientRowOrThrow(db, patientId, actor);
  const medicationRow = await db.get(
    `SELECT *
     FROM medications
     WHERE id = ? AND patient_id = ?
     LIMIT 1`,
    [Number(medicationId), Number(patientId)],
  );

  if (!medicationRow) {
    const error = new Error('Obat pasien tidak ditemukan');
    error.status = 404;
    throw error;
  }

  const isPuskesmasMedication = normalizeUnitName(medicationRow.source_label) !== 'rs discharge'
    || normalizeUnitName(medicationRow.added_by_role) === 'puskesmas';

  if (!isPuskesmasMedication) {
    const error = new Error('Hanya obat yang ditambahkan dari Puskesmas yang dapat diubah atau dihentikan di Modul 2');
    error.status = 400;
    throw error;
  }

  return { patientRow, medicationRow };
}

export async function updatePatientMedicationCatalogEntry(patientId, medicationId, payload, actor = null) {
  ensurePatientScopeAccess(actor, patientId);
  const actorLabel = actor?.role === 'puskesmas'
    ? `Puskesmas (${actor?.username || 'petugas'})`
    : `Terapi (${actor?.username || actor?.role || 'operator'})`;
  const educationNotes = String(payload.educationNotes || '').trim();
  const clinicalNotes = String(payload.clinicalNotes || '').trim();

  const result = await withTransaction(async (db) => {
    const { patientRow, medicationRow } = await getEditablePuskesmasMedicationRow(db, patientId, medicationId, actor);
    const now = new Date().toISOString();
    const lastUpdate = now.split('T')[0];

    await db.run(
      `UPDATE medications
       SET name = ?, dose = ?, freq = ?, time = ?, duration = ?, route = ?, updated_at = ?
       WHERE id = ?`,
      [
        payload.name,
        payload.dose,
        payload.freq,
        payload.time,
        payload.duration,
        getCanonicalMedicationRoute(payload.route),
        now,
        Number(medicationId),
      ],
    );

    await db.run(
      `INSERT INTO patient_therapy_changes (
        patient_id, source_unit, change_type, medication_name, dose, freq, time, duration, route,
        education_notes, clinical_notes, created_by_user_id, created_by_username, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(patientId),
        medicationRow.source_label || getViewerUnitName(actor) || 'Puskesmas',
        'UPDATE_MEDICATION',
        payload.name,
        payload.dose,
        payload.freq,
        payload.time,
        payload.duration,
        getCanonicalMedicationRoute(payload.route),
        educationNotes,
        clinicalNotes,
        actor?.sub ? Number(actor.sub) : null,
        actor?.username || '',
        now,
      ],
    );

    await db.run(
      `UPDATE patients
       SET follow_up_education_notes = ?, workflow_note = ?, workflow_updated_at = ?, last_update = ?
       WHERE id = ?`,
      [
        educationNotes,
        clinicalNotes || patientRow.workflow_note || 'Terapi Puskesmas diperbarui',
        now,
        lastUpdate,
        Number(patientId),
      ],
    );

    const latestSyncLog = await addSyncLog(db, {
      from: actorLabel,
      to: 'Self Management Pasien',
      type: 'SYNC',
      patientId: Number(patientId),
      patient: patientRow.name,
      detail: `Obat Puskesmas diperbarui: ${payload.name} ${payload.dose}`.slice(0, 240),
      status: 'SENT',
    });

    const patient = await getPatientById(patientId, actor);
    return { patient, latestSyncLog };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

export async function stopPatientMedicationCatalogEntry(patientId, medicationId, payload, actor = null) {
  ensurePatientScopeAccess(actor, patientId);
  const actorLabel = actor?.role === 'puskesmas'
    ? `Puskesmas (${actor?.username || 'petugas'})`
    : `Terapi (${actor?.username || actor?.role || 'operator'})`;
  const stopReason = String(payload.stopReason || '').trim();

  const result = await withTransaction(async (db) => {
    const { patientRow, medicationRow } = await getEditablePuskesmasMedicationRow(db, patientId, medicationId, actor);
    const now = new Date().toISOString();
    const lastUpdate = now.split('T')[0];

    await db.run(
      `UPDATE medications
       SET is_active = FALSE, stopped_at = ?, stopped_reason = ?, updated_at = ?
       WHERE id = ?`,
      [now, stopReason || 'Dihentikan oleh Puskesmas', now, Number(medicationId)],
    );

    await db.run(
      `INSERT INTO patient_therapy_changes (
        patient_id, source_unit, change_type, medication_name, dose, freq, time, duration, route,
        education_notes, clinical_notes, created_by_user_id, created_by_username, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(patientId),
        medicationRow.source_label || getViewerUnitName(actor) || 'Puskesmas',
        'STOP_MEDICATION',
        medicationRow.name,
        medicationRow.dose,
        medicationRow.freq,
        medicationRow.time,
        medicationRow.duration,
        getCanonicalMedicationRoute(medicationRow.route),
        '',
        stopReason,
        actor?.sub ? Number(actor.sub) : null,
        actor?.username || '',
        now,
      ],
    );

    await db.run(
      `UPDATE patients
       SET workflow_note = ?, workflow_updated_at = ?, last_update = ?
       WHERE id = ?`,
      [stopReason || `Obat ${medicationRow.name} dihentikan oleh Puskesmas`, now, lastUpdate, Number(patientId)],
    );

    const latestSyncLog = await addSyncLog(db, {
      from: actorLabel,
      to: 'Self Management Pasien',
      type: 'SYNC',
      patientId: Number(patientId),
      patient: patientRow.name,
      detail: `Obat Puskesmas dihentikan: ${medicationRow.name}${stopReason ? ` | ${stopReason}` : ''}`.slice(0, 240),
      status: 'SENT',
    });

    const patient = await getPatientById(patientId, actor);
    return { patient, latestSyncLog };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

export async function reactivatePatientMedicationCatalogEntry(patientId, medicationId, actor = null) {
  ensurePatientScopeAccess(actor, patientId);
  const actorLabel = actor?.role === 'puskesmas'
    ? `Puskesmas (${actor?.username || 'petugas'})`
    : `Terapi (${actor?.username || actor?.role || 'operator'})`;

  const result = await withTransaction(async (db) => {
    const { patientRow, medicationRow } = await getEditablePuskesmasMedicationRow(db, patientId, medicationId, actor);
    if (medicationRow.is_active ?? true) {
      const error = new Error('Obat ini sudah aktif');
      error.status = 400;
      throw error;
    }

    const now = new Date().toISOString();
    const lastUpdate = now.split('T')[0];
    const sourceUnit = medicationRow.source_label || getViewerUnitName(actor) || 'Puskesmas';
    const reactivationNote = medicationRow.stopped_reason
      ? `Obat ${medicationRow.name} diaktifkan kembali. Riwayat stop: ${medicationRow.stopped_reason}`
      : `Obat ${medicationRow.name} diaktifkan kembali oleh Puskesmas`;

    await db.run(
      `UPDATE medications
       SET is_active = TRUE, stopped_at = NULL, stopped_reason = NULL, updated_at = ?
       WHERE id = ?`,
      [now, Number(medicationId)],
    );

    await db.run(
      `INSERT INTO patient_therapy_changes (
        patient_id, source_unit, change_type, medication_name, dose, freq, time, duration, route,
        education_notes, clinical_notes, created_by_user_id, created_by_username, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(patientId),
        sourceUnit,
        'REACTIVATE_MEDICATION',
        medicationRow.name,
        medicationRow.dose,
        medicationRow.freq,
        medicationRow.time,
        medicationRow.duration,
        getCanonicalMedicationRoute(medicationRow.route),
        '',
        reactivationNote,
        actor?.sub ? Number(actor.sub) : null,
        actor?.username || '',
        now,
      ],
    );

    await db.run(
      `UPDATE patients
       SET workflow_note = ?, workflow_updated_at = ?, last_update = ?
       WHERE id = ?`,
      [reactivationNote, now, lastUpdate, Number(patientId)],
    );

    const latestSyncLog = await addSyncLog(db, {
      from: actorLabel,
      to: 'Self Management Pasien',
      type: 'SYNC',
      patientId: Number(patientId),
      patient: patientRow.name,
      detail: `Obat Puskesmas diaktifkan kembali: ${medicationRow.name} ${medicationRow.dose}`.slice(0, 240),
      status: 'SENT',
    });

    const patient = await getPatientById(patientId, actor);
    return { patient, latestSyncLog };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

export async function requestExpeditedControl(patientId, payload, actor = null) {
  ensurePatientScopeAccess(actor, patientId);
  const requesterRole = getExpeditedRequesterRoleLabel(actor);

  const result = await withTransaction(async (db) => {
    const row = await getPatientRowOrThrow(db, patientId, actor);
    const now = new Date().toISOString();
    const slaHours = Number(payload.slaHours || 24);
    const slaDueAt = addHoursToIso(now, slaHours);
    const requesterName = getExpeditedRequesterLabel(actor, row);
    const reason = String(payload.reason || '').trim();
    const preferredDate = String(payload.preferredDate || '').trim();
    const unitTarget = row.follow_up_facility || getViewerUnitName(actor) || 'Puskesmas';

    await db.run(
      `UPDATE patients
       SET expedited_control_status = ?,
           expedited_control_requested_at = ?,
           expedited_control_requested_by_role = ?,
           expedited_control_requested_by_name = ?,
           expedited_control_reason = ?,
           expedited_control_preferred_date = ?,
           expedited_control_sla_hours = ?,
           expedited_control_sla_due_at = ?,
           expedited_control_response_at = NULL,
           expedited_control_response_by_name = '',
           expedited_control_response_note = '',
           last_update = ?
       WHERE id = ?`,
      [
        'REQUESTED',
        now,
        requesterRole,
        requesterName,
        reason,
        preferredDate,
        slaHours,
        slaDueAt,
        now.split('T')[0],
        Number(patientId),
      ],
    );

    const latestSyncLog = await addSyncLog(db, {
      from: requesterRole === 'kader' ? `Kader (${requesterName})` : requesterRole === 'keluarga' ? `Keluarga (${requesterName})` : `Pasien (${requesterName})`,
      to: unitTarget,
      type: 'WORKFLOW',
      patientId: Number(patientId),
      patient: row.name,
      detail: `Permintaan kontrol dipercepat diajukan${preferredDate ? ` untuk ${preferredDate}` : ''}: ${reason}`.slice(0, 240),
      status: 'SENT',
    });

    return {
      patient: await getPatientById(patientId, actor),
      latestSyncLog,
    };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

export async function respondExpeditedControl(patientId, payload, actor = null) {
  ensurePatientScopeAccess(actor, patientId);

  const result = await withTransaction(async (db) => {
    const row = await getPatientRowOrThrow(db, patientId, actor);
    if (String(row.expedited_control_status || '').trim() !== 'REQUESTED') {
      const error = new Error('Tidak ada permintaan kontrol dipercepat aktif untuk diproses');
      error.status = 400;
      throw error;
    }

    const now = new Date().toISOString();
    const responseByName = String(actor?.displayName || actor?.username || 'Petugas Puskesmas').trim();
    const responseNote = String(payload.responseNote || '').trim();
    let nextStatus = 'ACCEPTED';
    let nextWorkflowNote = responseNote || 'Permintaan kontrol dipercepat diterima oleh Puskesmas';
    let nextAppointmentDate = row.appointment_date || '';
    let nextAppointmentTime = row.appointment_time || '';

    if (payload.action === 'RESCHEDULE') {
      nextStatus = 'RESCHEDULED';
      nextAppointmentDate = String(payload.appointmentDate || '').trim();
      nextAppointmentTime = String(payload.appointmentTime || '').trim();
      nextWorkflowNote = responseNote || `Kontrol dipercepat dan dijadwalkan ulang ke ${nextAppointmentDate} ${nextAppointmentTime}`.trim();
    }

    if (payload.action === 'REFER') {
      nextStatus = 'REFERRED';
      nextWorkflowNote = responseNote || 'Permintaan kontrol dipercepat diproses sebagai rujukan RS';
    }

    await db.run(
      `UPDATE patients
       SET expedited_control_status = ?,
           expedited_control_response_at = ?,
           expedited_control_response_by_name = ?,
           expedited_control_response_note = ?,
           workflow_status = ?,
           workflow_note = ?,
           workflow_updated_at = ?,
           appointment_date = ?,
           appointment_time = ?,
           last_update = ?
       WHERE id = ?`,
      [
        nextStatus,
        now,
        responseByName,
        responseNote,
        'followup_active',
        nextWorkflowNote,
        now,
        nextAppointmentDate,
        nextAppointmentTime,
        now.split('T')[0],
        Number(patientId),
      ],
    );

    if (payload.action === 'REFER') {
      const referralTarget = String(payload.referralTarget || '').trim() || 'IGD/RS';
      const referralDetail = responseNote || `Permintaan kontrol dipercepat untuk ${row.name} diproses menjadi rujukan ke ${referralTarget}`;
      const existingReferral = await db.get(
        `SELECT * FROM sync_logs
         WHERE type = 'REFERRAL' AND patient = ? AND to_actor = ? AND status IN ('PENDING_CONFIRMATION', 'SENT', 'ACCEPTED_BY_HOSPITAL')
         ORDER BY id DESC
         LIMIT 1`,
        [row.name, referralTarget],
      );

      if (existingReferral) {
        await db.run(
          'UPDATE sync_logs SET detail = ?, status = ? WHERE id = ?',
          [referralDetail, payload.referralStatus || existingReferral.status || 'PENDING_CONFIRMATION', existingReferral.id],
        );
      } else {
        await addSyncLog(db, {
          from: `Puskesmas (${responseByName})`,
          to: referralTarget,
          type: 'REFERRAL',
          patientId: Number(patientId),
          patient: row.name,
          detail: referralDetail,
          status: payload.referralStatus || 'PENDING_CONFIRMATION',
        });
      }
    }

    const latestSyncLog = await addSyncLog(db, {
      from: `Puskesmas (${responseByName})`,
      to: row.expedited_control_requested_by_name || row.follow_up_facility || 'Pasien',
      type: 'WORKFLOW',
      patientId: Number(patientId),
      patient: row.name,
      detail: payload.action === 'RESCHEDULE'
        ? `Permintaan kontrol dipercepat dijadwalkan ulang ke ${nextAppointmentDate} ${nextAppointmentTime}`.trim().slice(0, 240)
        : payload.action === 'REFER'
          ? `Permintaan kontrol dipercepat diproses menjadi rujukan RS${responseNote ? ` | ${responseNote}` : ''}`.slice(0, 240)
          : `Permintaan kontrol dipercepat diterima untuk tindak lanjut cepat${responseNote ? ` | ${responseNote}` : ''}`.slice(0, 240),
      status: 'SENT',
    });

    return {
      patient: await getPatientById(patientId, actor),
      latestSyncLog,
    };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

export async function updatePatientSelfCheckDraft(patientId, payload, actor = null) {
  ensurePatientScopeAccess(actor, patientId);
  const selfCheckDraftUpdatedAt = new Date().toISOString();
  const actorLabel = actor?.role === 'pasien'
    ? `Pasien (${actor?.username || 'mandiri'})`
    : `Draft Pasien (${actor?.username || actor?.role || 'operator'})`;

  const result = await withTransaction(async (db) => {
    const row = await getPatientRowOrThrow(db, patientId, actor);
    const draftPayload = payload?.selfCheckDraft && typeof payload.selfCheckDraft === 'object'
      ? {
          sys: String(payload.selfCheckDraft.sys || ''),
          dia: String(payload.selfCheckDraft.dia || ''),
          gds: String(payload.selfCheckDraft.gds || ''),
          adherence: payload.selfCheckDraft.adherence || 'Ya',
          notes: String(payload.selfCheckDraft.notes || ''),
          symptoms: Array.isArray(payload.selfCheckDraft.symptoms) ? payload.selfCheckDraft.symptoms.filter(Boolean) : [],
        }
      : null;

    await db.run(
      `UPDATE patients
       SET self_check_draft = ?, self_check_draft_updated_at = ?, last_update = ?
       WHERE id = ?`,
      [
        draftPayload ? stringifyStoredObject(draftPayload) : null,
        draftPayload ? selfCheckDraftUpdatedAt : '',
        new Date().toISOString().split('T')[0],
        Number(patientId),
      ],
    );

    const latestSyncLog = await addSyncLog(db, {
      from: actorLabel,
      to: 'Self Management Pasien',
      type: 'SYNC',
      patientId: Number(patientId),
      patient: row.name,
      detail: draftPayload ? 'Draft check-in mandiri diperbarui' : 'Draft check-in mandiri dibersihkan',
      status: 'SENT',
    });

    const patient = await getPatientById(patientId, actor);
    return { patient, latestSyncLog };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

export async function evaluatePatientData(patientId, payload, viewer = null) {
  ensurePatientScopeAccess(viewer, patientId);
  const result = await withTransaction(async (db) => {
    const existingRow = await getPatientRowOrThrow(db, patientId, viewer);
    const existingPatient = await hydratePatient(db, existingRow);
    const isClosedPatientSelfCheck = existingPatient.workflowStatus === 'closed' && viewer?.role === 'pasien';
    const source = payload.source || 'Sistem';
    const sourceUnit = String(payload.source || getViewerUnitName(viewer) || existingPatient.followUpFacility || 'Puskesmas').trim();
    const sys = normalizeNumber(payload.sys, existingPatient.sys);
    const dia = normalizeNumber(payload.dia, existingPatient.dia);
    // Nilai yang benar-benar diukur pada evaluasi ini. Riwayat dan CDSS hanya memakai nilai
    // terukur; nilai terakhir yang diketahui tetap disimpan pada data pasien.
    const gdsTerukur = nilaiTerukur(payload.gds);
    const gdpTerukur = nilaiTerukur(payload.gdp);
    const hba1cTerukur = nilaiTerukur(payload.hba1c);
    const kolesterolTerukur = nilaiTerukur(payload.cholesterol);
    const gds = gdsTerukur ?? existingPatient.gds;
    const gdp = gdpTerukur ?? existingPatient.gdp;
    const hba1c = hba1cTerukur ?? existingPatient.hba1c;
    const cholesterol = kolesterolTerukur ?? existingPatient.cholesterol;
    const weight = payload.weight ? normalizeNumber(payload.weight, existingPatient.weight) : existingPatient.weight;
    const recordedAt = new Date().toISOString();
    const lastUpdate = new Date().toISOString().split('T')[0];

    await db.run(
      'UPDATE patients SET sys = ?, dia = ?, gds = ?, gdp = ?, hba1c = ?, cholesterol = ?, weight = ?, last_update = ? WHERE id = ?',
      [sys, dia, gds, gdp, hba1c, cholesterol, weight, lastUpdate, Number(patientId)],
    );

    await db.run(
      'INSERT INTO vital_history (patient_id, date, sys, dia, gds, gdp, hba1c, cholesterol, source_unit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [Number(patientId), recordedAt, sys, dia, gdsTerukur, gdpTerukur, hba1cTerukur, kolesterolTerukur, sourceUnit],
    );

    const generatedAlerts = evaluateHealthData(
      existingPatient,
      {
        ...payload,
        sys,
        dia,
        gds: gdsTerukur ?? undefined,
        gdp: gdpTerukur ?? undefined,
        hba1c: hba1cTerukur ?? undefined,
        cholesterol: kolesterolTerukur ?? undefined,
        weight,
      },
      source,
    );
    const closedSelfCheckAutomation = isClosedPatientSelfCheck
      ? resolveClosedSelfCheckAutomation(generatedAlerts)
      : null;

    const selfCheckEntryCreatedAt = new Date().toISOString();
    const selfCheckEntryResult = await db.run(
      `INSERT INTO self_check_entries (
        patient_id, source, sys, dia, gds, gdp, hba1c, cholesterol, adherence, notes, education_notes, symptoms, alert_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(patientId),
        source,
        sys,
        dia,
        gdsTerukur,
        gdpTerukur,
        hba1cTerukur,
        kolesterolTerukur,
        payload.adherence || 'Ya',
        String(payload.notes || ''),
        String(payload.educationNotes || ''),
        stringifyStoredArray(payload.symptoms),
        generatedAlerts.length,
        selfCheckEntryCreatedAt,
      ],
    );

    await db.run(
      `UPDATE patients
       SET follow_up_education_notes = ?, last_update = ?
       WHERE id = ?`,
      [String(payload.educationNotes || ''), lastUpdate, Number(patientId)],
    );

    for (const alert of generatedAlerts) {
      await db.run(
        `INSERT INTO alerts (
          patient_id, patient_name, level, message, source, timestamp, status,
          action_type, recommended_action, escalation_target, recipients, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          Number(patientId),
          existingPatient.name,
          alert.level,
          alert.message,
          alert.source,
          alert.timestamp,
          alert.status,
          alert.actionType || 'FOLLOW_UP',
          alert.recommendedAction || '',
          alert.escalationTarget || '',
          stringifyStoredArray(alert.recipients),
          recordedAt,
        ],
      );

      await addAlertCommunicationLogs(db, source, Number(patientId), existingPatient.name, alert);
    }

    const evaluationSyncDetail = isClosedPatientSelfCheck
      ? buildClosedSelfCheckSyncDetail(source, payload, generatedAlerts)
      : buildEvaluationSyncDetail(source, payload, generatedAlerts);

    const latestSyncLog = generatedAlerts.length > 0
      ? await addSyncLog(db, {
        from: source,
        to: existingPatient.followUpFacility || 'Puskesmas (CDSS)',
        type: 'ALERT',
        patientId: Number(patientId),
        patient: existingPatient.name,
        detail: evaluationSyncDetail,
      })
      : await addSyncLog(db, {
        from: source,
        to: existingPatient.followUpFacility || 'Puskesmas',
        type: 'SYNC',
        patientId: Number(patientId),
        patient: existingPatient.name,
        detail: evaluationSyncDetail,
      });

    let workflowAutomationLog = null;

    if (isClosedPatientSelfCheck && closedSelfCheckAutomation && closedSelfCheckAutomation.action !== 'recorded_only') {
      const workflowUpdatedAt = new Date().toISOString();
      const mergedWorkflowNote = mergeWorkflowNote(existingPatient.workflowNote, closedSelfCheckAutomation.workflowNote);

      await db.run(
        `UPDATE patients
         SET workflow_status = ?, workflow_note = ?, workflow_updated_at = ?, last_update = ?
         WHERE id = ?`,
        [
          closedSelfCheckAutomation.workflowStatus,
          mergedWorkflowNote,
          workflowUpdatedAt,
          lastUpdate,
          Number(patientId),
        ],
      );

      workflowAutomationLog = await addSyncLog(db, {
        from: 'Sistem Monitoring Pasien',
        to: existingPatient.followUpFacility || 'Puskesmas',
        type: 'WORKFLOW',
        patientId: Number(patientId),
        patient: existingPatient.name,
        detail: closedSelfCheckAutomation.syncDetail,
      });
    }

    const updatedPatient = await getPatientById(patientId, viewer);
    return {
      patient: updatedPatient,
      alerts: generatedAlerts,
      latestSyncLog: workflowAutomationLog || latestSyncLog,
      monitoringContext: {
        isClosedSelfCheck: isClosedPatientSelfCheck,
        action: isClosedPatientSelfCheck && closedSelfCheckAutomation ? closedSelfCheckAutomation.action : 'standard',
        workflowStatus: updatedPatient.workflowStatus || existingPatient.workflowStatus || '',
      },
      selfCheckEntry: mapSelfCheckEntry({
        id: selfCheckEntryResult.lastID,
        patient_id: Number(patientId),
        source,
        sys,
        dia,
        gds,
        adherence: payload.adherence || 'Ya',
        notes: String(payload.notes || ''),
        education_notes: String(payload.educationNotes || ''),
        symptoms: stringifyStoredArray(payload.symptoms),
        alert_count: generatedAlerts.length,
        created_at: selfCheckEntryCreatedAt,
      }),
    };
  });

  await publishPatientLiveFeed(patientId);
  await publishWorkflowLiveFeed();
  return result;
}

export async function markPatientBackendAlertsRead(patientId, payload, viewer = null) {
  ensurePatientScopeAccess(viewer, patientId);
  const notificationState = await updatePatientNotificationState(viewer?.sub, patientId, payload);
  await publishPatientLiveFeed(patientId);
  return notificationState;
}