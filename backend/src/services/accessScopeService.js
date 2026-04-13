function normalizeScopeValue(value) {
  return String(value || '').trim().toLowerCase();
}

export function getViewerUnitName(viewer = null) {
  const profileSettings = viewer?.profileSettings && typeof viewer.profileSettings === 'object'
    ? viewer.profileSettings
    : {};

  return String(
    profileSettings.unitName
      || profileSettings.defaultFollowUpFacility
      || profileSettings.assignedFacility
      || '',
  ).trim();
}

function getPatientScopeFields(patient = {}) {
  return {
    id: Number(patient.id || patient.patientId || patient.patient_id || 0),
    sourceHospital: String(patient.sourceHospital || patient.source_hospital || '').trim(),
    followUpFacility: String(patient.followUpFacility || patient.follow_up_facility || '').trim(),
    assignedKaderUserId: Number(patient.assignedKaderUserId || patient.assigned_kader_user_id || 0),
  };
}

export function canViewerAccessPatient(viewer = null, patient = {}) {
  if (!viewer?.role) {
    return true;
  }

  if (['superadmin', 'admin'].includes(viewer.role)) {
    return true;
  }

  const scopedPatient = getPatientScopeFields(patient);

  if (viewer.role === 'pasien') {
    return Number(viewer.patientId || 0) === scopedPatient.id;
  }

  const viewerUnit = normalizeScopeValue(getViewerUnitName(viewer));
  if (!viewerUnit) {
    return false;
  }

  if (viewer.role === 'rs') {
    return normalizeScopeValue(scopedPatient.sourceHospital) === viewerUnit;
  }

  if (viewer.role === 'puskesmas') {
    return normalizeScopeValue(scopedPatient.followUpFacility) === viewerUnit;
  }

  if (viewer.role === 'kader') {
    return Number(viewer.id || viewer.sub || 0) > 0
      && Number(viewer.id || viewer.sub || 0) === scopedPatient.assignedKaderUserId;
  }

  return false;
}

export function buildPatientScopeClause(viewer = null, tableAlias = 'patients') {
  if (!viewer?.role || ['superadmin', 'admin'].includes(viewer.role)) {
    return { clause: '', params: [] };
  }

  if (viewer.role === 'pasien') {
    return {
      clause: `${tableAlias}.id = ?`,
      params: [Number(viewer.patientId || 0)],
    };
  }

  const viewerUnit = normalizeScopeValue(getViewerUnitName(viewer));
  if (!viewerUnit) {
    return { clause: '1 = 0', params: [] };
  }

  if (viewer.role === 'rs') {
    return {
      clause: `LOWER(COALESCE(${tableAlias}.source_hospital, '')) = ?`,
      params: [viewerUnit],
    };
  }

  if (viewer.role === 'puskesmas') {
    return {
      clause: `LOWER(COALESCE(${tableAlias}.follow_up_facility, '')) = ?`,
      params: [viewerUnit],
    };
  }

  if (viewer.role === 'kader') {
    return {
      clause: `${tableAlias}.assigned_kader_user_id = ?`,
      params: [Number(viewer.id || viewer.sub || 0)],
    };
  }

  return { clause: '1 = 0', params: [] };
}