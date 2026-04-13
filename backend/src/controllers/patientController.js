import {
  addPatientTherapyChange,
  backfillLegacyPatientAccessScope,
  createDischarge,
  evaluatePatientData,
  getPatientLiveFeed,
  getPatients,
  markPatientBackendAlertsRead,
  reactivatePatientMedicationCatalogEntry,
  requestExpeditedControl,
  respondExpeditedControl,
  stopPatientMedicationCatalogEntry,
  updatePatientMedicationCatalogEntry,
  updatePatientKaderAssignment,
  updatePatientKaderVisitStatus,
  updatePatientMedicationTracker,
  updatePatientSelfCheckDraft,
  updatePatientWorkflowStatus,
} from '../services/patientService.js';
import { subscribePatientLiveFeed } from '../services/patientLiveFeedStreamService.js';
import { addAuditLog } from '../services/auditLogService.js';

export async function getPatientsController(req, res, next) {
  try {
    res.json(await getPatients(req.user));
  } catch (error) {
    next(error);
  }
}

export async function getPatientLiveFeedController(req, res, next) {
  try {
    res.json(await getPatientLiveFeed(req.params.id, req.user, {
      afterAlertId: req.query.afterAlertId,
      afterSyncLogId: req.query.afterSyncLogId,
      afterCheckInEntryId: req.query.afterCheckInEntryId,
      limit: req.query.limit,
    }));
  } catch (error) {
    next(error);
  }
}

export async function streamPatientLiveFeedController(req, res, next) {
  const patientId = req.params.id;
  const viewer = req.user;
  const cursorState = {
    afterAlertId: req.query.afterAlertId,
    afterSyncLogId: req.query.afterSyncLogId,
    afterCheckInEntryId: req.query.afterCheckInEntryId,
    limit: req.query.limit,
  };
  let lastReadBackendAlertId = 0;

  const sendEvent = (eventName, payload) => {
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const pushDelta = async () => {
      const payload = await getPatientLiveFeed(patientId, viewer, cursorState);
      const nextReadId = Number(payload.notificationState?.lastReadBackendAlertId || 0);
      const hasDelta = payload.alerts.length > 0
        || payload.syncLogs.length > 0
        || payload.selfCheckEntries.length > 0
        || nextReadId !== lastReadBackendAlertId;

      if (!hasDelta) {
        return;
      }

      sendEvent('patient-live-feed', payload);
      cursorState.afterAlertId = payload.latestCursor.alertId;
      cursorState.afterSyncLogId = payload.latestCursor.syncLogId;
      cursorState.afterCheckInEntryId = payload.latestCursor.selfCheckEntryId;
      lastReadBackendAlertId = nextReadId;
    };

    const initialPayload = await getPatientLiveFeed(patientId, viewer, cursorState);
    lastReadBackendAlertId = Number(initialPayload.notificationState?.lastReadBackendAlertId || 0);
    sendEvent('patient-live-feed', initialPayload);
    cursorState.afterAlertId = initialPayload.latestCursor.alertId;
    cursorState.afterSyncLogId = initialPayload.latestCursor.syncLogId;
    cursorState.afterCheckInEntryId = initialPayload.latestCursor.selfCheckEntryId;

    const unsubscribe = subscribePatientLiveFeed(patientId, pushDelta);
    const keepAliveId = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAliveId);
      unsubscribe();
      res.end();
    });
  } catch (error) {
    next(error);
  }
}

export async function markPatientBackendAlertsReadController(req, res, next) {
  try {
    const notificationState = await markPatientBackendAlertsRead(req.params.id, req.body, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.backend_alerts_read',
      entityType: 'patient',
      entityId: String(req.params.id),
      detail: `Alert backend pasien ditandai terbaca sampai ID ${notificationState.lastReadBackendAlertId}`,
    });
    res.json(notificationState);
  } catch (error) {
    next(error);
  }
}

export async function createDischargeController(req, res, next) {
  try {
    const patient = await createDischarge(req.body, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.discharge_create',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: patient.accessAccount
        ? `Discharge pasien ${patient.name} dibuat dan akun ${patient.accessAccount.mode} otomatis diprovisikan (${patient.accessAccount.username})`
        : `Discharge pasien ${patient.name} dibuat tanpa akun akses otomatis`,
    });
    res.status(201).json(patient);
  } catch (error) {
    next(error);
  }
}

export async function evaluatePatientController(req, res, next) {
  try {
    res.json(await evaluatePatientData(req.params.id, req.body, req.user));
  } catch (error) {
    next(error);
  }
}

export async function updatePatientWorkflowStatusController(req, res, next) {
  try {
    const patient = await updatePatientWorkflowStatus(req.params.id, req.body, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.workflow_status_update',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Workflow pasien ${patient.name} diubah menjadi ${patient.workflowStatus}`,
    });
    res.json(patient);
  } catch (error) {
    next(error);
  }
}

export async function updatePatientKaderVisitStatusController(req, res, next) {
  try {
    const patient = await updatePatientKaderVisitStatus(req.params.id, req.body, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.kader_visit_status_update',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Status kunjungan kader pasien ${patient.name} diubah menjadi ${patient.kaderVisitStatus}`,
    });
    res.json(patient);
  } catch (error) {
    next(error);
  }
}

export async function updatePatientKaderAssignmentController(req, res, next) {
  try {
    const patient = await updatePatientKaderAssignment(req.params.id, req.body, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.kader_assignment_update',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: patient.assignedKaderUsername
        ? `Kader pasien ${patient.name} diubah menjadi ${patient.assignedKaderName || patient.assignedKaderUsername}`
        : `Assignment kader pasien ${patient.name} dilepas`,
    });
    res.json(patient);
  } catch (error) {
    next(error);
  }
}

export async function backfillLegacyPatientAccessScopeController(req, res, next) {
  try {
    const result = await backfillLegacyPatientAccessScope(req.body, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.access_scope_backfill',
      entityType: 'patient',
      entityId: result.updatedPatients.map((patient) => String(patient.id)).join(',') || '-',
      detail: `Backfill akses pasien dijalankan. ${result.updatedCount} diperbarui, ${result.skippedCount} dilewati dari ${result.matchedCount} target.`,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function updatePatientMedicationTrackerController(req, res, next) {
  try {
    const result = await updatePatientMedicationTracker(req.params.id, req.body, req.user);
    const patient = result.patient;
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.medication_tracker_update',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Tracker pemberian obat pasien ${patient.name} diperbarui untuk ${req.body.medicationLabel || req.body.medicationKey} (${req.body.dateKey})`,
    });
    res.json({
      ...patient,
      latestSyncLog: result.latestSyncLog,
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePatientSelfCheckDraftController(req, res, next) {
  try {
    const result = await updatePatientSelfCheckDraft(req.params.id, req.body, req.user);
    const patient = result.patient;
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.self_check_draft_update',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Draft check-in mandiri pasien ${patient.name} diperbarui`,
    });
    res.json({
      ...patient,
      latestSyncLog: result.latestSyncLog,
    });
  } catch (error) {
    next(error);
  }
}

export async function addPatientTherapyChangeController(req, res, next) {
  try {
    const result = await addPatientTherapyChange(req.params.id, req.body, req.user);
    const patient = result.patient;
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.therapy_change_add',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Perubahan terapi Puskesmas untuk pasien ${patient.name} ditambahkan (${req.body.medications.length} obat).`,
    });
    res.json({
      ...patient,
      latestSyncLog: result.latestSyncLog,
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePatientMedicationCatalogController(req, res, next) {
  try {
    const result = await updatePatientMedicationCatalogEntry(req.params.id, req.params.medicationId, req.body, req.user);
    const patient = result.patient;
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.medication_catalog_update',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Obat Puskesmas pasien ${patient.name} diperbarui (${req.body.name} ${req.body.dose}).`,
    });
    res.json({
      ...patient,
      latestSyncLog: result.latestSyncLog,
    });
  } catch (error) {
    next(error);
  }
}

export async function stopPatientMedicationCatalogController(req, res, next) {
  try {
    const result = await stopPatientMedicationCatalogEntry(req.params.id, req.params.medicationId, req.body, req.user);
    const patient = result.patient;
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.medication_catalog_stop',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Obat Puskesmas pasien ${patient.name} dihentikan (${req.params.medicationId}).`,
    });
    res.json({
      ...patient,
      latestSyncLog: result.latestSyncLog,
    });
  } catch (error) {
    next(error);
  }
}

export async function reactivatePatientMedicationCatalogController(req, res, next) {
  try {
    const result = await reactivatePatientMedicationCatalogEntry(req.params.id, req.params.medicationId, req.user);
    const patient = result.patient;
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.medication_catalog_reactivate',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Obat Puskesmas pasien ${patient.name} diaktifkan kembali (${req.params.medicationId}).`,
    });
    res.json({
      ...patient,
      latestSyncLog: result.latestSyncLog,
    });
  } catch (error) {
    next(error);
  }
}

export async function requestExpeditedControlController(req, res, next) {
  try {
    const result = await requestExpeditedControl(req.params.id, req.body, req.user);
    const patient = result.patient;
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.expedited_control_request',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Permintaan kontrol dipercepat diajukan untuk pasien ${patient.name}.`,
    });
    res.json({
      ...patient,
      latestSyncLog: result.latestSyncLog,
    });
  } catch (error) {
    next(error);
  }
}

export async function respondExpeditedControlController(req, res, next) {
  try {
    const result = await respondExpeditedControl(req.params.id, req.body, req.user);
    const patient = result.patient;
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'patient.expedited_control_response',
      entityType: 'patient',
      entityId: String(patient.id),
      detail: `Permintaan kontrol dipercepat pasien ${patient.name} diproses dengan aksi ${req.body.action}.`,
    });
    res.json({
      ...patient,
      latestSyncLog: result.latestSyncLog,
    });
  } catch (error) {
    next(error);
  }
}