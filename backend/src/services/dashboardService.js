import { getAlerts } from './alertService.js';
import { getPatientNotificationState } from './patientNotificationStateService.js';
import { getPatientSelfCheckEntries, getPatients } from './patientService.js';
import { getSyncLogs } from './syncLogService.js';
import { getAssignableKaderUsers } from './userService.js';
import { getWorkflowSteps, getWorkflowSummary } from './workflowService.js';

export async function getDashboardData(viewer = null) {
  const patients = await getPatients(viewer);
  const [alerts, syncLogs, workflowSteps, selfCheckEntries, patientNotificationState, workflowSummary, assignableKaders] = await Promise.all([
    getAlerts(undefined, viewer),
    getSyncLogs(viewer, patients),
    getWorkflowSteps(),
    viewer?.role === 'pasien' && viewer?.patientId
      ? getPatientSelfCheckEntries(viewer.patientId, viewer, { limit: 20 })
      : Promise.resolve([]),
    viewer?.role === 'pasien' && viewer?.patientId
      ? getPatientNotificationState(viewer.sub, viewer.patientId)
      : Promise.resolve(null),
    ['superadmin', 'admin'].includes(viewer?.role)
      ? getWorkflowSummary(viewer)
      : Promise.resolve({ workflowNotifications: [], workflowNotificationState: null }),
    ['superadmin', 'admin', 'puskesmas'].includes(viewer?.role)
      ? getAssignableKaderUsers(viewer)
      : Promise.resolve([]),
  ]);

  return {
    patients,
    alerts,
    syncLogs,
    assignableKaders,
    selfCheckEntries,
    patientNotificationState,
    workflowSteps,
    workflowNotifications: workflowSummary.workflowNotifications || [],
    workflowNotificationState: workflowSummary.workflowNotificationState || null,
  };
}