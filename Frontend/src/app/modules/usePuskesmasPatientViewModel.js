import { useCallback, useMemo } from 'react';

import { matchesDateRange } from './puskesmasViewHelpers';
import { isActiveReferralStatus } from './usePuskesmasReferralData';

export default function usePuskesmasPatientViewModel({
  patients,
  activeAlerts,
  syncLog,
  searchTerm,
  riskFilter,
  focusFilter,
  laceFilter,
  sortMode,
  puskesmasReportRiskFilter,
  puskesmasReportStatusFilter,
  puskesmasReportPostClosedActivityFilter,
  puskesmasReportFacilityFilter,
  puskesmasReportTherapyFilter,
  puskesmasReportStartDate,
  puskesmasReportEndDate,
  coordinationStatusFilter,
  coordinationStartDate,
  coordinationEndDate,
  profileSettings,
  puskesmasWorkflowStatusOptions,
  getAppointmentDelta,
  getPatientLaceComponent,
}) {
  const getPostClosedActivityMeta = useCallback((patient) => {
    const patientLogs = syncLog
      .filter((entry) => entry.patientId === patient.id || entry.patient === patient.name)
      .sort((left, right) => Number(right.id || 0) - Number(left.id || 0));

    const reopenLog = patientLogs.find((entry) => /workflow otomatis dibuka kembali|dibuka kembali karena self-check pasien pasca-penutupan/i.test(entry.detail || ''));
    if (reopenLog) {
      return {
        value: 'REOPENED',
        label: 'Reopen Otomatis',
        tone: 'bg-rose-100 text-rose-700 border border-rose-200',
        helper: 'Self-check pasca-closed memicu pembukaan ulang tindak lanjut.',
      };
    }

    const manualReviewLog = patientLogs.find((entry) => /review manual diperlukan|review manual puskesmas/i.test(entry.detail || ''));
    if (manualReviewLog) {
      return {
        value: 'MANUAL_REVIEW',
        label: 'Review Manual',
        tone: 'bg-amber-100 text-amber-700 border border-amber-200',
        helper: 'Self-check pasca-closed perlu ditinjau manual oleh Puskesmas.',
      };
    }

    const recordedOnlyLog = patientLogs.find((entry) => /monitoring mandiri pasca-penutupan/i.test(entry.detail || ''));
    if (recordedOnlyLog && patient.workflowStatus === 'closed') {
      return {
        value: 'RECORDED_ONLY',
        label: 'Aktivitas Baru',
        tone: 'bg-violet-100 text-violet-700 border border-violet-200',
        helper: 'Ada self-check baru setelah kasus ditutup, tetapi workflow tetap closed.',
      };
    }

    return {
      value: 'NONE',
      label: '',
      tone: '',
      helper: '',
    };
  }, [syncLog]);

  const getPatientOpenAlerts = useCallback((patientId) => activeAlerts.filter((alert) => alert.patientId === patientId), [activeAlerts]);

  const hasCriticalVitals = useCallback((patient) => patient.sys >= 160 || patient.dia >= 100 || patient.gds >= 200 || patient.gds < 70, []);

  const hasMissingHandoff = useCallback((patient) => !patient.followUpFacility || !patient.caregiverName || !patient.carePlan, []);

  const getExpeditedControlSlaMeta = useCallback((patient) => {
    if (patient.expeditedControlRequest?.status !== 'REQUESTED') {
      return null;
    }

    const dueAt = patient.expeditedControlRequest?.slaDueAt;
    if (!dueAt) {
      return {
        label: 'Batas respons belum dihitung',
        tone: 'bg-slate-100 text-slate-700 border border-slate-200',
        priority: 1,
      };
    }

    const diffHours = Math.round((new Date(dueAt).getTime() - Date.now()) / (1000 * 60 * 60));
    if (diffHours < 0) {
      return {
        label: `Batas respons terlewat ${Math.abs(diffHours)} jam`,
        tone: 'bg-rose-100 text-rose-700 border border-rose-200',
        priority: 3,
      };
    }

    if (diffHours <= 4) {
      return {
        label: `Batas respons ${diffHours} jam lagi`,
        tone: 'bg-amber-100 text-amber-700 border border-amber-200',
        priority: 2,
      };
    }

    return {
      label: `Batas respons ${diffHours} jam lagi`,
      tone: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
      priority: 1,
    };
  }, []);

  const getPuskesmasMedicationCount = useCallback((patient) => (patient.medications || []).filter((medication) => String(medication.sourceLabel || '').trim().toLowerCase() !== 'rs discharge').length, []);

  const getPuskesmasTherapyChangeCount = useCallback((patient) => Array.isArray(patient.therapyChanges) ? patient.therapyChanges.length : 0, []);

  const getPatientSyncHistory = useCallback((patient) => syncLog.filter((entry) => entry.patient === patient.name), [syncLog]);

  const getLatestReferralForPatient = useCallback((patient) => getPatientSyncHistory(patient).find((entry) => entry.type === 'REFERRAL') || null, [getPatientSyncHistory]);

  const getPatientFollowUpStatus = useCallback((patient) => {
    const patientOpenAlerts = getPatientOpenAlerts(patient.id);
    const patientSyncHistory = getPatientSyncHistory(patient);
    const latestPuskesmasEntry = patientSyncHistory.find((entry) => /Puskesmas|Telemonitoring|Review Obat|Koordinasi Keluarga|Kunjungan rumah/i.test(entry.source || entry.from || ''));
    const appointmentDelta = getAppointmentDelta(patient);

    if (patientOpenAlerts.some((alert) => alert.level === 'MERAH')) {
      return { label: 'Alert merah aktif', tone: 'bg-red-100 text-red-700' };
    }

    if (appointmentDelta !== null && appointmentDelta < 0) {
      return { label: 'Kontrol terlewat', tone: 'bg-orange-100 text-orange-700' };
    }

    if (latestPuskesmasEntry) {
      return { label: 'Sudah ditindaklanjuti', tone: 'bg-emerald-100 text-emerald-700' };
    }

    if (hasMissingHandoff(patient)) {
      return { label: 'Butuh validasi serah terima', tone: 'bg-amber-100 text-amber-700' };
    }

    return { label: 'Belum ada tindak lanjut', tone: 'bg-slate-100 text-slate-700' };
  }, [getAppointmentDelta, getPatientOpenAlerts, getPatientSyncHistory, hasMissingHandoff]);

  const getPriorityScore = useCallback((patient) => {
    let score = 0;

    if (patient.risk === 'TINGGI') score += 5;
    if (patient.risk === 'SEDANG') score += 2;
    if (hasCriticalVitals(patient)) score += 4;

    const patientOpenAlerts = getPatientOpenAlerts(patient.id);
    score += patientOpenAlerts.filter((alert) => alert.level === 'MERAH').length * 5;
    score += patientOpenAlerts.filter((alert) => alert.level === 'KUNING').length * 2;

    const appointmentDelta = getAppointmentDelta(patient);
    if (appointmentDelta !== null && appointmentDelta <= 3) score += 2;
    if (appointmentDelta !== null && appointmentDelta < 0) score += 3;
    if (hasMissingHandoff(patient)) score += 2;
    if (getPatientLaceComponent(patient, 'comorbidity') >= 3) score += 2;
    if (getPatientLaceComponent(patient, 'emergencyVisits') >= 2) score += 2;
    if (getPatientLaceComponent(patient, 'acuteAdmission') >= 3) score += 1;
    if (getPatientLaceComponent(patient, 'los') >= 5) score += 1;

    return score;
  }, [getAppointmentDelta, getPatientLaceComponent, getPatientOpenAlerts, hasCriticalVitals, hasMissingHandoff]);

  const nextAppointments = useMemo(() => [...patients]
    .filter((patient) => patient.appointmentDate)
    .sort((left, right) => new Date(left.appointmentDate) - new Date(right.appointmentDate))
    .slice(0, 4), [patients]);

  const patientsNeedingAttention = useMemo(() => patients
    .filter((patient) => patient.risk === 'TINGGI' || hasCriticalVitals(patient))
    .sort((left, right) => getPriorityScore(right) - getPriorityScore(left))
    .slice(0, 5), [getPriorityScore, hasCriticalVitals, patients]);

  const urgentPatients = useMemo(() => patients.filter((patient) => getPatientOpenAlerts(patient.id).some((alert) => alert.level === 'MERAH') || hasCriticalVitals(patient)), [getPatientOpenAlerts, hasCriticalVitals, patients]);

  const dueSoonPatients = useMemo(() => patients.filter((patient) => {
    const appointmentDelta = getAppointmentDelta(patient);
    return appointmentDelta !== null && appointmentDelta >= 0 && appointmentDelta <= 3;
  }), [getAppointmentDelta, patients]);

  const expeditedControlQueue = useMemo(() => patients
    .filter((patient) => patient.expeditedControlRequest?.status === 'REQUESTED')
    .sort((left, right) => {
      const leftDate = new Date(left.expeditedControlRequest?.slaDueAt || left.expeditedControlRequest?.requestedAt || 0).getTime();
      const rightDate = new Date(right.expeditedControlRequest?.slaDueAt || right.expeditedControlRequest?.requestedAt || 0).getTime();
      return leftDate - rightDate;
    }), [patients]);

  const expeditedControlDueSoonPatients = useMemo(() => expeditedControlQueue.filter((patient) => {
    const dueAt = patient.expeditedControlRequest?.slaDueAt;
    if (!dueAt) {
      return false;
    }

    const diffHours = Math.round((new Date(dueAt).getTime() - Date.now()) / (1000 * 60 * 60));
    return diffHours >= 0 && diffHours <= 4;
  }), [expeditedControlQueue]);

  const expeditedControlOverduePatients = useMemo(() => expeditedControlQueue.filter((patient) => {
    const dueAt = patient.expeditedControlRequest?.slaDueAt;
    if (!dueAt) {
      return false;
    }

    return new Date(dueAt).getTime() < Date.now();
  }), [expeditedControlQueue]);

  const overduePatients = useMemo(() => patients.filter((patient) => {
    const appointmentDelta = getAppointmentDelta(patient);
    return appointmentDelta !== null && appointmentDelta < 0;
  }), [getAppointmentDelta, patients]);

  const missingHandoffPatients = useMemo(() => patients.filter((patient) => hasMissingHandoff(patient)), [hasMissingHandoff, patients]);

  const filteredPatients = useMemo(() => [...patients]
    .filter((patient) => {
      const query = searchTerm.trim().toLowerCase();
      if (query && !`${patient.name} ${patient.nik} ${patient.diagnosis} ${patient.phone}`.toLowerCase().includes(query)) {
        return false;
      }

      if (riskFilter !== 'ALL' && patient.risk !== riskFilter) {
        return false;
      }

      if (laceFilter === 'ACUTE' && getPatientLaceComponent(patient, 'acuteAdmission') < 3) {
        return false;
      }

      if (laceFilter === 'COMPLEX' && getPatientLaceComponent(patient, 'comorbidity') < 3) {
        return false;
      }

      if (laceFilter === 'FREQUENT_ED' && getPatientLaceComponent(patient, 'emergencyVisits') < 2) {
        return false;
      }

      if (laceFilter === 'LONG_STAY' && getPatientLaceComponent(patient, 'los') < 5) {
        return false;
      }

      if (focusFilter === 'URGENT' && !(getPatientOpenAlerts(patient.id).some((alert) => alert.level === 'MERAH') || hasCriticalVitals(patient))) {
        return false;
      }

      if (focusFilter === 'DUE_SOON') {
        const appointmentDelta = getAppointmentDelta(patient);
        if (!(appointmentDelta !== null && appointmentDelta >= 0 && appointmentDelta <= 3)) {
          return false;
        }
      }

      if (focusFilter === 'OVERDUE') {
        const appointmentDelta = getAppointmentDelta(patient);
        if (!(appointmentDelta !== null && appointmentDelta < 0)) {
          return false;
        }
      }

      if (focusFilter === 'HANDOFF' && !hasMissingHandoff(patient)) {
        return false;
      }

      if (focusFilter === 'PUSKESMAS_MED' && getPuskesmasMedicationCount(patient) === 0) {
        return false;
      }

      if (focusFilter === 'EXPEDITED_CONTROL' && patient.expeditedControlRequest?.status !== 'REQUESTED') {
        return false;
      }

      if (focusFilter === 'REFERRAL_ACTIVE') {
        const latestReferral = getLatestReferralForPatient(patient);
        if (!latestReferral || !isActiveReferralStatus(latestReferral.status)) {
          return false;
        }
      }

      return true;
    })
    .sort((left, right) => {
      const leftExpeditedPriority = getExpeditedControlSlaMeta(left)?.priority || 0;
      const rightExpeditedPriority = getExpeditedControlSlaMeta(right)?.priority || 0;
      if (leftExpeditedPriority !== rightExpeditedPriority) {
        return rightExpeditedPriority - leftExpeditedPriority;
      }

      if (sortMode === 'name') {
        return left.name.localeCompare(right.name);
      }

      if (sortMode === 'appointment') {
        const leftDelta = getAppointmentDelta(left);
        const rightDelta = getAppointmentDelta(right);
        return (leftDelta ?? 9999) - (rightDelta ?? 9999);
      }

      if (sortMode === 'lace') {
        return (right.laceScore || 0) - (left.laceScore || 0);
      }

      return getPriorityScore(right) - getPriorityScore(left);
    }), [focusFilter, getAppointmentDelta, getExpeditedControlSlaMeta, getLatestReferralForPatient, getPatientLaceComponent, getPatientOpenAlerts, getPriorityScore, getPuskesmasMedicationCount, hasCriticalVitals, hasMissingHandoff, laceFilter, patients, riskFilter, searchTerm, sortMode]);

  const puskesmasFacilityOptions = useMemo(() => Array.from(new Set(
    patients
      .map((patient) => patient.followUpFacility)
      .filter(Boolean),
  )).sort((left, right) => left.localeCompare(right)), [patients]);

  const careCoordinationQueue = useMemo(() => [...patients]
    .map((patient) => {
      const patientOpenAlerts = getPatientOpenAlerts(patient.id);
      const appointmentDelta = getAppointmentDelta(patient);
      const reasons = [];

      if (patientOpenAlerts.some((alert) => alert.level === 'MERAH')) reasons.push('Alert merah aktif');
      if (hasCriticalVitals(patient)) reasons.push('Vital melewati ambang aman');
      if (appointmentDelta !== null && appointmentDelta < 0) reasons.push('Kontrol terlewat');
      if (appointmentDelta !== null && appointmentDelta >= 0 && appointmentDelta <= 3) reasons.push('Kontrol segera');
      if (hasMissingHandoff(patient)) reasons.push('Data serah terima belum lengkap');
      if (getPatientLaceComponent(patient, 'comorbidity') >= 3) reasons.push('Komorbiditas kompleks pada LACE');
      if (getPatientLaceComponent(patient, 'emergencyVisits') >= 2) reasons.push('Riwayat kunjungan IGD berulang');
      if (getPatientLaceComponent(patient, 'los') >= 5) reasons.push('Lama rawat panjang');

      return {
        patient,
        reasons,
        priorityScore: getPriorityScore(patient),
        appointmentDelta,
        openAlertCount: patientOpenAlerts.length,
      };
    })
    .filter((entry) => entry.reasons.length > 0)
    .sort((left, right) => {
      if (profileSettings.prioritizeUrgentQueue) {
        return right.priorityScore - left.priorityScore;
      }

      return (left.appointmentDelta ?? 9999) - (right.appointmentDelta ?? 9999);
    })
    .slice(0, 8), [getAppointmentDelta, getPatientLaceComponent, getPatientOpenAlerts, getPriorityScore, hasCriticalVitals, hasMissingHandoff, patients, profileSettings.prioritizeUrgentQueue]);

  const getPuskesmasReportStatus = useCallback((patient) => {
    const patientSyncHistory = getPatientSyncHistory(patient);
    const appointmentDelta = getAppointmentDelta(patient);
    const latestPuskesmasEntry = patientSyncHistory.find((entry) => /Puskesmas|Telemonitoring|Review Obat|Koordinasi Keluarga|Kunjungan rumah/i.test(entry.source || entry.from || ''));

    if (getPatientOpenAlerts(patient.id).some((alert) => alert.level === 'MERAH') || hasCriticalVitals(patient)) {
      return { id: 'urgent', label: 'Mendesak', tone: 'bg-red-100 text-red-700' };
    }

    if (appointmentDelta !== null && appointmentDelta < 0) {
      return { id: 'overdue', label: 'Kontrol terlewat', tone: 'bg-orange-100 text-orange-700' };
    }

    if (hasMissingHandoff(patient)) {
      return { id: 'handoff_gap', label: 'Serah terima belum lengkap', tone: 'bg-amber-100 text-amber-700' };
    }

    if (latestPuskesmasEntry) {
      return { id: 'followup_active', label: 'Tindak lanjut aktif', tone: 'bg-emerald-100 text-emerald-700' };
    }

    if (appointmentDelta !== null && appointmentDelta >= 0 && appointmentDelta <= 3) {
      return { id: 'due_soon', label: 'Kontrol dekat', tone: 'bg-blue-100 text-blue-700' };
    }

    return { id: 'monitoring', label: 'Monitoring rutin', tone: 'bg-slate-100 text-slate-700' };
  }, [getAppointmentDelta, getPatientOpenAlerts, getPatientSyncHistory, hasCriticalVitals, hasMissingHandoff]);

  const getPuskesmasWorkflowStatus = useCallback((patient) => {
    const manualStatus = puskesmasWorkflowStatusOptions.find((option) => option.value === patient.workflowStatus);

    if (manualStatus) {
      return {
        ...manualStatus,
        note: patient.workflowNote || manualStatus.note,
      };
    }

    const reportStatus = getPuskesmasReportStatus(patient);

    if (reportStatus.id === 'urgent') {
      return {
        value: 'awaiting_puskesmas',
        label: 'Perlu asesmen cepat',
        tone: 'bg-red-100 text-red-700',
        note: 'Pasien prioritas tinggi dan memerlukan peninjauan segera',
      };
    }

    if (reportStatus.id === 'followup_active') {
      return {
        value: 'followup_active',
        label: 'Tindak lanjut berjalan',
        tone: 'bg-emerald-100 text-emerald-700',
        note: 'Sudah ada aktivitas tindak lanjut dari tim Puskesmas',
      };
    }

    if (reportStatus.id === 'overdue') {
      return {
        value: 'awaiting_puskesmas',
        label: 'Kontrol terlewat',
        tone: 'bg-orange-100 text-orange-700',
        note: 'Perlu penjadwalan ulang atau tindak lanjut lapangan untuk pasien terlambat kontrol',
      };
    }

    if (reportStatus.id === 'handoff_gap') {
      return {
        value: 'sync_pending',
        label: 'Validasi serah terima',
        tone: 'bg-amber-100 text-amber-700',
        note: 'Data serah terima atau kontak pendamping perlu diverifikasi',
      };
    }

    return {
      value: 'resume_completed',
      label: 'Siap monitoring rutin',
      tone: 'bg-blue-100 text-blue-700',
      note: 'Kasus stabil dan siap dimonitor berkala oleh Puskesmas',
    };
  }, [getPuskesmasReportStatus, puskesmasWorkflowStatusOptions]);

  const puskesmasReportPatients = useMemo(() => [...patients].filter((patient) => {
    if (puskesmasReportRiskFilter !== 'ALL' && patient.risk !== puskesmasReportRiskFilter) {
      return false;
    }

    if (puskesmasReportFacilityFilter !== 'ALL' && patient.followUpFacility !== puskesmasReportFacilityFilter) {
      return false;
    }

    if (puskesmasReportStatusFilter !== 'ALL' && getPuskesmasReportStatus(patient).id !== puskesmasReportStatusFilter) {
      return false;
    }

    if (puskesmasReportPostClosedActivityFilter !== 'ALL' && getPostClosedActivityMeta(patient).value !== puskesmasReportPostClosedActivityFilter) {
      return false;
    }

    if (puskesmasReportTherapyFilter === 'WITH_CHANGES' && getPuskesmasTherapyChangeCount(patient) === 0) {
      return false;
    }

    if (puskesmasReportTherapyFilter === 'WITHOUT_CHANGES' && getPuskesmasTherapyChangeCount(patient) > 0) {
      return false;
    }

    if (!matchesDateRange(patient.appointmentDate, puskesmasReportStartDate, puskesmasReportEndDate)) {
      return false;
    }

    return true;
  }).sort((left, right) => getPriorityScore(right) - getPriorityScore(left)), [getPostClosedActivityMeta, getPriorityScore, getPuskesmasReportStatus, getPuskesmasTherapyChangeCount, patients, puskesmasReportEndDate, puskesmasReportFacilityFilter, puskesmasReportPostClosedActivityFilter, puskesmasReportRiskFilter, puskesmasReportStartDate, puskesmasReportStatusFilter, puskesmasReportTherapyFilter]);

  const filteredCoordinationPatients = useMemo(() => filteredPatients.filter((patient) => {
    if (coordinationStatusFilter === 'ALL') {
      return matchesDateRange(patient.appointmentDate, coordinationStartDate, coordinationEndDate);
    }

    return (patient.workflowStatus || getPuskesmasWorkflowStatus(patient).value) === coordinationStatusFilter
      && matchesDateRange(patient.appointmentDate, coordinationStartDate, coordinationEndDate);
  }), [coordinationEndDate, coordinationStartDate, coordinationStatusFilter, filteredPatients, getPuskesmasWorkflowStatus]);

  const puskesmasReportSummary = useMemo(() => [
    { label: 'Mendesak', total: puskesmasReportPatients.filter((patient) => getPuskesmasReportStatus(patient).id === 'urgent').length, tone: 'bg-red-50 border-red-100' },
    { label: 'Kontrol terlewat', total: puskesmasReportPatients.filter((patient) => getPuskesmasReportStatus(patient).id === 'overdue').length, tone: 'bg-orange-50 border-orange-100' },
    { label: 'Tindak lanjut aktif', total: puskesmasReportPatients.filter((patient) => getPuskesmasReportStatus(patient).id === 'followup_active').length, tone: 'bg-emerald-50 border-emerald-100' },
    { label: 'Kontrol cepat aktif', total: puskesmasReportPatients.filter((patient) => patient.expeditedControlRequest?.status === 'REQUESTED').length, tone: 'bg-amber-50 border-amber-100' },
    { label: 'Perubahan terapi', total: puskesmasReportPatients.filter((patient) => getPuskesmasTherapyChangeCount(patient) > 0).length, tone: 'bg-teal-50 border-teal-100' },
  ], [getPuskesmasReportStatus, getPuskesmasTherapyChangeCount, puskesmasReportPatients]);

  const expeditedControlReportQueue = useMemo(() => puskesmasReportPatients
    .filter((patient) => patient.expeditedControlRequest?.status === 'REQUESTED')
    .sort((left, right) => {
      const leftPriority = getExpeditedControlSlaMeta(left)?.priority || 0;
      const rightPriority = getExpeditedControlSlaMeta(right)?.priority || 0;
      if (leftPriority !== rightPriority) {
        return rightPriority - leftPriority;
      }

      const leftDueAt = new Date(left.expeditedControlRequest?.slaDueAt || left.expeditedControlRequest?.requestedAt || 0).getTime();
      const rightDueAt = new Date(right.expeditedControlRequest?.slaDueAt || right.expeditedControlRequest?.requestedAt || 0).getTime();
      return leftDueAt - rightDueAt;
    }), [getExpeditedControlSlaMeta, puskesmasReportPatients]);

  const puskesmasReportByFacility = useMemo(() => Object.entries(
    puskesmasReportPatients.reduce((accumulator, patient) => {
      const key = patient.followUpFacility || 'Belum ditentukan';
      accumulator[key] = (accumulator[key] || 0) + 1;
      return accumulator;
    }, {}),
  ).sort((left, right) => right[1] - left[1]), [puskesmasReportPatients]);

  const puskesmasTherapyReportEntries = useMemo(() => patients
    .filter((patient) => {
      if (puskesmasReportRiskFilter !== 'ALL' && patient.risk !== puskesmasReportRiskFilter) {
        return false;
      }

      if (puskesmasReportFacilityFilter !== 'ALL' && patient.followUpFacility !== puskesmasReportFacilityFilter) {
        return false;
      }

      if (puskesmasReportStatusFilter !== 'ALL' && getPuskesmasReportStatus(patient).id !== puskesmasReportStatusFilter) {
        return false;
      }

      if (puskesmasReportPostClosedActivityFilter !== 'ALL' && getPostClosedActivityMeta(patient).value !== puskesmasReportPostClosedActivityFilter) {
        return false;
      }

      if (puskesmasReportTherapyFilter === 'WITH_CHANGES' && getPuskesmasTherapyChangeCount(patient) === 0) {
        return false;
      }

      if (puskesmasReportTherapyFilter === 'WITHOUT_CHANGES') {
        return false;
      }

      return true;
    })
    .flatMap((patient) => (Array.isArray(patient.therapyChanges) ? patient.therapyChanges : []).map((entry) => ({
      ...entry,
      patientId: patient.id,
      patientName: patient.name,
      patientNik: patient.nik,
      diagnosis: patient.diagnosis,
      followUpFacility: patient.followUpFacility || '-',
      risk: patient.risk,
    })))
    .filter((entry) => matchesDateRange(entry.createdAt, puskesmasReportStartDate, puskesmasReportEndDate))
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()), [getPostClosedActivityMeta, getPuskesmasReportStatus, getPuskesmasTherapyChangeCount, patients, puskesmasReportEndDate, puskesmasReportFacilityFilter, puskesmasReportPostClosedActivityFilter, puskesmasReportRiskFilter, puskesmasReportStartDate, puskesmasReportStatusFilter, puskesmasReportTherapyFilter]);

  return {
    getPatientOpenAlerts,
    hasCriticalVitals,
    hasMissingHandoff,
    getExpeditedControlSlaMeta,
    getPuskesmasMedicationCount,
    getPuskesmasTherapyChangeCount,
    getPostClosedActivityMeta,
    getPatientSyncHistory,
    getLatestReferralForPatient,
    getPatientFollowUpStatus,
    getPriorityScore,
    nextAppointments,
    patientsNeedingAttention,
    urgentPatients,
    dueSoonPatients,
    expeditedControlQueue,
    expeditedControlDueSoonPatients,
    expeditedControlOverduePatients,
    overduePatients,
    missingHandoffPatients,
    filteredPatients,
    puskesmasFacilityOptions,
    careCoordinationQueue,
    getPuskesmasReportStatus,
    getPuskesmasWorkflowStatus,
    puskesmasReportPatients,
    filteredCoordinationPatients,
    puskesmasReportSummary,
    expeditedControlReportQueue,
    puskesmasReportByFacility,
    puskesmasTherapyReportEntries,
  };
}