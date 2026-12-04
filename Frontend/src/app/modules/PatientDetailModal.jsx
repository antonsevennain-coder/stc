import React, { useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, Bell, Calendar, CheckSquare, ClipboardList, HeartPulse, Layers, Pill, RefreshCw, ShieldAlert, Stethoscope, Thermometer, UserPlus, Users, X } from 'lucide-react';
import { getLaceAcuteAdmissionLabel, getLaceComorbidityLabel, getLaceEmergencyVisitLabel, getLaceLosRangeLabel } from '../helpers';
import { createDefaultMedication, formatMedicationSchedule, MEDICATION_ROUTE_OPTIONS, normalizeMedicationRoute } from '../medicationRoutes';
import Sparkline from './Sparkline';
import { labelSumberData, labelSumberObat } from '../labelTampilan';

export default function PatientDetailModal({ patient, alerts, syncLog = [], onUpdatePuskesmasMedication, onStopPuskesmasMedication, onReactivatePuskesmasMedication, onClose }) {
  if (!patient) return null;
  const dischargeHistory = Array.isArray(patient.dischargeHistory) && patient.dischargeHistory.length > 0
    ? patient.dischargeHistory
    : [patient];
  const patientRecordIds = new Set((patient.groupedPatientIds || [patient.id]).map((value) => String(value)));
  const patientNames = new Set(dischargeHistory.map((entry) => String(entry.name || '').trim()).filter(Boolean));
  const [editingMedicationId, setEditingMedicationId] = useState(null);
  const [medicationDraft, setMedicationDraft] = useState(() => createDefaultMedication());
  const [medicationActionState, setMedicationActionState] = useState({ saving: false, message: '' });
  const [stopMedicationDialog, setStopMedicationDialog] = useState({ open: false, medication: null, reason: '' });
  const patientAlerts = alerts.filter((alert) => patientRecordIds.has(String(alert.patientId)));
  const sysHistory = patient.vitalHistory?.map(v => v.sys) || [];
  const diaHistory = patient.vitalHistory?.map(v => v.dia) || [];
  const gdsHistory = patient.vitalHistory?.map(v => v.gds).filter((value) => value !== null && value !== undefined) || [];
  const gdpHistory = patient.vitalHistory?.map(v => v.gdp).filter((value) => value !== null && value !== undefined) || [];
  const cholesterolHistory = patient.vitalHistory?.map(v => v.cholesterol).filter((value) => value !== null && value !== undefined) || [];
  const recentVitalEntries = (patient.vitalHistory || []).slice(-5).reverse();
  const activePatientAlerts = patientAlerts.filter((alert) => alert.status === 'OPEN');
  const dischargeChecklistCount = patient.dischargeChecklist?.length || 0;
  const educationChecklistCount = patient.educationChecklist?.length || 0;
  const careCoordinationFlags = [
    !patient.followUpFacility ? 'Fasilitas kontrol lanjutan belum tercatat' : null,
    !patient.caregiverName ? 'Pendamping belum tercatat' : null,
    !patient.carePlan ? 'Rencana perawatan di rumah belum diisi' : null,
    activePatientAlerts.length ? `${activePatientAlerts.length} alert masih aktif` : null,
    patient.risk === 'TINGGI' ? 'Pasien risiko tinggi perlu outreach dini' : null,
  ].filter(Boolean);
  const patientSyncHistory = syncLog
    .filter((entry) => patientRecordIds.has(String(entry.patientId)) || patientNames.has(String(entry.patient || '').trim()))
    .sort((left, right) => Number(right.id || 0) - Number(left.id || 0))
    .slice(0, 8);
  const appointmentDate = patient.appointmentDate ? new Date(patient.appointmentDate) : null;
  const appointmentDelta = appointmentDate && !Number.isNaN(appointmentDate.getTime())
    ? Math.round((new Date(appointmentDate.getFullYear(), appointmentDate.getMonth(), appointmentDate.getDate()) - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / (1000 * 60 * 60 * 24))
    : null;
  const latestFollowUpEntry = patientSyncHistory.find((entry) => /Puskesmas|Telemonitoring|Review Obat|Koordinasi Keluarga|Kunjungan rumah/i.test(entry.source || entry.from || ''));
  const workflowStatusMap = {
    awaiting_puskesmas: { label: 'Menunggu asesmen Puskesmas', tone: 'bg-rose-100 text-rose-800 border border-rose-200', note: 'Kasus belum ditinjau oleh tim Puskesmas.' },
    followup_active: { label: 'Tindak lanjut berjalan', tone: 'bg-emerald-100 text-emerald-800 border border-emerald-200', note: 'Telemonitoring atau outreach sedang berlangsung.' },
    sync_pending: { label: 'Menunggu sinkronisasi', tone: 'bg-slate-100 text-slate-800 border border-slate-200', note: 'Perlu verifikasi data masuk dari layanan sebelumnya.' },
    resume_completed: { label: 'Siap monitoring rutin', tone: 'bg-blue-100 text-blue-800 border border-blue-200', note: 'Kasus stabil dan siap dipantau berkala.' },
    closed: { label: 'Kasus ditutup', tone: 'bg-violet-100 text-violet-800 border border-violet-200', note: 'Episode koordinasi pasien sudah selesai.' },
    draft_handoff: { label: 'Draf serah terima', tone: 'bg-amber-100 text-amber-800 border border-amber-200', note: 'Data transisi pasien masih perlu dilengkapi.' },
  };
  const hasWorkflowFollowUp = ['followup_active', 'resume_completed', 'closed'].includes(patient.workflowStatus);
  const followUpStatus = activePatientAlerts.length > 0
    ? { label: 'Perlu tindak lanjut aktif', tone: 'bg-red-500 text-white' }
    : appointmentDelta !== null && appointmentDelta < 0
      ? { label: 'Kontrol terlewat', tone: 'bg-orange-400 text-orange-950' }
      : latestFollowUpEntry || hasWorkflowFollowUp
        ? { label: 'Sudah ada tindak lanjut', tone: 'bg-emerald-400 text-emerald-950' }
        : patient.workflowStatus === 'sync_pending'
          ? { label: 'Menunggu sinkronisasi', tone: 'bg-slate-200 text-slate-800' }
        : { label: 'Belum ada tindak lanjut', tone: 'bg-white/20 text-white' };
  const workflowStatus = workflowStatusMap[patient.workflowStatus] || {
    label: latestFollowUpEntry ? 'Tindak lanjut berjalan' : 'Monitoring rutin',
    tone: latestFollowUpEntry ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-800 border border-slate-200',
    note: patient.workflowNote || (latestFollowUpEntry ? 'Sudah ada aktivitas tindak lanjut yang terekam.' : 'Belum ada override status manual dari operator.'),
  };
  const expeditedControlRequest = patient.expeditedControlRequest || null;
  const expeditedControlStatusMeta = (() => {
    const status = expeditedControlRequest?.status || '';

    if (status === 'REQUESTED') {
      return { label: 'Permintaan kontrol cepat aktif', tone: 'bg-amber-100 text-amber-800 border border-amber-200' };
    }

    if (status === 'ACCEPTED') {
      return { label: 'Kontrol cepat diterima Puskesmas', tone: 'bg-emerald-100 text-emerald-800 border border-emerald-200' };
    }

    if (status === 'RESCHEDULED') {
      return { label: 'Kontrol dipercepat dan dijadwalkan ulang', tone: 'bg-sky-100 text-sky-800 border border-sky-200' };
    }

    if (status === 'REFERRED') {
      return { label: 'Diproses sebagai rujukan RS', tone: 'bg-rose-100 text-rose-800 border border-rose-200' };
    }

    return null;
  })();
  const expeditedControlSlaMeta = (() => {
    if (expeditedControlRequest?.status !== 'REQUESTED') {
      return null;
    }

    const dueAt = expeditedControlRequest?.slaDueAt;
    if (!dueAt) {
      return { label: 'Batas respons belum dihitung', tone: 'bg-slate-100 text-slate-700 border border-slate-200' };
    }

    const diffHours = Math.round((new Date(dueAt).getTime() - Date.now()) / (1000 * 60 * 60));
    if (diffHours < 0) {
      return { label: `Batas respons terlewat ${Math.abs(diffHours)} jam`, tone: 'bg-rose-100 text-rose-700 border border-rose-200' };
    }

    if (diffHours <= 4) {
      return { label: `Batas respons ${diffHours} jam lagi`, tone: 'bg-amber-100 text-amber-700 border border-amber-200' };
    }

    return { label: `Batas respons ${diffHours} jam lagi`, tone: 'bg-emerald-100 text-emerald-700 border border-emerald-200' };
  })();

  const isPuskesmasMedication = (medication) => String(medication?.sourceLabel || '').trim().toLowerCase() !== 'rs discharge';
  const therapyChangeLabelMap = {
    ADD_MEDICATION: 'Tambah obat',
    UPDATE_MEDICATION: 'Ubah regimen',
    STOP_MEDICATION: 'Stop obat',
    REACTIVATE_MEDICATION: 'Aktifkan kembali',
  };

  const formatVitalDate = (dateValue) => {
    const rawValue = String(dateValue || '').trim();
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) {
      return rawValue || '-';
    }

    const hasExplicitTime = /t\d{2}:\d{2}/i.test(rawValue) || /\d{1,2}:\d{2}/.test(rawValue) || /\d{1,2}\.\d{2}/.test(rawValue);

    if (hasExplicitTime || parsed.getHours() !== 0 || parsed.getMinutes() !== 0) {
      return parsed.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    return parsed.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
    });
  };

  const getDateKey = (value) => {
    const rawValue = String(value || '').trim();
    if (!rawValue) {
      return '';
    }

    const parsed = new Date(rawValue);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }

    const isoLikeMatch = rawValue.match(/(\d{4}-\d{2}-\d{2})/);
    if (isoLikeMatch) {
      return isoLikeMatch[1];
    }

    const localDateMatch = rawValue.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
    if (!localDateMatch) {
      return rawValue;
    }

    const [, day, month, year] = localDateMatch;
    const normalizedYear = year.length === 2 ? `20${year}` : year;
    return `${normalizedYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  };

  const getVitalEntrySource = (entry) => {
    const directSource = [entry?.sourceUnit, entry?.source, entry?.sourceLabel, entry?.recordedBy]
      .find((value) => String(value || '').trim());

    if (directSource) {
      return labelSumberData(directSource);
    }

    const entryDateKey = getDateKey(entry?.date);
    const matchingSync = patientSyncHistory.find((item) => {
      if (!['SYNC', 'ALERT'].includes(item.type)) {
        return false;
      }

      return getDateKey(item.timestamp) === entryDateKey;
    });

    if (matchingSync?.from) {
      return matchingSync.from;
    }

    if (patient.sourceHospital) {
      return `${patient.sourceHospital} (saat pulang)`;
    }

    return 'Sumber pemeriksaan belum tercatat';
  };
  const latestVitalEntry = recentVitalEntries[0] || null;
  const latestVitalEntrySource = latestVitalEntry ? getVitalEntrySource(latestVitalEntry) : '';

  const formatDateTime = (value) => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value || '-';
    }

    return parsed.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  useEffect(() => {
    if (!editingMedicationId) {
      return;
    }

    const medication = (patient.medications || []).find((item) => Number(item.id) === Number(editingMedicationId));
    if (!medication) {
      setEditingMedicationId(null);
      setMedicationDraft(createDefaultMedication());
    }
  }, [editingMedicationId, patient.medications]);

  const handleStartEditMedication = (medication) => {
    setEditingMedicationId(medication.id);
    setMedicationDraft(createDefaultMedication(medication));
    setMedicationActionState({ saving: false, message: '' });
  };

  const handleCancelEditMedication = () => {
    setEditingMedicationId(null);
    setMedicationDraft(createDefaultMedication());
    setMedicationActionState({ saving: false, message: '' });
  };

  const handleSaveMedication = async () => {
    if (!editingMedicationId || !onUpdatePuskesmasMedication) {
      return;
    }

    setMedicationActionState({ saving: true, message: '' });

    try {
      await onUpdatePuskesmasMedication(patient.id, editingMedicationId, {
        ...createDefaultMedication(medicationDraft),
        educationNotes: patient.followUpEducationNotes || '',
        clinicalNotes: patient.workflowNote || '',
      });
      setMedicationActionState({ saving: false, message: 'Obat Puskesmas berhasil diperbarui.' });
      setEditingMedicationId(null);
      setMedicationDraft(createDefaultMedication());
    } catch (error) {
      setMedicationActionState({ saving: false, message: error.message || 'Gagal memperbarui obat Puskesmas.' });
    }
  };

  const handleStopMedication = async (medication) => {
    setStopMedicationDialog({
      open: true,
      medication,
      reason: 'Terapi disesuaikan oleh dokter Puskesmas',
    });
  };

  const handleCloseStopMedicationDialog = () => {
    if (medicationActionState.saving) {
      return;
    }

    setStopMedicationDialog({ open: false, medication: null, reason: '' });
  };

  const handleConfirmStopMedication = async () => {
    if (!onStopPuskesmasMedication) {
      return;
    }

    const medication = stopMedicationDialog.medication;
    if (!medication) {
      return;
    }

    const stopReason = stopMedicationDialog.reason;
    setMedicationActionState({ saving: true, message: '' });

    try {
      await onStopPuskesmasMedication(patient.id, medication.id, {
        stopReason,
      });
      setMedicationActionState({ saving: false, message: `Obat ${medication.name} dihentikan.` });
      setStopMedicationDialog({ open: false, medication: null, reason: '' });
      if (editingMedicationId === medication.id) {
        setEditingMedicationId(null);
        setMedicationDraft(createDefaultMedication());
      }
    } catch (error) {
      setMedicationActionState({ saving: false, message: error.message || 'Gagal menghentikan obat Puskesmas.' });
    }
  };

  const handleReactivateMedication = async (medication) => {
    if (!onReactivatePuskesmasMedication) {
      return;
    }

    setMedicationActionState({ saving: true, message: '' });

    try {
      await onReactivatePuskesmasMedication(patient.id, medication.id);
      setMedicationActionState({ saving: false, message: `Obat ${medication.name} diaktifkan kembali.` });
    } catch (error) {
      setMedicationActionState({ saving: false, message: error.message || 'Gagal mengaktifkan kembali obat Puskesmas.' });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="bg-gradient-to-r from-teal-700 to-teal-600 p-6 rounded-t-2xl text-white relative">
          <button onClick={onClose} className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 p-1.5 rounded-full transition-colors">
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-4">
            <div className="bg-white/20 p-3 rounded-xl">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{patient.name}</h2>
              <p className="text-teal-100 text-sm">{patient.diagnosis} | {patient.age} Tahun | {patient.gender || '-'} | NIK: {patient.nik}</p>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
              patient.risk === 'TINGGI' ? 'bg-red-500 text-white' :
              patient.risk === 'SEDANG' ? 'bg-yellow-400 text-yellow-900' : 'bg-green-400 text-green-900'
            }`}>Risiko {patient.risk}</span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20">LACE: {patient.laceScore}</span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20">IMT: {patient.bmi}</span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${followUpStatus.tone}`}>{followUpStatus.label}</span>
            {expeditedControlSlaMeta && <span className={`px-3 py-1 rounded-full text-xs font-bold ${expeditedControlSlaMeta.tone}`}>{expeditedControlSlaMeta.label}</span>}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {expeditedControlStatusMeta && (
            <div className={`rounded-2xl border p-4 ${expeditedControlRequest?.status === 'REQUESTED' ? 'bg-amber-50 border-amber-200' : expeditedControlRequest?.status === 'REFERRED' ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200'}`}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex rounded-full px-3 py-1 text-[13px] font-bold ${expeditedControlStatusMeta.tone}`}>{expeditedControlStatusMeta.label}</span>
                    {expeditedControlSlaMeta && <span className={`inline-flex rounded-full px-3 py-1 text-[13px] font-bold ${expeditedControlSlaMeta.tone}`}>{expeditedControlSlaMeta.label}</span>}
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900">Permintaan percepatan kontrol</p>
                  <p className="mt-1 text-sm text-slate-600">{expeditedControlRequest?.reason || 'Tidak ada alasan klinis yang dicatat.'}</p>
                </div>
                <div className={`shrink-0 rounded-2xl p-3 ${expeditedControlRequest?.status === 'REQUESTED' ? 'bg-white text-amber-700' : expeditedControlRequest?.status === 'REFERRED' ? 'bg-white text-rose-700' : 'bg-teal-50 text-teal-700'}`}>
                  <Bell className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4 text-sm text-slate-700">
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
                  <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Pemohon</p>
                  <p className="mt-1 font-semibold text-slate-900">{expeditedControlRequest?.requestedByName || '-'}</p>
                  <p className="mt-1 text-xs text-slate-500">{expeditedControlRequest?.requestedByRole || '-'}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
                  <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Preferensi kontrol</p>
                  <p className="mt-1 font-semibold text-slate-900">{expeditedControlRequest?.preferredDate || 'Secepatnya'}</p>
                  <p className="mt-1 text-xs text-slate-500">Diajukan {formatDateTime(expeditedControlRequest?.requestedAt)}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
                  <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Batas respons</p>
                  <p className="mt-1 font-semibold text-slate-900">{expeditedControlRequest?.slaDueAt ? formatDateTime(expeditedControlRequest.slaDueAt) : '-'}</p>
                  <p className="mt-1 text-xs text-slate-500">Target {expeditedControlRequest?.slaHours || '-'} jam</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
                  <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Respons Puskesmas</p>
                  <p className="mt-1 font-semibold text-slate-900">{expeditedControlRequest?.responseByName || '-'}</p>
                  <p className="mt-1 text-xs text-slate-500">{expeditedControlRequest?.responseAt ? formatDateTime(expeditedControlRequest.responseAt) : expeditedControlRequest?.responseNote || 'Belum ada respons tercatat.'}</p>
                </div>
              </div>
            </div>
          )}

          {patient.laceComponents && (
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
              <h3 className="font-bold text-blue-900 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                <BarChart3 className="w-3.5 h-3.5" /> Rincian Indeks LACE
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm text-slate-700">
                <div className="rounded-lg bg-white border border-blue-100 p-3">
                  <p className="text-xs uppercase font-bold tracking-wider text-blue-600">L</p>
                  <p className="text-lg font-bold text-slate-900">{patient.laceComponents.los}</p>
                  <p className="text-xs text-slate-500 mt-1">{getLaceLosRangeLabel(patient.los)}</p>
                </div>
                <div className="rounded-lg bg-white border border-blue-100 p-3">
                  <p className="text-xs uppercase font-bold tracking-wider text-blue-600">A</p>
                  <p className="text-lg font-bold text-slate-900">{patient.laceComponents.acuteAdmission}</p>
                  <p className="text-xs text-slate-500 mt-1">{getLaceAcuteAdmissionLabel(patient.laceComponents.acuteAdmission)}</p>
                </div>
                <div className="rounded-lg bg-white border border-blue-100 p-3">
                  <p className="text-xs uppercase font-bold tracking-wider text-blue-600">C</p>
                  <p className="text-lg font-bold text-slate-900">{patient.laceComponents.comorbidity}</p>
                  <p className="text-xs text-slate-500 mt-1">{getLaceComorbidityLabel(patient.laceComponents.comorbidity)}</p>
                </div>
                <div className="rounded-lg bg-white border border-blue-100 p-3">
                  <p className="text-xs uppercase font-bold tracking-wider text-blue-600">E</p>
                  <p className="text-lg font-bold text-slate-900">{patient.laceComponents.emergencyVisits}</p>
                  <p className="text-xs text-slate-500 mt-1">{getLaceEmergencyVisitLabel(patient.laceComponents.emergencyVisits)}</p>
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-500" /> Tren Vital Sign (5 Data Terakhir)
              </h3>
              {latestVitalEntrySource && (
                <span className="inline-flex w-fit rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[13px] font-bold text-teal-700">
                  Sumber terbaru: {latestVitalEntrySource}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-500">Tekanan Darah Sistolik</p>
                    <p className={`text-2xl font-bold mt-1 ${patient.sys >= 140 ? 'text-red-600' : 'text-slate-800'}`}>{patient.sys} <span className="text-xs font-normal text-slate-400">mmHg</span></p>
                  </div>
                  <HeartPulse className={`w-5 h-5 ${patient.sys >= 140 ? 'text-red-400' : 'text-teal-400'}`} />
                </div>
                <Sparkline data={sysHistory} color={patient.sys >= 140 ? '#dc2626' : '#0d9488'} threshold={140} />
                <p className="text-xs text-slate-400 mt-1">Target: &lt;140 mmHg</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-500">Tekanan Darah Diastolik</p>
                    <p className={`text-2xl font-bold mt-1 ${patient.dia >= 90 ? 'text-red-600' : 'text-slate-800'}`}>{patient.dia} <span className="text-xs font-normal text-slate-400">mmHg</span></p>
                  </div>
                  <HeartPulse className={`w-5 h-5 ${patient.dia >= 90 ? 'text-red-400' : 'text-teal-400'}`} />
                </div>
                <Sparkline data={diaHistory} color={patient.dia >= 90 ? '#dc2626' : '#0d9488'} threshold={90} />
                <p className="text-xs text-slate-400 mt-1">Target: &lt;90 mmHg</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-500">Gula Darah Sewaktu</p>
                    <p className={`text-2xl font-bold mt-1 ${patient.gds >= 200 ? 'text-red-600' : patient.gds < 70 ? 'text-orange-600' : 'text-slate-800'}`}>{patient.gds} <span className="text-xs font-normal text-slate-400">mg/dL</span></p>
                  </div>
                  <Thermometer className={`w-5 h-5 ${patient.gds >= 200 ? 'text-red-400' : 'text-blue-400'}`} />
                </div>
                <Sparkline data={gdsHistory} color={patient.gds >= 200 ? '#dc2626' : '#2563eb'} threshold={200} />
                <p className="text-xs text-slate-400 mt-1">Target: 70-200 mg/dL</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-500">Gula Darah Puasa</p>
                    <p className={`text-2xl font-bold mt-1 ${patient.gdp >= 126 ? 'text-amber-600' : 'text-slate-800'}`}>{patient.gdp ?? '-'} <span className="text-xs font-normal text-slate-400">mg/dL</span></p>
                  </div>
                  <Thermometer className={`w-5 h-5 ${patient.gdp >= 126 ? 'text-amber-400' : 'text-cyan-400'}`} />
                </div>
                <Sparkline data={gdpHistory} color={patient.gdp >= 126 ? '#d97706' : '#0891b2'} threshold={126} />
                <p className="text-xs text-slate-400 mt-1">Target: &lt;126 mg/dL</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-xs uppercase font-bold text-slate-500">Kolesterol Total</p>
                    <p className={`text-2xl font-bold mt-1 ${patient.cholesterol >= 240 ? 'text-rose-600' : patient.cholesterol >= 200 ? 'text-amber-600' : 'text-slate-800'}`}>{patient.cholesterol ?? '-'} <span className="text-xs font-normal text-slate-400">mg/dL</span></p>
                  </div>
                  <Thermometer className={`w-5 h-5 ${patient.cholesterol >= 240 ? 'text-rose-400' : patient.cholesterol >= 200 ? 'text-amber-400' : 'text-amber-300'}`} />
                </div>
                <Sparkline data={cholesterolHistory} color={patient.cholesterol >= 240 ? '#e11d48' : patient.cholesterol >= 200 ? '#d97706' : '#ca8a04'} threshold={200} />
                <p className="text-xs text-slate-400 mt-1">Target: &lt;200 mg/dL</p>
              </div>
            </div>
            {latestVitalEntry && latestVitalEntrySource && (
              <p className="mt-3 text-xs text-slate-500">
                Data vital terbaru dicatat pada {formatVitalDate(latestVitalEntry.date)} dari {latestVitalEntrySource}.
              </p>
            )}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Angka Pastinya</p>
              <div className="mt-3 space-y-2">
                {recentVitalEntries.length > 0 ? recentVitalEntries.map((entry, index) => (
                  <div key={`${entry.date || 'vital'}-${index}`} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                    <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900">{formatVitalDate(entry.date)}</span>
                        <span className="ml-2 font-semibold">TD {entry.sys ?? '-'} / {entry.dia ?? '-'}</span>
                        <span className="ml-2 font-semibold">GDS {entry.gds ?? '-'}</span>
                        <span className="ml-2 font-semibold">GDP {entry.gdp ?? '-'}</span>
                        <span className="ml-2 font-semibold">Kolesterol {entry.cholesterol ?? '-'}</span>
                        {entry.hba1c ? <span className="ml-2 font-semibold">HbA1c {entry.hba1c}%</span> : null}
                      </div>
                      <span className="inline-flex w-fit rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[13px] font-bold text-teal-700">
                        Sumber: {getVitalEntrySource(entry)}
                      </span>
                    </div>
                  </div>
                )) : (
                  <p className="text-sm text-slate-500">Belum ada riwayat vital sign.</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
              <h4 className="font-bold text-blue-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Rawat Inap
              </h4>
              <p className="text-sm text-slate-700">MRS: <span className="font-bold">{patient.mrsDate}</span></p>
              <p className="text-sm text-slate-700">KRS: <span className="font-bold">{patient.krsDate}</span> ({patient.los} hari)</p>
              <p className="text-sm text-slate-700 mt-2">Kontrol: <span className="font-bold text-blue-700">{patient.appointmentDate} {patient.appointmentTime}</span></p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
              <h4 className="font-bold text-emerald-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1">
                <ClipboardList className="w-3.5 h-3.5" /> Gaya Hidup
              </h4>
              <p className="text-sm text-slate-700">Diet: <span className="font-semibold">{patient.diet}</span></p>
              <p className="text-sm text-slate-700 mt-1">Aktivitas: <span className="font-semibold">{patient.activityLimit}</span></p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                <Stethoscope className="w-3.5 h-3.5 text-teal-500" /> Serah Terima Klinis
              </h4>
              <div className="space-y-2 text-sm text-slate-700">
                <p><span className="font-semibold text-slate-500">Diagnosis detail:</span> {patient.diagnosisDetail || '-'}</p>
                <p><span className="font-semibold text-slate-500">Diagnosis sekunder:</span> {patient.secondaryDiagnosis || '-'}</p>
                <p><span className="font-semibold text-slate-500">DPJP / Unit:</span> {patient.doctorName || '-'} {patient.roomUnit ? `| ${patient.roomUnit}` : ''}</p>
                <p><span className="font-semibold text-slate-500">HbA1c terakhir:</span> {patient.hba1c ?? '-'}</p>
                <p><span className="font-semibold text-slate-500">Kolesterol terakhir:</span> {patient.cholesterol ?? '-'}</p>
                <p><span className="font-semibold text-slate-500">Alergi:</span> {patient.allergies || 'Tidak tercatat'}</p>
                <p><span className="font-semibold text-slate-500">Kondisi pulang:</span> {patient.dischargeCondition || '-'} | {patient.functionalStatus || '-'}</p>
              </div>
            </div>

            <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
              <h4 className="font-bold text-amber-900 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Kontinuitas Perawatan
              </h4>
              <div className="space-y-2 text-sm text-slate-700">
                <p><span className="font-semibold text-slate-500">Pendamping:</span> {patient.caregiverName || '-'} {patient.caregiverPhone ? `(${patient.caregiverPhone})` : ''}</p>
                <p><span className="font-semibold text-slate-500">Fasilitas kontrol lanjutan:</span> {patient.followUpFacility || '-'}</p>
                <p><span className="font-semibold text-slate-500">Transport:</span> {patient.transportPlan || '-'}</p>
                <p><span className="font-semibold text-slate-500">Rencana perawatan:</span> {patient.carePlan || '-'}</p>
                <p><span className="font-semibold text-slate-500">Catatan untuk Puskesmas:</span> {patient.followUpNotes || '-'}</p>
                <p><span className="font-semibold text-slate-500">Edukasi tindak lanjut:</span> {patient.followUpEducationNotes || '-'}</p>
              </div>
            </div>
          </div>

          {dischargeHistory.length > 1 && (
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                <ClipboardList className="w-3.5 h-3.5 text-sky-500" /> Riwayat Resume Discharge
              </h4>
              <div className="space-y-3">
                {dischargeHistory.map((entry, index) => (
                  <div key={entry.id || `${entry.name}-${entry.krsDate}-${index}`} className={`rounded-xl border p-4 ${index === 0 ? 'border-sky-200 bg-sky-50/70' : 'border-slate-200 bg-slate-50/70'}`}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-slate-900">{entry.diagnosis || 'Diagnosis belum tercatat'}</p>
                          {index === 0 && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-700">Resume terbaru</span>}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">KRS {entry.krsDate || '-'} • MRS {entry.mrsDate || '-'} • LOS {entry.los || '-'} hari</p>
                      </div>
                      <div className="text-xs text-slate-500 sm:text-right">
                        <p>Tindak lanjut: <span className="font-semibold text-slate-700">{entry.followUpFacility || '-'}</span></p>
                        <p className="mt-1">Status: <span className="font-semibold text-slate-700">{entry.workflowStatus || '-'}</span></p>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4 text-xs text-slate-600">
                      <div className="rounded-lg border border-white bg-white/80 p-3">
                        <p className="font-bold text-slate-700">Vital terakhir</p>
                        <p className="mt-1">TD {entry.sys ?? '-'} / {entry.dia ?? '-'}</p>
                        <p>GDS {entry.gds ?? '-'}</p>
                        <p>GDP {entry.gdp ?? '-'}</p>
                      </div>
                      <div className="rounded-lg border border-white bg-white/80 p-3">
                        <p className="font-bold text-slate-700">Panel metabolik</p>
                        <p className="mt-1">HbA1c {entry.hba1c ?? '-'}</p>
                        <p>Kolesterol {entry.cholesterol ?? '-'}</p>
                        <p>Risiko {entry.risk || '-'}</p>
                      </div>
                      <div className="rounded-lg border border-white bg-white/80 p-3">
                        <p className="font-bold text-slate-700">Koordinasi</p>
                        <p className="mt-1">Pendamping {entry.caregiverName || '-'}</p>
                        <p>Kontrol {entry.appointmentDate || '-'} {entry.appointmentTime || ''}</p>
                        <p>Checklist {entry.dischargeChecklist?.length || 0}/{entry.educationChecklist?.length || 0}</p>
                      </div>
                      <div className="rounded-lg border border-white bg-white/80 p-3">
                        <p className="font-bold text-slate-700">Catatan ringkas</p>
                        <p className="mt-1 line-clamp-3">{entry.carePlan || entry.followUpNotes || 'Belum ada catatan tambahan pada resume ini.'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                <CheckSquare className="w-3.5 h-3.5 text-emerald-500" /> Checklist Kesiapan
              </h4>
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>Checklist discharge</span>
                    <span>{dischargeChecklistCount} item</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${Math.min((dischargeChecklistCount / 6) * 100, 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>Edukasi pasien/pendamping</span>
                    <span>{educationChecklistCount} item</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: `${Math.min((educationChecklistCount / 6) * 100, 100)}%` }} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <p className="font-bold text-slate-700">Komorbid</p>
                    <p className="text-slate-500 mt-1">{patient.comorbidities?.length ? patient.comorbidities.join(', ') : '-'}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <p className="font-bold text-slate-700">Prosedur/Edukasi RS</p>
                    <p className="text-slate-500 mt-1">{patient.procedures?.length ? patient.procedures.join(', ') : '-'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 text-orange-500" /> Flag Koordinasi
              </h4>
              {careCoordinationFlags.length ? (
                <div className="space-y-2">
                  {careCoordinationFlags.map((flag) => (
                    <div key={flag} className="rounded-lg bg-orange-50 border border-orange-100 p-3 text-sm text-orange-800">
                      {flag}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-3 text-sm text-emerald-700">
                  Tidak ada flag koordinasi mayor dari data discharge saat ini.
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-teal-500" /> Status Koordinasi Saat Ini
              </h4>
              <div className="space-y-3 text-sm text-slate-700">
                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${workflowStatus.tone}`}>{workflowStatus.label}</span>
                <p><span className="font-semibold text-slate-500">Catatan operator:</span> {patient.workflowNote || workflowStatus.note}</p>
                <p><span className="font-semibold text-slate-500">Pembaruan terakhir:</span> {patient.lastUpdate || '-'}</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5 text-indigo-500" /> Timeline Koordinasi Ringkas
              </h4>
              <div className="space-y-2 text-sm">
                <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                  <p className="font-semibold text-slate-900">Status aktif</p>
                  <p className="text-slate-500 mt-1">{workflowStatus.label}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                  <p className="font-semibold text-slate-900">Tindak lanjut terakhir</p>
                  <p className="text-slate-500 mt-1">{latestFollowUpEntry ? `${latestFollowUpEntry.timestamp} • ${latestFollowUpEntry.detail}` : patient.workflowUpdatedAt ? `${formatVitalDate(patient.workflowUpdatedAt)} • ${patient.workflowNote || workflowStatus.note}` : 'Belum ada tindak lanjut yang tercatat.'}</p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                  <p className="font-semibold text-slate-900">Status kontrol</p>
                  <p className="text-slate-500 mt-1">{appointmentDelta === null ? 'Jadwal kontrol belum tersedia.' : appointmentDelta < 0 ? `${Math.abs(appointmentDelta)} hari terlewat.` : `${appointmentDelta} hari menuju kontrol berikutnya.`}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3 flex items-center gap-1">
              <RefreshCw className="w-3.5 h-3.5 text-teal-500" /> Riwayat Tindak Lanjut & Sinkronisasi
            </h4>
            {patientSyncHistory.length ? (
              <div className="space-y-2 max-h-[260px] overflow-y-auto">
                {patientSyncHistory.map((entry) => (
                  <div key={entry.id} className={`rounded-xl border p-3 text-sm ${entry.status === 'FAILED' ? 'bg-red-50 border-red-100' : 'bg-slate-50 border-slate-100'}`}>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{entry.timestamp}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">{entry.from}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">{entry.type}</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{entry.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm text-slate-500">
                Belum ada riwayat follow-up atau sinkronisasi yang tercatat untuk pasien ini.
              </div>
            )}
          </div>

          <div>
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Pill className="w-4 h-4 text-purple-500" /> Regimen Obat
            </h3>
            <div className="space-y-2">
              {patient.medications.map((m, i) => (
                <div key={i} className="bg-purple-50 rounded-xl p-3 border border-purple-100">
                  <div className="flex items-start gap-3">
                    <div className="bg-purple-200 text-purple-800 w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm">{i + 1}</div>
                    <div className="flex-1 min-w-0">
                      {editingMedicationId === m.id ? (
                        <div className="space-y-3">
                          <div className="grid sm:grid-cols-2 gap-3">
                            <input type="text" value={medicationDraft.name} onChange={(event) => setMedicationDraft((prev) => ({ ...prev, name: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500" placeholder="Nama obat" />
                            <input type="text" value={medicationDraft.dose} onChange={(event) => setMedicationDraft((prev) => ({ ...prev, dose: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500" placeholder="Dosis" />
                            <input type="text" value={medicationDraft.freq} onChange={(event) => setMedicationDraft((prev) => ({ ...prev, freq: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500" placeholder="Frekuensi" />
                            <input type="text" value={medicationDraft.time} onChange={(event) => setMedicationDraft((prev) => ({ ...prev, time: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500" placeholder="Waktu" />
                            <input type="text" value={medicationDraft.duration} onChange={(event) => setMedicationDraft((prev) => ({ ...prev, duration: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500" placeholder="Durasi" />
                            <select value={medicationDraft.route} onChange={(event) => setMedicationDraft((prev) => ({ ...prev, route: event.target.value }))} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500">
                              {MEDICATION_ROUTE_OPTIONS.map((route) => <option key={route} value={route}>{route}</option>)}
                            </select>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={handleSaveMedication} disabled={medicationActionState.saving} className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 hover:bg-teal-100 disabled:opacity-60">Simpan perubahan</button>
                            <button type="button" onClick={handleCancelEditMedication} disabled={medicationActionState.saving} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Batal</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="font-bold text-slate-800 text-sm">{normalizeMedicationRoute(m).name} {normalizeMedicationRoute(m).dose}</p>
                          <p className="text-xs text-slate-500">{formatMedicationSchedule(normalizeMedicationRoute(m))}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <p className="text-[13px] font-semibold text-purple-700">Sumber: {labelSumberObat(m.sourceLabel)}</p>
                            {String(m.sourceLabel || '').trim().toLowerCase() !== 'rs discharge' && <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-700">Kelola di Puskesmas</span>}
                          </div>
                        </>
                      )}
                    </div>
                    {editingMedicationId !== m.id && isPuskesmasMedication(m) && (
                      <div className="flex flex-col gap-2">
                        <button type="button" onClick={() => handleStartEditMedication(m)} className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-[13px] font-bold text-teal-700 hover:bg-teal-50">Edit</button>
                        <button type="button" onClick={() => handleStopMedication(m)} disabled={medicationActionState.saving} className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-[13px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60">Stop</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {medicationActionState.message && <p className={`mt-3 text-xs ${medicationActionState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-teal-700'}`}>{medicationActionState.message}</p>}
          </div>

          <div>
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-amber-500" /> Obat Puskesmas Yang Dihentikan
            </h3>
            {patient.stoppedMedications?.length ? (
              <div className="space-y-2">
                {patient.stoppedMedications.filter(isPuskesmasMedication).map((medication) => (
                  <div key={medication.id} className="rounded-xl border border-amber-100 bg-amber-50 p-3">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{medication.name} {medication.dose}</p>
                        <p className="mt-1 text-xs text-slate-600">{formatMedicationSchedule(normalizeMedicationRoute(medication))}</p>
                        <p className="mt-1 text-[13px] text-amber-700">Dihentikan: {formatVitalDate(medication.stoppedAt || medication.updatedAt)}</p>
                        <p className="mt-1 text-[13px] text-slate-600">Alasan: {medication.stoppedReason || 'Tidak ada alasan tercatat'}</p>
                      </div>
                      <button type="button" onClick={() => handleReactivateMedication(medication)} disabled={medicationActionState.saving} className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-[13px] font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60">
                        Aktifkan kembali
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
                Belum ada obat Puskesmas yang dihentikan.
              </div>
            )}
          </div>

          {stopMedicationDialog.open && stopMedicationDialog.medication && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wider font-bold text-rose-600">Hentikan Obat Puskesmas</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{stopMedicationDialog.medication.name} {stopMedicationDialog.medication.dose}</p>
                <p className="mt-1 text-sm text-slate-600">Tuliskan alasan penghentian agar tercatat di riwayat terapi dan sinkronisasi pasien.</p>
              </div>
              <textarea
                value={stopMedicationDialog.reason}
                onChange={(event) => setStopMedicationDialog((current) => ({ ...current, reason: event.target.value }))}
                className="w-full min-h-[96px] rounded-2xl border border-rose-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-rose-400"
                placeholder="Contoh: Diganti regimen, efek samping, target terapi tercapai."
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleConfirmStopMedication} disabled={medicationActionState.saving} className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60">
                  {medicationActionState.saving ? 'Menyimpan...' : 'Konfirmasi Stop Obat'}
                </button>
                <button type="button" onClick={handleCloseStopMedicationDialog} disabled={medicationActionState.saving} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                  Batal
                </button>
              </div>
            </div>
          )}

          <div>
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-teal-500" /> Perubahan Terapi Puskesmas
            </h3>
            {patient.therapyChanges?.length ? (
              <div className="space-y-2">
                {patient.therapyChanges.map((entry) => (
                  <div key={entry.id} className="rounded-xl border border-teal-100 bg-teal-50 p-3">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-teal-700">
                      <span>{formatVitalDate(entry.createdAt)}</span>
                      <span className="rounded-full border border-teal-200 bg-white px-2 py-0.5">{labelSumberData(entry.sourceUnit) || 'Puskesmas'}</span>
                      <span className="rounded-full border border-teal-200 bg-white px-2 py-0.5 text-teal-800">{therapyChangeLabelMap[entry.changeType] || entry.changeType}</span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-slate-800">{entry.medicationName} {entry.dose}</p>
                    <p className="text-xs text-slate-600">{formatMedicationSchedule(entry)}</p>
                    {entry.educationNotes && <p className="mt-2 text-xs text-slate-600"><span className="font-semibold text-slate-700">Edukasi:</span> {entry.educationNotes}</p>}
                    {entry.clinicalNotes && <p className="mt-1 text-xs text-slate-600"><span className="font-semibold text-slate-700">Catatan:</span> {entry.clinicalNotes}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
                Belum ada perubahan terapi dari Puskesmas yang tercatat.
              </div>
            )}
          </div>

          <div>
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Bell className="w-4 h-4 text-orange-500" /> Riwayat Alert ({patientAlerts.length})
            </h3>
            {patientAlerts.length === 0 ? (
              <p className="text-sm text-slate-400 italic">Tidak ada riwayat alert.</p>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {patientAlerts.map(a => (
                  <div key={a.id} className={`flex items-start gap-3 p-3 rounded-xl border text-sm ${
                    a.status === 'RESOLVED' ? 'bg-slate-50 border-slate-100 opacity-60' :
                    a.level === 'MERAH' ? 'bg-red-50 border-red-100' : 'bg-yellow-50 border-yellow-100'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      a.status === 'RESOLVED' ? 'bg-slate-400' :
                      a.level === 'MERAH' ? 'bg-red-500' : 'bg-yellow-500'
                    }`}></div>
                    <div>
                      <p className="font-semibold text-slate-700 leading-snug">{a.message}</p>
                      <p className="text-xs text-slate-400 mt-1">{a.timestamp} | {a.source} | {a.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {patient.warningSigns?.length > 0 && (
            <div className="bg-red-50 rounded-xl p-4 border border-red-100">
              <h4 className="font-bold text-red-800 text-xs uppercase tracking-wider mb-2">Tanda Bahaya yang Diwaspadai</h4>
              <ul className="space-y-1">
                {patient.warningSigns.map((s, i) => (
                  <li key={i} className="text-sm text-red-700 flex items-center gap-2">
                    <AlertTriangle className="w-3 h-3 shrink-0" /> {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}