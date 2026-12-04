import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, ArrowRight, BarChart3, Bell, CheckCircle, CheckSquare, ChevronDown, ChevronRight, Eye, FileText, Home, Info, Layers, PhoneOutgoing, Pill, Printer, RefreshCw, ShieldAlert, Smartphone, Trash2, User, Users, X, XCircle } from 'lucide-react';
import { subangReferralHospitals } from '../constants';
import { buildAlertCardAction, buildReferralLetterPrintHtml, formatPatientAddress, getAlertActionMeta, getLaceFilterLabel, getOutreachDecisionSupport, getPatientLaceComponent, getPatientLaceSummary } from '../helpers';
import useModuleNotifications from '../useModuleNotifications';
import PatientDetailModal from './PatientDetailModal';
import ModuleNotificationCenter from './ModuleNotificationCenter';
import PuskesmasAlertsSection from './PuskesmasAlertsSection';
import PuskesmasDashboardSection from './PuskesmasDashboardSection';
import PuskesmasOutreachSection from './PuskesmasOutreachSection';
import { PuskesmasReferralCompactSection, PuskesmasReferralWorkspaceSection } from './PuskesmasReferralPanels';
import PuskesmasReportsSection from './PuskesmasReportsSection';
import PuskesmasSettingsSection from './PuskesmasSettingsSection';
import Sparkline from './Sparkline';
import useDebouncedValue from './useDebouncedValue';
import { createAppointmentDeltaGetter, getVisiblePageNumbers, matchesDateRange } from './puskesmasViewHelpers';
import usePuskesmasReferralActions from './usePuskesmasReferralActions';
import usePuskesmasPatientViewModel from './usePuskesmasPatientViewModel';
import { usePuskesmasReferralData } from './usePuskesmasReferralData';
import { createDefaultMedication } from '../medicationRoutes';
import ResolveAlertDialog from './ResolveAlertDialog';
import { hitungEpisode, statusTunggu } from '../alertTiming';

// ============================================================================
// MODUL 2: PUSKESMAS (DASHBOARD MONITORING & CDSS)
// ============================================================================
function createNotificationTimestamp() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildNotificationHistory(previousHistory, signals) {
  const previousBySignature = new Map(previousHistory.map((item) => [item.signature, item]));

  return signals.map((signal) => {
    const previousItem = previousBySignature.get(signal.signature);

    return previousItem
      ? {
          ...previousItem,
          ...signal,
        }
      : {
          ...signal,
          id: `${signal.id}-${Date.now()}`,
          createdAt: createNotificationTimestamp(),
          read: false,
        };
  });
}

  function normalizePatientGroupValue(value) {
    return String(value || '').trim().toLowerCase();
  }

  function getPatientGroupKey(patient) {
    const nik = String(patient?.nik || '').trim();
    if (nik) {
      return `nik:${nik}`;
    }

    return `fallback:${normalizePatientGroupValue(patient?.name)}|${normalizePatientGroupValue(patient?.phone)}`;
  }

  function getPatientRecordTimestamp(patient) {
    const candidates = [patient?.krsDate, patient?.lastUpdate, patient?.workflowUpdatedAt, patient?.appointmentDate];

    for (const candidate of candidates) {
      const parsed = Date.parse(candidate);
      if (!Number.isNaN(parsed)) {
        return parsed;
      }
    }

    return 0;
  }

  function comparePatientRecords(left, right) {
    const timestampDiff = getPatientRecordTimestamp(right) - getPatientRecordTimestamp(left);
    if (timestampDiff !== 0) {
      return timestampDiff;
    }

    return Number(right?.id || 0) - Number(left?.id || 0);
  }

  function buildPatientGroups(patientRecords = []) {
    const groupedRecords = new Map();

    patientRecords.forEach((patient) => {
      const key = getPatientGroupKey(patient);
      const currentGroup = groupedRecords.get(key) || [];
      currentGroup.push(patient);
      groupedRecords.set(key, currentGroup);
    });

    return Array.from(groupedRecords.entries())
      .map(([groupKey, records]) => {
        const dischargeHistory = [...records].sort(comparePatientRecords);
        const latestRecord = dischargeHistory[0];

        return {
          ...latestRecord,
          groupedPatientKey: groupKey,
          groupedPatientIds: dischargeHistory.map((record) => record.id),
          dischargeCount: dischargeHistory.length,
          dischargeHistory,
        };
      })
      .sort(comparePatientRecords);
  }

function getWorkflowStatusFieldTone(status) {
  if (status === 'awaiting_puskesmas') {
    return 'border-rose-300 bg-rose-50 text-rose-900';
  }

  if (status === 'followup_active') {
    return 'border-emerald-300 bg-emerald-50 text-emerald-900';
  }

  if (status === 'sync_pending') {
    return 'border-slate-300 bg-slate-100 text-slate-900';
  }

  if (status === 'resume_completed') {
    return 'border-blue-300 bg-blue-50 text-blue-900';
  }

  if (status === 'closed') {
    return 'border-violet-300 bg-violet-50 text-violet-900';
  }

  return 'border-slate-300 bg-white text-slate-800';
}

function getPostClosedActivityMeta(patient, syncLog = []) {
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
}

function playOverdueSlaAlertTone() {
  if (typeof window === 'undefined') {
    return;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    return;
  }

  try {
    const audioContext = new AudioContextConstructor();
    const scheduleTone = (startAt, frequency, duration, volume) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, startAt);
      gainNode.gain.setValueAtTime(0.0001, startAt);
      gainNode.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + duration + 0.03);
    };

    const baseTime = audioContext.currentTime + 0.01;
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => {});
    }
    scheduleTone(baseTime, 880, 0.13, 0.05);
    scheduleTone(baseTime + 0.18, 740, 0.18, 0.06);
    window.setTimeout(() => {
      audioContext.close().catch(() => {});
    }, 900);
  } catch {
    // Browser may block audio autoplay; fail silently and keep visual alert.
  }
}

export default function ModulPuskesmas({ patients, alerts, resolveAlert, syncLog, evaluateHealthData, currentUser, assignableKaders = [], onUpdateOwnProfile, externalSubmenu, onExternalSubmenuChange, hideSubmenuGrid = false, onUpdateWorkflowStatus, onUpdateKaderAssignment, onAddTherapyChange, onUpdatePuskesmasMedication, onStopPuskesmasMedication, onReactivatePuskesmasMedication, onRespondExpeditedControl, onUpdateSyncLogStatus }) {
  const PAGE_SIZE_OPTIONS = [5, 10, 20];
  const coordinationFieldClassName = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-800 shadow-sm shadow-slate-200/70 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100 disabled:text-slate-400';
  const coordinationFieldClassNameMd = 'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm shadow-slate-200/70 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100 disabled:text-slate-400';
  const coordinationTextareaClassName = 'w-full min-h-[76px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-800 shadow-sm shadow-slate-200/70 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100';
  const coordinationTextareaClassNameMd = 'w-full min-h-[88px] rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-800 shadow-sm shadow-slate-200/70 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100';
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [resolveDialog, setResolveDialog] = useState({ open: false, alerts: [], patientName: '', submitting: false, error: '' });
  const openResolveDialog = (alertsToResolve, patientName) => {
    const daftar = alertsToResolve.filter(Boolean);
    const episode = daftar.length > 0 ? episodePerPasien.get(String(daftar[0].patientId)) || null : null;
    setResolveDialog({ open: true, alerts: daftar, patientName: patientName || '', episode, submitting: false, error: '' });
  };
  const closeResolveDialog = () => {
    setResolveDialog((current) => (current.submitting ? current : { open: false, alerts: [], patientName: '', submitting: false, error: '' }));
  };
  const submitResolveDialog = async (resolutionNote) => {
    setResolveDialog((current) => ({ ...current, submitting: true, error: '' }));
    try {
      for (const alert of resolveDialog.alerts) {
        await resolveAlert(alert.id, resolutionNote);
      }
      setResolveDialog({ open: false, alerts: [], patientName: '', submitting: false, error: '' });
    } catch (error) {
      setResolveDialog((current) => ({ ...current, submitting: false, error: error.message || 'Gagal menutup alert' }));
    }
  };
  const [puskesmasSubmenuInternal, setPuskesmasSubmenuInternal] = useState('dashboard');
  const puskesmasSubmenu = externalSubmenu !== undefined ? externalSubmenu : puskesmasSubmenuInternal;
  const setPuskesmasSubmenu = (value) => {
    setPuskesmasSubmenuInternal(value);
    if (onExternalSubmenuChange) onExternalSubmenuChange(value);
  };
  const [kaderPickerState, setKaderPickerState] = useState({ open: false, patient: null, query: '' });
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [focusFilter, setFocusFilter] = useState('ALL');
  const [laceFilter, setLaceFilter] = useState('ALL');
  const [alertFilter, setAlertFilter] = useState('ALL');
  const [sortMode, setSortMode] = useState('priority');
  const [puskesmasReportRiskFilter, setPuskesmasReportRiskFilter] = useState('ALL');
  const [puskesmasReportStatusFilter, setPuskesmasReportStatusFilter] = useState('ALL');
  const [puskesmasReportPostClosedActivityFilter, setPuskesmasReportPostClosedActivityFilter] = useState('ALL');
  const [puskesmasReportFacilityFilter, setPuskesmasReportFacilityFilter] = useState('ALL');
  const [puskesmasReportTherapyFilter, setPuskesmasReportTherapyFilter] = useState('ALL');
  const [coordinationStatusFilter, setCoordinationStatusFilter] = useState('ALL');
  const [patientPageTab, setPatientPageTab] = useState('followup');
  const [postClosedActivityFilter, setPostClosedActivityFilter] = useState('ALL');
  const [puskesmasReportStartDate, setPuskesmasReportStartDate] = useState('');
  const [puskesmasReportEndDate, setPuskesmasReportEndDate] = useState('');
  const [coordinationStartDate, setCoordinationStartDate] = useState('');
  const [coordinationEndDate, setCoordinationEndDate] = useState('');
  const [selectedOutreachPatientId, setSelectedOutreachPatientId] = useState('');
  const [outreachFocusNonce, setOutreachFocusNonce] = useState(0);
  const [isOutreachSpotlightVisible, setIsOutreachSpotlightVisible] = useState(false);
  const [outreachForm, setOutreachForm] = useState({
    outreachType: 'Telemonitoring',
    sys: '',
    dia: '',
    gds: '',
    gdp: '',
    hba1c: '',
    pulse: '',
    weight: '',
    adherence: 'Ya',
    nonAdherenceReason: '',
    symptoms: [],
    notes: '',
    educationNotes: '',
    additionalMedications: [],
    nextAction: 'Tindak lanjut 48 jam',
  });
  const [isSubmittingOutreach, setIsSubmittingOutreach] = useState(false);
  const [outreachFeedback, setOutreachFeedback] = useState('');
  const [settingsSavedMessage, setSettingsSavedMessage] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [workflowSaveState, setWorkflowSaveState] = useState({});
  const [alertPage, setAlertPage] = useState(1);
  const [patientPage, setPatientPage] = useState(1);
  const [referralPage, setReferralPage] = useState(1);
  const [referralViewTab, setReferralViewTab] = useState('active');
  const [referralActiveSearch, setReferralActiveSearch] = useState('');
  const [referralHistoryStatusFilter, setReferralHistoryStatusFilter] = useState('ALL');
  const [referralHistorySort, setReferralHistorySort] = useState('completed-first');
  const [referralHistorySearch, setReferralHistorySearch] = useState('');
  const [alertPageSize, setAlertPageSize] = useState(5);
  const [patientPageSize, setPatientPageSize] = useState(10);
  const [referralPageSize, setReferralPageSize] = useState(5);
  const [profileSettings, setProfileSettings] = useState(() => ({
    displayName: currentUser?.displayName || currentUser?.username || 'Petugas Puskesmas',
    roleLabel: currentUser?.profileSettings?.roleLabel || currentUser?.role || 'Koordinator Puskesmas',
    unitName: currentUser?.profileSettings?.unitName || 'Puskesmas Subang',
    extension: currentUser?.profileSettings?.extension || '-',
    defaultOutreachType: currentUser?.profileSettings?.defaultOutreachType || 'Telemonitoring',
    autoPrintReport: Boolean(currentUser?.profileSettings?.autoPrintReport),
    prioritizeUrgentQueue: currentUser?.profileSettings?.prioritizeUrgentQueue ?? true,
  }));
  const {
    notificationHistory,
    setNotificationHistory,
    isNotificationCenterOpen,
    setIsNotificationCenterOpen,
    unreadNotificationCount,
    clearNotificationHistory,
    markNotificationRead,
    toastNotifications,
    dismissToast,
    pushToast,
  } = useModuleNotifications({
    scopeAttribute: 'puskesmas',
    enableToasts: true,
    markAllReadOnOpen: true,
  });
  const { debouncedValue: debouncedReferralActiveSearch, isDebouncing: isReferralActiveSearchPending } = useDebouncedValue(referralActiveSearch, 220);
  const { debouncedValue: debouncedReferralHistorySearch, isDebouncing: isReferralHistorySearchPending } = useDebouncedValue(referralHistorySearch, 220);
  const knownNotificationSignaturesRef = useRef(null);
  const overdueExpeditedAudioSignatureRef = useRef('');
  const activeAlerts = alerts.filter(a => a.status === 'OPEN');
  // Jam acuan waktu tunggu alert; diperbarui tiap menit agar label "menunggu" tetap benar.
  const [waktuSekarang, setWaktuSekarang] = useState(() => new Date());
  useEffect(() => {
    const penghitung = window.setInterval(() => setWaktuSekarang(new Date()), 60 * 1000);
    return () => window.clearInterval(penghitung);
  }, []);
  const episodePerPasien = useMemo(() => hitungEpisode(alerts), [alerts]);
  const jumlahAlertLewatBatas = activeAlerts.filter((alert) => statusTunggu([alert], waktuSekarang)?.lewatBatas).length;
  const resolvedAlerts = alerts.filter(a => a.status === 'RESOLVED');
  const merahAlerts = activeAlerts.filter(a => a.level === 'MERAH');
  const kuningAlerts = activeAlerts.filter(a => a.level === 'KUNING');
  const tinggiPatients = patients.filter(p => p.risk === 'TINGGI');
  const highComorbidityPatients = patients.filter((patient) => getPatientLaceComponent(patient, 'comorbidity') >= 3);
  const frequentEdPatients = patients.filter((patient) => getPatientLaceComponent(patient, 'emergencyVisits') >= 2);
  const today = new Date();
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const getAppointmentDelta = createAppointmentDeltaGetter(todayDate);

  const getPatientOpenAlerts = (patientId) => activeAlerts.filter((alert) => alert.patientId === patientId);
  const notificationTargetMap = {
    worklist: 'dashboard',
    outreach: 'patients',
    coordination: 'patients',
    referrals: 'alerts',
    sync: 'dashboard',
  };
  const puskesmasSubmenuLabelMap = {
    dashboard: 'Dasbor',
    alerts: 'Alert & Rujukan',
    patients: 'Pasien & Tindak Lanjut',
    reports: 'Laporan',
    settings: 'Pengaturan Profil',
  };
  const getToastToneStyles = (tone) => {
    if (tone === 'success') {
      return {
        card: 'border-emerald-200 bg-emerald-50/95 text-emerald-900 shadow-emerald-100/80',
        badge: 'bg-emerald-100 text-emerald-700',
        icon: CheckCircle,
        label: 'Berhasil',
      };
    }

    if (tone === 'error') {
      return {
        card: 'border-red-200 bg-red-50/95 text-red-900 shadow-red-100/80',
        badge: 'bg-red-100 text-red-700',
        icon: XCircle,
        label: 'Gagal',
      };
    }

    if (tone === 'warning') {
      return {
        card: 'border-amber-200 bg-amber-50/95 text-amber-900 shadow-amber-100/80',
        badge: 'bg-amber-100 text-amber-700',
        icon: AlertTriangle,
        label: 'Perhatian',
      };
    }

    return {
      card: 'border-sky-200 bg-sky-50/95 text-sky-900 shadow-sky-100/80',
      badge: 'bg-sky-100 text-sky-700',
      icon: Bell,
      label: 'Info',
    };
  };
  const sortedAssignableKaders = [...assignableKaders].sort((left, right) => {
    const leftLabel = `${left.displayName || ''} ${left.username || ''}`.trim().toLowerCase();
    const rightLabel = `${right.displayName || ''} ${right.username || ''}`.trim().toLowerCase();
    return leftLabel.localeCompare(rightLabel);
  });
  const filteredAssignableKaders = sortedAssignableKaders.filter((kader) => {
    const query = kaderPickerState.query.trim().toLowerCase();
    if (!query) {
      return true;
    }

    return `${kader.displayName || ''} ${kader.username || ''} ${kader.profileSettings?.unitName || ''}`
      .toLowerCase()
      .includes(query);
  });

  const openNotificationTarget = useCallback((item) => {
    const nextSubmenu = notificationTargetMap[item.targetSubmenu] || item.targetSubmenu || 'dashboard';

    if (nextSubmenu) {
      setPuskesmasSubmenu(nextSubmenu);
    }

    if (item.patientId) {
      const patient = patients.find((entry) => String(entry.id) === String(item.patientId));
      if (patient) {
        if (nextSubmenu === 'outreach') {
          setSelectedOutreachPatientId(String(patient.id));
        }
        if (nextSubmenu === 'patients' || nextSubmenu === 'coordination') {
          setSelectedPatient(patient);
        }
      }
    }

    markNotificationRead(item.id);
    setIsNotificationCenterOpen(false);
  }, [markNotificationRead, notificationTargetMap, patients, setIsNotificationCenterOpen]);

  const latestSyncEntries = syncLog.slice(0, 5);
  const syncFailures = syncLog.filter((entry) => entry.status === 'FAILED');
  const incomingDischargeEntries = useMemo(
    () => syncLog.filter((entry) => entry.type === 'DISCHARGE').slice(0, 6),
    [syncLog],
  );
  const alertResolutionRate = activeAlerts.length + resolvedAlerts.length === 0
    ? 100
    : Math.round((resolvedAlerts.length / (activeAlerts.length + resolvedAlerts.length)) * 100);
  const outreachSymptomOptions = [
    'Sesak napas',
    'Nyeri dada',
    'Pusing / pingsan',
    'Mual muntah',
    'Edema bertambah',
    'Gula darah rendah',
    'Gula darah tinggi',
    'Tidak minum obat',
  ];
  const puskesmasWorkflowStatusOptions = [
    { value: 'awaiting_puskesmas', label: 'Menunggu asesmen Puskesmas', tone: 'bg-rose-100 text-rose-700', note: 'Kasus belum ditinjau oleh tim Puskesmas' },
    { value: 'followup_active', label: 'Tindak lanjut berjalan', tone: 'bg-emerald-100 text-emerald-700', note: 'Telemonitoring atau outreach sedang berlangsung' },
    { value: 'sync_pending', label: 'Menunggu sinkronisasi', tone: 'bg-slate-100 text-slate-700', note: 'Perlu verifikasi data masuk dari layanan sebelumnya' },
    { value: 'resume_completed', label: 'Siap monitoring rutin', tone: 'bg-blue-100 text-blue-700', note: 'Kasus stabil untuk monitoring berkala' },
    { value: 'closed', label: 'Kasus ditutup', tone: 'bg-violet-100 text-violet-700', note: 'Episode koordinasi selesai dipantau' },
  ];
  const {
    hasCriticalVitals,
    hasMissingHandoff,
    getExpeditedControlSlaMeta,
    getPuskesmasMedicationCount,
    getPuskesmasTherapyChangeCount,
    getPostClosedActivityMeta,
    getPatientFollowUpStatus,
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
  } = usePuskesmasPatientViewModel({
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
  });
  const groupedPatients = useMemo(() => buildPatientGroups(patients), [patients]);
  const groupedPatientsByAnyId = useMemo(() => {
    const nextMap = new Map();

    groupedPatients.forEach((patient) => {
      patient.groupedPatientIds.forEach((patientId) => {
        nextMap.set(String(patientId), patient);
      });
    });

    return nextMap;
  }, [groupedPatients]);
  const filteredPatientIdSet = useMemo(() => new Set(filteredPatients.map((patient) => String(patient.id))), [filteredPatients]);
  const groupedFilteredPatients = useMemo(
    () => groupedPatients.filter((patient) => patient.groupedPatientIds.some((patientId) => filteredPatientIdSet.has(String(patientId)))),
    [filteredPatientIdSet, groupedPatients],
  );
  const filteredCoordinationPatientIdSet = useMemo(
    () => new Set(filteredCoordinationPatients.map((patient) => String(patient.id))),
    [filteredCoordinationPatients],
  );
  const groupedFilteredCoordinationPatients = useMemo(
    () => groupedPatients.filter((patient) => patient.groupedPatientIds.some((patientId) => filteredCoordinationPatientIdSet.has(String(patientId)))),
    [filteredCoordinationPatientIdSet, groupedPatients],
  );
  const attentionPatientIdSet = useMemo(
    () => new Set(patientsNeedingAttention.map((patient) => String(patient.id))),
    [patientsNeedingAttention],
  );
  const groupedPatientsNeedingAttention = useMemo(
    () => groupedPatients.filter((patient) => patient.groupedPatientIds.some((patientId) => attentionPatientIdSet.has(String(patientId)))).slice(0, 5),
    [attentionPatientIdSet, groupedPatients],
  );
  const getDisplayPatientById = useCallback((patientId) => groupedPatientsByAnyId.get(String(patientId)) || null, [groupedPatientsByAnyId]);
  const getDisplayPatientOpenAlerts = useCallback((patientId) => {
    const displayPatient = getDisplayPatientById(patientId);
    const patientIds = new Set((displayPatient?.groupedPatientIds || [patientId]).map((value) => String(value)));
    return activeAlerts.filter((alert) => patientIds.has(String(alert.patientId)));
  }, [activeAlerts, getDisplayPatientById]);
  const getDisplayPatientFollowUpStatus = useCallback((patient) => {
    const patientOpenAlerts = getDisplayPatientOpenAlerts(patient.id);
    if (patientOpenAlerts.some((alert) => alert.level === 'MERAH')) {
      return { label: 'Alert merah aktif', tone: 'bg-red-100 text-red-700' };
    }

    return getPatientFollowUpStatus(patient);
  }, [getDisplayPatientOpenAlerts, getPatientFollowUpStatus]);
  const getDisplayPostClosedActivityMeta = useCallback((patient) => {
    const severityByValue = {
      NONE: 0,
      RECORDED_ONLY: 1,
      MANUAL_REVIEW: 2,
      REOPENED: 3,
    };

    return (patient.dischargeHistory || [patient]).reduce((bestMeta, historyPatient) => {
      const currentMeta = getPostClosedActivityMeta(historyPatient);
      return severityByValue[currentMeta.value] > severityByValue[bestMeta.value] ? currentMeta : bestMeta;
    }, {
      value: 'NONE',
      label: '',
      tone: '',
      helper: '',
    });
  }, [getPostClosedActivityMeta]);
  const puskesmasNotificationSignals = useMemo(() => {
    const dischargeSignals = incomingDischargeEntries.map((entry) => ({
      id: `incoming-discharge-${entry.id}`,
      signature: `incoming-discharge:${entry.id}`,
      tone: 'info',
      title: 'Pasien discharge baru masuk',
      message: `${entry.patient} dari ${entry.from || 'RS'} sudah masuk ke antrean ${profileSettings.unitName || 'Puskesmas'}.`,
      actionLabel: `Buka ${entry.patient}`,
      targetSubmenu: 'dashboard',
      patientId: entry.patientId ? String(entry.patientId) : null,
    }));

    const aggregateSignals = [
      merahAlerts.length > 0
        ? {
            id: 'puskesmas-red-alerts',
            signature: `puskesmas-red-alerts:${merahAlerts.map((alert) => alert.id).join(',')}`,
            tone: 'danger',
            title: 'Alert merah perlu ditinjau',
            message: `${merahAlerts.length} alert merah aktif membutuhkan respons cepat dari ${profileSettings.unitName || 'Puskesmas'}.`,
            actionLabel: 'Buka alert',
            targetSubmenu: 'alerts',
            patientId: merahAlerts[0]?.patientId ? String(merahAlerts[0].patientId) : null,
          }
        : null,
      overduePatients.length > 0
        ? {
            id: 'puskesmas-overdue-control',
            signature: `puskesmas-overdue-control:${overduePatients.map((patient) => patient.id).join(',')}`,
            tone: 'warning',
            title: 'Kontrol pasien terlewat',
            message: `${overduePatients.length} pasien sudah melewati jadwal kontrol dan perlu follow-up dari ${profileSettings.unitName || 'Puskesmas'}.`,
            actionLabel: `Buka ${overduePatients[0]?.name || 'pasien'}`,
            targetSubmenu: 'patients',
            patientId: overduePatients[0]?.id ? String(overduePatients[0].id) : null,
          }
        : null,
      dueSoonPatients.length > 0
        ? {
            id: 'puskesmas-due-soon',
            signature: `puskesmas-due-soon:${dueSoonPatients.map((patient) => patient.id).join(',')}`,
            tone: 'info',
            title: 'Kontrol segera dijadwalkan',
            message: `${dueSoonPatients.length} pasien memiliki jadwal kontrol dalam 3 hari ke depan.`,
            actionLabel: `Buka ${dueSoonPatients[0]?.name || 'pasien'}`,
            targetSubmenu: 'patients',
            patientId: dueSoonPatients[0]?.id ? String(dueSoonPatients[0].id) : null,
          }
        : null,
      expeditedControlOverduePatients.length > 0
        ? {
            id: 'puskesmas-expedited-overdue',
            signature: `puskesmas-expedited-overdue:${expeditedControlOverduePatients.map((patient) => patient.id).join(',')}`,
            tone: 'danger',
            title: 'Batas respons kontrol cepat terlewat',
            message: `${expeditedControlOverduePatients.length} permintaan kontrol cepat sudah melewati batas respons dan harus diproses sekarang.`,
            actionLabel: `Buka ${expeditedControlOverduePatients[0]?.name || 'antrean'}`,
            targetSubmenu: 'dashboard',
            patientId: expeditedControlOverduePatients[0]?.id ? String(expeditedControlOverduePatients[0].id) : null,
          }
        : null,
      expeditedControlDueSoonPatients.length > 0
        ? {
            id: 'puskesmas-expedited-due-soon',
            signature: `puskesmas-expedited-due-soon:${expeditedControlDueSoonPatients.map((patient) => patient.id).join(',')}`,
            tone: 'warning',
            title: 'Batas respons kontrol cepat hampir habis',
            message: `${expeditedControlDueSoonPatients.length} permintaan kontrol cepat akan jatuh tempo dalam 4 jam.`,
            actionLabel: `Buka ${expeditedControlDueSoonPatients[0]?.name || 'antrean'}`,
            targetSubmenu: 'dashboard',
            patientId: expeditedControlDueSoonPatients[0]?.id ? String(expeditedControlDueSoonPatients[0].id) : null,
          }
        : null,
    ].filter(Boolean);

    return [...dischargeSignals, ...aggregateSignals];
  }, [dueSoonPatients, expeditedControlDueSoonPatients, expeditedControlOverduePatients, incomingDischargeEntries, merahAlerts, overduePatients, profileSettings.unitName]);
  const puskesmasNotificationSignature = JSON.stringify(puskesmasNotificationSignals.map((item) => item.signature));
  const filteredAlerts = activeAlerts.filter((alert) => {
    if (alertFilter !== 'ALL' && alert.level !== alertFilter) {
      return false;
    }

    if (!searchTerm.trim()) {
      return true;
    }

    const query = searchTerm.toLowerCase();
    return `${alert.patientName} ${alert.message} ${alert.source}`.toLowerCase().includes(query);
  });
  const alertCards = Array.from(filteredAlerts.reduce((accumulator, alert) => {
    const actionMeta = getAlertActionMeta(alert);
    const draftKey = actionMeta.actionType === 'REFER_TO_HOSPITAL' ? `patient-${alert.patientId}` : `alert-${alert.id}`;
    const existing = accumulator.get(draftKey);
    const patientRecord = patients.find((patient) => patient.id === alert.patientId) || null;

    if (existing) {
      existing.alerts.push(alert);
      existing.level = existing.alerts.some((item) => item.level === 'MERAH') ? 'MERAH' : 'KUNING';
      existing.sources = Array.from(new Set([...existing.sources, alert.source]));
      existing.source = existing.sources.join(' • ');
      return accumulator;
    }

    accumulator.set(draftKey, {
      id: draftKey,
      draftKey,
      patientId: alert.patientId,
      patientName: alert.patientName,
      patientDistrict: patientRecord?.addressDistrict || '',
      patientAddressCity: patientRecord?.addressCity || '',
      level: alert.level,
      timestamp: alert.timestamp,
      source: alert.source,
      sources: [alert.source],
      alerts: [alert],
    });
    return accumulator;
  }, new Map()).values()).map((entry) => ({
    ...entry,
    actionMeta: buildAlertCardAction(entry.alerts),
    primaryAlert: entry.alerts[0],
  }));

  const puskesmasPrintHeader = {
    unitName: profileSettings.unitName || 'Puskesmas Subang',
    officerName: profileSettings.displayName || currentUser?.displayName || currentUser?.username || 'Petugas Puskesmas',
    roleLabel: profileSettings.roleLabel || currentUser?.role || 'Koordinator Puskesmas',
    extension: profileSettings.extension || '-',
  };
  const recentCommunicationLogs = syncLog
    .filter((entry) => ['NOTIFICATION', 'REFERRAL'].includes(entry.type))
    .slice(0, 6);
  const {
    allReferralQueue,
    activeReferralQueue,
    filteredActiveReferralQueue,
    referralHistoryQueue,
    referralHistoryStatusCounts,
    referralQueue,
    latestReferralByPatientId,
    getCommunicationStatusMeta,
    getReferralStatusMeta,
    getReferralHospitalReference,
    getReferralCaseTimeline,
  } = usePuskesmasReferralData({
    syncLog,
    patients,
    alerts,
    hospitals: subangReferralHospitals,
    referralViewTab,
    referralHistoryStatusFilter,
    referralHistorySort,
    referralHistorySearch: debouncedReferralHistorySearch,
    referralActiveSearch: debouncedReferralActiveSearch,
    getAlertActionMeta,
  });
  const getDisplayPatientLatestReferral = useCallback((patient) => {
    const referrals = (patient.groupedPatientIds || [patient.id])
      .map((patientId) => latestReferralByPatientId.get(String(patientId)))
      .filter(Boolean)
      .sort((left, right) => Number(right.id || 0) - Number(left.id || 0));

    return referrals[0] || null;
  }, [latestReferralByPatientId]);
  const {
    referralQueueState,
    getReferralDraft,
    updateReferralDraft,
    handleReferralQueueFieldChange,
    handleEscalateHospitalReferral,
    handlePrintReferralLetter,
    handleReferralQueueStatusUpdate,
  } = usePuskesmasReferralActions({
    hospitals: subangReferralHospitals,
    patients,
    getAlertActionMeta,
    onUpdateWorkflowStatus,
    onUpdateSyncLogStatus,
    buildReferralLetterPrintHtml,
    puskesmasPrintHeader,
    setWorkflowSaveState,
    setOutreachFeedback,
    focusOutreachForm: (patientId) => {
      const displayPatient = getDisplayPatientById(patientId);
      setPuskesmasSubmenu('patients');
      setSelectedOutreachPatientId(String(displayPatient?.id || patientId));
      setOutreachFeedback('');
      setIsOutreachSpotlightVisible(true);
      setOutreachFocusNonce((current) => current + 1);
    },
    pushToast,
  });
  const postClosedActivityByPatientId = useMemo(
    () => new Map(groupedPatients.map((patient) => [String(patient.id), getDisplayPostClosedActivityMeta(patient)])),
    [getDisplayPostClosedActivityMeta, groupedPatients],
  );
  const matchesPostClosedActivityFilter = useCallback((patient) => {
    if (postClosedActivityFilter === 'ALL') {
      return true;
    }

    return (postClosedActivityByPatientId.get(String(patient.id))?.value || 'NONE') === postClosedActivityFilter;
  }, [postClosedActivityByPatientId, postClosedActivityFilter]);
  const filteredPatientsWithPostClosedActivity = useMemo(
    () => groupedFilteredPatients.filter(matchesPostClosedActivityFilter),
    [groupedFilteredPatients, matchesPostClosedActivityFilter],
  );
  const filteredCoordinationPatientsWithPostClosedActivity = useMemo(
    () => groupedFilteredCoordinationPatients.filter(matchesPostClosedActivityFilter),
    [groupedFilteredCoordinationPatients, matchesPostClosedActivityFilter],
  );
  const alertTotalPages = Math.max(1, Math.ceil(alertCards.length / alertPageSize));
  const patientTotalPages = Math.max(1, Math.ceil(filteredPatientsWithPostClosedActivity.length / patientPageSize));
  const referralTotalPages = Math.max(1, Math.ceil(referralQueue.length / referralPageSize));
  const paginatedAlertCards = alertCards.slice((alertPage - 1) * alertPageSize, alertPage * alertPageSize);
  const paginatedPatients = filteredPatientsWithPostClosedActivity.slice((patientPage - 1) * patientPageSize, patientPage * patientPageSize);
  const paginatedReferralQueue = referralQueue.slice((referralPage - 1) * referralPageSize, referralPage * referralPageSize);
  const postClosedActivityFilterOptions = [
    { value: 'ALL', label: 'Semua aktivitas pasca-closed' },
    { value: 'RECORDED_ONLY', label: 'Aktivitas baru' },
    { value: 'MANUAL_REVIEW', label: 'Review manual' },
    { value: 'REOPENED', label: 'Reopen otomatis' },
  ];
  const postClosedActivityFilterCounts = useMemo(() => postClosedActivityFilterOptions.reduce((accumulator, option) => {
    if (option.value === 'ALL') {
      accumulator[option.value] = groupedFilteredCoordinationPatients.length;
      return accumulator;
    }

    accumulator[option.value] = groupedFilteredCoordinationPatients.filter((patient) => (postClosedActivityByPatientId.get(String(patient.id))?.value || 'NONE') === option.value).length;
    return accumulator;
  }, {}), [groupedFilteredCoordinationPatients, postClosedActivityByPatientId]);

  const getAlertCommunicationHistory = (alert) => syncLog
    .filter((entry) => entry.patient === alert.patientName && ['NOTIFICATION', 'REFERRAL'].includes(entry.type))
    .slice(0, 4);

  const handlePuskesmasWorkflowStatusChange = async (patient, workflowStatus) => {
    const nextOption = puskesmasWorkflowStatusOptions.find((option) => option.value === workflowStatus);

    setWorkflowSaveState((prev) => ({
      ...prev,
      [patient.id]: { saving: true, message: '' },
    }));

    try {
      await onUpdateWorkflowStatus(patient.id, {
        workflowStatus,
        workflowNote: patient.workflowNote || nextOption?.note || '',
      });
      pushToast(`Status koordinasi ${patient.name} diperbarui ke ${nextOption?.label || workflowStatus}.`, 'success', { targetSubmenu: 'patients', patientId: patient.id });
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: 'Status koordinasi tersimpan.' },
      }));
    } catch (error) {
      pushToast(error.message || 'Gagal menyimpan status koordinasi.', 'error', { targetSubmenu: 'patients', patientId: patient.id });
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: error.message || 'Gagal menyimpan status koordinasi.' },
      }));
    }
  };

  const handlePuskesmasWorkflowNoteChange = async (patient, workflowNote) => {
    setWorkflowSaveState((prev) => ({
      ...prev,
      [patient.id]: { saving: true, message: '' },
    }));

    try {
      await onUpdateWorkflowStatus(patient.id, {
        workflowStatus: patient.workflowStatus || getPuskesmasWorkflowStatus(patient).value,
        workflowNote,
      });
      pushToast(`Catatan koordinasi ${patient.name} berhasil diperbarui.`, 'success', { targetSubmenu: 'patients', patientId: patient.id });
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: 'Catatan koordinasi tersimpan.' },
      }));
    } catch (error) {
      pushToast(error.message || 'Gagal menyimpan catatan koordinasi.', 'error', { targetSubmenu: 'patients', patientId: patient.id });
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: error.message || 'Gagal menyimpan catatan koordinasi.' },
      }));
    }
  };

  const handlePatientKaderAssignmentChange = async (patient, nextKaderUserId) => {
    setWorkflowSaveState((prev) => ({
      ...prev,
      [patient.id]: { saving: true, message: '' },
    }));

    try {
      const assignedKaderUserId = nextKaderUserId ? Number(nextKaderUserId) : null;
      const assignedKader = assignableKaders.find((item) => Number(item.id) === assignedKaderUserId);

      await onUpdateKaderAssignment(patient.id, {
        assignedKaderUserId,
      });

      pushToast(
        assignedKaderUserId
          ? `${patient.name} ditugaskan ke ${assignedKader?.displayName || assignedKader?.username || 'kader terpilih'}.`
          : `Penugasan kader ${patient.name} dilepas.`,
        'success',
        { targetSubmenu: 'patients', patientId: patient.id },
      );

      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: {
          saving: false,
          message: assignedKaderUserId
            ? `Kader ${assignedKader?.displayName || assignedKader?.username || 'terpilih'} berhasil ditetapkan.`
            : 'Penugasan kader dilepas.',
        },
      }));
      return true;
    } catch (error) {
      pushToast(error.message || 'Gagal menyimpan penugasan kader.', 'error', { targetSubmenu: 'patients', patientId: patient.id });
      setWorkflowSaveState((prev) => ({
        ...prev,
        [patient.id]: { saving: false, message: error.message || 'Gagal menyimpan penugasan kader.' },
      }));
      return false;
    }
  };

  const openKaderPicker = (patient) => {
    setKaderPickerState({
      open: true,
      patient,
      query: '',
    });
  };

  const closeKaderPicker = () => {
    setKaderPickerState({ open: false, patient: null, query: '' });
  };

  const handleKaderPickerAssign = async (nextKaderUserId) => {
    if (!kaderPickerState.patient) {
      return;
    }

    const isSuccess = await handlePatientKaderAssignmentChange(kaderPickerState.patient, nextKaderUserId);
    if (isSuccess) {
      closeKaderPicker();
    }
  };

  const renderKaderAssignmentControl = (patient, saveState, compact = false) => {
    const currentAssigneeLabel = patient.assignedKaderName || patient.assignedKaderUsername || '';

    return (
      <div>
        <label className="block text-xs uppercase tracking-wider font-bold text-slate-500 mb-1">Penugasan kader</label>
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 break-words">
                {currentAssigneeLabel ? `PIC aktif: ${currentAssigneeLabel}` : 'Belum ada kader PIC'}
              </p>
              <p className="text-[13px] text-slate-500 mt-1">
                Cari nama kader dari daftar {sortedAssignableKaders.length} kader unit ini, lalu tetapkan ke pasien.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openKaderPicker(patient)}
              disabled={saveState.saving || !onUpdateKaderAssignment}
              className="shrink-0 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 px-3.5 py-2 text-xs font-bold text-teal-700 transition-colors"
            >
              {currentAssigneeLabel ? 'Ganti Kader' : 'Pilih Kader'}
            </button>
          </div>
          {!compact && currentAssigneeLabel && (
            <button
              type="button"
              onClick={() => handlePatientKaderAssignmentChange(patient, '')}
              disabled={saveState.saving || !onUpdateKaderAssignment}
              className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 px-3.5 py-2 text-xs font-bold text-rose-700 transition-colors"
            >
              Lepas Penugasan
            </button>
          )}
        </div>
      </div>
    );
  };

  useEffect(() => {
    setProfileSettings({
      displayName: currentUser?.displayName || currentUser?.username || 'Petugas Puskesmas',
      roleLabel: currentUser?.profileSettings?.roleLabel || currentUser?.role || 'Koordinator Puskesmas',
      unitName: currentUser?.profileSettings?.unitName || 'Puskesmas Subang',
      extension: currentUser?.profileSettings?.extension || '-',
      defaultOutreachType: currentUser?.profileSettings?.defaultOutreachType || 'Telemonitoring',
      autoPrintReport: Boolean(currentUser?.profileSettings?.autoPrintReport),
      prioritizeUrgentQueue: currentUser?.profileSettings?.prioritizeUrgentQueue ?? true,
    });
  }, [currentUser]);

  const focusOutreachForm = (patientId) => {
    const displayPatient = getDisplayPatientById(patientId);
    setPuskesmasSubmenu('patients');
    setPatientPageTab('followup');
    setSelectedOutreachPatientId(String(displayPatient?.id || patientId));
    setOutreachFeedback('');
    setIsOutreachSpotlightVisible(true);
    setOutreachFocusNonce((current) => current + 1);
  };

  const selectedOutreachPatient = groupedFilteredPatients.find((patient) => String(patient.id) === selectedOutreachPatientId)
    || getDisplayPatientById(selectedOutreachPatientId)
    || null;
  const outreachDecisionSupport = getOutreachDecisionSupport({
    sys: Number(outreachForm.sys) || selectedOutreachPatient?.sys || 0,
    dia: Number(outreachForm.dia) || selectedOutreachPatient?.dia || 0,
    gds: Number(outreachForm.gds) || selectedOutreachPatient?.gds || 0,
    gdp: Number(outreachForm.gdp) || 0,
    cholesterol: Number(outreachForm.cholesterol) || selectedOutreachPatient?.cholesterol || 0,
    symptoms: outreachForm.symptoms,
  });

  useEffect(() => {
    if (!selectedOutreachPatientId && groupedFilteredPatients[0]) {
      setSelectedOutreachPatientId(String(groupedFilteredPatients[0].id));
      return;
    }

    if (selectedOutreachPatientId && !selectedOutreachPatient) {
      const fallbackPatient = groupedFilteredPatients[0] || groupedPatients[0] || null;
      if (fallbackPatient) {
        setSelectedOutreachPatientId(String(fallbackPatient.id));
      }
    }
  }, [groupedFilteredPatients, groupedPatients, selectedOutreachPatient, selectedOutreachPatientId]);

  useEffect(() => {
    if (!selectedPatient) {
      return;
    }

    const currentPatient = getDisplayPatientById(selectedPatient.id);
    if (currentPatient && currentPatient !== selectedPatient) {
      setSelectedPatient(currentPatient);
    }
  }, [getDisplayPatientById, selectedPatient]);

  useEffect(() => {
    setAlertPage((current) => Math.min(current, alertTotalPages));
  }, [alertTotalPages]);

  useEffect(() => {
    setPatientPage((current) => Math.min(current, patientTotalPages));
  }, [patientTotalPages]);

  useEffect(() => {
    setReferralPage((current) => Math.min(current, referralTotalPages));
  }, [referralTotalPages]);

  useEffect(() => {
    setReferralPage(1);
  }, [referralViewTab]);

  useEffect(() => {
    if (referralViewTab === 'history') {
      setReferralPage(1);
    }
  }, [debouncedReferralHistorySearch, referralHistoryStatusFilter, referralHistorySort, referralViewTab]);

  useEffect(() => {
    if (referralViewTab === 'active') {
      setReferralPage(1);
    }
  }, [debouncedReferralActiveSearch, referralViewTab]);

  useEffect(() => {
    setAlertPage(1);
  }, [searchTerm, alertFilter]);

  useEffect(() => {
    setPatientPage(1);
  }, [searchTerm, riskFilter, focusFilter, laceFilter, sortMode]);

  useEffect(() => {
    setReferralPage(1);
  }, [searchTerm, alertFilter]);

  useEffect(() => {
    setNotificationHistory((previous) => buildNotificationHistory(previous, puskesmasNotificationSignals));
  }, [puskesmasNotificationSignature, setNotificationHistory]);

  useEffect(() => {
    const currentSignatures = new Set(puskesmasNotificationSignals.map((item) => item.signature));

    if (!knownNotificationSignaturesRef.current) {
      knownNotificationSignaturesRef.current = currentSignatures;
      return;
    }

    puskesmasNotificationSignals.forEach((item) => {
      if (!knownNotificationSignaturesRef.current.has(item.signature)) {
        pushToast(item.message, item.tone === 'danger' ? 'error' : item.tone === 'warning' ? 'warning' : 'info', {
          targetSubmenu: item.targetSubmenu,
          patientId: item.patientId,
        });
      }
    });

    knownNotificationSignaturesRef.current = currentSignatures;
  }, [puskesmasNotificationSignature, pushToast]);

  useEffect(() => {
    const overdueSignature = expeditedControlOverduePatients
      .map((patient) => `${patient.id}:${patient.expeditedControlRequest?.slaDueAt || ''}`)
      .join('|');

    if (!overdueSignature) {
      overdueExpeditedAudioSignatureRef.current = '';
      return;
    }

    if (overdueSignature !== overdueExpeditedAudioSignatureRef.current) {
      playOverdueSlaAlertTone();
      overdueExpeditedAudioSignatureRef.current = overdueSignature;
    }
  }, [expeditedControlOverduePatients]);

  useEffect(() => {
    if (!selectedOutreachPatient) {
      return;
    }

    setOutreachForm((prev) => ({
      ...prev,
      sys: String(selectedOutreachPatient.sys ?? ''),
      dia: String(selectedOutreachPatient.dia ?? ''),
      gds: String(selectedOutreachPatient.gds ?? ''),
      gdp: '',
      pulse: prev.pulse,
      weight: String(selectedOutreachPatient.weight ?? ''),
      cholesterol: '',
      notes: prev.notes || `Tinjau kontrol pasien ${selectedOutreachPatient.name}.`,
      educationNotes: selectedOutreachPatient.followUpEducationNotes || '',
      additionalMedications: [],
    }));
  }, [selectedOutreachPatient]);

  useEffect(() => {
    if (puskesmasSubmenu !== 'patients' || !selectedOutreachPatientId || outreachFocusNonce === 0) {
      return undefined;
    }

    const scrollId = window.setTimeout(() => {
      const outreachElement = document.getElementById('puskesmas-outreach');
      outreachElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    const spotlightId = window.setTimeout(() => {
      setIsOutreachSpotlightVisible(false);
    }, 1800);

    return () => {
      window.clearTimeout(scrollId);
      window.clearTimeout(spotlightId);
    };
  }, [outreachFocusNonce, puskesmasSubmenu, selectedOutreachPatientId]);

  useEffect(() => {
    if (puskesmasSubmenu !== 'reports' || !profileSettings.autoPrintReport) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => window.print(), 250);
    return () => window.clearTimeout(timeoutId);
  }, [puskesmasSubmenu, profileSettings.autoPrintReport]);

  useEffect(() => {
    if (!selectedOutreachPatientId) {
      return;
    }

    setOutreachForm((prev) => ({
      ...prev,
      outreachType: prev.outreachType || profileSettings.defaultOutreachType || 'Telemonitoring',
    }));
  }, [profileSettings.defaultOutreachType, selectedOutreachPatientId]);

  const toggleOutreachSymptom = (symptom) => {
    setOutreachForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(symptom)
        ? prev.symptoms.filter((item) => item !== symptom)
        : [...prev.symptoms, symptom],
    }));
  };

  const handleSubmitOutreach = async (event) => {
    event.preventDefault();

    if (!selectedOutreachPatient) {
      setOutreachFeedback('Pilih pasien untuk tindak lanjut terlebih dahulu.');
      pushToast('Pilih pasien terlebih dahulu sebelum menyimpan tindak lanjut.', 'warning', { targetSubmenu: 'patients' });
      return;
    }

    setIsSubmittingOutreach(true);
    setOutreachFeedback('');

    try {
      const additionalMedications = outreachForm.additionalMedications.filter((medication) => String(medication.name || '').trim());
      const invalidMedication = additionalMedications.find((medication) => {
        return !String(medication.dose || '').trim()
          || !String(medication.freq || '').trim()
          || !String(medication.time || '').trim()
          || !String(medication.duration || '').trim();
      });

      if (invalidMedication) {
        throw new Error(`Lengkapi dosis, frekuensi, waktu, dan durasi untuk obat ${invalidMedication.name || 'tambahan'}.`);
      }

      const payload = {
        sys: Number(outreachForm.sys) || selectedOutreachPatient.sys,
        dia: Number(outreachForm.dia) || selectedOutreachPatient.dia,
        gds: Number(outreachForm.gds) || selectedOutreachPatient.gds,
        gdp: outreachForm.gdp ? Number(outreachForm.gdp) : undefined,
        hba1c: outreachForm.hba1c ? Number(outreachForm.hba1c) : undefined,
        cholesterol: outreachForm.cholesterol ? Number(outreachForm.cholesterol) : undefined,
        pulse: outreachForm.pulse ? Number(outreachForm.pulse) : undefined,
        weight: outreachForm.weight ? Number(outreachForm.weight) : selectedOutreachPatient.weight,
        adherence: outreachForm.adherence,
        nonAdherenceReason: outreachForm.adherence === 'Tidak' ? outreachForm.nonAdherenceReason || 'Tidak disebutkan' : null,
        symptoms: outreachForm.symptoms,
        educationNotes: outreachForm.educationNotes,
        notes: `${outreachForm.outreachType}. Rencana: ${outreachForm.nextAction}. ${outreachForm.notes}`.trim(),
      };

      await evaluateHealthData(selectedOutreachPatient.id, payload, `Puskesmas - ${outreachForm.outreachType}`);

      if (additionalMedications.length > 0 && onAddTherapyChange) {
        await onAddTherapyChange(selectedOutreachPatient.id, {
          medications: additionalMedications.map((medication) => createDefaultMedication(medication)),
          educationNotes: outreachForm.educationNotes,
          clinicalNotes: outreachForm.notes,
          sourceUnit: currentUser?.profileSettings?.unitName || currentUser?.displayName || currentUser?.username || 'Puskesmas',
        });
      }

      setOutreachFeedback(`Tindak lanjut ${outreachForm.outreachType.toLowerCase()} untuk ${selectedOutreachPatient.name} berhasil dicatat.`);
      pushToast(`Tindak lanjut ${selectedOutreachPatient.name} berhasil dicatat.`, 'success', { targetSubmenu: 'patients', patientId: selectedOutreachPatient.id });
      setOutreachForm((prev) => ({
        ...prev,
        outreachType: profileSettings.defaultOutreachType || 'Telemonitoring',
        gdp: '',
        hba1c: '',
        cholesterol: '',
        pulse: '',
        symptoms: [],
        notes: '',
        educationNotes: '',
        additionalMedications: [],
        nonAdherenceReason: '',
        nextAction: 'Tindak lanjut 48 jam',
      }));
    } catch (error) {
      setOutreachFeedback(error.message || 'Gagal menyimpan tindak lanjut Puskesmas.');
      pushToast(error.message || 'Gagal menyimpan tindak lanjut Puskesmas.', 'error', { targetSubmenu: 'patients', patientId: selectedOutreachPatient?.id });
    } finally {
      setIsSubmittingOutreach(false);
    }
  };

  const syncSuccessCount = syncLog.filter((entry) => entry.status !== 'FAILED').length;

  const puskesmasSubmenuItems = [
    {
      id: 'dashboard',
      label: 'Dasbor',
      description: 'Ringkasan inti pasien, alert, dan integrasi.',
      icon: Activity,
      badge: patients.length,
    },
    {
      id: 'patients',
      label: 'Pasien & Tindak Lanjut',
      description: 'Filter pasien, isi outreach, dan update koordinasi.',
      icon: PhoneOutgoing,
      badge: urgentPatients.length,
    },
    {
      id: 'alerts',
      label: 'Alert & Rujukan',
      description: 'Triage alert dan pantau status rujukan aktif.',
      icon: AlertTriangle,
      badge: activeAlerts.length,
    },
    {
      id: 'referrals',
      label: 'Rujukan RS',
      description: 'Pantau rujukan aktif dan riwayat respons rumah sakit.',
      icon: ArrowRight,
      badge: activeReferralQueue.length,
    },
    {
      id: 'reports',
      label: 'Laporan',
      description: 'Rekap tindak lanjut dan monitoring pasien.',
      icon: FileText,
      badge: puskesmasReportPatients.length,
    },
    {
      id: 'settings',
      label: 'Pengaturan Profil',
      description: 'Profil unit, petugas, dan preferensi kerja.',
      icon: User,
      badge: 'PR',
    },
  ];

  const handleProfileSettingsSubmit = async (event) => {
    event.preventDefault();
    setIsSavingProfile(true);
    setSettingsSavedMessage('');

    try {
      await onUpdateOwnProfile({
        displayName: profileSettings.displayName,
        profileSettings: {
          ...currentUser?.profileSettings,
          roleLabel: profileSettings.roleLabel,
          unitName: profileSettings.unitName,
          extension: profileSettings.extension,
          defaultOutreachType: profileSettings.defaultOutreachType,
          autoPrintReport: profileSettings.autoPrintReport,
          prioritizeUrgentQueue: profileSettings.prioritizeUrgentQueue,
        },
      });
      setSettingsSavedMessage('Preferensi Modul Puskesmas berhasil disimpan ke profil pengguna.');
      pushToast('Preferensi Modul 2 berhasil disimpan.', 'success', { targetSubmenu: 'settings' });
    } catch (error) {
      setSettingsSavedMessage(error.message || 'Gagal menyimpan preferensi Modul Puskesmas.');
      pushToast(error.message || 'Gagal menyimpan preferensi Modul Puskesmas.', 'error', { targetSubmenu: 'settings' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleRespondExpeditedControlAction = async (patientId, payload) => {
    if (!onRespondExpeditedControl) {
      return;
    }

    try {
      const updatedPatient = await onRespondExpeditedControl(patientId, payload);
      pushToast(
        payload.action === 'RESCHEDULE'
          ? 'Kontrol cepat dijadwalkan ulang dan antrean diperbarui.'
          : payload.action === 'REFER'
            ? 'Permintaan kontrol cepat diproses menjadi rujukan RS.'
            : 'Permintaan kontrol cepat diterima untuk tindak lanjut Puskesmas.',
        payload.action === 'REFER' ? 'warning' : 'success',
        { targetSubmenu: 'dashboard' },
      );
      if (selectedPatient && String(selectedPatient.id) === String(patientId)) {
        setSelectedPatient(getDisplayPatientById(patientId) || updatedPatient);
      }
      return updatedPatient;
    } catch (error) {
      pushToast(error.message || 'Gagal memproses permintaan kontrol cepat.', 'error', { targetSubmenu: 'dashboard' });
      throw error;
    }
  };

  const resetOperationalFilters = () => {
    setSearchTerm('');
    setRiskFilter('ALL');
    setFocusFilter('ALL');
    setLaceFilter('ALL');
    setAlertFilter('ALL');
    setSortMode('priority');
  };

  const activeFilterCount = [riskFilter !== 'ALL', focusFilter !== 'ALL', laceFilter !== 'ALL', alertFilter !== 'ALL', sortMode !== 'priority', searchTerm.trim() !== ''].filter(Boolean).length;

  const renderOperationalFilterPanel = () => (
    <div className="bg-cyan-50/80 rounded-2xl border border-cyan-100 shadow-sm overflow-hidden mb-3 p-3">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setIsFilterPanelOpen((prev) => !prev)}
          className="w-full px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50 transition-colors text-left"
        >
          <div className="flex items-center gap-2">
            <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${isFilterPanelOpen ? '' : '-rotate-90'}`} />
            <div>
              <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Filter Pasien</p>
              <h3 className="text-sm font-bold text-slate-900 mt-0.5">Filter pasien dan prioritas tindak lanjut</h3>
            </div>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center rounded-full bg-teal-600 text-white text-[11px] font-bold min-w-4 h-4 px-1">{activeFilterCount}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2 sm:items-center">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); resetOperationalFilters(); }}
                className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2 py-1 text-xs font-bold text-slate-700 transition-colors"
              >
                Atur ulang
              </button>
            )}
            {!isFilterPanelOpen && (
              <span className="text-[13px] text-teal-600 font-bold">
                {groupedFilteredPatients.length} pasien
              </span>
            )}
          </div>
        </button>

        {isFilterPanelOpen && (
          <>
            <div className="border-t border-slate-200" />
            <div className="p-4 grid 2xl:grid-cols-[1.15fr_0.85fr] gap-4">
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-12 gap-2">
                  <div className="min-w-0 md:col-span-2 2xl:col-span-4">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Cari Pasien / Alert</label>
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Nama, NIK, diagnosis, sumber alert"
                      className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[13px] outline-none focus:border-teal-500 focus:bg-white"
                    />
                  </div>
                  <div className="min-w-0 2xl:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Filter Risiko</label>
                    <select value={riskFilter} onChange={(event) => setRiskFilter(event.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[13px] outline-none focus:border-teal-500 focus:bg-white">
                      <option value="ALL">Semua risiko</option>
                      <option value="TINGGI">Risiko tinggi</option>
                      <option value="SEDANG">Risiko sedang</option>
                      <option value="RENDAH">Risiko rendah</option>
                    </select>
                  </div>
                  <div className="min-w-0 2xl:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Fokus Pasien</label>
                    <select value={focusFilter} onChange={(event) => setFocusFilter(event.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[13px] outline-none focus:border-teal-500 focus:bg-white">
                      <option value="ALL">Semua pasien</option>
                      <option value="URGENT">Mendesak</option>
                      <option value="REFERRAL_ACTIVE">Berstatus rujukan</option>
                      <option value="DUE_SOON">Kontrol 3 hari ke depan</option>
                      <option value="OVERDUE">Kontrol terlewat</option>
                      <option value="EXPEDITED_CONTROL">Butuh kontrol cepat</option>
                      <option value="HANDOFF">Serah terima belum lengkap</option>
                      <option value="PUSKESMAS_MED">Ada obat dari Puskesmas</option>
                    </select>
                  </div>
                  <div className="min-w-0 2xl:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Filter LACE</label>
                    <select value={laceFilter} onChange={(event) => setLaceFilter(event.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[13px] outline-none focus:border-teal-500 focus:bg-white">
                      <option value="ALL">Semua komponen</option>
                      <option value="ACUTE">A ≥ 3 Admission akut</option>
                      <option value="COMPLEX">C ≥ 3 Komorbid kompleks</option>
                      <option value="FREQUENT_ED">E ≥ 2 IGD berulang</option>
                      <option value="LONG_STAY">L ≥ 5 Lama rawat</option>
                    </select>
                  </div>
                  <div className="min-w-0 2xl:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Urutkan</label>
                    <select value={sortMode} onChange={(event) => setSortMode(event.target.value)} className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[13px] outline-none focus:border-teal-500 focus:bg-white">
                      <option value="priority">Prioritas tertinggi</option>
                      <option value="appointment">Kontrol terdekat</option>
                      <option value="lace">Skor LACE tertinggi</option>
                      <option value="name">Nama pasien</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['ALL', `Semua alert (${activeAlerts.length})`],
                    ['MERAH', `Merah (${merahAlerts.length})`],
                    ['KUNING', `Kuning (${kuningAlerts.length})`],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setAlertFilter(value)}
                      className={`px-2 py-1 rounded-full text-xs font-bold border transition-colors ${alertFilter === value ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-2">Ringkasan Hari Ini</p>
                <div className="grid grid-cols-2 gap-2 text-[13px]">
                  <div className="rounded-lg bg-white p-2 border border-slate-200">
                    <p className="text-slate-500">Pasien terfilter</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">{groupedFilteredPatients.length}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2 border border-slate-200">
                    <p className="text-slate-500">Pasien prioritas</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">{careCoordinationQueue.length}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2 border border-slate-200">
                    <p className="text-slate-500">Alert sesuai filter</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">{filteredAlerts.length}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2 border border-slate-200">
                    <p className="text-slate-500">Kontrol cepat aktif</p>
                    <p className={`text-lg font-bold mt-0.5 ${expeditedControlOverduePatients.length ? 'text-rose-600' : 'text-amber-600'}`}>{expeditedControlQueue.length}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2 border border-slate-200">
                    <p className="text-slate-500">Sync gagal</p>
                    <p className={`text-lg font-bold mt-0.5 ${syncFailures.length ? 'text-red-600' : 'text-emerald-600'}`}>{syncFailures.length}</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-600">{getLaceFilterLabel(laceFilter)}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-100 text-[11px] font-bold text-amber-700">C tinggi: {highComorbidityPatients.length}</span>
            <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-100 text-xs font-bold text-rose-700">IGD berulang: {frequentEdPatients.length}</span>
            <span className={`px-2.5 py-1 rounded-full border text-xs font-bold ${expeditedControlOverduePatients.length ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}>Batas respons kontrol cepat: {expeditedControlDueSoonPatients.length} hampir habis • {expeditedControlOverduePatients.length} terlewat</span>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-xs font-bold text-blue-700">Tingkat penyelesaian: {alertResolutionRate}%</span>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  </div>
);

  const renderDashboardSidebar = () => (
    <aside className="space-y-4">
      <div className="bg-cyan-50/80 rounded-2xl border border-cyan-100 shadow-sm p-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
          <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Navigasi Cepat Subang Transisi Care</p>
          <p className="sr-only">Akses cepat submenu Puskesmas</p>
          <div className="space-y-2">
            <button type="button" onClick={() => setPuskesmasSubmenu('patients')} className="w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-left transition-colors">
              <p className="text-[13px] font-bold text-slate-900">Buka daftar pasien</p>
              <p className="text-xs text-slate-600 mt-0.5">Lihat pasien terfilter dan prioritas tindak lanjut.</p>
            </button>
            <button type="button" onClick={() => setPuskesmasSubmenu('alerts')} className="w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-left transition-colors">
              <p className="text-[13px] font-bold text-slate-900">Tinjau alert klinis</p>
              <p className="text-xs text-slate-600 mt-0.5">Tutup alert dan distribusikan tindak lanjut.</p>
            </button>
            <button type="button" onClick={() => setPuskesmasSubmenu('referrals')} className="w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-left transition-colors">
              <p className="text-[13px] font-bold text-slate-900">Pantau rujukan RS</p>
              <p className="text-xs text-slate-600 mt-0.5">Buka rujukan aktif dan riwayat respons rumah sakit.</p>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Checklist Manajerial</p>
          <div className="space-y-2 text-[13px]">
            {[
              ['Selesaikan alert merah', `${merahAlerts.length} alert merah butuh atensi cepat`],
              ['Hubungi pasien risiko tinggi', `${tinggiPatients.length} pasien risiko tinggi aktif`],
              ['Validasi serah terima', `${missingHandoffPatients.length} pasien masih memiliki gap serah terima`],
              ['Review sinkronisasi gagal', `${syncFailures.length} kegagalan sync perlu verifikasi`],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-bold text-slate-900">{title}</p>
                <p className="text-slate-500 mt-0.5">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {toastNotifications.length > 0 && (
        <div className="fixed top-4 right-4 z-50 flex w-[min(92vw,380px)] flex-col gap-3 pointer-events-none">
          {toastNotifications.map((toast) => {
            const toneStyles = getToastToneStyles(toast.tone);
            const ToastIcon = toneStyles.icon;

            return (
              <div key={toast.id} className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-lg backdrop-blur ${toneStyles.card}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 rounded-xl p-2 ${toneStyles.badge}`}>
                    <ToastIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-bold uppercase tracking-[0.1em] ${toneStyles.badge}`}>{toneStyles.label}</span>
                      <button type="button" onClick={() => dismissToast(toast.id)} className="rounded-full p-1 text-current/60 hover:bg-white/70 hover:text-current transition-colors">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-2 text-sm font-medium leading-relaxed">{toast.message}</p>
                    <p className="mt-1 text-[13px] text-current/70">{toast.createdAt}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      
      {(puskesmasSubmenu === 'dashboard' || !hideSubmenuGrid) && (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {puskesmasSubmenu === 'dashboard' && (
        <div className="px-6 py-5 bg-gradient-to-r from-teal-700 to-cyan-600 text-white">
          <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,520px)] lg:items-center lg:gap-6">
            <div className="max-w-3xl text-left lg:self-center">
              <p className="text-xs uppercase tracking-[0.12em] font-bold text-teal-100">Modul 2 Subang Transisi Care</p>
              <h2 className="text-2xl font-black mt-2">Puskesmas - Pemantauan Pasien Transisi</h2>
              <p className="text-sm text-teal-50 mt-2">Pantau pasien transisi, tindak lanjuti alert, catat hasil kunjungan, dan cek sinkronisasi data lintas layanan.</p>
            </div>
            <div className="flex flex-col items-stretch gap-3 lg:items-end">
              {expeditedControlOverduePatients.length > 0 && (
                <div className="inline-flex items-center gap-2 self-start rounded-full border border-rose-200/80 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 shadow-sm animate-pulse lg:self-end">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  {expeditedControlOverduePatients.length} batas respons kontrol cepat terlewat
                </div>
              )}
              <ModuleNotificationCenter
                scopeAttribute="puskesmas"
                unreadCount={unreadNotificationCount}
                hasPulse={expeditedControlOverduePatients.length > 0}
                activeIconClassName={expeditedControlOverduePatients.length > 0 ? 'text-rose-100' : 'text-amber-200'}
                idleIconClassName="text-teal-50"
                ringClassName={expeditedControlOverduePatients.length > 0 ? 'ring-rose-700' : 'ring-teal-700'}
                buttonClassName={expeditedControlOverduePatients.length > 0 ? 'border-rose-200/70 bg-rose-500/15 shadow-lg shadow-rose-950/10 hover:bg-rose-500/20' : ''}
                indicatorClassName={expeditedControlOverduePatients.length > 0 ? 'bg-rose-300' : ''}
                pulseClassName={expeditedControlOverduePatients.length > 0 ? 'border border-rose-300/80 bg-rose-200/25' : ''}
                buttonLabel={unreadNotificationCount > 0 ? `${unreadNotificationCount} notifikasi baru` : notificationHistory.length > 0 ? 'Riwayat notifikasi' : 'Notifikasi siap'}
                isOpen={isNotificationCenterOpen}
                onToggle={() => setIsNotificationCenterOpen((prev) => !prev)}
                onClose={() => setIsNotificationCenterOpen(false)}
                headerEyebrow="Pusat Notifikasi"
                headerTitle="Aktivitas Puskesmas"
                items={notificationHistory}
                onClear={clearNotificationHistory}
                onOpenItem={openNotificationTarget}
                getItemMeta={(item) => {
                  const toneStyles = getToastToneStyles(item.tone);
                  return {
                    icon: toneStyles.icon,
                    cardClass: item.read ? 'hover:border-teal-200 hover:bg-teal-50/70 border-slate-200 bg-slate-50/80' : `hover:border-teal-200 hover:bg-teal-50/70 ${toneStyles.card}`,
                    iconBadgeClass: item.read ? 'bg-white text-slate-500 border border-slate-200' : toneStyles.badge,
                    badgeClass: item.read ? 'bg-white text-slate-500 border border-slate-200' : toneStyles.badge,
                    label: toneStyles.label,
                  };
                }}
                getItemActionLabel={(item) => {
                  const mappedTarget = notificationTargetMap[item.targetSubmenu] || item.targetSubmenu;
                  return mappedTarget ? `Buka ${puskesmasSubmenuLabelMap[mappedTarget] || mappedTarget}` : 'Buka konteks terkait';
                }}
                emptyTitle="Belum ada notifikasi"
                emptyDescription="Aksi terbaru Puskesmas akan muncul di sini sebagai riwayat aktivitas."
              />
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="rounded-xl border border-cyan-200/70 bg-cyan-50 p-3 text-cyan-950 shadow-sm lg:col-span-2">
                <p className="text-xs uppercase tracking-wider font-bold text-cyan-700">Pasien aktif</p>
                <p className="text-2xl font-black mt-1 text-cyan-950">{patients.length}</p>
              </div>
              <div className="rounded-xl border border-amber-200/80 bg-amber-50 p-3 text-amber-950 shadow-sm lg:col-span-2">
                <p className="text-xs uppercase tracking-wider font-bold text-amber-700">Mendesak</p>
                <p className="text-2xl font-black mt-1 text-amber-950">{urgentPatients.length}</p>
              </div>
              <div className="rounded-xl border border-rose-200/80 bg-rose-50 p-3 text-rose-950 shadow-sm lg:col-span-2">
                <p className="text-xs uppercase tracking-wider font-bold text-rose-700">Alert aktif</p>
                <p className="text-2xl font-black mt-1 text-rose-950">{activeAlerts.length}</p>
              </div>
              <div className={`rounded-xl border p-3 shadow-sm lg:col-span-3 ${expeditedControlOverduePatients.length ? 'border-rose-200/80 bg-rose-50 text-rose-950 shadow-lg shadow-rose-950/10' : 'border-amber-200/80 bg-amber-50 text-amber-950'}`}>
                <div className="flex items-center justify-between gap-3">
                  <p className={`text-xs uppercase tracking-wider font-bold ${expeditedControlOverduePatients.length ? 'text-rose-700' : 'text-amber-700'}`}>Batas respons kontrol cepat</p>
                  {expeditedControlOverduePatients.length > 0 && <span className="rounded-full bg-white px-2 py-1 text-xs font-bold text-rose-700 animate-pulse">Overdue</span>}
                </div>
                <p className="text-2xl font-black mt-1">{expeditedControlQueue.length}</p>
                <p className="text-xs mt-1 font-medium">{expeditedControlOverduePatients.length > 0 ? `${expeditedControlOverduePatients.length} terlewat` : `${expeditedControlDueSoonPatients.length} hampir habis`}</p>
              </div>
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50 p-3 text-emerald-950 shadow-sm lg:col-span-3">
                <p className="text-xs uppercase tracking-wider font-bold text-emerald-700">Sync gagal</p>
                <p className="text-2xl font-black mt-1 text-emerald-950">{syncFailures.length}</p>
              </div>
              </div>
            </div>
          </div>
        </div>
        )}

        {!hideSubmenuGrid && (
        <div className="px-4 py-4 border-t border-slate-200 bg-slate-50">
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            {puskesmasSubmenuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPuskesmasSubmenu(item.id)}
                className={`h-full min-h-[96px] rounded-2xl border px-4 py-3 text-left transition-colors ${puskesmasSubmenu === item.id ? 'border-teal-200 bg-teal-50 text-teal-800 shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                <div className="flex h-full items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className={`rounded-xl p-2 ${puskesmasSubmenu === item.id ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-500'}`}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm">{item.label}</p>
                      <p className="text-xs mt-1 text-slate-500">{item.description}</p>
                    </div>
                  </div>
                  <span className={`mt-0.5 min-w-8 h-8 rounded-full inline-flex items-center justify-center text-xs font-bold ${puskesmasSubmenu === item.id ? 'bg-white text-teal-700 border border-teal-100' : 'bg-slate-100 text-slate-600'}`}>
                    {item.badge}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
        )}
      </div>
      )}

      {puskesmasSubmenu === 'dashboard' && (
        <PuskesmasDashboardSection
          merahAlerts={merahAlerts}
          kuningAlerts={kuningAlerts}
          patients={patients}
          tinggiPatients={tinggiPatients}
          resolvedAlerts={resolvedAlerts}
          syncLog={syncLog}
          expeditedControlQueue={expeditedControlQueue}
          setPuskesmasSubmenu={setPuskesmasSubmenu}
          careCoordinationQueue={careCoordinationQueue}
          setSelectedPatient={setSelectedPatient}
          nextAppointments={nextAppointments}
          getAppointmentDelta={getAppointmentDelta}
          patientsNeedingAttention={patientsNeedingAttention}
          focusOutreachForm={focusOutreachForm}
          onRespondExpeditedControl={handleRespondExpeditedControlAction}
          latestSyncEntries={latestSyncEntries}
        />
      )}

      {puskesmasSubmenu === 'alerts' && (
        <div className="space-y-6">
          <PuskesmasAlertsSection
            merahAlerts={merahAlerts}
            kuningAlerts={kuningAlerts}
            referralSection={(
              <PuskesmasReferralCompactSection
                referralViewTab={referralViewTab}
                setReferralViewTab={setReferralViewTab}
                activeReferralQueue={activeReferralQueue}
                filteredActiveReferralQueue={filteredActiveReferralQueue}
                referralHistoryQueue={referralHistoryQueue}
                referralHistoryStatusCounts={referralHistoryStatusCounts}
                referralActiveSearch={referralActiveSearch}
                appliedReferralActiveSearch={debouncedReferralActiveSearch}
                isReferralActiveSearchPending={isReferralActiveSearchPending}
                setReferralActiveSearch={setReferralActiveSearch}
                referralHistoryStatusFilter={referralHistoryStatusFilter}
                setReferralHistoryStatusFilter={setReferralHistoryStatusFilter}
                referralHistorySort={referralHistorySort}
                setReferralHistorySort={setReferralHistorySort}
                referralHistorySearch={referralHistorySearch}
                appliedReferralHistorySearch={debouncedReferralHistorySearch}
                isReferralHistorySearchPending={isReferralHistorySearchPending}
                setReferralHistorySearch={setReferralHistorySearch}
                paginatedReferralQueue={paginatedReferralQueue}
                referralQueue={referralQueue}
                referralQueueState={referralQueueState}
                getCommunicationStatusMeta={getCommunicationStatusMeta}
                getReferralHospitalReference={getReferralHospitalReference}
                handleReferralQueueFieldChange={handleReferralQueueFieldChange}
                handleReferralQueueStatusUpdate={handleReferralQueueStatusUpdate}
                focusOutreachForm={focusOutreachForm}
                handlePrintReferralLetter={handlePrintReferralLetter}
                referralPage={referralPage}
                referralPageSize={referralPageSize}
                setReferralPage={setReferralPage}
                setReferralPageSize={setReferralPageSize}
                referralTotalPages={referralTotalPages}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                getVisiblePageNumbers={getVisiblePageNumbers}
              />
            )}
            alertCards={paginatedAlertCards}
            totalAlertCards={alertCards.length}
            getReferralDraft={getReferralDraft}
            getAlertCommunicationHistory={getAlertCommunicationHistory}
            workflowSaveState={workflowSaveState}
            updateReferralDraft={updateReferralDraft}
            getCommunicationStatusMeta={getCommunicationStatusMeta}
            focusOutreachForm={focusOutreachForm}
            onRequestResolveAlert={openResolveDialog}
            episodePerPasien={episodePerPasien}
            waktuSekarang={waktuSekarang}
            jumlahAlertLewatBatas={jumlahAlertLewatBatas}
            handleEscalateHospitalReferral={handleEscalateHospitalReferral}
            handlePrintReferralLetter={handlePrintReferralLetter}
            alertResolutionRate={alertResolutionRate}
            recentCommunicationLogs={recentCommunicationLogs}
            alertPage={alertPage}
            alertTotalPages={alertTotalPages}
            onAlertPageChange={setAlertPage}
            visibleAlertPages={getVisiblePageNumbers(alertPage, alertTotalPages)}
            alertPageSize={alertPageSize}
            onAlertPageSizeChange={setAlertPageSize}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
          />
        </div>
      )}

      {puskesmasSubmenu === 'referrals' && (
        <PuskesmasReferralWorkspaceSection
          referralViewTab={referralViewTab}
          setReferralViewTab={setReferralViewTab}
          activeReferralQueue={activeReferralQueue}
          filteredActiveReferralQueue={filteredActiveReferralQueue}
          referralHistoryQueue={referralHistoryQueue}
          referralHistoryStatusCounts={referralHistoryStatusCounts}
          referralActiveSearch={referralActiveSearch}
          appliedReferralActiveSearch={debouncedReferralActiveSearch}
          isReferralActiveSearchPending={isReferralActiveSearchPending}
          setReferralActiveSearch={setReferralActiveSearch}
          referralHistoryStatusFilter={referralHistoryStatusFilter}
          setReferralHistoryStatusFilter={setReferralHistoryStatusFilter}
          referralHistorySort={referralHistorySort}
          setReferralHistorySort={setReferralHistorySort}
          referralHistorySearch={referralHistorySearch}
          appliedReferralHistorySearch={debouncedReferralHistorySearch}
          isReferralHistorySearchPending={isReferralHistorySearchPending}
          setReferralHistorySearch={setReferralHistorySearch}
          referralQueue={referralQueue}
          referralQueueState={referralQueueState}
          allReferralQueue={allReferralQueue}
          getCommunicationStatusMeta={getCommunicationStatusMeta}
          getReferralHospitalReference={getReferralHospitalReference}
          getReferralCaseTimeline={getReferralCaseTimeline}
          handleReferralQueueFieldChange={handleReferralQueueFieldChange}
          handleReferralQueueStatusUpdate={handleReferralQueueStatusUpdate}
          focusOutreachForm={focusOutreachForm}
          handlePrintReferralLetter={handlePrintReferralLetter}
        />
      )}

      {puskesmasSubmenu === 'patients' && (
        <>
          <div className="bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm mb-3">
            <div className="flex bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setPatientPageTab('followup')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-bold transition-colors border-b-2 ${patientPageTab === 'followup' ? 'border-teal-500 text-teal-700 bg-teal-50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
              >
                <PhoneOutgoing className="w-3.5 h-3.5" /> Tindak Lanjut Puskesmas
              </button>
              <button
                type="button"
                onClick={() => setPatientPageTab('coordination')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] font-bold transition-colors border-b-2 ${patientPageTab === 'coordination' ? 'border-teal-500 text-teal-700 bg-teal-50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
              >
                <Layers className="w-3.5 h-3.5" /> Daftar Pasien & Koordinasi
              </button>
            </div>
          </div>
          {patientPageTab === 'followup' && (
        <div className="space-y-3">
          {renderOperationalFilterPanel()}

          <PuskesmasOutreachSection
            handleSubmitOutreach={handleSubmitOutreach}
            selectedOutreachPatientId={selectedOutreachPatientId}
            setSelectedOutreachPatientId={setSelectedOutreachPatientId}
            filteredPatients={groupedFilteredPatients}
            selectedOutreachPatient={selectedOutreachPatient}
            isOutreachSpotlightVisible={isOutreachSpotlightVisible}
            getPatientOpenAlerts={getDisplayPatientOpenAlerts}
            getPatientLaceComponent={getPatientLaceComponent}
            getPatientFollowUpStatus={getDisplayPatientFollowUpStatus}
            outreachForm={outreachForm}
            setOutreachForm={setOutreachForm}
            outreachDecisionSupport={outreachDecisionSupport}
            outreachFeedback={outreachFeedback}
            outreachSymptomOptions={outreachSymptomOptions}
            toggleOutreachSymptom={toggleOutreachSymptom}
            isSubmittingOutreach={isSubmittingOutreach}
            patientsNeedingAttention={groupedPatientsNeedingAttention}
            canAddTherapyChange={Boolean(onAddTherapyChange)}
          />
        </div>
          )}
          {patientPageTab === 'coordination' && (
          <div id="puskesmas-patients" className="bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm mb-4">
             <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
             <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-200 flex flex-col lg:flex-row lg:justify-between lg:items-center gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Daftar Pasien dan Koordinasi</h2>
                  <p className="text-xs text-slate-500 mt-0.5 2xl:hidden">Mode kartu aktif di laptop kecil agar koordinasi tidak terlalu melebar.</p>
                </div>
              <span className="text-[13px] text-slate-500 font-bold">{filteredPatientsWithPostClosedActivity.length} dari {groupedPatients.length} pasien</span>
            </div>

            <div className="px-4 py-2.5 border-b border-slate-200 bg-white flex flex-wrap gap-1.5">
              {postClosedActivityFilterOptions.map((option) => (
                <button
                  key={`patient-post-closed-filter-${option.value}`}
                  type="button"
                  onClick={() => { setPostClosedActivityFilter(option.value); setPatientPage(1); }}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${postClosedActivityFilter === option.value ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="2xl:hidden p-3 sm:p-4 space-y-3 bg-slate-50/30">
              {paginatedPatients.map((p) => {
                const patientOpenAlerts = getDisplayPatientOpenAlerts(p.id);
                const appointmentDelta = getAppointmentDelta(p);
                const followUpStatus = getDisplayPatientFollowUpStatus(p);
                const workflowStatus = getPuskesmasWorkflowStatus(p);
                const expeditedControlSlaMeta = getExpeditedControlSlaMeta(p);
                const puskesmasMedicationCount = getPuskesmasMedicationCount(p);
                const latestReferral = getDisplayPatientLatestReferral(p);
                const referralBadgeMeta = latestReferral ? getReferralStatusMeta(latestReferral.status) : null;
                const saveState = workflowSaveState[p.id] || { saving: false, message: '' };
                const postClosedActivityMeta = getDisplayPostClosedActivityMeta(p);
                const transitionIssues = [
                  !p.followUpFacility ? 'Fasilitas kontrol lanjutan belum ada' : null,
                  !p.caregiverName ? 'Pendamping belum diisi' : null,
                  !p.carePlan ? 'Rencana perawatan belum lengkap' : null,
                ].filter(Boolean);

                return (
                  <article key={`patient-card-${p.id}`} className={`rounded-xl border shadow-sm overflow-hidden ${postClosedActivityMeta.value === 'REOPENED' ? 'border-rose-300 bg-rose-50/70 shadow-rose-100/80 ring-2 ring-rose-200' : postClosedActivityMeta.value === 'MANUAL_REVIEW' ? 'border-amber-300 bg-amber-50/80 shadow-amber-100/80 ring-2 ring-amber-200' : 'border-slate-200 bg-white'}`}>
                    <div className="p-3 sm:p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-slate-900 break-words">{p.name}</p>
                            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold tracking-wide uppercase ${
                              p.risk === 'TINGGI'
                                ? 'bg-red-100 text-red-700 border border-red-200'
                                : p.risk === 'SEDANG'
                                  ? 'bg-amber-100 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                            }`}>{p.risk}</span>
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${workflowStatus.tone}`}>{workflowStatus.label}</span>
                          </div>
                          <p className="text-[13px] text-slate-600 mt-1 break-words">{p.diagnosis}</p>
                          <p className="text-xs text-slate-500 mt-0.5">NIK {p.nik} • {p.gender || '-'} • {p.phone}</p>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5 shrink-0">
                          <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">TD</p>
                            <p className={`text-[13px] font-bold mt-0.5 ${p.sys >= 180 || p.dia >= 110 ? 'text-red-600' : p.sys >= 140 || p.dia >= 90 ? 'text-amber-600' : 'text-slate-900'}`}>{p.sys}/{p.dia}</p>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">GDS</p>
                            <p className={`text-[13px] font-bold mt-0.5 ${p.gds >= 200 || p.gds < 70 ? 'text-red-600' : 'text-slate-900'}`}>{p.gds}</p>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">GDP</p>
                            <p className={`text-[13px] font-bold mt-0.5 ${p.gdp >= 126 ? 'text-amber-600' : 'text-slate-900'}`}>{p.gdp ?? '-'}</p>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Kolest</p>
                            <p className={`text-[13px] font-bold mt-0.5 ${p.cholesterol >= 240 ? 'text-rose-600' : p.cholesterol >= 200 ? 'text-amber-600' : 'text-slate-900'}`}>{p.cholesterol ?? '-'}</p>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Alert</p>
                            <p className="text-[13px] font-bold mt-0.5 text-slate-900">{patientOpenAlerts.length}</p>
                          </div>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-2 text-[13px]">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                          <p className="text-slate-500">Kontrol berikutnya</p>
                          <p className="font-bold text-slate-800 mt-0.5">{p.appointmentDate || '-'} {p.appointmentTime || ''}</p>
                          <p className="text-slate-500 mt-0.5">
                            {appointmentDelta === null ? 'Jadwal belum ada' : appointmentDelta < 0 ? `${Math.abs(appointmentDelta)} hari terlewat` : `${appointmentDelta} hari lagi`}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                          <p className="text-slate-500">Serah terima</p>
                          <p className="font-bold text-slate-800 mt-0.5">{p.followUpFacility || 'Fasilitas belum diisi'}</p>
                          <p className="text-slate-500 mt-0.5">Pendamping: {p.caregiverName || '-'}</p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs uppercase tracking-wider font-bold text-slate-700">Tren Vital Sign</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">Chart line 5 data terakhir agar petugas tidak perlu buka detail.</p>
                          </div>
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700">5 Data Terakhir</span>
                        </div>
                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-3 shadow-sm shadow-rose-100/70">
                            <p className="text-xs uppercase font-bold text-rose-700">Sistolik</p>
                            <p className={`text-lg font-bold mt-1 ${p.sys >= 140 ? 'text-red-600' : 'text-slate-800'}`}>{p.sys} <span className="text-xs font-medium text-slate-400">mmHg</span></p>
                            <div className="mt-2">
                              <Sparkline data={p.vitalHistory?.slice(-5).map((v) => v.sys)} color={p.sys >= 140 ? '#dc2626' : '#0d9488'} width={140} height={30} threshold={140} />
                            </div>
                            <p className="text-xs text-rose-700/80 mt-1">Target: &lt;140</p>
                          </div>
                          <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 shadow-sm shadow-amber-100/70">
                            <p className="text-xs uppercase font-bold text-amber-700">Diastolik</p>
                            <p className={`text-lg font-bold mt-1 ${p.dia >= 90 ? 'text-red-600' : 'text-slate-800'}`}>{p.dia} <span className="text-xs font-medium text-slate-400">mmHg</span></p>
                            <div className="mt-2">
                              <Sparkline data={p.vitalHistory?.slice(-5).map((v) => v.dia)} color={p.dia >= 90 ? '#dc2626' : '#0d9488'} width={140} height={30} threshold={90} />
                            </div>
                            <p className="text-xs text-amber-700/80 mt-1">Target: &lt;90</p>
                          </div>
                          <div className="rounded-xl border border-blue-200 bg-blue-50/90 p-3 shadow-sm shadow-blue-100/70">
                            <p className="text-xs uppercase font-bold text-blue-700">GDS</p>
                            <p className={`text-lg font-bold mt-1 ${p.gds >= 200 ? 'text-red-600' : p.gds < 70 ? 'text-orange-600' : 'text-slate-800'}`}>{p.gds} <span className="text-xs font-medium text-slate-400">mg/dL</span></p>
                            <div className="mt-2">
                              <Sparkline data={p.vitalHistory?.slice(-5).map((v) => v.gds)} color={p.gds >= 200 ? '#dc2626' : '#2563eb'} width={140} height={30} threshold={200} />
                            </div>
                            <p className="text-xs text-blue-700/80 mt-1">Target: 70-200</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${followUpStatus.tone}`}>{followUpStatus.label}</span>
                        <span className="inline-flex px-2 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-700">LACE {p.laceScore ?? '-'}</span>
                        {referralBadgeMeta && (
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${referralBadgeMeta.tone}`}>
                            {referralBadgeMeta.shortLabel}{latestReferral?.destination?.hospitalName ? ` • ${latestReferral.destination.hospitalName}` : ''}
                          </span>
                        )}
                        {expeditedControlSlaMeta && <span className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${expeditedControlSlaMeta.tone}`}>{expeditedControlSlaMeta.label}</span>}
                        {puskesmasMedicationCount > 0 && <span className="inline-flex px-2 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-700">{puskesmasMedicationCount} obat Puskesmas</span>}
                        {patientOpenAlerts.length > 0 && <span className="inline-flex px-2 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">{patientOpenAlerts.length} alert aktif</span>}
                        {postClosedActivityMeta.value !== 'NONE' && <span className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${postClosedActivityMeta.tone}`}>{postClosedActivityMeta.label}</span>}
                      </div>

                      {postClosedActivityMeta.value !== 'NONE' ? (
                        <div className={`rounded-xl px-3 py-2 text-[13px] ${postClosedActivityMeta.value === 'REOPENED' ? 'border border-rose-200 bg-rose-100 text-rose-900 shadow-sm shadow-rose-100/80' : postClosedActivityMeta.value === 'MANUAL_REVIEW' ? 'border border-amber-200 bg-amber-100 text-amber-900 shadow-sm shadow-amber-100/80' : 'border border-dashed border-slate-200 bg-slate-50 text-slate-600'}`}>
                          {postClosedActivityMeta.helper}
                        </div>
                      ) : null}

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => setSelectedPatient(p)}
                          className="px-2.5 py-1.5 text-[13px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> Detail
                        </button>
                        <button
                          onClick={() => focusOutreachForm(p.id)}
                          className="px-2.5 py-1.5 text-[13px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors inline-flex items-center gap-1"
                        >
                          <PhoneOutgoing className="w-3 h-3" /> Buka Form
                        </button>
                        {patientOpenAlerts[0] && (
                          <button
                            onClick={() => openResolveDialog([patientOpenAlerts[0]], p.name)}
                            className="px-2.5 py-1.5 text-[13px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors inline-flex items-center gap-1"
                          >
                            <CheckSquare className="w-3 h-3" /> Tutup Alert
                          </button>
                        )}
                      </div>
                    </div>

                    <details className="group border-t border-slate-200 bg-slate-100/90">
                      <summary className="list-none cursor-pointer px-3 sm:px-4 py-2.5 flex items-center justify-between gap-3 bg-slate-100/95 hover:bg-slate-100 transition-colors">
                        <div>
                          <p className="text-[13px] font-bold uppercase tracking-wider text-slate-700">Koordinasi Ringkas</p>
                          <p className="text-xs text-slate-600 mt-0.5">Status, catatan, dan isu serah terima pasien.</p>
                        </div>
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-sm transition group-open:border-teal-300 group-open:bg-teal-50 group-open:text-teal-700">
                          <ChevronDown className="w-3 h-3 transition-transform group-open:rotate-180" />
                        </span>
                      </summary>
                      <div className="px-3 sm:px-4 pb-3 space-y-2.5 border-t border-slate-200">
                        <div className="pt-3 grid sm:grid-cols-2 gap-2 text-[13px]">
                          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                            <p className="text-slate-500">Checklist transisi</p>
                            <p className="font-bold text-slate-800 mt-0.5">{p.dischargeChecklist?.length || 0}/{p.educationChecklist?.length || 0}</p>
                            <p className="text-slate-500 mt-0.5">Update {p.lastUpdate}</p>
                          </div>
                          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                            <p className="text-slate-500">Isu utama</p>
                            {transitionIssues.length ? (
                              <div className="mt-0.5 space-y-0.5">
                                {transitionIssues.slice(0, 2).map((issue) => <p key={issue} className="font-medium text-orange-600">{issue}</p>)}
                              </div>
                            ) : (
                              <p className="font-medium text-emerald-600 mt-0.5">Serah terima dasar sudah lengkap</p>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs uppercase tracking-wider font-bold text-slate-700 mb-1">Status koordinasi</label>
                          <div className="relative">
                            <select value={p.workflowStatus || workflowStatus.value} onChange={(event) => handlePuskesmasWorkflowStatusChange(p, event.target.value)} className={`${coordinationFieldClassName} ${getWorkflowStatusFieldTone(p.workflowStatus || workflowStatus.value)} appearance-none pr-10`} disabled={saveState.saving}>
                              {puskesmasWorkflowStatusOptions.map((option) => (
                                <option key={`${p.id}-${option.value}`} value={option.value}>{option.label}</option>
                              ))}
                            </select>
                            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-600">
                              <ChevronDown className="h-4 w-4" />
                            </span>
                          </div>
                        </div>

                        {renderKaderAssignmentControl(p, saveState)}

                        <div>
                          <label className="block text-xs uppercase tracking-wider font-bold text-slate-700 mb-1">Catatan singkat</label>
                          <textarea
                            defaultValue={p.workflowNote || workflowStatus.note}
                            onBlur={(event) => handlePuskesmasWorkflowNoteChange(p, event.target.value)}
                            className={coordinationTextareaClassName}
                            placeholder="Catatan follow-up atau kendala koordinasi"
                          />
                        </div>

                        <p className={`text-[13px] ${saveState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-slate-500'}`}>
                          {saveState.saving ? 'Menyimpan koordinasi...' : saveState.message || 'Perubahan status dan catatan koordinasi bisa diperbarui di sini.'}
                        </p>
                      </div>
                    </details>
                  </article>
                );
              })}
            </div>

            <div className="hidden 2xl:block overflow-x-auto">
              <table className="w-full text-left text-[13px] text-slate-600">
                <thead className="bg-slate-100/50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="p-3 font-semibold whitespace-nowrap">Pasien & NIK</th>
                    <th className="p-3 font-semibold">Diagnosis & Risiko</th>
                    <th className="p-3 font-semibold whitespace-nowrap">Vital + Line Chart</th>
                    <th className="p-3 font-semibold">Tindak Lanjut & Koordinasi</th>
                    <th className="p-3 font-semibold whitespace-nowrap">Kontrol & Update</th>
                    <th className="p-3 font-semibold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedPatients.map(p => {
                    const patientOpenAlerts = getDisplayPatientOpenAlerts(p.id);
                    const appointmentDelta = getAppointmentDelta(p);
                    const followUpStatus = getDisplayPatientFollowUpStatus(p);
                    const workflowStatus = getPuskesmasWorkflowStatus(p);
                    const expeditedControlSlaMeta = getExpeditedControlSlaMeta(p);
                    const puskesmasMedicationCount = getPuskesmasMedicationCount(p);
                    const latestReferral = getDisplayPatientLatestReferral(p);
                    const referralBadgeMeta = latestReferral ? getReferralStatusMeta(latestReferral.status) : null;
                    const saveState = workflowSaveState[p.id] || { saving: false, message: '' };
                    const postClosedActivityMeta = getDisplayPostClosedActivityMeta(p);
                    const workflowRowTone = postClosedActivityMeta.value === 'REOPENED'
                      ? 'bg-rose-100/70 hover:bg-rose-100'
                      : postClosedActivityMeta.value === 'MANUAL_REVIEW'
                        ? 'bg-amber-100/60 hover:bg-amber-100/80'
                        : workflowStatus.value === 'awaiting_puskesmas'
                          ? 'bg-red-50/60 hover:bg-red-50'
                          : workflowStatus.value === 'followup_active'
                            ? 'bg-emerald-50/40 hover:bg-emerald-50/60'
                            : workflowStatus.value === 'sync_pending'
                              ? 'bg-amber-50/40 hover:bg-amber-50/60'
                              : workflowStatus.value === 'closed'
                                ? 'bg-violet-50/40 hover:bg-violet-50/60'
                                : 'hover:bg-slate-50';
                    const transitionIssues = [
                      !p.followUpFacility ? 'Fasilitas kontrol lanjutan belum ada' : null,
                      !p.caregiverName ? 'Pendamping belum diisi' : null,
                      !p.carePlan ? 'Rencana perawatan belum lengkap' : null,
                    ].filter(Boolean);
                    return (
                      <tr key={p.id} className={`transition-colors ${workflowRowTone}`}>
                        <td className="p-3 align-top">
                          <p className="font-semibold text-slate-800">{p.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">NIK: {p.nik}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{p.phone}</p>
                          <p className="text-xs text-slate-500 mt-1">Pendamping: <span className="font-medium text-slate-700">{p.caregiverName || '-'}</span></p>
                          <span className={`inline-flex mt-2 px-2 py-0.5 rounded-full text-xs font-bold ${followUpStatus.tone}`}>{followUpStatus.label}</span>
                          {referralBadgeMeta && <span className={`inline-flex mt-2 ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${referralBadgeMeta.tone}`}>{referralBadgeMeta.shortLabel}</span>}
                          {expeditedControlSlaMeta && <span className={`inline-flex mt-2 ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${expeditedControlSlaMeta.tone}`}>{expeditedControlSlaMeta.label}</span>}
                          {puskesmasMedicationCount > 0 && <span className="inline-flex mt-2 ml-2 px-2 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-700">{puskesmasMedicationCount} obat Puskesmas</span>}
                          {postClosedActivityMeta.value !== 'NONE' && <span className={`inline-flex mt-2 ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${postClosedActivityMeta.tone}`}>{postClosedActivityMeta.label}</span>}
                          {latestReferral?.destination?.hospitalName && <p className="mt-2 text-[13px] text-slate-500">Rujukan terakhir: <span className="font-semibold text-slate-700">{latestReferral.destination.hospitalName}</span></p>}
                          {postClosedActivityMeta.value !== 'NONE' && <p className="mt-2 text-[13px] text-slate-500">{postClosedActivityMeta.helper}</p>}
                        </td>
                        <td className="p-3 align-top">
                          <p className="font-medium text-slate-800 mb-1">{p.diagnosis}</p>
                          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold tracking-wide uppercase ${
                            p.risk === 'TINGGI'
                              ? 'bg-red-100 text-red-700 border border-red-200'
                              : p.risk === 'SEDANG'
                                ? 'bg-amber-100 text-amber-700 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}>{p.risk}</span>
                          <p className="mt-2 text-xs text-slate-500 line-clamp-2">{p.carePlan || 'Rencana perawatan belum tersedia.'}</p>
                          {patientOpenAlerts.length > 0 && (
                            <p className="mt-2 text-xs font-medium text-red-600">{patientOpenAlerts.length} alert aktif perlu follow-up.</p>
                          )}
                        </td>
                        <td className="p-3 align-top">
                          <div className="grid gap-3 min-w-[170px]">
                            <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-2.5">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-xs text-rose-700 font-bold w-14">Sistolik</span>
                                <span className={`font-bold text-xs ${p.sys >= 140 ? 'text-red-600' : 'text-slate-800'}`}>{p.sys}</span>
                              </div>
                              <Sparkline data={p.vitalHistory?.slice(-5).map(v => v.sys)} color={p.sys >= 140 ? '#dc2626' : '#0d9488'} width={120} height={24} threshold={140} />
                            </div>
                            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-2.5">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-xs text-amber-700 font-bold w-14">Diastolik</span>
                                <span className={`font-bold text-xs ${p.dia >= 90 ? 'text-red-600' : 'text-slate-800'}`}>{p.dia}</span>
                              </div>
                              <Sparkline data={p.vitalHistory?.slice(-5).map(v => v.dia)} color={p.dia >= 90 ? '#dc2626' : '#0d9488'} width={120} height={24} threshold={90} />
                            </div>
                            <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-2.5">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-xs text-blue-700 font-bold w-14">GDS</span>
                                <span className={`font-bold text-xs ${p.gds >= 200 || p.gds < 70 ? 'text-red-600' : 'text-slate-800'}`}>{p.gds}</span>
                              </div>
                              <Sparkline data={p.vitalHistory?.slice(-5).map(v => v.gds)} color={p.gds >= 200 ? '#dc2626' : '#2563eb'} width={120} height={24} threshold={200} />
                            </div>
                          </div>
                        </td>
                        <td className="p-3 align-top">
                          <div className="space-y-3 text-xs min-w-[240px]">
                            <p className="text-slate-500">Fasilitas: <span className="font-medium text-slate-700">{p.followUpFacility || '-'}</span></p>
                            <p className="text-slate-500">Checklist: <span className="font-medium text-slate-700">{p.dischargeChecklist?.length || 0}/{p.educationChecklist?.length || 0}</span></p>
                            {transitionIssues.length ? (
                              <div className="space-y-1">
                                {transitionIssues.slice(0, 2).map((issue) => <p key={issue} className="text-orange-600 font-medium">{issue}</p>)}
                              </div>
                            ) : (
                              <p className="text-emerald-600 font-medium">Serah terima dasar sudah lengkap</p>
                            )}
                            <div>
                              <label className="block text-xs uppercase tracking-wider font-bold text-slate-700 mb-1">Status koordinasi</label>
                              <div className="relative">
                                <select value={p.workflowStatus || workflowStatus.value} onChange={(event) => handlePuskesmasWorkflowStatusChange(p, event.target.value)} className={`${coordinationFieldClassName} ${getWorkflowStatusFieldTone(p.workflowStatus || workflowStatus.value)} appearance-none pr-10`} disabled={saveState.saving}>
                                  {puskesmasWorkflowStatusOptions.map((option) => (
                                    <option key={`${p.id}-${option.value}`} value={option.value}>{option.label}</option>
                                  ))}
                                </select>
                                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-600">
                                  <ChevronDown className="h-4 w-4" />
                                </span>
                              </div>
                            </div>
                            {renderKaderAssignmentControl(p, saveState, true)}
                            <div>
                              <label className="block text-xs uppercase tracking-wider font-bold text-slate-700 mb-1">Catatan singkat</label>
                              <textarea
                                defaultValue={p.workflowNote || workflowStatus.note}
                                onBlur={(event) => handlePuskesmasWorkflowNoteChange(p, event.target.value)}
                                className={coordinationTextareaClassName}
                                placeholder="Catatan follow-up atau kendala koordinasi"
                              />
                            </div>
                            <p className={`text-[13px] ${saveState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-slate-500'}`}>
                              {saveState.saving ? 'Menyimpan koordinasi...' : saveState.message || 'Status dan catatan koordinasi bisa diperbarui langsung di sini.'}
                            </p>
                          </div>
                        </td>
                        <td className="p-3 align-top text-[13px] text-slate-500">
                          <p>{p.lastUpdate}</p>
                          <p className="mt-1 font-medium text-blue-600">Kontrol: {p.appointmentDate || '-'}</p>
                          <p className="mt-1 text-slate-500">
                            {appointmentDelta === null ? 'Jadwal belum ada' : appointmentDelta < 0 ? `${Math.abs(appointmentDelta)} hari terlewat` : `${appointmentDelta} hari lagi`}
                          </p>
                          <span className={`inline-flex mt-2 px-2 py-0.5 rounded-full text-xs font-bold ${workflowStatus.tone}`}>{workflowStatus.label}</span>
                        </td>
                        <td className="p-3 align-top text-center">
                          <div className="flex flex-col gap-2 items-center">
                            <button
                              onClick={() => setSelectedPatient(p)}
                              className="px-3 py-1.5 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> Detail
                            </button>
                            <button
                              onClick={() => focusOutreachForm(p.id)}
                              className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors inline-flex items-center gap-1"
                            >
                              <PhoneOutgoing className="w-3.5 h-3.5" /> Buka Form Outreach
                            </button>
                            {patientOpenAlerts[0] && (
                              <button
                                onClick={() => openResolveDialog([patientOpenAlerts[0]], p.name)}
                                className="px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors inline-flex items-center gap-1"
                              >
                                <CheckSquare className="w-3.5 h-3.5" /> Tutup Alert
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {groupedFilteredPatients.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <p className="text-[13px] text-slate-500">
                  Menampilkan {filteredPatientsWithPostClosedActivity.length === 0 ? 0 : ((patientPage - 1) * patientPageSize) + 1}-{Math.min(patientPage * patientPageSize, filteredPatientsWithPostClosedActivity.length)} dari {filteredPatientsWithPostClosedActivity.length} pasien.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                  <label className="flex items-center gap-2 text-[13px] text-slate-500">
                    <span>Item per halaman</span>
                    <select
                      value={patientPageSize}
                      onChange={(event) => {
                        setPatientPageSize(Number(event.target.value));
                        setPatientPage(1);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[13px] font-medium text-slate-700 outline-none focus:border-teal-500"
                    >
                      {PAGE_SIZE_OPTIONS.map((option) => (
                        <option key={`patient-page-size-${option}`} value={option}>{option}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {patientTotalPages > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPatientPage((page) => Math.max(1, page - 1))}
                      disabled={patientPage === 1}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Sebelumnya
                    </button>
                    {getVisiblePageNumbers(patientPage, patientTotalPages).map((page) => (
                      <button
                        key={`patient-page-${page}`}
                        type="button"
                        onClick={() => setPatientPage(page)}
                        className={`min-w-8 rounded-lg px-2.5 py-1.5 text-[13px] font-bold transition-colors ${patientPage === page ? 'bg-teal-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'}`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPatientPage((page) => Math.min(patientTotalPages, page + 1))}
                      disabled={patientPage === patientTotalPages}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Berikutnya
                    </button>
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
          )}
        </>
      )}

      {puskesmasSubmenu === 'sync' && (
        <div className="grid xl:grid-cols-[1.05fr_0.95fr] gap-6 items-start">
          <div id="puskesmas-sync" className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
              <h2 className="font-bold text-slate-800 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-purple-500" /> Log Sinkronisasi Data (Terbaru)
              </h2>
              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold">{syncLog.length} entries</span>
            </div>
            <div className="divide-y divide-slate-100 max-h-[200px] overflow-y-auto">
              {syncLog.slice(0, 8).map(entry => (
                <div key={entry.id} className={`px-6 py-3 flex items-center gap-4 text-sm hover:bg-slate-50 transition-colors ${entry.status === 'FAILED' ? 'bg-red-50/40' : ''}`}>
                  <div className={`w-2 h-2 rounded-full shrink-0 ${entry.type === 'ALERT' ? 'bg-red-500' : entry.type === 'DISCHARGE' ? 'bg-blue-500' : 'bg-green-500'}`}></div>
                  <span className="text-xs text-slate-400 font-mono w-32 shrink-0">{entry.timestamp}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">{entry.from}</span>
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                    <span className="text-xs font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">{entry.to}</span>
                  </div>
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded uppercase ${
                    entry.type === 'ALERT' ? 'bg-red-100 text-red-700' : entry.type === 'DISCHARGE' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                  }`}>{entry.type}</span>
                  <span className="text-xs text-slate-600 truncate flex-1">{entry.patient}: {entry.detail}</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${entry.status === 'FAILED' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'}`}>{entry.status || 'DONE'}</span>
                </div>
              ))}
            </div>
          </div>
          <aside className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Status Integrasi</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4">
                  <p className="text-xs uppercase tracking-wider font-bold text-emerald-600">Sukses</p>
                  <p className="text-3xl font-black text-emerald-700 mt-1">{syncSuccessCount}</p>
                </div>
                <div className="rounded-xl bg-red-50 border border-red-100 p-4">
                  <p className="text-xs uppercase tracking-wider font-bold text-red-600">Gagal</p>
                  <p className="text-3xl font-black text-red-700 mt-1">{syncFailures.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Failure Queue</p>
              <div className="space-y-3">
                {syncFailures.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="rounded-xl bg-red-50 border border-red-100 p-4 text-sm">
                    <p className="font-bold text-red-800">{entry.patient}</p>
                    <p className="text-xs text-red-600 mt-1">{entry.timestamp} • {entry.type}</p>
                    <p className="text-red-700 mt-2">{entry.detail}</p>
                  </div>
                ))}
                {syncFailures.length === 0 && <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-500">Tidak ada sync failure saat ini.</div>}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Catatan Monitoring</p>
              <div className="space-y-3 text-sm">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <p className="font-bold text-slate-900">Validasi data masuk</p>
                  <p className="text-slate-500 mt-1">Pastikan entry gagal direview sebelum dilakukan resend atau koreksi manual.</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <p className="font-bold text-slate-900">Lacak pola kegagalan</p>
                  <p className="text-slate-500 mt-1">Bila failure berulang pada jenis data tertentu, gunakan log ini sebagai dasar tindak lanjut integrasi.</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {puskesmasSubmenu === 'patients' && patientPageTab === 'coordination' && (
        <div className="grid xl:grid-cols-[1.1fr_0.9fr] gap-4 items-start">
          <div className="bg-cyan-50/80 p-3 rounded-2xl shadow-sm border border-cyan-100 overflow-hidden">
             <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-3">
               <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
                <div>
                  <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-teal-500" /> Koordinasi Kasus Puskesmas
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Kelola status manual dan catatan kerja untuk setiap pasien transisi.</p>
                </div>
                <span className="text-xs bg-teal-100 text-teal-700 px-2 py-1 rounded-full font-bold">{filteredCoordinationPatientsWithPostClosedActivity.length} pasien</span>
              </div>

              <div className="px-4 py-3 bg-white">
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <button type="button" onClick={() => setCoordinationStatusFilter('ALL')} className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${coordinationStatusFilter === 'ALL' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
                    Semua status
                  </button>
                  {puskesmasWorkflowStatusOptions.map((option) => (
                    <button key={option.value} type="button" onClick={() => setCoordinationStatusFilter(option.value)} className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${coordinationStatusFilter === option.value ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
                      {option.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {postClosedActivityFilterOptions.map((option) => (
                    <button key={`coordination-post-closed-filter-${option.value}`} type="button" onClick={() => setPostClosedActivityFilter(option.value)} className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors ${postClosedActivityFilter === option.value ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
                      {option.label} <span className="ml-1 opacity-80">{postClosedActivityFilterCounts[option.value] || 0}</span>
                    </button>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-2 mt-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">Kontrol Dari Tanggal</label>
                    <input type="date" value={coordinationStartDate} onChange={(event) => setCoordinationStartDate(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] outline-none focus:border-teal-500 focus:bg-white" />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">Kontrol Sampai Tanggal</label>
                    <input type="date" value={coordinationEndDate} onChange={(event) => setCoordinationEndDate(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] outline-none focus:border-teal-500 focus:bg-white" />
                  </div>
                </div>
              </div>
             </div>

            <div className="space-y-3">
              {filteredCoordinationPatientsWithPostClosedActivity.map((patient) => {
                const workflowStatus = getPuskesmasWorkflowStatus(patient);
                const saveState = workflowSaveState[patient.id] || { saving: false, message: '' };
                const postClosedActivityMeta = getDisplayPostClosedActivityMeta(patient);

                return (
                  <div key={`coordination-${patient.id}`} className="px-4 py-3 grid lg:grid-cols-[0.9fr_1.1fr] gap-4 bg-white rounded-xl shadow-sm border border-slate-200">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold text-slate-900 text-[13px]">{patient.name}</p>
                        <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${patient.risk === 'TINGGI' ? 'bg-red-100 text-red-700' : patient.risk === 'SEDANG' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{patient.risk}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${workflowStatus.tone}`}>{workflowStatus.label}</span>
                        {postClosedActivityMeta.value !== 'NONE' ? <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${postClosedActivityMeta.tone}`}>{postClosedActivityMeta.label}</span> : null}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{patient.diagnosis} • {patient.followUpFacility || 'Fasilitas kontrol lanjutan belum diisi'}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="px-1.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 font-bold">{getPatientLaceSummary(patient)}</span>
                        <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">Alert aktif {getDisplayPatientOpenAlerts(patient.id).length}</span>
                        <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">Kontrol {patient.appointmentDate || '-'}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-2">{postClosedActivityMeta.value !== 'NONE' ? postClosedActivityMeta.helper : workflowStatus.note}</p>
                    </div>

                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Status Koordinasi</label>
                        <div className="relative">
                          <select value={patient.workflowStatus || workflowStatus.value} onChange={(event) => handlePuskesmasWorkflowStatusChange(patient, event.target.value)} className={`${coordinationFieldClassNameMd} ${getWorkflowStatusFieldTone(patient.workflowStatus || workflowStatus.value)} appearance-none pr-10`} disabled={saveState.saving}>
                            {puskesmasWorkflowStatusOptions.map((option) => (
                              <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                          </select>
                          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-600">
                            <ChevronDown className="h-4 w-4" />
                          </span>
                        </div>
                      </div>

                      {renderKaderAssignmentControl(patient, saveState)}

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Catatan Koordinasi</label>
                        <textarea
                          defaultValue={patient.workflowNote || workflowStatus.note}
                          onBlur={(event) => handlePuskesmasWorkflowNoteChange(patient, event.target.value)}
                          className={coordinationTextareaClassNameMd}
                          placeholder="Catat hasil review, rencana outreach, atau kendala koordinasi."
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className={`text-xs ${saveState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-slate-500'}`}>
                          {saveState.saving ? 'Menyimpan...' : saveState.message || 'Catatan otomatis tersimpan.'}
                        </div>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => focusOutreachForm(patient.id)} className="rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 px-2.5 py-1.5 text-xs font-bold text-teal-700 transition-colors">
                            Outreach
                          </button>
                          <button type="button" onClick={() => setSelectedPatient(patient)} className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition-colors">
                            Detail
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {filteredCoordinationPatientsWithPostClosedActivity.length === 0 && <div className="px-4 py-6 bg-white rounded-xl text-center text-[13px] text-slate-500">Tidak ada pasien yang cocok untuk filter koordinasi saat ini.</div>}
            </div>
          </div>

          <aside className="space-y-4">
            <div className="bg-cyan-50/80 rounded-2xl border border-cyan-100 shadow-sm p-4">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
                <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Ringkasan Koordinasi</p>
                <div className="space-y-2 text-[13px]">
                  {puskesmasWorkflowStatusOptions.map((option) => {
                    const total = groupedFilteredCoordinationPatients.filter((patient) => (patient.workflowStatus || getPuskesmasWorkflowStatus(patient).value) === option.value).length;

                    return (
                      <div key={option.value} className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{option.label}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{option.note}</p>
                        </div>
                        <span className="text-lg font-bold text-slate-900">{total}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
                <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Filter Tanggal Aktif</p>
                <div className="space-y-2 text-[13px]">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="font-bold text-slate-900">Rentang kontrol</p>
                    <p className="text-slate-500 mt-0.5">{coordinationStartDate || coordinationEndDate ? `${coordinationStartDate || 'Awal'} s.d. ${coordinationEndDate || 'Akhir'}` : 'Semua tanggal kontrol ditampilkan.'}</p>
                  </div>
                  <button type="button" onClick={() => { setCoordinationStartDate(''); setCoordinationEndDate(''); setCoordinationStatusFilter('ALL'); }} className="w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-[13px] font-bold text-slate-700 transition-colors">
                    Reset filter koordinasi
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Panduan Status</p>
                <div className="space-y-2 text-[13px]">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="font-bold text-slate-900">Menunggu asesmen Puskesmas</p>
                    <p className="text-slate-500 mt-0.5">Gunakan untuk kasus baru, pasien mendesak, atau pasien terlambat kontrol yang belum ditinjau tim.</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="font-bold text-slate-900">Tindak lanjut berjalan</p>
                    <p className="text-slate-500 mt-0.5">Pilih saat telemonitoring, kunjungan rumah, atau review obat sedang aktif berjalan.</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="font-bold text-slate-900">Kasus ditutup</p>
                    <p className="text-slate-500 mt-0.5">Gunakan bila episode transisi selesai dan monitoring khusus sudah tidak dibutuhkan.</p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {puskesmasSubmenu === 'reports' && (
        <PuskesmasReportsSection
          puskesmasPrintHeader={puskesmasPrintHeader}
          puskesmasReportRiskFilter={puskesmasReportRiskFilter}
          setPuskesmasReportRiskFilter={setPuskesmasReportRiskFilter}
          puskesmasReportStatusFilter={puskesmasReportStatusFilter}
          setPuskesmasReportStatusFilter={setPuskesmasReportStatusFilter}
          puskesmasReportPostClosedActivityFilter={puskesmasReportPostClosedActivityFilter}
          setPuskesmasReportPostClosedActivityFilter={setPuskesmasReportPostClosedActivityFilter}
          puskesmasReportFacilityFilter={puskesmasReportFacilityFilter}
          setPuskesmasReportFacilityFilter={setPuskesmasReportFacilityFilter}
          puskesmasReportTherapyFilter={puskesmasReportTherapyFilter}
          setPuskesmasReportTherapyFilter={setPuskesmasReportTherapyFilter}
          puskesmasReportStartDate={puskesmasReportStartDate}
          setPuskesmasReportStartDate={setPuskesmasReportStartDate}
          puskesmasReportEndDate={puskesmasReportEndDate}
          setPuskesmasReportEndDate={setPuskesmasReportEndDate}
          puskesmasFacilityOptions={puskesmasFacilityOptions}
          puskesmasReportSummary={puskesmasReportSummary}
          puskesmasReportPatients={puskesmasReportPatients}
          puskesmasTherapyReportEntries={puskesmasTherapyReportEntries}
          puskesmasReportByFacility={puskesmasReportByFacility}
          expeditedControlReportQueue={expeditedControlReportQueue}
          getPuskesmasReportStatus={getPuskesmasReportStatus}
          getExpeditedControlSlaMeta={getExpeditedControlSlaMeta}
          getAppointmentDelta={getAppointmentDelta}
          getPatientFollowUpStatus={getPatientFollowUpStatus}
          getPostClosedActivityMeta={getPostClosedActivityMeta}
          getPatientOpenAlerts={getPatientOpenAlerts}
          hasCriticalVitals={hasCriticalVitals}
          getPuskesmasTherapyChangeCount={getPuskesmasTherapyChangeCount}
          onOpenPatientDetail={setSelectedPatient}
          onOpenPatientOutreach={focusOutreachForm}
        />
      )}

      {puskesmasSubmenu === 'settings' && (
        <PuskesmasSettingsSection
          currentUser={currentUser}
          profileSettings={profileSettings}
          setProfileSettings={setProfileSettings}
          handleProfileSettingsSubmit={handleProfileSettingsSubmit}
          settingsSavedMessage={settingsSavedMessage}
          isSavingProfile={isSavingProfile}
          setPuskesmasSubmenu={setPuskesmasSubmenu}
        />
      )}

      {selectedPatient && (
        <PatientDetailModal
          patient={selectedPatient}
          alerts={alerts}
          syncLog={syncLog}
          onUpdatePuskesmasMedication={onUpdatePuskesmasMedication}
          onStopPuskesmasMedication={onStopPuskesmasMedication}
          onReactivatePuskesmasMedication={onReactivatePuskesmasMedication}
          onClose={() => setSelectedPatient(null)}
        />
      )}

      {kaderPickerState.open && kaderPickerState.patient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-5">
              <div className="min-w-0">
                <p className="text-[13px] uppercase tracking-[0.12em] font-bold text-slate-500">Penugasan Kader</p>
                <h3 className="mt-2 text-xl font-black text-slate-900 break-words">{kaderPickerState.patient.name}</h3>
                <p className="mt-2 text-sm text-slate-500 break-words">Fasilitas kontrol lanjutan: {kaderPickerState.patient.followUpFacility || 'Belum diisi'}</p>
              </div>
              <button type="button" onClick={closeKaderPicker} className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-100 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div className="rounded-2xl border border-teal-100 bg-teal-50 px-4 py-3">
                <p className="text-sm font-bold text-teal-900">Cari kader berdasarkan nama atau username.</p>
                <p className="mt-1 text-xs text-teal-700">Dokter atau perawat Puskesmas tidak perlu menggulir dropdown panjang saat jumlah kader di unit mencapai puluhan.</p>
              </div>

              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <input
                  type="text"
                  value={kaderPickerState.query}
                  onChange={(event) => setKaderPickerState((prev) => ({ ...prev, query: event.target.value }))}
                  placeholder="Cari kader: nama, username, atau unit"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500"
                />
                <button
                  type="button"
                  onClick={() => handleKaderPickerAssign('')}
                  className="rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-3 text-sm font-bold text-rose-700 transition-colors"
                >
                  Lepas Penugasan
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between gap-3 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                  <p>{filteredAssignableKaders.length} kader cocok dengan pencarian</p>
                  <p>Kader saat ini: {kaderPickerState.patient.assignedKaderName || kaderPickerState.patient.assignedKaderUsername || 'Belum ada'}</p>
                </div>
                <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
                  {filteredAssignableKaders.length > 0 ? filteredAssignableKaders.map((kader) => {
                    const isCurrentAssignee = Number(kader.id) === Number(kaderPickerState.patient.assignedKaderUserId || 0);
                    return (
                      <button
                        key={`picker-kader-${kader.id}`}
                        type="button"
                        onClick={() => handleKaderPickerAssign(kader.id)}
                        className={`w-full px-4 py-3 text-left transition-colors ${isCurrentAssignee ? 'bg-teal-50 hover:bg-teal-100' : 'bg-white hover:bg-slate-50'}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 break-words">{kader.displayName || kader.username}</p>
                            <p className="mt-1 text-xs text-slate-500 break-words">@{kader.username}</p>
                            <p className="mt-1 text-xs text-slate-500 break-words">Unit: {kader.profileSettings?.unitName || '-'}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${isCurrentAssignee ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-600'}`}>
                            {isCurrentAssignee ? 'PIC aktif' : 'Pilih'}
                          </span>
                        </div>
                      </button>
                    );
                  }) : (
                    <div className="px-4 py-6 text-sm text-slate-500">Tidak ada kader yang cocok. Coba kata kunci lain atau kosongkan pencarian.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <ResolveAlertDialog
        open={resolveDialog.open}
        patientName={resolveDialog.patientName}
        alerts={resolveDialog.alerts}
        episode={resolveDialog.episode}
        submitting={resolveDialog.submitting}
        errorMessage={resolveDialog.error}
        onSubmit={submitResolveDialog}
        onClose={closeResolveDialog}
      />
    </div>
  );
}

// ============================================================================
// MODUL 3: KADER (SIMULASI APLIKASI SELULER)
// ============================================================================