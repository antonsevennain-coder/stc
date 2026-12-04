import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Calendar, CheckCircle, ClipboardCheck, History, Home, LogOut, Pill, Smartphone, X, XCircle } from 'lucide-react';
import { getMedicationAdministrationCopy, normalizeMedicationRoute } from '../medicationRoutes';
import { syncPatientReminders } from '../localNotifications';
import { nilaiAtauKosong, periksaNilaiKlinis } from '../clinicalRanges';
import useModuleNotifications from '../useModuleNotifications';
import ModuleNotificationCenter from './ModuleNotificationCenter';
import PatientCheckInSection from './PatientCheckInSection';
import PatientHistorySection from './PatientHistorySection';
import PatientHomeSection from './PatientHomeSection';
import {
  buildMedicationTimeline,
  buildNotificationHistory,
  buildPatientNotificationSignals,
  buildDynamicEducationCards,
  buildBackendEventNotificationSignals,
  buildCheckInTimeline,
  formatVisitDate,
  getLatestBackendAlertId,
  getMedicationTrackerKey,
  getMedicationTaken,
  getAppointmentMeta,
  getLatestVitalSummary,
  getMedicationCompletion,
  getToastToneStyles,
  getTodayDateKey,
  getUnreadBackendAlertCount,
  MEDICATION_TRACKER_STORAGE_KEY,
  PATIENT_NAV_ITEMS,
  PATIENT_NOTIFICATION_HISTORY_STORAGE_KEY,
  PATIENT_SELF_SYMPTOMS,
  safeJsonParse,
  SELF_CHECK_DEFAULTS,
  SELF_CHECK_STORAGE_KEY,
} from './patientModuleShared';

const navIconMap = {
  home: Home,
  checkin: ClipboardCheck,
  history: History,
};

function readStoredTracker(key, fallback) {
  if (typeof window === 'undefined') {
    return fallback;
  }

  return safeJsonParse(window.localStorage.getItem(key), fallback);
}

export default function ModulPasien({ patients, alerts = [], syncLog = [], selfCheckEntries = [], patientNotificationState = null, currentUser, evaluateHealthData, onUpdateMedicationTracker, onUpdateSelfCheckDraft, onMarkBackendAlertsRead, onUnreadBackendAlertsChange, onRequestExpeditedControl, onLogout }) {
  const showDeviceShell = typeof window === 'undefined' || window.innerWidth >= 1024;
  const shellContainerClassName = showDeviceShell ? 'max-w-sm mx-auto' : 'w-full';
  const shellFrameClassName = showDeviceShell
    ? 'bg-slate-100 rounded-[2.5rem] shadow-2xl border-[8px] border-slate-800 overflow-hidden flex flex-col h-[750px] relative'
    : 'bg-slate-100 flex flex-col h-[var(--app-height,100dvh)] overflow-hidden relative';
  const mobileHeaderStyle = showDeviceShell ? undefined : { paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)' };
  const mobileFooterStyle = showDeviceShell ? undefined : { paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' };
  const patient = patients[1] || patients[0] || null;
  const selfCareAccountName = currentUser?.displayName
    || (patient?.accessAccount?.mode === 'keluarga' ? patient?.caregiverName : patient?.name)
    || currentUser?.username
    || patient?.name
    || 'Akun Pasien';
  const [activeScreen, setActiveScreen] = useState('home');
  const [medsTaken, setMedsTaken] = useState(() => readStoredTracker(MEDICATION_TRACKER_STORAGE_KEY, {}));
  const [selfCheck, setSelfCheck] = useState(() => readStoredTracker(SELF_CHECK_STORAGE_KEY, SELF_CHECK_DEFAULTS));
  const [selectedSymptoms, setSelectedSymptoms] = useState(() => readStoredTracker(`${SELF_CHECK_STORAGE_KEY}-symptoms`, []));
  const [selfCheckConfirmationState, setSelfCheckConfirmationState] = useState(null);
  const [selfCheckSubmitFeedback, setSelfCheckSubmitFeedback] = useState(null);
  const [expeditedControlSubmitFeedback, setExpeditedControlSubmitFeedback] = useState(null);
  const [isSubmittingSelfCheck, setIsSubmittingSelfCheck] = useState(false);
  const [expeditedControlDialog, setExpeditedControlDialog] = useState({ open: false, reason: '', preferredDate: '' });
  const [isSubmittingExpeditedControl, setIsSubmittingExpeditedControl] = useState(false);
  const didHydrateDraftRef = useRef(false);
  const lastDraftSignatureRef = useRef('');
  const draftSyncTimerRef = useRef(null);
  const contentScrollRootRef = useRef(null);
  const expeditedFeedbackRef = useRef(null);
  const [draftSyncStatus, setDraftSyncStatus] = useState('idle');
  const [draftUpdatedAtLabel, setDraftUpdatedAtLabel] = useState('');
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
    scopeAttribute: 'pasien',
    enableToasts: true,
    markAllReadOnOpen: true,
    maxHistory: 8,
  });
  const knownNotificationSignaturesRef = useRef(null);
  const [lastReadBackendAlertId, setLastReadBackendAlertId] = useState(0);
  const todayDateKey = getTodayDateKey();
  const openPatientAlerts = useMemo(
    () => alerts.filter((alert) => alert.status === 'OPEN' && Number(alert.patientId) === Number(patient?.id)),
    [alerts, patient?.id],
  );
  const patientSyncLogs = useMemo(
    () => syncLog.filter((entry) => entry.patient === patient?.name),
    [syncLog, patient?.name],
  );

  const appointmentMeta = useMemo(() => getAppointmentMeta(patient?.appointmentDate), [patient?.appointmentDate]);
  const latestVitalSummary = useMemo(() => getLatestVitalSummary(patient), [patient]);
  const educationCards = useMemo(() => buildDynamicEducationCards(patient, openPatientAlerts), [patient, openPatientAlerts]);
  const medicationTimeline = useMemo(() => buildMedicationTimeline(patient?.medicationTracker || {}), [patient?.medicationTracker]);
  const checkInTimeline = useMemo(() => buildCheckInTimeline(selfCheckEntries), [selfCheckEntries]);
  const medicationCompletion = useMemo(() => getMedicationCompletion(patient?.medications || [], medsTaken), [patient, medsTaken]);
  const medicationReminderSignature = useMemo(
    () => JSON.stringify((patient?.medications || []).map((medication) => [medication.name, medication.dose, medication.time])),
    [patient?.medications],
  );
  const backendNotificationSignals = useMemo(() => buildBackendEventNotificationSignals(patientSyncLogs, patient?.name), [patientSyncLogs, patient?.name]);
  const latestBackendAlertId = useMemo(() => getLatestBackendAlertId(patientSyncLogs, patient?.name), [patientSyncLogs, patient?.name]);
  const unreadBackendAlertCount = useMemo(
    () => getUnreadBackendAlertCount(patientSyncLogs, patient?.name, lastReadBackendAlertId),
    [lastReadBackendAlertId, patientSyncLogs, patient?.name],
  );
  const notificationSignals = useMemo(
    () => [
      ...backendNotificationSignals,
      ...buildPatientNotificationSignals({ patient, appointmentMeta, medicationCompletion, openPatientAlerts }),
    ],
    [backendNotificationSignals, patient, appointmentMeta, medicationCompletion, openPatientAlerts],
  );
  const notificationSignature = JSON.stringify(notificationSignals.map((item) => item.signature));
  const expeditedControlRequest = patient?.expeditedControlRequest || null;
  const isClosedWorkflow = patient?.workflowStatus === 'closed';
  const expeditedControlStatusMeta = useMemo(() => {
    const status = expeditedControlRequest?.status || '';

    if (status === 'REQUESTED') {
      return {
        label: 'Permintaan kontrol dipercepat aktif',
        shortLabel: 'Sedang diproses',
        iconKey: 'pending',
        tone: 'border-amber-200 bg-amber-50 text-amber-800',
        cardTone: 'border-amber-300 bg-amber-50 text-amber-900',
      };
    }

    if (status === 'ACCEPTED') {
      return {
        label: 'Permintaan diterima Puskesmas',
        shortLabel: 'Diterima',
        iconKey: 'accepted',
        tone: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        cardTone: 'border-emerald-300 bg-emerald-50 text-emerald-900',
      };
    }

    if (status === 'RESCHEDULED') {
      return {
        label: 'Kontrol dipercepat dan dijadwalkan ulang',
        shortLabel: 'Dijadwalkan ulang',
        iconKey: 'rescheduled',
        tone: 'border-sky-200 bg-sky-50 text-sky-800',
        cardTone: 'border-sky-300 bg-sky-50 text-sky-900',
      };
    }

    if (status === 'REFERRED') {
      return {
        label: 'Diproses sebagai rujukan RS',
        shortLabel: 'Rujukan RS',
        iconKey: 'referred',
        tone: 'border-rose-200 bg-rose-50 text-rose-800',
        cardTone: 'border-rose-300 bg-rose-50 text-rose-900',
      };
    }

    return null;
  }, [expeditedControlRequest]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(MEDICATION_TRACKER_STORAGE_KEY, JSON.stringify(medsTaken));
  }, [medsTaken]);

  // Pengingat obat harian dan kontrol (H-1 + hari-H) dijadwalkan ulang setiap
  // jadwal pasien berubah. Hanya aktif di aplikasi Android; di web tidak berefek.
  useEffect(() => {
    if (!patient) {
      return;
    }

    void syncPatientReminders(patient);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient?.id, patient?.appointmentDate, patient?.appointmentTime, patient?.followUpFacility, medicationReminderSignature]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(SELF_CHECK_STORAGE_KEY, JSON.stringify(selfCheck));
  }, [selfCheck]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(`${SELF_CHECK_STORAGE_KEY}-symptoms`, JSON.stringify(selectedSymptoms));
  }, [selectedSymptoms]);

  useEffect(() => {
    setNotificationHistory(readStoredTracker(PATIENT_NOTIFICATION_HISTORY_STORAGE_KEY, []));
  }, [setNotificationHistory]);

  useEffect(() => {
    if (!patient) {
      return;
    }

    setLastReadBackendAlertId(Number(patientNotificationState?.lastReadBackendAlertId || 0));
  }, [patient, patientNotificationState]);

  useEffect(() => {
    if (!patient) {
      return;
    }

    const backendDraft = patient.selfCheckDraft;

    if (!didHydrateDraftRef.current) {
      if (backendDraft) {
        setSelfCheck({
          sys: backendDraft.sys || '',
          dia: backendDraft.dia || '',
          gds: backendDraft.gds || '',
          adherence: backendDraft.adherence || 'Ya',
          notes: backendDraft.notes || '',
        });
        setSelectedSymptoms(Array.isArray(backendDraft.symptoms) ? backendDraft.symptoms : []);
        setDraftUpdatedAtLabel(patient.selfCheckDraftUpdatedAt ? new Date(patient.selfCheckDraftUpdatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '');
        setDraftSyncStatus('saved');
      }

      didHydrateDraftRef.current = true;
      lastDraftSignatureRef.current = JSON.stringify({
        selfCheck: backendDraft
          ? {
              sys: backendDraft.sys || '',
              dia: backendDraft.dia || '',
              gds: backendDraft.gds || '',
              adherence: backendDraft.adherence || 'Ya',
              notes: backendDraft.notes || '',
            }
          : SELF_CHECK_DEFAULTS,
        selectedSymptoms: Array.isArray(backendDraft?.symptoms) ? backendDraft.symptoms : [],
      });
    }
  }, [patient]);

  useEffect(() => {
    if (!patient?.medications?.length) {
      return;
    }

    const nextTracker = Object.fromEntries(
      patient.medications.map((medication, index) => {
        const key = getMedicationTrackerKey(medication, todayDateKey, index);
        return [index, getMedicationTaken(patient.medicationTracker, medication, index, todayDateKey)];
      }),
    );

    setMedsTaken((current) => {
      const hasBackendValue = Object.values(nextTracker).some(Boolean);
      return hasBackendValue ? nextTracker : current;
    });
  }, [patient, todayDateKey]);

  useEffect(() => {
    setNotificationHistory((previous) => buildNotificationHistory(previous, notificationSignals));
  }, [notificationSignature, notificationSignals, setNotificationHistory]);

  useEffect(() => {
    const currentSignatures = new Set(notificationSignals.map((item) => item.signature));

    if (!knownNotificationSignaturesRef.current) {
      knownNotificationSignaturesRef.current = currentSignatures;
      return;
    }

    notificationSignals.forEach((item) => {
      if (!knownNotificationSignaturesRef.current.has(item.signature)) {
        pushToast(item.message, item.tone === 'danger' ? 'error' : item.tone === 'warning' ? 'warning' : 'info', {
          targetSubmenu: item.targetScreen,
        });
      }
    });

    knownNotificationSignaturesRef.current = currentSignatures;
  }, [notificationSignals, pushToast]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(PATIENT_NOTIFICATION_HISTORY_STORAGE_KEY, JSON.stringify(notificationHistory));
  }, [notificationHistory]);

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

      if (selfCheckConfirmationState && !isSubmittingSelfCheck) {
        setSelfCheckConfirmationState(null);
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
  }, [activeScreen, expeditedControlDialog.open, isNotificationCenterOpen, isSubmittingExpeditedControl, isSubmittingSelfCheck, selfCheckConfirmationState, setIsNotificationCenterOpen]);

  useEffect(() => {
    if (!onUnreadBackendAlertsChange) {
      return;
    }

    onUnreadBackendAlertsChange(unreadBackendAlertCount);
  }, [onUnreadBackendAlertsChange, unreadBackendAlertCount]);

  useEffect(() => {
    if (!isNotificationCenterOpen || !patient || latestBackendAlertId <= lastReadBackendAlertId || !onMarkBackendAlertsRead) {
      return;
    }

    setLastReadBackendAlertId(latestBackendAlertId);
    void onMarkBackendAlertsRead(patient.id, {
      lastReadBackendAlertId: latestBackendAlertId,
    }).catch(() => {
      setLastReadBackendAlertId(Number(patientNotificationState?.lastReadBackendAlertId || 0));
    });
  }, [isNotificationCenterOpen, lastReadBackendAlertId, latestBackendAlertId, onMarkBackendAlertsRead, patient, patientNotificationState]);

  useEffect(() => {
    if (!patient || !didHydrateDraftRef.current || !onUpdateSelfCheckDraft) {
      return;
    }

    const nextSignature = JSON.stringify({
      selfCheck,
      selectedSymptoms,
    });

    if (lastDraftSignatureRef.current === nextSignature) {
      return;
    }

    setDraftSyncStatus('syncing');

    if (draftSyncTimerRef.current) {
      clearTimeout(draftSyncTimerRef.current);
    }

    draftSyncTimerRef.current = window.setTimeout(() => {
      void onUpdateSelfCheckDraft(patient.id, {
        selfCheckDraft: {
          ...selfCheck,
          symptoms: selectedSymptoms,
        },
      }).then(() => {
        lastDraftSignatureRef.current = nextSignature;
        setDraftSyncStatus('saved');
        setDraftUpdatedAtLabel(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
      }).catch(() => {
        setDraftSyncStatus('error');
      });
    }, 450);

    return () => {
      if (draftSyncTimerRef.current) {
        clearTimeout(draftSyncTimerRef.current);
      }
    };
  }, [patient, selfCheck, selectedSymptoms, onUpdateSelfCheckDraft]);

  const toggleMedication = async (index) => {
    if (!patient?.medications?.[index]) {
      return;
    }

    const medication = normalizeMedicationRoute(patient.medications[index]);
    const administrationCopy = getMedicationAdministrationCopy(medication.route);
    const medicationKey = getMedicationTrackerKey(medication, todayDateKey, index);
    const nextTaken = !Boolean(medsTaken[index]);

    setMedsTaken((current) => ({
      ...current,
      [index]: nextTaken,
    }));

    if (!onUpdateMedicationTracker) {
      pushToast(`${medication.name} ${nextTaken ? `ditandai ${administrationCopy.positivePast.toLowerCase()}` : `dikembalikan ke status ${administrationCopy.negativePast.toLowerCase()}`}.`, 'success', {
        targetSubmenu: 'home',
      });
      return;
    }

    try {
      await onUpdateMedicationTracker(patient.id, {
        medicationKey,
        dateKey: todayDateKey,
        taken: nextTaken,
        medicationLabel: medication.name,
        medicationRoute: medication.route,
      });
      pushToast(`${medication.name} ${nextTaken ? `berhasil disinkronkan sebagai ${administrationCopy.positivePast.toLowerCase()}.` : `berhasil disinkronkan sebagai ${administrationCopy.negativePast.toLowerCase()}.`}`, 'success', {
        targetSubmenu: 'home',
      });
    } catch (error) {
      setMedsTaken((current) => ({
        ...current,
        [index]: !nextTaken,
      }));
      pushToast(error.message || 'Gagal menyinkronkan status pemberian obat.', 'error', {
        targetSubmenu: 'home',
      });
    }
  };

  const toggleSymptom = (symptom) => {
    if (selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms((current) => current.filter((item) => item !== symptom));
      return;
    }

    setSelectedSymptoms((current) => [...current, symptom]);
  };

  const handleNotificationOpen = (item) => {
    markNotificationRead(item.id);
    setIsNotificationCenterOpen(false);

    if (item.targetScreen) {
      setActiveScreen(item.targetScreen);
    }
  };

  const buildSelfCheckSubmission = () => {
    if (!patient) {
      return { error: 'Data pasien belum tersedia untuk periksa mandiri.' };
    }

    const { galat, perluCekUlang } = periksaNilaiKlinis(selfCheck);
    if (galat.length > 0) {
      return { error: galat.join(' ') };
    }

    // Isian kosong dikirim sebagai tidak diukur, bukan diisi nilai lama pasien.
    return {
      patient,
      perluCekUlang,
      payload: {
        sys: Number.parseInt(selfCheck.sys, 10),
        dia: Number.parseInt(selfCheck.dia, 10),
        gds: nilaiAtauKosong(selfCheck.gds),
        gdp: nilaiAtauKosong(selfCheck.gdp),
        cholesterol: nilaiAtauKosong(selfCheck.cholesterol),
        adherence: selfCheck.adherence,
        symptoms: selectedSymptoms,
        notes: selfCheck.notes,
      },
    };
  };

  const handleSubmitSelfCheck = async (event) => {
    event.preventDefault();

    const submission = buildSelfCheckSubmission();
    if (submission.error) {
      setSelfCheckSubmitFeedback({
        tone: 'error',
        title: 'Periksa mandiri belum siap dikirim',
        message: submission.error,
      });
      return;
    }

    setSelfCheckSubmitFeedback(null);
    setExpeditedControlSubmitFeedback(null);
    setSelfCheckConfirmationState(submission);
  };

  const handleConfirmSelfCheckSubmit = async () => {
    if (!selfCheckConfirmationState) {
      return;
    }

    const { patient: submissionPatient, payload } = selfCheckConfirmationState;
    setIsSubmittingSelfCheck(true);

    try {
      const result = await evaluateHealthData(submissionPatient.id, payload, 'Input Mandiri Pasien');
      const alertCount = result.alerts?.length || 0;
      const isClosedSelfCheck = result.monitoringContext?.isClosedSelfCheck === true;
      const closedSelfCheckAction = result.monitoringContext?.action || 'standard';

      pushToast(
        isClosedSelfCheck
          ? closedSelfCheckAction === 'reopened'
            ? 'Monitoring mandiri memicu pembukaan ulang tindak lanjut PKM.'
            : closedSelfCheckAction === 'manual_review'
              ? 'Monitoring mandiri terkirim dan ditandai untuk review manual Puskesmas.'
              : alertCount > 0
                ? `Monitoring mandiri pasca-penutupan terkirim. ${alertCount} peringatan baru terdeteksi.`
                : 'Monitoring mandiri pasca-penutupan berhasil dikirim.'
          : alertCount > 0
            ? `Periksa mandiri terkirim. ${alertCount} peringatan baru terdeteksi.`
            : 'Periksa mandiri berhasil dikirim.',
        alertCount > 0 ? 'warning' : 'success',
        { targetSubmenu: 'history' },
      );
      setSelfCheckSubmitFeedback({
        tone: isClosedSelfCheck && closedSelfCheckAction === 'reopened'
          ? 'warning'
          : alertCount > 0 ? 'warning' : 'success',
        title: isClosedSelfCheck
          ? closedSelfCheckAction === 'reopened'
            ? 'Monitoring pasca-penutupan membuka ulang tindak lanjut'
            : closedSelfCheckAction === 'manual_review'
              ? 'Monitoring pasca-penutupan ditandai untuk review manual'
              : alertCount > 0
                ? 'Monitoring pasca-penutupan terkirim dengan peringatan baru'
                : 'Monitoring pasca-penutupan berhasil dikirim'
          : alertCount > 0 ? 'Hasil periksa terkirim dengan peringatan baru' : 'Periksa mandiri berhasil dikirim',
        message: isClosedSelfCheck
          ? closedSelfCheckAction === 'reopened'
            ? `Input mandiri ${submissionPatient.name} memicu alert risiko tinggi, sehingga workflow PKM dibuka ulang otomatis untuk tindak lanjut.`
            : closedSelfCheckAction === 'manual_review'
              ? `Input mandiri ${submissionPatient.name} tetap disimpan pada kasus yang sudah ditutup dan otomatis ditandai untuk review manual oleh Puskesmas.`
              : alertCount > 0
                ? `Input mandiri ${submissionPatient.name} tetap disimpan meski kasus sudah ditutup, dan sistem CDSS memicu ${alertCount} peringatan baru untuk ditinjau.`
                : `Input mandiri ${submissionPatient.name} tetap disimpan sebagai monitoring pasca-penutupan tanpa membuka ulang workflow secara otomatis.`
          : alertCount > 0
            ? `Sistem mendeteksi ${alertCount} peringatan baru dari hasil periksa mandiri ${submissionPatient.name}.`
            : `Input mandiri ${submissionPatient.name} berhasil disimpan dan belum memicu alert baru.`,
      });
      setSelfCheckConfirmationState(null);

      setSelfCheck(SELF_CHECK_DEFAULTS);
      setSelectedSymptoms([]);
      lastDraftSignatureRef.current = JSON.stringify({
        selfCheck: SELF_CHECK_DEFAULTS,
        selectedSymptoms: [],
      });
      setDraftSyncStatus('syncing');
      if (onUpdateSelfCheckDraft) {
        await onUpdateSelfCheckDraft(submissionPatient.id, {
          selfCheckDraft: {
            ...SELF_CHECK_DEFAULTS,
            symptoms: [],
          },
        });
        setDraftSyncStatus('saved');
        setDraftUpdatedAtLabel(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
      }
      setActiveScreen('history');
    } catch (error) {
      setSelfCheckConfirmationState(null);
      setSelfCheckSubmitFeedback({
        tone: 'error',
        title: 'Gagal menyimpan input mandiri',
        message: error.message || 'Terjadi kesalahan saat mengirim periksa mandiri ke sistem STC.',
      });
      pushToast(error.message || 'Gagal menyimpan input mandiri.', 'error', {
        targetSubmenu: 'checkin',
      });
    } finally {
      setIsSubmittingSelfCheck(false);
    }
  };

  const handleOpenExpeditedControlDialog = () => {
    setExpeditedControlDialog({
      open: true,
      reason: patient?.expeditedControlRequest?.status === 'REQUESTED' ? (patient?.expeditedControlRequest?.reason || '') : 'Kondisi memburuk sebelum jadwal kontrol',
      preferredDate: '',
    });
  };

  const handleSubmitExpeditedControl = async () => {
    if (!patient || !onRequestExpeditedControl) {
      return;
    }

    setIsSubmittingExpeditedControl(true);
    setExpeditedControlSubmitFeedback(null);

    try {
      await onRequestExpeditedControl(patient.id, {
        reason: expeditedControlDialog.reason,
        preferredDate: expeditedControlDialog.preferredDate,
        slaHours: 24,
      });
      setExpeditedControlDialog({ open: false, reason: '', preferredDate: '' });
      setExpeditedControlSubmitFeedback({
        tone: 'success',
        title: 'Permintaan kontrol dipercepat terkirim',
        message: expeditedControlDialog.preferredDate
          ? `Puskesmas menerima permintaan Anda dan akan meninjau kebutuhan kontrol lebih cepat dengan preferensi tanggal ${expeditedControlDialog.preferredDate}.`
          : 'Puskesmas menerima permintaan Anda dan kasus akan masuk ke antrean butuh kontrol cepat.',
      });
      pushToast('Permintaan kontrol dipercepat berhasil dikirim ke Puskesmas.', 'success', { targetSubmenu: 'home' });
    } catch (error) {
      setExpeditedControlSubmitFeedback({
        tone: 'error',
        title: 'Gagal mengirim permintaan kontrol dipercepat',
        message: error.message || 'Terjadi kesalahan saat mengirim permintaan ke Puskesmas.',
      });
      pushToast(error.message || 'Gagal mengirim permintaan kontrol dipercepat.', 'error', { targetSubmenu: 'home' });
    } finally {
      setIsSubmittingExpeditedControl(false);
    }
  };

  if (!patient) {
    return (
      <div className={`${shellContainerClassName} animate-in slide-in-from-bottom-8 duration-500`}>
        <div className={shellFrameClassName}>
          {showDeviceShell && <div className="absolute top-0 inset-x-0 h-6 bg-slate-800 rounded-b-xl w-32 mx-auto z-20"></div>}
          <div className={`flex-1 bg-gradient-to-b from-brand-600 via-brand-500 to-brand-50 px-6 pb-8 text-white ${showDeviceShell ? 'pt-16' : 'pt-10 min-h-screen'}`}>
            <div className="bg-white/15 border border-white/20 rounded-3xl p-5 backdrop-blur-sm">
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center mb-4">
                <Smartphone className="w-6 h-6" />
              </div>
              <p className="text-base text-brand-50 leading-relaxed">Belum ada data pasien yang dapat ditampilkan dari backend.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${shellContainerClassName} animate-in slide-in-from-bottom-8 duration-500`}>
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
                    <p className="mt-2 text-base font-medium leading-relaxed">{toast.message}</p>
                    <p className="mt-1 text-[13px] text-current/70">{toast.createdAt}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className={shellFrameClassName}>
        {showDeviceShell && <div className="absolute top-0 inset-x-0 h-6 bg-slate-800 rounded-b-xl w-32 mx-auto z-20"></div>}

        <div className={`bg-gradient-to-b from-brand-700 via-brand-600 to-brand-500 text-white px-5 pb-5 shrink-0 shadow-sm relative z-10 ${showDeviceShell ? 'pt-10' : 'pt-3'}`} style={mobileHeaderStyle}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 pr-2">
              <p className="text-xs uppercase tracking-[0.14em] text-brand-100 font-semibold">Perawatan Mandiri</p>
              <p className="mt-1 truncate text-base font-bold leading-tight text-white">{selfCareAccountName}</p>
            </div>
            <div className="shrink-0">
              <ModuleNotificationCenter
                scopeAttribute="pasien"
                unreadCount={unreadNotificationCount}
                hasPulse={unreadNotificationCount > 0}
                activeIconClassName="text-amber-200"
                idleIconClassName="text-brand-50"
                ringClassName="ring-brand-700"
                buttonLabel={unreadNotificationCount > 0 ? `${unreadNotificationCount} notifikasi` : notificationHistory.length > 0 ? 'Riwayat notifikasi' : 'Notifikasi'}
                isOpen={isNotificationCenterOpen}
                onToggle={() => setIsNotificationCenterOpen((current) => !current)}
                onClose={() => setIsNotificationCenterOpen(false)}
                headerEyebrow="Notifikasi Pasien"
                headerTitle="Pengingat self-management"
                items={notificationHistory}
                onClear={clearNotificationHistory}
                onOpenItem={handleNotificationOpen}
                getItemMeta={(item) => ({
                  icon: item.tone === 'danger' ? Pill : item.tone === 'warning' ? ClipboardCheck : Bell,
                  cardClass: item.read
                    ? 'hover:border-brand-200 hover:bg-brand-50/70 border-slate-200 bg-slate-50/80'
                    : item.tone === 'danger'
                      ? 'hover:border-brand-200 hover:bg-brand-50/70 border-rose-200 bg-rose-50/90'
                      : item.tone === 'warning'
                        ? 'hover:border-brand-200 hover:bg-brand-50/70 border-amber-200 bg-amber-50/90'
                        : 'hover:border-brand-200 hover:bg-brand-50/70 border-blue-200 bg-blue-50/90',
                  iconBadgeClass: item.read
                    ? 'bg-white text-slate-500 border border-slate-200'
                    : item.tone === 'danger'
                      ? 'bg-rose-100 text-rose-700'
                      : item.tone === 'warning'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-blue-100 text-blue-700',
                  badgeClass: item.read
                    ? 'bg-white text-slate-500 border border-slate-200'
                    : item.tone === 'danger'
                      ? 'bg-rose-100 text-rose-700'
                      : item.tone === 'warning'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-blue-100 text-blue-700',
                  label: item.read ? 'Dibaca' : item.label,
                })}
                getItemActionLabel={(item) => item.actionLabel || 'Buka detail'}
                emptyTitle="Belum ada notifikasi"
                emptyDescription="Pengingat obat dan jadwal kontrol akan muncul di sini."
              />
            </div>
          </div>
          <div className="mt-4 rounded-2xl bg-white/12 border border-white/10 px-3 py-2.5 text-sm backdrop-blur-sm">
            <p className="text-brand-100">Kontrol berikutnya</p>
            <p className="font-bold mt-0.5 truncate">
              {appointmentMeta.countdownLabel}
              {patient.followUpFacility ? ` · ${patient.followUpFacility}` : ''}
            </p>
          </div>
        </div>

        <div ref={contentScrollRootRef} data-module-scroll-root="true" className="flex-1 overflow-y-auto scrollbar-hide bg-[radial-gradient(circle_at_top,_rgba(13,148,136,0.1),_transparent_36%),linear-gradient(180deg,#f8fafc_0%,#f0fdfa_100%)]">
          {expeditedControlSubmitFeedback ? (
            <div ref={expeditedFeedbackRef} className="px-4 pt-4">
              <div className={`rounded-[1.5rem] border px-4 py-3 shadow-sm ${expeditedControlSubmitFeedback.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : expeditedControlSubmitFeedback.tone === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-brand-200 bg-brand-50 text-brand-800'}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${expeditedControlSubmitFeedback.tone === 'error' ? 'bg-rose-100 text-rose-700' : expeditedControlSubmitFeedback.tone === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-brand-100 text-brand-700'}`}>
                    {expeditedControlSubmitFeedback.tone === 'error' ? <XCircle className="h-4 w-4" /> : <Calendar className="h-4 w-4" />}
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

          {selfCheckSubmitFeedback ? (
            <div className="px-4 pt-4">
              <div className={`rounded-[1.5rem] border px-4 py-3 shadow-sm ${selfCheckSubmitFeedback.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : selfCheckSubmitFeedback.tone === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${selfCheckSubmitFeedback.tone === 'error' ? 'bg-rose-100 text-rose-700' : selfCheckSubmitFeedback.tone === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {selfCheckSubmitFeedback.tone === 'error' ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold">{selfCheckSubmitFeedback.title}</p>
                    <p className="mt-1 text-sm leading-relaxed opacity-90">{selfCheckSubmitFeedback.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelfCheckSubmitFeedback(null)}
                    className="shrink-0 rounded-full border border-current/15 px-2 py-1 text-xs font-bold uppercase tracking-[0.1em] opacity-80 transition-opacity hover:opacity-100"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {isClosedWorkflow ? (
            <div className="px-4 pt-4">
              <div className="rounded-[1.5rem] border border-violet-200 bg-violet-50 px-4 py-3 text-violet-900 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                    <ClipboardCheck className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold">Kasus PKM sudah ditutup, monitoring mandiri tetap aktif</p>
                    <p className="mt-1 text-sm leading-relaxed opacity-90">
                      Anda tetap bisa mengirim hasil pemeriksaan dari rumah. Data akan tersimpan ke sistem sebagai monitoring pasca-penutupan dan tidak otomatis membuka ulang workflow, kecuali tim menemukan risiko yang perlu ditindaklanjuti.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="px-4 pt-4">
            <div className={`rounded-[1.5rem] border px-4 py-4 shadow-sm ${expeditedControlStatusMeta ? expeditedControlStatusMeta.tone : 'border-brand-200 bg-white text-slate-800'}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${expeditedControlStatusMeta ? 'bg-white/70 text-current' : 'bg-brand-50 text-brand-700'}`}>
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold">{expeditedControlStatusMeta?.label || 'Butuh kontrol lebih cepat?'}</p>
                    <p className="mt-1 text-sm leading-relaxed opacity-90">
                      {expeditedControlStatusMeta
                        ? `${expeditedControlRequest?.reason || 'Permintaan sudah tercatat.'}${expeditedControlRequest?.responseNote ? ` | Respons: ${expeditedControlRequest.responseNote}` : ''}`
                        : 'Jika kondisi memburuk sebelum jadwal kontrol, kirim permintaan kontrol dipercepat agar Puskesmas meninjau kasus lebih cepat.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleOpenExpeditedControlDialog}
                  disabled={isSubmittingExpeditedControl || expeditedControlRequest?.status === 'REQUESTED'}
                  className="w-full shrink-0 rounded-2xl bg-brand-600 px-3 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-brand-300 sm:w-auto sm:py-2"
                >
                  {expeditedControlRequest?.status === 'REQUESTED' ? 'Sedang diproses' : 'Minta percepatan'}
                </button>
              </div>
            </div>
          </div>

          {activeScreen === 'home' ? (
            <PatientHomeSection
              patient={patient}
              medsTaken={medsTaken}
              medicationCompletion={medicationCompletion}
              appointmentMeta={appointmentMeta}
              latestVitalSummary={latestVitalSummary}
              educationCards={educationCards}
              onToggleMedication={toggleMedication}
              onOpenCheckIn={() => setActiveScreen('checkin')}
              onOpenHistory={() => setActiveScreen('history')}
            />
          ) : null}

          {activeScreen === 'checkin' ? (
            <PatientCheckInSection
              patient={patient}
              selfCheck={selfCheck}
              symptoms={selectedSymptoms}
              draftSyncStatus={draftSyncStatus}
              draftUpdatedAtLabel={draftUpdatedAtLabel}
              onSetSelfCheck={setSelfCheck}
              onToggleSymptom={toggleSymptom}
              onSubmit={handleSubmitSelfCheck}
              symptomOptions={Array.from(new Set([...(patient?.warningSigns || []), ...PATIENT_SELF_SYMPTOMS]))}
            />
          ) : null}

          {activeScreen === 'history' ? (
            <PatientHistorySection
              patient={patient}
              appointmentMeta={appointmentMeta}
              checkInTimeline={checkInTimeline}
              educationCards={educationCards}
              medicationTimeline={medicationTimeline}
              onOpenCheckIn={() => setActiveScreen('checkin')}
              formatVisitDate={formatVisitDate}
            />
          ) : null}
        </div>

        <div className="mobile-bottom-nav shrink-0 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3" data-mobile-bottom-nav="true" style={mobileFooterStyle}>
          <div className="grid grid-cols-4 gap-2">
            {PATIENT_NAV_ITEMS.map((item) => {
              const Icon = navIconMap[item.id];
              const isActive = activeScreen === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className={`rounded-2xl px-2 py-2.5 text-center transition-colors ${isActive ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/20' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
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

        {selfCheckConfirmationState ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-sm" onClick={() => !isSubmittingSelfCheck && setSelfCheckConfirmationState(null)}>
            <div className="w-full rounded-[2rem] border border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="border-b border-slate-200 px-5 py-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-700">Konfirmasi Kirim</p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">Kirim hasil pemeriksaan mandiri?</h3>
                    <p className="mt-1 text-base text-slate-500">Data akan masuk ke sistem STC dan langsung dievaluasi untuk kemungkinan alert baru.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 px-5 py-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="font-bold text-slate-900">{selfCheckConfirmationState.patient.name}</p>
                  <p className="mt-1 text-sm text-slate-500">{selfCheckConfirmationState.patient.diagnosis || 'Monitoring mandiri pasien STC'} • Kontrol {selfCheckConfirmationState.patient.appointmentDate || '-'}</p>
                </div>

                {selfCheckConfirmationState.perluCekUlang?.length > 0 && (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3">
                    <p className="text-sm font-bold text-amber-900">Mohon periksa ulang sebelum mengirim</p>
                    <p className="mt-1 text-sm text-amber-800">Nilai berikut jauh dari biasanya dan akan memicu peringatan: <span className="font-bold">{selfCheckConfirmationState.perluCekUlang.join(', ')}</span>. Bila ini salah ketik, tekan Batal lalu perbaiki.</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                    <p className="font-bold uppercase tracking-wider text-slate-500">Tekanan darah</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{selfCheckConfirmationState.payload.sys}/{selfCheckConfirmationState.payload.dia}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                    <p className="font-bold uppercase tracking-wider text-slate-500">Gula darah</p>
                    <p className="mt-1 text-base font-bold text-slate-900">GDS {selfCheckConfirmationState.payload.gds ?? '-'} / GDP {selfCheckConfirmationState.payload.gdp ?? '-'} <span className="text-xs font-medium text-slate-400">mg/dL</span></p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                    <p className="font-bold uppercase tracking-wider text-slate-500">Kolesterol</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{selfCheckConfirmationState.payload.cholesterol ?? '-'} <span className="text-xs font-medium text-slate-400">mg/dL</span></p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3 col-span-2">
                    <p className="font-bold uppercase tracking-wider text-slate-500">Kepatuhan obat & keluhan</p>
                    <p className="mt-1 text-base font-semibold text-slate-800">Kepatuhan: {selfCheckConfirmationState.payload.adherence}</p>
                    <p className="mt-1 text-sm text-slate-500">{selfCheckConfirmationState.payload.symptoms.length > 0 ? `${selfCheckConfirmationState.payload.symptoms.length} keluhan dipilih` : 'Tidak ada keluhan yang dipilih.'}</p>
                    {selfCheckConfirmationState.payload.notes ? <p className="mt-2 text-sm text-slate-600 line-clamp-3">Catatan: {selfCheckConfirmationState.payload.notes}</p> : null}
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Pastikan data yang Anda isi sudah sesuai. Setelah dikirim, Puskesmas dapat melihat hasil terbaru dan sistem bisa membuat alert baru bila diperlukan.
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSelfCheckConfirmationState(null)}
                  disabled={isSubmittingSelfCheck}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSelfCheckSubmit}
                  disabled={isSubmittingSelfCheck}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-600 px-4 py-3 text-base font-bold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-brand-300"
                >
                  <ClipboardCheck className="h-4 w-4" /> {isSubmittingSelfCheck ? 'Mengirim...' : 'Ya, Kirim ke Sistem'}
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
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-700">Kontrol Dipercepat</p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">Kirim permintaan ke Puskesmas?</h3>
                    <p className="mt-1 text-base text-slate-500">Gunakan saat kondisi memburuk sebelum jadwal kontrol reguler.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 px-5 py-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="font-bold text-slate-900">{patient.name}</p>
                  <p className="mt-1 text-sm text-slate-500">Kontrol saat ini {patient.appointmentDate || '-'} {patient.appointmentTime || ''}</p>
                </div>
                <textarea
                  value={expeditedControlDialog.reason}
                  onChange={(event) => setExpeditedControlDialog((current) => ({ ...current, reason: event.target.value }))}
                  className="w-full min-h-[110px] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-brand-500"
                  placeholder="Contoh: TD sangat tinggi, gula darah naik drastis, sesak, atau keluhan memburuk sebelum hari kontrol."
                />
                <input
                  type="date"
                  value={expeditedControlDialog.preferredDate}
                  onChange={(event) => setExpeditedControlDialog((current) => ({ ...current, preferredDate: event.target.value }))}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base outline-none focus:border-brand-500"
                />
                <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Permintaan akan masuk ke antrean butuh kontrol cepat di Modul Puskesmas dengan SLA awal 24 jam.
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
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-600 px-4 py-3 text-base font-bold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-brand-300"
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
