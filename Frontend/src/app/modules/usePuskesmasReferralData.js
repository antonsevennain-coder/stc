import { useMemo } from 'react';

const ACTIVE_REFERRAL_STATUSES = new Set(['PENDING_CONFIRMATION', 'SENT', 'ACCEPTED_BY_HOSPITAL']);

export function isActiveReferralStatus(status) {
  return ACTIVE_REFERRAL_STATUSES.has(String(status || '').trim().toUpperCase());
}

function parseReferralDestination(value) {
  const [hospitalName = '', ...unitParts] = String(value || '').split(' - ');
  return {
    hospitalName: hospitalName.trim(),
    unitName: unitParts.join(' - ').trim(),
  };
}

function getHistoryPriority(status) {
  if (String(status || '').trim().toUpperCase() === 'COMPLETED') {
    return 0;
  }

  if (String(status || '').trim().toUpperCase() === 'REJECTED') {
    return 1;
  }

  if (String(status || '').trim().toUpperCase() === 'FAILED') {
    return 2;
  }

  return 3;
}

export function getReferralStatusMeta(status) {
  switch (String(status || '').trim().toUpperCase()) {
    case 'PENDING_CONFIRMATION':
      return { label: 'Menunggu konfirmasi', shortLabel: 'Menunggu RS', tone: 'bg-amber-100 text-amber-700' };
    case 'ACCEPTED_BY_HOSPITAL':
      return { label: 'Diterima RS', shortLabel: 'Diterima RS', tone: 'bg-emerald-100 text-emerald-700' };
    case 'REJECTED':
      return { label: 'Ditolak', shortLabel: 'Ditolak RS', tone: 'bg-rose-100 text-rose-700' };
    case 'COMPLETED':
      return { label: 'Selesai', shortLabel: 'Rujukan selesai', tone: 'bg-violet-100 text-violet-700' };
    case 'SENT':
      return { label: 'Terkirim', shortLabel: 'Terkirim', tone: 'bg-sky-100 text-sky-700' };
    case 'FAILED':
      return { label: 'Gagal', shortLabel: 'Gagal rujuk', tone: 'bg-red-100 text-red-700' };
    default:
      return { label: status || 'Sukses', shortLabel: status || 'Sukses', tone: 'bg-emerald-100 text-emerald-700' };
  }
}

export function usePuskesmasReferralData({
  syncLog,
  patients,
  alerts,
  hospitals,
  referralViewTab,
  referralHistoryStatusFilter,
  referralHistorySort,
  referralHistorySearch,
  referralActiveSearch,
  getAlertActionMeta,
}) {
  const patientByName = useMemo(() => new Map(
    patients.map((patient) => [String(patient.name || '').trim().toLowerCase(), patient]),
  ), [patients]);

  const alertByPatientName = useMemo(() => new Map(
    alerts
      .filter((alert) => getAlertActionMeta(alert).actionType === 'REFER_TO_HOSPITAL')
      .map((alert) => [String(alert.patientName || '').trim().toLowerCase(), alert]),
  ), [alerts, getAlertActionMeta]);

  const allReferralQueue = useMemo(() => syncLog
    .filter((entry) => entry.type === 'REFERRAL')
    .map((entry) => ({
      ...entry,
      destination: parseReferralDestination(entry.to),
      statusMeta: getReferralStatusMeta(entry.status),
      patientRecord: patientByName.get(String(entry.patient || '').trim().toLowerCase()) || null,
      linkedAlert: alertByPatientName.get(String(entry.patient || '').trim().toLowerCase()) || null,
    }))
    .sort((left, right) => {
      const leftPriority = isActiveReferralStatus(left.status) ? 0 : 1;
      const rightPriority = isActiveReferralStatus(right.status) ? 0 : 1;
      if (leftPriority !== rightPriority) {
        return leftPriority - rightPriority;
      }

      if (leftPriority === 1) {
        const historyPriorityDifference = getHistoryPriority(left.status) - getHistoryPriority(right.status);
        if (historyPriorityDifference !== 0) {
          return historyPriorityDifference;
        }
      }

      return Number(right.id) - Number(left.id);
    }), [syncLog, patientByName, alertByPatientName]);

  const activeReferralQueue = useMemo(
    () => allReferralQueue.filter((entry) => isActiveReferralStatus(entry.status)),
    [allReferralQueue],
  );

  const referralHistoryQueue = useMemo(
    () => allReferralQueue.filter((entry) => !isActiveReferralStatus(entry.status)),
    [allReferralQueue],
  );

  const referralHistoryStatusCounts = useMemo(() => ({
    COMPLETED: referralHistoryQueue.filter((entry) => String(entry.status || '').trim().toUpperCase() === 'COMPLETED').length,
    REJECTED: referralHistoryQueue.filter((entry) => String(entry.status || '').trim().toUpperCase() === 'REJECTED').length,
    FAILED: referralHistoryQueue.filter((entry) => String(entry.status || '').trim().toUpperCase() === 'FAILED').length,
  }), [referralHistoryQueue]);

  const filteredActiveReferralQueue = useMemo(() => {
    const activeQuery = String(referralActiveSearch || '').trim().toLowerCase();
    if (!activeQuery) {
      return activeReferralQueue;
    }

    return activeReferralQueue.filter((entry) => `${entry.patient || ''} ${entry.destination?.hospitalName || ''} ${entry.to || ''} ${entry.detail || ''}`
      .toLowerCase()
      .includes(activeQuery));
  }, [activeReferralQueue, referralActiveSearch]);

  const filteredReferralHistoryQueue = useMemo(() => referralHistoryQueue.filter((entry) => {
    if (referralHistoryStatusFilter !== 'ALL' && String(entry.status || '').trim().toUpperCase() !== referralHistoryStatusFilter) {
      return false;
    }

    const historyQuery = String(referralHistorySearch || '').trim().toLowerCase();
    if (!historyQuery) {
      return true;
    }

    return `${entry.patient || ''} ${entry.destination?.hospitalName || ''} ${entry.to || ''} ${entry.detail || ''}`
      .toLowerCase()
      .includes(historyQuery);
  }), [referralHistoryQueue, referralHistorySearch, referralHistoryStatusFilter]);

  const sortedReferralHistoryQueue = useMemo(() => [...filteredReferralHistoryQueue].sort((left, right) => {
    if (referralHistorySort === 'newest') {
      return Number(right.id) - Number(left.id);
    }

    if (referralHistorySort === 'destination') {
      const destinationComparison = String(left.destination?.hospitalName || '').localeCompare(
        String(right.destination?.hospitalName || ''),
        'id-ID',
      );

      if (destinationComparison !== 0) {
        return destinationComparison;
      }

      return Number(right.id) - Number(left.id);
    }

    const priorityComparison = getHistoryPriority(left.status) - getHistoryPriority(right.status);
    if (priorityComparison !== 0) {
      return priorityComparison;
    }

    return Number(right.id) - Number(left.id);
  }), [filteredReferralHistoryQueue, referralHistorySort]);

  const latestReferralByPatientId = useMemo(() => allReferralQueue.reduce((accumulator, entry) => {
    if (!entry.patientRecord?.id) {
      return accumulator;
    }

    const patientId = String(entry.patientRecord.id);
    if (!accumulator.has(patientId)) {
      accumulator.set(patientId, entry);
    }

    return accumulator;
  }, new Map()), [allReferralQueue]);

  const getReferralHospitalReference = useMemo(() => (value) => hospitals.find((hospital) => {
    if (!value) {
      return false;
    }

    return value.includes(hospital.name) || hospital.name.includes(value);
  }) || null, [hospitals]);

  const getReferralCaseTimeline = useMemo(() => (log) => syncLog
    .filter((entry) => entry.patient === log.patient && ['ALERT', 'NOTIFICATION', 'REFERRAL', 'WORKFLOW'].includes(entry.type))
    .sort((left, right) => Number(left.id) - Number(right.id)), [syncLog]);

  const referralQueue = referralViewTab === 'history' ? sortedReferralHistoryQueue : filteredActiveReferralQueue;

  return {
    allReferralQueue,
    activeReferralQueue,
    filteredActiveReferralQueue,
    referralHistoryQueue,
    referralHistoryStatusCounts,
    sortedReferralHistoryQueue,
    referralQueue,
    latestReferralByPatientId,
    getCommunicationStatusMeta: getReferralStatusMeta,
    getReferralStatusMeta,
    getReferralHospitalReference,
    getReferralCaseTimeline,
  };
}