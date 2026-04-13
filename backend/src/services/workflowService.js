import { getDb } from '../db/client.js';
import { getAlerts } from './alertService.js';
import { getPatients } from './patientService.js';
import { getSyncLogs } from './syncLogService.js';
import { getWorkflowNotificationState, updateWorkflowNotificationState } from './workflowNotificationStateService.js';

function mapWorkflowStep(row) {
  return {
    id: row.id,
    actor: row.actor,
    label: row.label,
    description: row.description,
    color: row.color,
    iconKey: row.icon_key,
  };
}

function resolveNotificationTimestamp(candidates = []) {
  const ordered = candidates
    .filter(Boolean)
    .map((value) => ({ raw: value, parsed: Date.parse(value) }))
    .sort((left, right) => {
      if (Number.isNaN(left.parsed) || Number.isNaN(right.parsed)) {
        return String(right.raw).localeCompare(String(left.raw));
      }

      return right.parsed - left.parsed;
    });

  return ordered[0]?.raw || new Date().toISOString();
}

function buildWorkflowNotificationSignals({ alerts = [], syncLogs = [] }) {
  const openRedAlerts = alerts.filter((item) => item.status === 'OPEN' && item.level === 'MERAH');
  const pendingReferrals = syncLogs.filter((item) => item.type === 'REFERRAL' && item.status === 'PENDING_CONFIRMATION');
  const failedSyncs = syncLogs.filter((item) => item.status === 'FAILED');

  return [
    openRedAlerts.length > 0
      ? {
          id: 'workflow-red-alerts',
          signature: `workflow-red-alerts:${openRedAlerts.map((item) => item.id).join(',')}`,
          tone: 'danger',
          label: 'Alert kritis',
          message: `${openRedAlerts.length} alert merah aktif memerlukan koordinasi cepat antartim.`,
          actionLabel: 'Buka feed integrasi',
          targetSubmenu: 'feed',
          createdAt: resolveNotificationTimestamp(openRedAlerts.map((item) => item.timestamp)),
        }
      : null,
    pendingReferrals.length > 0
      ? {
          id: 'workflow-pending-referrals',
          signature: `workflow-pending-referrals:${pendingReferrals.map((item) => item.id).join(',')}`,
          tone: 'warning',
          label: 'Rujukan pending',
          message: `${pendingReferrals.length} rujukan belum dikonfirmasi oleh tujuan dan perlu dipantau.`,
          actionLabel: 'Buka alur rujukan',
          targetSubmenu: 'feed',
          createdAt: resolveNotificationTimestamp(pendingReferrals.map((item) => item.timestamp)),
        }
      : null,
    failedSyncs.length > 0
      ? {
          id: 'workflow-failed-syncs',
          signature: `workflow-failed-syncs:${failedSyncs.map((item) => item.id).join(',')}`,
          tone: 'danger',
          label: 'Sinkron gagal',
          message: `${failedSyncs.length} transaksi integrasi gagal dan perlu investigasi.`,
          actionLabel: 'Buka feed integrasi',
          targetSubmenu: 'feed',
          createdAt: resolveNotificationTimestamp(failedSyncs.map((item) => item.timestamp)),
        }
      : null,
  ].filter(Boolean);
}

async function buildWorkflowNotificationPayload(viewer, alerts, syncLogs) {
  if (!viewer?.sub) {
    return {
      workflowNotificationState: null,
      workflowNotifications: [],
    };
  }

  const workflowNotificationState = await getWorkflowNotificationState(viewer.sub);
  const readSignatureSet = new Set(workflowNotificationState.readSignatures || []);
  const workflowNotifications = buildWorkflowNotificationSignals({ alerts, syncLogs }).map((item) => ({
    ...item,
    read: readSignatureSet.has(item.signature),
  }));

  return {
    workflowNotificationState,
    workflowNotifications,
  };
}

export async function getWorkflowLiveFeed(viewer = null, options = {}) {
  const [patients, alerts, syncLogs] = await Promise.all([
    getPatients(viewer),
    getAlerts(undefined, viewer),
    getSyncLogs(viewer),
  ]);
  const workflowNotificationPayload = await buildWorkflowNotificationPayload(viewer, alerts, syncLogs);
  const afterAlertId = Number.isFinite(Number(options.afterAlertId)) ? Number(options.afterAlertId) : 0;
  const afterSyncLogId = Number.isFinite(Number(options.afterSyncLogId)) ? Number(options.afterSyncLogId) : 0;

  return {
    patients,
    alerts: alerts.filter((entry) => Number(entry.id) > afterAlertId),
    syncLogs: syncLogs.filter((entry) => Number(entry.id) > afterSyncLogId),
    workflowNotifications: workflowNotificationPayload.workflowNotifications,
    workflowNotificationState: workflowNotificationPayload.workflowNotificationState,
    latestCursor: {
      alertId: Math.max(0, ...alerts.map((entry) => Number(entry.id) || 0)),
      syncLogId: Math.max(0, ...syncLogs.map((entry) => Number(entry.id) || 0)),
    },
  };
}

export async function getWorkflowSteps() {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM workflow_steps ORDER BY id ASC');
  return rows.map(mapWorkflowStep);
}

export async function markWorkflowNotificationsRead(payload, viewer) {
  if (!viewer?.sub) {
    const error = new Error('Pengguna workflow tidak valid');
    error.status = 401;
    throw error;
  }

  return updateWorkflowNotificationState(viewer.sub, payload);
}

export async function getWorkflowSummary(viewer = null) {
  const [workflowSteps, patients, alerts, syncLogs] = await Promise.all([
    getWorkflowSteps(),
    getPatients(viewer),
    getAlerts(undefined, viewer),
    getSyncLogs(viewer),
  ]);
  const workflowNotificationPayload = await buildWorkflowNotificationPayload(viewer, alerts, syncLogs);

  return {
    workflowSteps,
    ...workflowNotificationPayload,
    stats: {
      totalPatients: patients.length,
      totalAlerts: alerts.length,
      openAlerts: alerts.filter((item) => item.status === 'OPEN').length,
      criticalAlerts: alerts.filter((item) => item.status === 'OPEN' && item.level === 'MERAH').length,
      totalSyncs: syncLogs.length,
    },
    patients: patients.map((patient) => {
      const patientAlerts = alerts.filter((item) => item.patientId === patient.id && item.status === 'OPEN');
      let currentStep = 4;

      if (patientAlerts.some((item) => item.level === 'MERAH')) {
        currentStep = 2;
      } else if (patientAlerts.some((item) => item.level === 'KUNING')) {
        currentStep = 3;
      }

      return {
        id: patient.id,
        name: patient.name,
        diagnosis: patient.diagnosis,
        currentStep,
        alerts: patientAlerts,
      };
    }),
  };
}