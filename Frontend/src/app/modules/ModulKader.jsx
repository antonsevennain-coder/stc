import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Bell, Calendar, CheckCircle, ClipboardCheck, History, Home, LogOut, RefreshCw, ShieldAlert, UserX, XCircle } from 'lucide-react';
import { getMedicationAdministrationCopy, normalizeMedicationRoute } from '../medicationRoutes';
import useModuleNotifications from '../useModuleNotifications';
import KaderHistorySection from './KaderHistorySection';
import KaderHomeSection from './KaderHomeSection';
import KaderVisitSection from './KaderVisitSection';
import ModuleNotificationCenter from './ModuleNotificationCenter';
import { nilaiAtauKosong, periksaNilaiKlinis } from '../clinicalRanges';
import {
  DANGER_SYMPTOMS,
  DEFAULT_VITALS,
  MOBILE_NAV_ITEMS,
  VISIT_STATUS,
  formatVisitDate,
  getAlertSeverityTone,
  getDefaultVisitStatus,
  getAppointmentDayMeta,
  getLatestVitalSummary,
  getQueueOrder,
  getRiskTone,
  getVisitProgress,
  getVisitStatusMeta,
  isAppointmentOverdue,
  isAppointmentToday,
  isAppointmentTomorrow,
  safeJsonParse,
} from './kaderModuleShared';

const VISIT_QUEUE_STORAGE_KEY = 'stc-kader-visit-queue';
const NOTIFICATION_HISTORY_STORAGE_KEY = 'stc-kader-notification-history';
const KADER_ASSIGNMENT_HISTORY_STORAGE_KEY = 'stc-kader-assignment-history';

const HOME_QUEUE_FILTER = {
  ALL: 'ALL',
  ESCALATED: 'ESCALATED',
  OVERDUE: 'OVERDUE',
  DONE: 'DONE',
};

const navIconMap = {
  home: Home,
  visit: ClipboardCheck,
  history: History,
};

function createTimestamp() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getMedicationEntryKey(medication, index) {
  return String(medication?.id || `${medication?.name || 'med'}-${index}`);
}

function buildMedicationAdherenceState(medications = [], currentState = {}) {
  return Object.fromEntries(
    medications.map((medication, index) => {
      const key = getMedicationEntryKey(medication, index);
      const currentEntry = currentState[key];

      return [key, {
        status: currentEntry?.status || 'Ya',
        reason: currentEntry?.reason || '',
      }];
    }),
  );
}

function buildMedicationAdherenceSummary(medications = [], medicationAdherence = {}) {
  const normalizedState = buildMedicationAdherenceState(medications, medicationAdherence);
  const nonAdherentEntries = medications
    .map((medication, index) => {
      const key = getMedicationEntryKey(medication, index);
      const entry = normalizedState[key] || { status: 'Ya', reason: '' };
      return {
        key,
        medication,
        status: entry.status,
        reason: entry.reason,
      };
    })
    .filter((entry) => entry.status === 'Tidak');

  return {
    medicationAdherence: normalizedState,
    overallAdherence: nonAdherentEntries.length > 0 ? 'Tidak' : 'Ya',
    combinedReason: nonAdherentEntries.length > 0
      ? nonAdherentEntries.map((entry) => `${entry.medication.name}: ${entry.reason || 'Tidak disebutkan'}`).join(' | ')
      : '',
    nonAdherentEntries,
  };
}

function readStoredVisitQueue() {
  if (typeof window === 'undefined') {
    return {};
  }

  return safeJsonParse(window.localStorage.getItem(VISIT_QUEUE_STORAGE_KEY), {});
}

function readStoredNotificationHistory() {
  if (typeof window === 'undefined') {
    return [];
  }

  return safeJsonParse(window.localStorage.getItem(NOTIFICATION_HISTORY_STORAGE_KEY), []);
}

function readStoredAssignmentHistory() {
  if (typeof window === 'undefined') {
    return {};
  }

  return safeJsonParse(window.localStorage.getItem(KADER_ASSIGNMENT_HISTORY_STORAGE_KEY), {});
}

function getAssignmentHistoryKey(currentUser) {
  const userId = currentUser?.id || currentUser?.sub || '';
  const username = currentUser?.username || 'kader';
  return `${username}:${userId}`;
}

function buildNotificationSignals({ escalatedPatients, overduePatients, todayControlPatients }) {
  return [
    escalatedPatients.length > 0
      ? {
          id: 'kader-escalation',
          signature: `kader-escalation:${escalatedPatients.map((patient) => patient.id).join(',')}`,
          tone: 'danger',
          label: 'Eskalasi',
          title: 'Pasien perlu eskalasi',
          message: `${escalatedPatients.length} pasien berstatus perlu eskalasi dan harus diprioritaskan hari ini.`,
          actionLabel: `Buka ${escalatedPatients[0].name}`,
          targetScreen: 'visit',
          patientId: String(escalatedPatients[0].id),
        }
      : null,
    overduePatients.length > 0
      ? {
          id: 'kader-overdue',
          signature: `kader-overdue:${overduePatients.map((patient) => patient.id).join(',')}`,
          tone: 'warning',
          label: 'Kontrol lewat',
          title: 'Kontrol pasien terlewat',
          message: `${overduePatients.length} pasien sudah melewati jadwal kontrol dan perlu tindak lanjut cepat.`,
          actionLabel: `Buka ${overduePatients[0].name}`,
          targetScreen: 'history',
          patientId: String(overduePatients[0].id),
        }
      : null,
    todayControlPatients.length > 0
      ? {
          id: 'kader-today-control',
          signature: `kader-today-control:${todayControlPatients.map((patient) => patient.id).join(',')}`,
          tone: 'info',
          label: 'Kontrol hari ini',
          title: 'Ada kontrol untuk hari ini',
          message: `${todayControlPatients.length} pasien dijadwalkan kontrol hari ini dan belum ditandai selesai.`,
          actionLabel: `Buka ${todayControlPatients[0].name}`,
          targetScreen: 'visit',
          patientId: String(todayControlPatients[0].id),
        }
      : null,
  ].filter(Boolean);
}

function buildAssignmentNotificationSignals(syncLog = [], currentUser = null) {
  const viewerId = Number(currentUser?.id || currentUser?.sub || 0);

  return syncLog
    .filter((entry) => {
      const detail = String(entry?.detail || '').trim();
      if (entry?.type !== 'WORKFLOW' || !/assignment kader|penugasan kader|ditugaskan ke kader|dialihkan ke kader|dialihkan ke daftar anda/i.test(detail)) {
        return false;
      }

      const targetUserId = Number(entry?.targetUserId || 0);
      return viewerId === 0 || targetUserId === 0 || targetUserId === viewerId;
    })
    .map((entry) => {
      const detail = String(entry.detail || '').trim();
      const isRemoval = /dilepas|dialihkan ke kader/i.test(detail);

      return {
        id: `kader-assignment-sync-${entry.id}`,
        signature: `kader-assignment-sync:${entry.id}`,
        tone: isRemoval ? 'info' : 'success',
        label: 'Penugasan',
        title: isRemoval ? 'Penugasan pasien diperbarui' : 'Ada penugasan pasien baru',
        message: entry.patient ? `${entry.patient}: ${detail}` : detail,
        actionLabel: 'Buka beranda kader',
        targetScreen: 'home',
        createdAt: entry.timestamp || createTimestamp(),
      };
    });
}

function buildNotificationHistory(previousHistory, signals) {
  const previousBySignature = new Map(previousHistory.map((item) => [item.signature, item]));
  const signalSignatures = new Set(signals.map((item) => item.signature));
  const persistentItems = previousHistory.filter((item) => !signalSignatures.has(item.signature));

  const refreshedSignals = signals.map((signal) => {
    const previousItem = previousBySignature.get(signal.signature);

    return previousItem
      ? {
          ...previousItem,
          ...signal,
        }
      : {
          ...signal,
          id: `${signal.id}-${Date.now()}`,
          createdAt: signal.createdAt || createTimestamp(),
          read: false,
        };
  });

  return [...persistentItems, ...refreshedSignals];
}

export default function ModulKader({ patients, alerts = [], syncLog = [], currentUser, evaluateHealthData, onUpdateVisitStatus, onRequestExpeditedControl, onLogout }) {
  const showDeviceShell = typeof window === 'undefined' || window.innerWidth >= 1024;
  const shellContainerClassName = showDeviceShell ? 'max-w-sm mx-auto' : 'w-full';
  const shellFrameClassName = showDeviceShell
    ? 'bg-slate-100 rounded-[2.5rem] shadow-2xl border-[8px] border-slate-800 overflow-hidden flex flex-col h-[750px] relative'
    : 'bg-slate-100 flex flex-col h-[var(--app-height,100dvh)] overflow-hidden relative';
  const mobileHeaderStyle = showDeviceShell ? undefined : { paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)' };
  const mobileFooterStyle = showDeviceShell ? undefined : { paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' };
  const [activeScreen, setActiveScreen] = useState('home');
  const [activeQueueFilter, setActiveQueueFilter] = useState(HOME_QUEUE_FILTER.ALL);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [vitals, setVitals] = useState(DEFAULT_VITALS);
  const [symptoms, setSymptoms] = useState([]);
  const [visitQueueState, setVisitQueueState] = useState(readStoredVisitQueue);
  const [visitConfirmationState, setVisitConfirmationState] = useState(null);
  const [visitSubmitFeedback, setVisitSubmitFeedback] = useState(null);
  const [expeditedControlSubmitFeedback, setExpeditedControlSubmitFeedback] = useState(null);
  const [isSubmittingVisit, setIsSubmittingVisit] = useState(false);
  const [expeditedControlDialog, setExpeditedControlDialog] = useState({ open: false, reason: '', preferredDate: '' });
  const [isSubmittingExpeditedControl, setIsSubmittingExpeditedControl] = useState(false);
  const [assignmentChangeBanner, setAssignmentChangeBanner] = useState(null);
  const previousPatientCountRef = useRef(null);
  const contentScrollRootRef = useRef(null);
  const expeditedFeedbackRef = useRef(null);
  const {
    notificationHistory,
    setNotificationHistory,
    isNotificationCenterOpen,
    setIsNotificationCenterOpen,
    unreadNotificationCount,
    clearNotificationHistory,
    markNotificationRead,
  } = useModuleNotifications({
    scopeAttribute: 'kader',
    enableToasts: false,
    markAllReadOnOpen: true,
    maxHistory: 8,
  });

  const selectedPatient = patients.find((patient) => patient.id === Number(selectedPatientId)) || patients[0] || null;
  const expeditedControlRequest = selectedPatient?.expeditedControlRequest || null;
  const expeditedControlStatusMeta = useMemo(() => {
    if (!expeditedControlRequest?.status) {
      return null;
    }

    switch (expeditedControlRequest.status) {
      case 'REQUESTED':
        return {
          label: 'Permintaan kontrol cepat sedang diproses',
          shortLabel: 'Diproses',
          tone: 'border-amber-200 bg-amber-50 text-amber-800',
          badgeClass: 'border border-amber-200 bg-amber-100 text-amber-800',
          icon: AlertTriangle,
          actionLabel: 'Menunggu respons',
          helperText: 'Puskesmas belum memberi keputusan. Pantau kondisi pasien sambil menunggu respons.',
        };
      case 'ACCEPTED':
        return {
          label: 'Puskesmas menyetujui kontrol cepat',
          shortLabel: 'Disetujui',
          tone: 'border-emerald-200 bg-emerald-50 text-emerald-800',
          badgeClass: 'border border-emerald-200 bg-emerald-100 text-emerald-800',
          icon: CheckCircle,
          actionLabel: 'Ajukan ulang',
          helperText: 'Pasien sudah masuk prioritas kontrol cepat. Pastikan keluarga mengetahui jadwal tindak lanjut.',
        };
      case 'RESCHEDULED':
        return {
          label: 'Kontrol cepat dijadwalkan ulang',
          shortLabel: 'Reschedule',
          tone: 'border-sky-200 bg-sky-50 text-sky-800',
          badgeClass: 'border border-sky-200 bg-sky-100 text-sky-800',
          icon: RefreshCw,
          actionLabel: 'Ajukan ulang',
          helperText: 'Ada jadwal baru dari Puskesmas. Pastikan pasien dan keluarga menerima pembaruan ini.',
        };
      case 'REFERRED':
        return {
          label: 'Kasus diarahkan ke rujukan lanjutan',
          shortLabel: 'Dirujuk',
          tone: 'border-rose-200 bg-rose-50 text-rose-800',
          badgeClass: 'border border-rose-200 bg-rose-100 text-rose-800',
          icon: ShieldAlert,
          actionLabel: 'Ajukan ulang',
          helperText: 'Pasien perlu pendampingan untuk proses rujukan atau tindak lanjut fasilitas berikutnya.',
        };
      default:
        return null;
    }
  }, [expeditedControlRequest]);
  const ExpeditedControlStatusIcon = expeditedControlStatusMeta?.icon || Calendar;
  const kaderAccountName = currentUser?.displayName || currentUser?.username || 'Akun Kader';
  const kaderUnitName = String(currentUser?.profileSettings?.unitName || '').trim();
  const assignmentHistoryKey = getAssignmentHistoryKey(currentUser);
  const visitProgress = getVisitProgress(vitals, symptoms, selectedPatientId);
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  const openAlerts = useMemo(() => alerts.filter((alert) => alert.status === 'OPEN'), [alerts]);

  const getPatientOpenAlerts = (patientId) => openAlerts.filter((alert) => alert.patientId === patientId);

  const getPatientVisitStatus = (patientId) => {
    const patient = patients.find((item) => Number(item.id) === Number(patientId));
    const manualStatus = visitQueueState[patientId];
    if (manualStatus) {
      return manualStatus;
    }

    if (patient?.kaderVisitStatus) {
      return patient.kaderVisitStatus;
    }

    return getDefaultVisitStatus(getPatientOpenAlerts(patientId));
  };

  const urgentPatients = useMemo(
    () => patients.filter((patient) => patient.risk === 'TINGGI' || getPatientOpenAlerts(patient.id).length > 0 || getPatientVisitStatus(patient.id) === VISIT_STATUS.ESCALATED),
    [patients, openAlerts, visitQueueState],
  );
  const overduePatients = useMemo(
    () => patients.filter((patient) => isAppointmentOverdue(patient.appointmentDate) && getPatientVisitStatus(patient.id) !== VISIT_STATUS.DONE),
    [patients, visitQueueState],
  );
  const todayControlPatients = useMemo(
    () => patients.filter((patient) => isAppointmentToday(patient.appointmentDate) && getPatientVisitStatus(patient.id) !== VISIT_STATUS.DONE),
    [patients, visitQueueState, openAlerts],
  );
  const upcomingVisits = useMemo(
    () => [...patients]
      .filter((patient) => patient.appointmentDate)
      .sort((left, right) => new Date(left.appointmentDate) - new Date(right.appointmentDate))
      .slice(0, 3),
    [patients],
  );
  const todayAppointmentsCount = useMemo(
    () => patients.filter((patient) => isAppointmentToday(patient.appointmentDate)).length,
    [patients],
  );
  const tomorrowAppointmentsCount = useMemo(
    () => patients.filter((patient) => isAppointmentTomorrow(patient.appointmentDate)).length,
    [patients],
  );
  const recentVisitHistory = useMemo(
    () => [...patients]
      .filter((patient) => patient.vitalHistory?.length)
      .sort((left, right) => {
        const leftDate = new Date(left.vitalHistory[left.vitalHistory.length - 1].date || left.appointmentDate || 0);
        const rightDate = new Date(right.vitalHistory[right.vitalHistory.length - 1].date || right.appointmentDate || 0);
        return rightDate - leftDate;
      })
      .slice(0, 5),
    [patients],
  );
  const visitQueueSummary = useMemo(() => patients.reduce((summary, patient) => {
    const status = getPatientVisitStatus(patient.id);
    summary[status] += 1;
    return summary;
  }, {
    [VISIT_STATUS.PENDING]: 0,
    [VISIT_STATUS.DONE]: 0,
    [VISIT_STATUS.ESCALATED]: 0,
  }), [patients, visitQueueState, openAlerts]);
  const todayQueue = useMemo(
    () => [...patients]
      .sort((left, right) => {
        const leftStatus = getPatientVisitStatus(left.id);
        const rightStatus = getPatientVisitStatus(right.id);

        return getQueueOrder(leftStatus) - getQueueOrder(rightStatus)
          || new Date(left.appointmentDate || 0) - new Date(right.appointmentDate || 0);
      })
      .slice(0, 5),
    [patients, visitQueueState, openAlerts],
  );
  const filteredTodayQueue = useMemo(() => {
    const queue = [...patients].sort((left, right) => {
      const leftStatus = getPatientVisitStatus(left.id);
      const rightStatus = getPatientVisitStatus(right.id);

      return getQueueOrder(leftStatus) - getQueueOrder(rightStatus)
        || new Date(left.appointmentDate || 0) - new Date(right.appointmentDate || 0);
    });

    switch (activeQueueFilter) {
      case HOME_QUEUE_FILTER.ESCALATED:
        return queue.filter((patient) => getPatientVisitStatus(patient.id) === VISIT_STATUS.ESCALATED).slice(0, 5);
      case HOME_QUEUE_FILTER.OVERDUE:
        return queue.filter((patient) => isAppointmentOverdue(patient.appointmentDate) && getPatientVisitStatus(patient.id) !== VISIT_STATUS.DONE).slice(0, 5);
      case HOME_QUEUE_FILTER.DONE:
        return queue.filter((patient) => getPatientVisitStatus(patient.id) === VISIT_STATUS.DONE).slice(0, 5);
      default:
        return queue.slice(0, 5);
    }
  }, [patients, visitQueueState, openAlerts, activeQueueFilter]);
  const escalatedPatients = useMemo(
    () => patients.filter((patient) => getPatientVisitStatus(patient.id) === VISIT_STATUS.ESCALATED),
    [patients, visitQueueState, openAlerts],
  );
  const queueFilterCounts = useMemo(() => ({
    [HOME_QUEUE_FILTER.ALL]: patients.length,
    [HOME_QUEUE_FILTER.ESCALATED]: escalatedPatients.length,
    [HOME_QUEUE_FILTER.OVERDUE]: overduePatients.length,
    [HOME_QUEUE_FILTER.DONE]: visitQueueSummary[VISIT_STATUS.DONE],
  }), [patients.length, escalatedPatients.length, overduePatients.length, visitQueueSummary]);
  const selectedPatientAlerts = selectedPatient ? getPatientOpenAlerts(selectedPatient.id) : [];
  const selectedPatientVitals = getLatestVitalSummary(selectedPatient);
  const selectedPatientStatus = selectedPatient ? getPatientVisitStatus(selectedPatient.id) : VISIT_STATUS.PENDING;
  const selectedPatientStatusMeta = getVisitStatusMeta(selectedPatientStatus);
  const hasStoredAssignmentHistory = useMemo(() => {
    const history = readStoredAssignmentHistory();
    return Boolean(history[assignmentHistoryKey]?.hadAssignments);
  }, [assignmentHistoryKey]);
  const kaderEmptyState = useMemo(() => {
    if (patients.length > 0) {
      return null;
    }

    if (!kaderUnitName) {
      return {
        eyebrow: 'Profil Kader',
        title: 'Profil kader belum lengkap',
        description: 'Aplikasi belum bisa membentuk akses kerja kader karena data unit atau fasilitas pada profil Anda belum lengkap.',
        guidance: 'Lengkapi unit kader melalui admin atau petugas Puskesmas agar daftar pasien bisa ditampilkan dengan benar.',
        tone: 'border-amber-200 bg-amber-500/20',
        iconTone: 'bg-amber-100 text-amber-700',
        eyebrowTone: 'text-amber-100',
        titleTone: 'text-white',
        descriptionTone: 'text-amber-50',
        guidanceTone: 'text-amber-50/90',
        statCardTone: 'bg-white/10 border-white/10',
        statLabelTone: 'text-amber-100',
        primaryButtonTone: 'bg-white text-amber-700 hover:bg-amber-50',
        secondaryButtonTone: 'border-white/25 bg-white/10 text-white hover:bg-white/15',
        icon: ShieldAlert,
      };
    }

    if (hasStoredAssignmentHistory) {
      return {
        eyebrow: 'Penugasan Diperbarui',
        title: 'Penugasan pasien Anda telah diperbarui',
        description: 'Pasien yang sebelumnya masuk ke daftar Anda saat ini sudah tidak lagi ditugaskan ke akun ini, sehingga daftar kunjungan untuk sementara kosong.',
        guidance: 'Jika perubahan ini tidak sesuai, konfirmasikan penugasan terbaru ke petugas Puskesmas.',
        tone: 'border-sky-200 bg-sky-500/20',
        iconTone: 'bg-sky-100 text-sky-700',
        eyebrowTone: 'text-sky-100',
        titleTone: 'text-white',
        descriptionTone: 'text-sky-50',
        guidanceTone: 'text-sky-50/90',
        statCardTone: 'bg-white/10 border-white/10',
        statLabelTone: 'text-sky-100',
        primaryButtonTone: 'bg-white text-sky-700 hover:bg-sky-50',
        secondaryButtonTone: 'border-white/25 bg-white/10 text-white hover:bg-white/15',
        icon: UserX,
      };
    }

    return {
      eyebrow: 'Belum Ada Penugasan',
      title: 'Belum ada pasien yang ditugaskan',
      description: 'Akun Anda aktif, tetapi saat ini belum ada pasien yang masuk ke daftar kunjungan kader.',
      guidance: 'Penugasan pasien akan muncul otomatis setelah ditetapkan oleh petugas Puskesmas. Silakan cek kembali beberapa saat lagi.',
      tone: 'border-emerald-200 bg-white/15',
      iconTone: 'bg-emerald-100 text-emerald-700',
      eyebrowTone: 'text-emerald-100',
      titleTone: 'text-white',
      descriptionTone: 'text-emerald-50',
      guidanceTone: 'text-emerald-50/90',
      statCardTone: 'bg-white/10 border-white/10',
      statLabelTone: 'text-emerald-100',
      primaryButtonTone: 'bg-white text-emerald-700 hover:bg-emerald-50',
      secondaryButtonTone: 'border-white/25 bg-white/10 text-white hover:bg-white/15',
      icon: RefreshCw,
    };
  }, [hasStoredAssignmentHistory, kaderUnitName, patients.length]);
  const kaderNotificationSignals = useMemo(
    () => [
      ...buildAssignmentNotificationSignals(syncLog, currentUser),
      ...buildNotificationSignals({ escalatedPatients, overduePatients, todayControlPatients }),
    ],
    [currentUser, escalatedPatients, overduePatients, syncLog, todayControlPatients],
  );
  const kaderNotificationSignature = JSON.stringify(kaderNotificationSignals.map((item) => item.signature));

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(VISIT_QUEUE_STORAGE_KEY, JSON.stringify(visitQueueState));
  }, [visitQueueState]);

  useEffect(() => {
    setNotificationHistory(readStoredNotificationHistory());
  }, [setNotificationHistory]);

  useEffect(() => {
    setNotificationHistory((previous) => buildNotificationHistory(previous, kaderNotificationSignals));
  }, [kaderNotificationSignature, kaderNotificationSignals, setNotificationHistory]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(NOTIFICATION_HISTORY_STORAGE_KEY, JSON.stringify(notificationHistory));
  }, [notificationHistory]);

  useEffect(() => {
    if (typeof window === 'undefined' || !assignmentHistoryKey || patients.length === 0) {
      return;
    }

    const history = readStoredAssignmentHistory();
    history[assignmentHistoryKey] = {
      hadAssignments: true,
      lastPatientCount: patients.length,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(KADER_ASSIGNMENT_HISTORY_STORAGE_KEY, JSON.stringify(history));
  }, [assignmentHistoryKey, patients.length]);

  useEffect(() => {
    const previousCount = previousPatientCountRef.current;

    if (previousCount !== null && previousCount > 0 && patients.length === 0) {
      setAssignmentChangeBanner({
        title: 'Daftar penugasan kader diperbarui',
        message: 'Pasien yang sebelumnya ditugaskan ke akun ini saat ini sudah tidak ada di daftar. Muat ulang data atau konfirmasi ke Puskesmas bila diperlukan.',
      });
    }

    if (patients.length > 0) {
      setAssignmentChangeBanner(null);
    }

    previousPatientCountRef.current = patients.length;
  }, [assignmentHistoryKey, patients.length]);

  useEffect(() => {
    if (!expeditedControlSubmitFeedback) {
      return;
    }

    if (expeditedFeedbackRef.current?.scrollIntoView) {
      expeditedFeedbackRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (contentScrollRootRef.current?.scrollTo) {
      contentScrollRootRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [expeditedControlSubmitFeedback]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const handleAndroidBackButton = (event) => {
      if (isNotificationCenterOpen) {
        setIsNotificationCenterOpen(false);
        event.preventDefault();
        return;
      }

      if (visitConfirmationState && !isSubmittingVisit) {
        setVisitConfirmationState(null);
        event.preventDefault();
        return;
      }

      if (expeditedControlDialog.open && !isSubmittingExpeditedControl) {
        setExpeditedControlDialog({ open: false, reason: '', preferredDate: '' });
        event.preventDefault();
        return;
      }

      if (activeScreen !== 'home') {
        setActiveScreen('home');
        event.preventDefault();
      }
    };

    window.addEventListener('stc:android-back-button', handleAndroidBackButton);
    return () => window.removeEventListener('stc:android-back-button', handleAndroidBackButton);
  }, [activeScreen, expeditedControlDialog.open, isNotificationCenterOpen, isSubmittingExpeditedControl, isSubmittingVisit, setIsNotificationCenterOpen, visitConfirmationState]);

  useEffect(() => {
    if (!selectedPatient?.medications?.length) {
      setVitals((current) => ({
        ...current,
        medicationAdherence: {},
        adherence: 'Ya',
        nonAdherenceReason: '',
      }));
      return;
    }

    setVitals((current) => {
      const summary = buildMedicationAdherenceSummary(selectedPatient.medications, current.medicationAdherence);
      return {
        ...current,
        medicationAdherence: summary.medicationAdherence,
        adherence: summary.overallAdherence,
        nonAdherenceReason: summary.combinedReason,
      };
    });
  }, [selectedPatient]);

  useEffect(() => {
    if (!patients.length) {
      return;
    }

    const hasSelectedPatient = patients.some((patient) => String(patient.id) === String(selectedPatientId));
    if (!selectedPatientId || !hasSelectedPatient) {
      setSelectedPatientId(String(patients[0].id));
    }
  }, [patients, selectedPatientId]);

  const updateVisitQueueStatus = async (patientId, status) => {
    const previousStatus = visitQueueState[patientId];

    setVisitQueueState((current) => ({
      ...current,
      [patientId]: status,
    }));

    if (!onUpdateVisitStatus) {
      return;
    }

    try {
      await onUpdateVisitStatus(patientId, { kaderVisitStatus: status });
    } catch (error) {
      setVisitQueueState((current) => {
        const nextState = { ...current };
        if (previousStatus) {
          nextState[patientId] = previousStatus;
        } else {
          delete nextState[patientId];
        }
        return nextState;
      });
      throw error;
    }
  };

  const openVisitForPatient = (patientId) => {
    setSelectedPatientId(String(patientId));
    setActiveScreen('visit');
  };

  const openHistoryForPatient = (patientId) => {
    setSelectedPatientId(String(patientId));
    setActiveScreen('history');
  };

  const openNotificationTarget = (item) => {
    markNotificationRead(item.id);
    setIsNotificationCenterOpen(false);

    if (item.patientId) {
      setSelectedPatientId(String(item.patientId));
    }

    if (item.targetScreen) {
      setActiveScreen(item.targetScreen);
    }
  };

  const handleSymptomToggle = (symptom) => {
    if (symptoms.includes(symptom)) {
      setSymptoms((current) => current.filter((item) => item !== symptom));
      return;
    }

    setSymptoms((current) => [...current, symptom]);
  };

  const handleMedicationAdherenceStatusChange = (medicationKey, status) => {
    setVitals((current) => {
      const nextMedicationAdherence = {
        ...(current.medicationAdherence || {}),
        [medicationKey]: {
          status,
          reason: status === 'Ya' ? '' : current.medicationAdherence?.[medicationKey]?.reason || '',
        },
      };
      const summary = buildMedicationAdherenceSummary(selectedPatient?.medications || [], nextMedicationAdherence);

      return {
        ...current,
        medicationAdherence: summary.medicationAdherence,
        adherence: summary.overallAdherence,
        nonAdherenceReason: summary.combinedReason,
      };
    });
  };

  const handleMedicationAdherenceReasonChange = (medicationKey, reason) => {
    setVitals((current) => {
      const nextMedicationAdherence = {
        ...(current.medicationAdherence || {}),
        [medicationKey]: {
          status: current.medicationAdherence?.[medicationKey]?.status || 'Ya',
          reason,
        },
      };
      const summary = buildMedicationAdherenceSummary(selectedPatient?.medications || [], nextMedicationAdherence);

      return {
        ...current,
        medicationAdherence: summary.medicationAdherence,
        adherence: summary.overallAdherence,
        nonAdherenceReason: summary.combinedReason,
      };
    });
  };

  const buildVisitSubmission = () => {
    const normalizedPatientId = selectedPatientId || (patients[0] ? String(patients[0].id) : '');

    if (!normalizedPatientId) {
      return { error: 'Pilih pasien terlebih dahulu sebelum mengirim hasil kunjungan.' };
    }

    const { galat, perluCekUlang } = periksaNilaiKlinis(vitals);
    if (galat.length > 0) {
      return { error: galat.join(' ') };
    }

    const patient = patients.find((item) => item.id === Number(normalizedPatientId));
    if (!patient) {
      return { error: 'Data pasien tidak ditemukan. Pilih ulang pasien tujuan kunjungan.' };
    }

    const medicationSummary = buildMedicationAdherenceSummary(patient.medications || [], vitals.medicationAdherence || {});
    const missingReasonMedication = medicationSummary.nonAdherentEntries.find((entry) => !entry.reason?.trim());
    if (missingReasonMedication) {
      return { error: `Isi alasan ketidakpatuhan untuk obat ${missingReasonMedication.medication.name} sebelum mengirim.` };
    }

    // Isian kosong dikirim sebagai tidak diukur; nilai lama pasien tidak boleh dicatat
    // seolah-olah hasil pengukuran kunjungan ini.
    return {
      patient,
      medicationSummary,
      perluCekUlang,
      payload: {
        sys: parseInt(vitals.sys, 10),
        dia: parseInt(vitals.dia, 10),
        gds: nilaiAtauKosong(vitals.gds),
        gdp: nilaiAtauKosong(vitals.gdp),
        cholesterol: nilaiAtauKosong(vitals.cholesterol),
        pulse: nilaiAtauKosong(vitals.pulse),
        weight: nilaiAtauKosong(vitals.weight, Number.parseFloat),
        adherence: medicationSummary.overallAdherence,
        nonAdherenceReason: medicationSummary.overallAdherence === 'Tidak' ? medicationSummary.combinedReason : null,
        symptoms,
        notes: vitals.notes,
      },
    };
  };

  const handleOpenExpeditedControlDialog = () => {
    if (!selectedPatient) {
      return;
    }

    setExpeditedControlSubmitFeedback(null);
    setExpeditedControlDialog({
      open: true,
      reason: expeditedControlRequest?.status === 'REQUESTED' ? (expeditedControlRequest.reason || '') : 'Perlu percepatan kontrol berdasarkan hasil kunjungan kader',
      preferredDate: '',
    });
  };

  const handleSubmitExpeditedControl = async () => {
    if (!selectedPatient || !onRequestExpeditedControl) {
      return;
    }

    setIsSubmittingExpeditedControl(true);

    try {
      await onRequestExpeditedControl(selectedPatient.id, {
        reason: expeditedControlDialog.reason,
        preferredDate: expeditedControlDialog.preferredDate,
        slaHours: 12,
      });
      setExpeditedControlSubmitFeedback({
        tone: 'warning',
        title: 'Permintaan kontrol dipercepat terkirim',
        message: `Kasus ${selectedPatient.name} masuk ke antrean prioritas Puskesmas. Sambil menunggu respons, kader tetap memantau kondisi pasien dan kesiapan keluarga.`,
      });
      setExpeditedControlDialog({ open: false, reason: '', preferredDate: '' });
    } catch (error) {
      setExpeditedControlSubmitFeedback({
        tone: 'error',
        title: 'Gagal mengirim permintaan kontrol dipercepat',
        message: error.message || 'Terjadi kesalahan saat mengirim eskalasi kontrol cepat ke Puskesmas.',
      });
    } finally {
      setIsSubmittingExpeditedControl(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const submission = buildVisitSubmission();
    if (submission.error) {
      setVisitSubmitFeedback({
        tone: 'error',
        title: 'Data kunjungan belum siap dikirim',
        message: submission.error,
      });
      return;
    }

    setVisitSubmitFeedback(null);
    setVisitConfirmationState(submission);
  };

  const handleConfirmSubmit = async () => {
    if (!visitConfirmationState) {
      return;
    }

    const { patient, payload } = visitConfirmationState;
    setIsSubmittingVisit(true);

    try {
      const result = await evaluateHealthData(patient.id, payload, 'Kunjungan Kader');
      const hasEscalation = result.alerts?.some((alert) => alert.level === 'MERAH' || alert.level === 'KUNING');
      const alertCount = result.alerts?.length || 0;

      await updateVisitQueueStatus(patient.id, hasEscalation ? VISIT_STATUS.ESCALATED : VISIT_STATUS.DONE);
      setVisitSubmitFeedback({
        tone: alertCount > 0 ? 'warning' : 'success',
        title: alertCount > 0 ? 'Kunjungan terkirim dengan alert baru' : 'Kunjungan berhasil dikirim',
        message: alertCount > 0
          ? `Sistem mendeteksi ${alertCount} peringatan baru dari hasil kunjungan ${patient.name}.`
          : `Data kunjungan ${patient.name} berhasil disinkronkan dan belum memicu alert baru.`,
      });
      setVisitConfirmationState(null);
      setActiveScreen('home');
      setVitals(DEFAULT_VITALS);
      setSymptoms([]);
    } catch (error) {
      setVisitConfirmationState(null);
      setVisitSubmitFeedback({
        tone: 'error',
        title: 'Gagal mengirim kunjungan kader',
        message: error.message || 'Terjadi kesalahan saat mengirim data kunjungan ke sistem STC.',
      });
    } finally {
      setIsSubmittingVisit(false);
    }
  };

  if (!patients.length) {
    const EmptyStateIcon = kaderEmptyState?.icon || Home;
    return (
      <div className={`${shellContainerClassName} animate-in slide-in-from-bottom-8 duration-500`}>
        <div className={shellFrameClassName}>
          {showDeviceShell && <div className="absolute top-0 inset-x-0 h-6 bg-slate-800 rounded-b-xl w-32 mx-auto z-20"></div>}
          <div className={`flex-1 bg-gradient-to-b from-emerald-600 via-emerald-500 to-emerald-50 px-6 pb-8 text-white ${showDeviceShell ? 'pt-16' : 'pt-10 min-h-screen'}`}>
            <div className={`${kaderEmptyState?.tone || 'bg-white/15 border-white/20'} border rounded-3xl p-5 backdrop-blur-sm`}>
              <div className={`w-12 h-12 rounded-2xl ${kaderEmptyState?.iconTone || 'bg-white/15'} flex items-center justify-center mb-4 shadow-sm`}>
                <EmptyStateIcon className="w-6 h-6" />
              </div>
              <p className={`text-xs uppercase tracking-[0.12em] font-bold ${kaderEmptyState?.eyebrowTone || 'text-emerald-50/85'}`}>{kaderEmptyState?.eyebrow || 'Kader STC'}</p>
              <h2 className={`text-xl font-bold tracking-tight mt-2 ${kaderEmptyState?.titleTone || 'text-white'}`}>{kaderEmptyState?.title || 'Kader STC'}</h2>
              <p className={`text-base mt-2 leading-relaxed ${kaderEmptyState?.descriptionTone || 'text-emerald-50'}`}>{kaderEmptyState?.description || 'Belum ada pasien yang tersedia untuk kunjungan rumah dari backend.'}</p>
              <p className={`text-sm mt-3 leading-relaxed ${kaderEmptyState?.guidanceTone || 'text-emerald-50/90'}`}>{kaderEmptyState?.guidance || ''}</p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.location.reload();
                    }
                  }}
                  className={`rounded-2xl px-4 py-2.5 text-sm font-bold transition-colors ${kaderEmptyState?.primaryButtonTone || 'bg-white text-emerald-700 hover:bg-emerald-50'}`}
                >
                  Muat ulang data
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className={`rounded-2xl px-4 py-2.5 text-sm font-bold transition-colors ${kaderEmptyState?.secondaryButtonTone || 'border-white/25 bg-white/10 text-white hover:bg-white/15'}`}
                >
                  Keluar
                </button>
              </div>

              <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                <div className={`rounded-2xl border px-4 py-3 ${kaderEmptyState?.statCardTone || 'bg-white/10 border-white/10'}`}>
                  <p className={kaderEmptyState?.statLabelTone || 'text-emerald-100'}>Akun</p>
                  <p className="mt-1 font-bold text-white">{kaderAccountName}</p>
                </div>
                <div className={`rounded-2xl border px-4 py-3 ${kaderEmptyState?.statCardTone || 'bg-white/10 border-white/10'}`}>
                  <p className={kaderEmptyState?.statLabelTone || 'text-emerald-100'}>Unit</p>
                  <p className="mt-1 font-bold text-white">{kaderUnitName || 'Belum diisi'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${shellContainerClassName} animate-in slide-in-from-bottom-8 duration-500`}>
      <div className={shellFrameClassName}>
        {showDeviceShell && <div className="absolute top-0 inset-x-0 h-6 bg-slate-800 rounded-b-xl w-32 mx-auto z-20"></div>}

        <div className={`bg-gradient-to-b from-emerald-700 via-emerald-600 to-emerald-500 text-white px-5 pb-5 shrink-0 shadow-sm relative z-10 ${showDeviceShell ? 'pt-10' : 'pt-3'}`} style={mobileHeaderStyle}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 pr-2">
              <p className="text-xs uppercase tracking-[0.14em] text-emerald-100 font-semibold">Kaderku</p>
              <p className="mt-1 truncate text-base font-bold leading-tight text-white">{kaderAccountName}</p>
            </div>
            <div className="shrink-0">
              <ModuleNotificationCenter
                scopeAttribute="kader"
                unreadCount={unreadNotificationCount}
                hasPulse={unreadNotificationCount > 0}
                activeIconClassName="text-amber-200"
                idleIconClassName="text-emerald-50"
                ringClassName="ring-emerald-700"
                buttonLabel={unreadNotificationCount > 0 ? `${unreadNotificationCount} notifikasi` : notificationHistory.length > 0 ? 'Riwayat notifikasi' : 'Notifikasi'}
                isOpen={isNotificationCenterOpen}
                onToggle={() => setIsNotificationCenterOpen((current) => !current)}
                onClose={() => setIsNotificationCenterOpen(false)}
                headerEyebrow="Notifikasi Kader"
                headerTitle="Prioritas kunjungan lapangan"
                items={notificationHistory}
                onClear={clearNotificationHistory}
                onOpenItem={openNotificationTarget}
                getItemMeta={(item) => ({
                  icon: item.tone === 'danger' ? AlertTriangle : item.tone === 'warning' || item.tone === 'info' ? Calendar : Bell,
                  cardClass: item.read
                    ? 'hover:border-emerald-200 hover:bg-emerald-50/70 border-slate-200 bg-slate-50/80'
                    : item.tone === 'danger'
                      ? 'hover:border-emerald-200 hover:bg-emerald-50/70 border-rose-200 bg-rose-50/90'
                      : item.tone === 'info'
                        ? 'hover:border-emerald-200 hover:bg-emerald-50/70 border-blue-200 bg-blue-50/90'
                        : 'hover:border-emerald-200 hover:bg-emerald-50/70 border-amber-200 bg-amber-50/90',
                  iconBadgeClass: item.read
                    ? 'bg-white text-slate-500 border border-slate-200'
                    : item.tone === 'danger'
                      ? 'bg-rose-100 text-rose-700'
                      : item.tone === 'info'
                        ? 'bg-blue-100 text-blue-700'
                      : 'bg-amber-100 text-amber-700',
                  badgeClass: item.read
                    ? 'bg-white text-slate-500 border border-slate-200'
                    : item.tone === 'danger'
                      ? 'bg-rose-100 text-rose-700'
                      : item.tone === 'info'
                        ? 'bg-blue-100 text-blue-700'
                      : 'bg-amber-100 text-amber-700',
                  label: item.read ? 'Dibaca' : item.label,
                })}
                getItemActionLabel={(item) => item.actionLabel || 'Buka konteks terkait'}
                emptyTitle="Belum ada notifikasi"
                emptyDescription="Pasien eskalasi dan kontrol terlewat akan muncul di sini."
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm mt-4">
            <div className="rounded-2xl bg-white/12 border border-white/10 px-3 py-2.5 backdrop-blur-sm">
              <p className="text-emerald-100">Tanggal kunjungan</p>
              <p className="font-bold mt-0.5">{todayLabel}</p>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/10 px-3 py-2.5 backdrop-blur-sm">
              <p className="text-emerald-100">Kelengkapan isian</p>
              <p className="font-bold mt-0.5">{visitProgress}/4 langkah</p>
            </div>
          </div>
        </div>

        <div ref={contentScrollRootRef} data-module-scroll-root="true" className="flex-1 overflow-y-auto scrollbar-hide bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.09),_transparent_38%),linear-gradient(180deg,#f8fafc_0%,#f1f5f9_100%)]">
          {assignmentChangeBanner ? (
            <div className="px-4 pt-4">
              <div className="rounded-[1.5rem] border border-sky-200 bg-sky-50 px-4 py-3 text-sky-800 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                    <UserX className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold">{assignmentChangeBanner.title}</p>
                    <p className="mt-1 text-sm leading-relaxed opacity-90">{assignmentChangeBanner.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssignmentChangeBanner(null)}
                    className="shrink-0 rounded-full border border-current/15 px-2 py-1 text-xs font-bold uppercase tracking-[0.1em] opacity-80 transition-opacity hover:opacity-100"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {expeditedControlSubmitFeedback ? (
            <div ref={expeditedFeedbackRef} className="px-4 pt-4">
              <div className={`rounded-[1.5rem] border px-4 py-3 shadow-sm ${expeditedControlSubmitFeedback.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : expeditedControlSubmitFeedback.tone === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${expeditedControlSubmitFeedback.tone === 'error' ? 'bg-rose-100 text-rose-700' : expeditedControlSubmitFeedback.tone === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {expeditedControlSubmitFeedback.tone === 'error' ? <XCircle className="h-4 w-4" /> : expeditedControlSubmitFeedback.tone === 'warning' ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold">{expeditedControlSubmitFeedback.title}</p>
                    <p className="mt-1 text-sm leading-relaxed opacity-90">{expeditedControlSubmitFeedback.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpeditedControlSubmitFeedback(null)}
                    className="shrink-0 rounded-full border border-current/15 px-2 py-1 text-xs font-bold uppercase tracking-[0.1em] opacity-80 transition-opacity hover:opacity-100"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {visitSubmitFeedback ? (
            <div className="px-4 pt-4">
              <div className={`rounded-[1.5rem] border px-4 py-3 shadow-sm ${visitSubmitFeedback.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : visitSubmitFeedback.tone === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${visitSubmitFeedback.tone === 'error' ? 'bg-rose-100 text-rose-700' : visitSubmitFeedback.tone === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {visitSubmitFeedback.tone === 'error' ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold">{visitSubmitFeedback.title}</p>
                    <p className="mt-1 text-sm leading-relaxed opacity-90">{visitSubmitFeedback.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVisitSubmitFeedback(null)}
                    className="shrink-0 rounded-full border border-current/15 px-2 py-1 text-xs font-bold uppercase tracking-[0.1em] opacity-80 transition-opacity hover:opacity-100"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {selectedPatient ? (
            <div className="px-4 pt-4">
              <div className={`rounded-[1.5rem] border px-4 py-4 shadow-sm ${expeditedControlStatusMeta ? expeditedControlStatusMeta.tone : 'border-emerald-200 bg-white text-slate-800'}`}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${expeditedControlStatusMeta ? 'bg-white/70 text-current' : 'bg-emerald-50 text-emerald-700'}`}>
                      <ExpeditedControlStatusIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-bold">{expeditedControlStatusMeta?.label || 'Eskalasi ke kontrol cepat Puskesmas'}</p>
                        {expeditedControlStatusMeta ? <span className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-[0.1em] ${expeditedControlStatusMeta.badgeClass}`}>{expeditedControlStatusMeta.shortLabel}</span> : null}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed opacity-90">
                        {expeditedControlStatusMeta
                          ? `${expeditedControlRequest?.reason || expeditedControlStatusMeta.helperText}${expeditedControlRequest?.responseNote ? ` | Respons: ${expeditedControlRequest.responseNote}` : ''}`
                          : 'Gunakan bila hasil kunjungan menunjukkan pasien perlu dilihat Puskesmas lebih cepat dari jadwal kontrol reguler.'}
                      </p>
                      {expeditedControlStatusMeta?.helperText ? <p className="mt-2 text-[13px] font-medium opacity-80">{expeditedControlStatusMeta.helperText}</p> : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenExpeditedControlDialog}
                    disabled={isSubmittingExpeditedControl || expeditedControlRequest?.status === 'REQUESTED'}
                    className="w-full shrink-0 rounded-2xl bg-emerald-600 px-3 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300 sm:w-auto sm:py-2"
                  >
                    {expeditedControlRequest?.status === 'REQUESTED' ? 'Menunggu respons' : expeditedControlStatusMeta?.actionLabel || 'Minta kontrol cepat'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {activeScreen === 'home' ? (
            <KaderHomeSection
              patients={patients}
              openAlerts={openAlerts}
              urgentPatients={urgentPatients}
              visitQueueSummary={visitQueueSummary}
              visitStatus={getPatientVisitStatus}
              todayQueue={filteredTodayQueue}
              upcomingVisits={upcomingVisits}
              todayAppointmentsCount={todayAppointmentsCount}
              tomorrowAppointmentsCount={tomorrowAppointmentsCount}
              onOpenVisit={openVisitForPatient}
              onOpenHistory={openHistoryForPatient}
              onUpdateVisitStatus={updateVisitQueueStatus}
              activeQueueFilter={activeQueueFilter}
              onChangeQueueFilter={setActiveQueueFilter}
              queueFilterCounts={queueFilterCounts}
              getPatientOpenAlerts={getPatientOpenAlerts}
              getRiskTone={getRiskTone}
              getAlertSeverityTone={getAlertSeverityTone}
              getAppointmentDayMeta={getAppointmentDayMeta}
              getVisitStatusMeta={getVisitStatusMeta}
              formatVisitDate={formatVisitDate}
              visitStatusEnum={VISIT_STATUS}
              queueFilterEnum={HOME_QUEUE_FILTER}
            />
          ) : null}

          {activeScreen === 'visit' ? (
            <KaderVisitSection
              patients={patients}
              selectedPatient={selectedPatient}
              selectedPatientId={selectedPatientId}
              selectedPatientStatus={selectedPatientStatus}
              selectedPatientStatusMeta={selectedPatientStatusMeta}
              vitals={vitals}
              symptoms={symptoms}
              onSubmit={handleSubmit}
              onSelectPatient={setSelectedPatientId}
              onSetVitals={setVitals}
              onSetMedicationAdherenceStatus={handleMedicationAdherenceStatusChange}
              onSetMedicationAdherenceReason={handleMedicationAdherenceReasonChange}
              onToggleSymptom={handleSymptomToggle}
              onUpdateVisitStatus={updateVisitQueueStatus}
              dangerSymptoms={Array.from(new Set([...(selectedPatient?.warningSigns || []), ...DANGER_SYMPTOMS]))}
              visitStatusEnum={VISIT_STATUS}
            />
          ) : null}

          {activeScreen === 'history' ? (
            <KaderHistorySection
              recentVisitHistory={recentVisitHistory}
              selectedPatient={selectedPatient}
              selectedPatientVitals={selectedPatientVitals}
              selectedPatientAlerts={selectedPatientAlerts}
              onSelectPatient={openHistoryForPatient}
              onOpenVisit={openVisitForPatient}
              getLatestVitalSummary={getLatestVitalSummary}
              getPatientOpenAlerts={getPatientOpenAlerts}
              getVisitStatusMeta={getVisitStatusMeta}
              getPatientVisitStatus={getPatientVisitStatus}
              formatVisitDate={formatVisitDate}
            />
          ) : null}
        </div>

        <div className="mobile-bottom-nav shrink-0 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3" data-mobile-bottom-nav="true" style={mobileFooterStyle}>
          <div className="grid grid-cols-4 gap-2">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = navIconMap[item.id];
              const isActive = activeScreen === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className={`rounded-2xl px-2 py-2.5 text-center transition-colors ${isActive ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                >
                  <Icon className="w-4 h-4 mx-auto" />
                  <span className="block text-xs font-semibold mt-1 leading-tight">{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onLogout}
              className="rounded-2xl px-2 py-2.5 text-center transition-colors bg-slate-100 text-slate-500 hover:bg-slate-200"
            >
              <LogOut className="w-4 h-4 mx-auto" />
              <span className="block text-xs font-semibold mt-1 leading-tight">Keluar</span>
            </button>
          </div>
        </div>

        {visitConfirmationState ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-sm" onClick={() => !isSubmittingVisit && setVisitConfirmationState(null)}>
            <div className="w-full rounded-[2rem] border border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="border-b border-slate-200 px-5 py-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700">Konfirmasi Kirim</p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">Sinkronkan hasil kunjungan kader?</h3>
                    <p className="mt-1 text-base text-slate-500">Data dikirim ke sistem STC dan langsung diperiksa sistem peringatan Puskesmas.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 px-5 py-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="font-bold text-slate-900">{visitConfirmationState.patient.name}</p>
                  <p className="mt-1 text-sm text-slate-500">Kontrol {visitConfirmationState.patient.appointmentDate || '-'} • {visitConfirmationState.patient.followUpFacility || 'Fasilitas belum diisi'}</p>
                </div>

                {visitConfirmationState.perluCekUlang?.length > 0 && (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3">
                    <p className="text-sm font-bold text-amber-900">Mohon periksa ulang sebelum mengirim</p>
                    <p className="mt-1 text-sm text-amber-800">Nilai berikut jauh dari biasanya dan akan memicu peringatan: <span className="font-bold">{visitConfirmationState.perluCekUlang.join(', ')}</span>. Bila ini salah ketik, tekan Batal lalu perbaiki.</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                    <p className="font-bold uppercase tracking-wider text-slate-500">Tekanan darah</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{visitConfirmationState.payload.sys}/{visitConfirmationState.payload.dia}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                    <p className="font-bold uppercase tracking-wider text-slate-500">Gula darah</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{visitConfirmationState.payload.gds ?? '-'} <span className="text-xs font-medium text-slate-400">mg/dL</span></p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3 col-span-2">
                    <p className="font-bold uppercase tracking-wider text-slate-500">Kepatuhan obat & gejala</p>
                    <p className="mt-1 text-base font-semibold text-slate-800">Kepatuhan keseluruhan: {visitConfirmationState.payload.adherence}</p>
                    <p className="mt-1 text-sm text-slate-500">{visitConfirmationState.medicationSummary.nonAdherentEntries.length > 0 ? `${visitConfirmationState.medicationSummary.nonAdherentEntries.length} regimen obat belum dikonfirmasi` : 'Semua obat dari resep pulang sudah dikonfirmasi sesuai rute pemberian.'}</p>
                    {visitConfirmationState.medicationSummary.nonAdherentEntries.length > 0 ? (
                      <div className="mt-2 space-y-1.5">
                        {visitConfirmationState.medicationSummary.nonAdherentEntries.map((entry) => (
                          <p key={entry.key} className="text-sm text-slate-600">{entry.medication.name}: {getMedicationAdministrationCopy(normalizeMedicationRoute(entry.medication).route).negativePast}{entry.reason ? ` (${entry.reason})` : ''}</p>
                        ))}
                      </div>
                    ) : null}
                    {visitConfirmationState.payload.notes ? <p className="mt-2 text-sm text-slate-600 line-clamp-3">Catatan: {visitConfirmationState.payload.notes}</p> : null}
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Pastikan hasil ukur sudah final. Setelah dikirim, sistem dapat membuat alert baru untuk ditindaklanjuti Puskesmas.
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setVisitConfirmationState(null)}
                  disabled={isSubmittingVisit}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSubmit}
                  disabled={isSubmittingVisit}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-base font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
                >
                  <ClipboardCheck className="h-4 w-4" /> {isSubmittingVisit ? 'Mengirim...' : 'Ya, Kirim ke Sistem'}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {expeditedControlDialog.open ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-sm" onClick={() => !isSubmittingExpeditedControl && setExpeditedControlDialog({ open: false, reason: '', preferredDate: '' })}>
            <div className="w-full rounded-[2rem] border border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="border-b border-slate-200 px-5 py-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700">Eskalasi Kader</p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">Minta kontrol dipercepat untuk pasien ini?</h3>
                    <p className="mt-1 text-base text-slate-500">Permintaan akan masuk ke antrean prioritas Puskesmas.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 px-5 py-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="font-bold text-slate-900">{selectedPatient?.name}</p>
                  <p className="mt-1 text-sm text-slate-500">Kontrol {selectedPatient?.appointmentDate || '-'} • {selectedPatient?.followUpFacility || 'Fasilitas belum diisi'}</p>
                </div>
                <textarea
                  value={expeditedControlDialog.reason}
                  onChange={(event) => setExpeditedControlDialog((current) => ({ ...current, reason: event.target.value }))}
                  className="w-full min-h-[110px] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-emerald-500"
                  placeholder="Contoh: pasien sesak, TD memburuk, tidak stabil, atau keluarga meminta diperiksa lebih cepat."
                />
                <input
                  type="date"
                  value={expeditedControlDialog.preferredDate}
                  onChange={(event) => setExpeditedControlDialog((current) => ({ ...current, preferredDate: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-emerald-500"
                />
                <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Permintaan dari kader memakai SLA 12 jam agar antrean Puskesmas bisa mengutamakan kasus lapangan yang memburuk.
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setExpeditedControlDialog({ open: false, reason: '', preferredDate: '' })}
                  disabled={isSubmittingExpeditedControl}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSubmitExpeditedControl}
                  disabled={isSubmittingExpeditedControl || !expeditedControlDialog.reason.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-base font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
                >
                  <Calendar className="h-4 w-4" /> {isSubmittingExpeditedControl ? 'Mengirim...' : 'Kirim ke Puskesmas'}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
