import { useCallback, useState } from 'react';

function getDraftKey(alertId) {
  if (typeof alertId === 'string' && (alertId.startsWith('patient-') || alertId.startsWith('alert-'))) {
    return alertId;
  }

  if (typeof alertId === 'number') {
    return `alert-${alertId}`;
  }

  return String(alertId);
}

function buildDefaultReferralDraft(alert, hospitals) {
  const defaultHospital = hospitals[0];
  return {
    hospitalName: defaultHospital?.name || 'RSUD Kabupaten Subang',
    unitName: /igd/i.test(alert?.message || '') ? 'IGD' : (defaultHospital?.unit || 'Penyakit Dalam'),
    contactNumber: defaultHospital?.phone || '-',
    address: defaultHospital?.address || '-',
    transportPlan: 'Ambulans Puskesmas / keluarga',
  };
}

export default function usePuskesmasReferralActions({
  hospitals,
  patients,
  getAlertActionMeta,
  onUpdateWorkflowStatus,
  onUpdateSyncLogStatus,
  buildReferralLetterPrintHtml,
  puskesmasPrintHeader,
  setWorkflowSaveState,
  setOutreachFeedback,
  focusOutreachForm,
  pushToast,
}) {
  const [referralDrafts, setReferralDrafts] = useState({});
  const [referralQueueState, setReferralQueueState] = useState({});

  const getReferralDraft = useCallback((alert) => {
    const draftKey = alert.draftKey || (alert.patientId ? `patient-${alert.patientId}` : `alert-${alert.id}`);
    const existingDraft = referralDrafts[draftKey];
    if (existingDraft) {
      return existingDraft;
    }

    return buildDefaultReferralDraft(alert, hospitals);
  }, [hospitals, referralDrafts]);

  const updateReferralDraft = useCallback((alertId, patch) => {
    const draftKey = getDraftKey(alertId);
    setReferralDrafts((prev) => ({
      ...prev,
      [draftKey]: {
        ...(prev[draftKey] || buildDefaultReferralDraft({ id: draftKey }, hospitals)),
        ...patch,
      },
    }));
  }, [hospitals]);

  const handleReferralQueueFieldChange = useCallback((logId, field, value) => {
    setReferralQueueState((prev) => ({
      ...prev,
      [logId]: {
        ...(prev[logId] || {}),
        [field]: value,
      },
    }));
  }, []);

  const handleEscalateHospitalReferral = useCallback(async (alert) => {
    const actionMeta = alert.actionMeta || getAlertActionMeta(alert.primaryAlert || alert);
    const referralDraft = getReferralDraft(alert);
    const alertSummary = (alert.alerts || [alert]).map((item) => item.message).join(' | ');
    const referralTarget = `${referralDraft.hospitalName} - ${referralDraft.unitName}`;
    const referralDetail = [
      `Rujukan ${alert.level} untuk ${alert.patientName}`,
      alertSummary,
      actionMeta.recommendedAction,
      `Tujuan ${referralDraft.hospitalName} (${referralDraft.unitName})`,
      `Transport ${referralDraft.transportPlan}`,
      referralDraft.contactNumber ? `Kontak ${referralDraft.contactNumber}` : null,
    ].filter(Boolean).join(' | ').slice(0, 240);

    setWorkflowSaveState((prev) => ({
      ...prev,
      [alert.patientId]: { saving: true, message: '' },
    }));

    try {
      await onUpdateWorkflowStatus(alert.patientId, {
        workflowStatus: 'followup_active',
        workflowNote: `Rujukan ${referralDraft.hospitalName} (${referralDraft.unitName}) via ${referralDraft.transportPlan} diaktifkan berdasarkan alert ${alert.level}: ${alertSummary}`.slice(0, 240),
        queueReferral: true,
        referralTarget,
        referralDetail,
        referralStatus: 'PENDING_CONFIRMATION',
      });
      setOutreachFeedback(`Rujukan ${referralDraft.hospitalName} untuk ${alert.patientName} sudah ditandai di workflow.`);
      pushToast(`Rujukan ${alert.patientName} masuk ke antrian ${referralDraft.hospitalName}.`, 'success', { targetSubmenu: 'alerts', patientId: alert.patientId });
      focusOutreachForm(alert.patientId);
      setWorkflowSaveState((prev) => ({
        ...prev,
        [alert.patientId]: { saving: false, message: `Rujuk ${referralDraft.hospitalName} sudah ditandai.` },
      }));
    } catch (error) {
      pushToast(error.message || 'Gagal menandai rujukan RS.', 'error', { targetSubmenu: 'alerts', patientId: alert.patientId });
      setWorkflowSaveState((prev) => ({
        ...prev,
        [alert.patientId]: { saving: false, message: error.message || 'Gagal menandai rujukan RS.' },
      }));
    }
  }, [focusOutreachForm, getAlertActionMeta, getReferralDraft, onUpdateWorkflowStatus, pushToast, setOutreachFeedback, setWorkflowSaveState]);

  const handlePrintReferralLetter = useCallback((alert) => {
    const patient = patients.find((item) => item.id === alert.patientId);

    if (!patient) {
      setOutreachFeedback('Data pasien untuk surat rujukan tidak ditemukan.');
      pushToast('Data pasien untuk surat rujukan tidak ditemukan.', 'error', { targetSubmenu: 'alerts' });
      return;
    }

    const actionMeta = {
      ...getAlertActionMeta(alert),
      destination: getReferralDraft(alert),
    };
    const html = buildReferralLetterPrintHtml({
      patient,
      alert,
      actionMeta,
      header: puskesmasPrintHeader,
      todayLabel: new Date().toLocaleDateString('id-ID', { dateStyle: 'full' }),
    });

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const iframeWindow = iframe.contentWindow;
    const iframeDocument = iframe.contentDocument || iframeWindow?.document;

    if (!iframeWindow || !iframeDocument) {
      document.body.removeChild(iframe);
      setOutreachFeedback('Gagal menyiapkan dokumen print rujukan.');
      pushToast('Gagal menyiapkan dokumen print rujukan.', 'error', { targetSubmenu: 'alerts', patientId: alert.patientId });
      return;
    }

    let hasPrinted = false;
    const cleanup = () => {
      window.setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 800);
    };
    const triggerPrint = () => {
      if (hasPrinted) {
        return;
      }
      hasPrinted = true;
      iframeWindow.focus();
      iframeWindow.print();
      cleanup();
    };

    iframe.onload = triggerPrint;
    iframeDocument.open();
    iframeDocument.write(html);
    iframeDocument.close();
    window.setTimeout(triggerPrint, 500);
    pushToast(`Surat rujukan ${alert.patientName} siap dicetak.`, 'info', { targetSubmenu: 'alerts', patientId: alert.patientId });
  }, [buildReferralLetterPrintHtml, getAlertActionMeta, getReferralDraft, patients, pushToast, puskesmasPrintHeader, setOutreachFeedback]);

  const handleReferralQueueStatusUpdate = useCallback(async (log) => {
    const localState = referralQueueState[log.id] || {};
    const nextStatus = localState.status || log.status;
    const statusNote = localState.statusNote || '';

    setReferralQueueState((prev) => ({
      ...prev,
      [log.id]: {
        ...(prev[log.id] || {}),
        saving: true,
        message: '',
      },
    }));

    try {
      await onUpdateSyncLogStatus(log.id, {
        status: nextStatus,
        statusNote,
      });
      pushToast(`Status ${log.type === 'REFERRAL' ? 'rujukan' : 'notifikasi'} untuk ${log.patient} diperbarui.`, 'success', { targetSubmenu: 'alerts', patientId: log.patientRecord?.id });
      setReferralQueueState((prev) => ({
        ...prev,
        [log.id]: {
          status: nextStatus,
          statusNote: '',
          saving: false,
          message: 'Status rujukan diperbarui.',
        },
      }));
    } catch (error) {
      pushToast(error.message || 'Gagal memperbarui status rujukan.', 'error', { targetSubmenu: 'alerts', patientId: log.patientRecord?.id });
      setReferralQueueState((prev) => ({
        ...prev,
        [log.id]: {
          ...(prev[log.id] || {}),
          saving: false,
          message: error.message || 'Gagal memperbarui status rujukan.',
        },
      }));
    }
  }, [onUpdateSyncLogStatus, pushToast, referralQueueState]);

  return {
    referralDrafts,
    referralQueueState,
    getReferralDraft,
    updateReferralDraft,
    handleReferralQueueFieldChange,
    handleEscalateHospitalReferral,
    handlePrintReferralLetter,
    handleReferralQueueStatusUpdate,
  };
}