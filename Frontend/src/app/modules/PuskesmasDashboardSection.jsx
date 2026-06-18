import React, { useState } from 'react';
import { Activity, CalendarClock, CheckCircle, Siren } from 'lucide-react';

export default function PuskesmasDashboardSection({
  merahAlerts,
  kuningAlerts,
  patients,
  tinggiPatients,
  resolvedAlerts,
  syncLog,
  expeditedControlQueue,
  setPuskesmasSubmenu,
  careCoordinationQueue,
  setSelectedPatient,
  nextAppointments,
  getAppointmentDelta,
  patientsNeedingAttention,
  focusOutreachForm,
  onRespondExpeditedControl,
  latestSyncEntries,
}) {
  const [responseDrafts, setResponseDrafts] = useState({});
  const [savingPatientId, setSavingPatientId] = useState(null);

  const getSlaMeta = (patient) => {
    const dueAt = patient.expeditedControlRequest?.slaDueAt;
    if (!dueAt) {
      return { label: 'Batas respons belum dihitung', tone: 'bg-slate-100 text-slate-700' };
    }

    const diffHours = Math.round((new Date(dueAt).getTime() - Date.now()) / (1000 * 60 * 60));
    if (diffHours < 0) {
      return { label: `Batas respons terlewat ${Math.abs(diffHours)} jam`, tone: 'bg-rose-100 text-rose-700' };
    }

    if (diffHours <= 4) {
      return { label: `Batas respons ${diffHours} jam lagi`, tone: 'bg-amber-100 text-amber-700' };
    }

    return { label: `Batas respons ${diffHours} jam lagi`, tone: 'bg-emerald-100 text-emerald-700' };
  };

  const getDraft = (patientId) => responseDrafts[patientId] || {
    responseNote: '',
    appointmentDate: '',
    appointmentTime: '08:00',
    referralTarget: 'IGD/RS',
  };

  const updateDraft = (patientId, patch) => {
    setResponseDrafts((current) => ({
      ...current,
      [patientId]: {
        ...getDraft(patientId),
        ...patch,
      },
    }));
  };

  const handleAction = async (patient, action) => {
    if (!onRespondExpeditedControl) {
      return;
    }

    const draft = getDraft(patient.id);
    setSavingPatientId(patient.id);

    try {
      await onRespondExpeditedControl(patient.id, {
        action,
        responseNote: draft.responseNote,
        appointmentDate: draft.appointmentDate,
        appointmentTime: draft.appointmentTime,
        referralTarget: draft.referralTarget,
      });
      setResponseDrafts((current) => {
        const next = { ...current };
        delete next[patient.id];
        return next;
      });
    } finally {
      setSavingPatientId(null);
    }
  };

  return (
    <div className="space-y-4 bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100">
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <div className="bg-white border-l-4 border-red-500 p-3 rounded-lg shadow-sm">
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Alert Merah</p>
            <p className="text-xl font-bold text-red-600 mt-0.5">{merahAlerts.length}</p>
            <p className="text-[9px] text-red-400 font-medium">Darurat</p>
          </div>
          <div className="bg-white border-l-4 border-yellow-500 p-3 rounded-lg shadow-sm">
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Alert Kuning</p>
            <p className="text-xl font-bold text-yellow-600 mt-0.5">{kuningAlerts.length}</p>
            <p className="text-[9px] text-yellow-500 font-medium">Waspada</p>
          </div>
          <div className="bg-white border-l-4 border-teal-500 p-3 rounded-lg shadow-sm">
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Total Pasien</p>
            <p className="text-xl font-bold text-teal-600 mt-0.5">{patients.length}</p>
            <p className="text-[9px] text-teal-400 font-medium">Sedang dipantau</p>
          </div>
          <div className="bg-white border-l-4 border-rose-500 p-3 rounded-lg shadow-sm">
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Risiko Tinggi</p>
            <p className="text-xl font-bold text-rose-600 mt-0.5">{tinggiPatients.length}</p>
            <p className="text-[9px] text-rose-400 font-medium">Perlu prioritas</p>
          </div>
          <div className="bg-white border-l-4 border-green-500 p-3 rounded-lg shadow-sm">
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Alert Selesai</p>
            <p className="text-xl font-bold text-green-600 mt-0.5">{resolvedAlerts.length}</p>
            <p className="text-[9px] text-green-400 font-medium">Ditangani</p>
          </div>
          <div className="bg-white border-l-4 border-amber-500 p-3 rounded-lg shadow-sm">
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Kontrol Cepat</p>
            <p className="text-xl font-bold text-amber-600 mt-0.5">{expeditedControlQueue.length}</p>
            <p className="text-[9px] text-amber-500 font-medium">Butuh respons</p>
          </div>
          <div className="bg-gradient-to-br from-teal-600 to-teal-800 p-3 rounded-lg shadow-sm text-white flex flex-col justify-center relative overflow-hidden">
            <Activity className="w-12 h-12 absolute -right-2 -bottom-2 opacity-10" />
            <p className="text-[9px] font-bold text-teal-100 uppercase">Mesin CDSS</p>
            <p className="text-xs font-bold flex items-center gap-1 mt-0.5"><CheckCircle className="w-3.5 h-3.5 text-green-400" /> Aktif</p>
            <p className="text-[9px] text-teal-200 mt-0.5">{syncLog.length} log sinkronisasi</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Antrean Prioritas</p>
              <h3 className="text-sm font-black text-slate-900 mt-0.5">Butuh kontrol cepat</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Permintaan dari pasien, keluarga, atau kader yang harus direspons dalam batas waktu respons.</p>
            </div>
            <button type="button" onClick={() => setPuskesmasSubmenu('patients')} className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 text-[11px] font-bold transition-colors">
              Buka daftar pasien
            </button>
          </div>
          <div className="p-4 space-y-3">
            {expeditedControlQueue.length > 0 ? expeditedControlQueue.map((patient) => {
              const slaMeta = getSlaMeta(patient);
              const draft = getDraft(patient.id);

              return (
                <div key={patient.id} className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                  <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setSelectedPatient(patient)} className="text-left text-sm font-black text-slate-900 hover:text-teal-700 transition-colors">
                          {patient.name}
                        </button>
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${slaMeta.tone}`}>{slaMeta.label}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold text-slate-600 ring-1 ring-slate-200">{patient.expeditedControlRequest?.requestedByRole || 'pemohon'}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{patient.diagnosis} • Kontrol saat ini {patient.appointmentDate || '-'} {patient.appointmentTime || ''}</p>
                      <p className="mt-1 text-[11px] font-semibold text-slate-900">Alasan: <span className="font-medium text-slate-700">{patient.expeditedControlRequest?.reason || '-'}</span></p>
                      <p className="mt-0.5 text-[10px] text-slate-500">Pengaju: {patient.expeditedControlRequest?.requestedByName || '-'} • Preferensi: {patient.expeditedControlRequest?.preferredDate || 'secepatnya'}</p>
                    </div>
                    <div className="w-full xl:w-[320px] space-y-2">
                      <textarea
                        value={draft.responseNote}
                        onChange={(event) => updateDraft(patient.id, { responseNote: event.target.value })}
                        className="w-full min-h-[60px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500"
                        placeholder="Catatan respons Puskesmas"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={draft.appointmentDate}
                          onChange={(event) => updateDraft(patient.id, { appointmentDate: event.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500"
                        />
                        <input
                          type="time"
                          value={draft.appointmentTime}
                          onChange={(event) => updateDraft(patient.id, { appointmentTime: event.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500"
                        />
                      </div>
                      <input
                        type="text"
                        value={draft.referralTarget}
                        onChange={(event) => updateDraft(patient.id, { referralTarget: event.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500"
                        placeholder="Target rujukan RS"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => handleAction(patient, 'ACCEPT')} disabled={savingPatientId === patient.id} className="rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60">
                          Terima
                        </button>
                        <button type="button" onClick={() => handleAction(patient, 'RESCHEDULE')} disabled={savingPatientId === patient.id || !draft.appointmentDate || !draft.appointmentTime} className="rounded-lg bg-sky-600 px-3 py-2 text-[11px] font-bold text-white transition-colors hover:bg-sky-700 disabled:opacity-60">
                          Jadwalkan ulang
                        </button>
                        <button type="button" onClick={() => handleAction(patient, 'REFER')} disabled={savingPatientId === patient.id} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-[11px] font-bold text-white transition-colors hover:bg-rose-700 disabled:opacity-60">
                          <Siren className="w-3.5 h-3.5" /> Rujuk RS
                        </button>
                        <button type="button" onClick={() => focusOutreachForm(patient.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-50">
                          <CalendarClock className="w-3.5 h-3.5" /> Buka tindak lanjut
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-[11px] text-slate-500">Belum ada permintaan kontrol dipercepat aktif.</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Dasbor Operasional</p>
              <h3 className="text-sm font-black text-slate-900 mt-0.5">Ringkasan pemantauan harian Puskesmas</h3>
            </div>
            <button type="button" onClick={() => setPuskesmasSubmenu('patients')} className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-2 text-[11px] font-bold transition-colors">
              Buka pasien & tindak lanjut
            </button>
          </div>
          <div className="p-4 grid xl:grid-cols-[minmax(0,1fr)_320px] gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2">Pasien prioritas hari ini</p>
              <div className="space-y-2">
                {careCoordinationQueue.slice(0, 4).map((entry) => (
                  <button key={entry.patient.id} type="button" onClick={() => setSelectedPatient(entry.patient)} className="w-full text-left rounded-lg bg-white border border-slate-200 p-2.5 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-xs text-slate-900">{entry.patient.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{entry.patient.diagnosis}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[9px] font-bold">Prioritas {entry.priorityScore}</span>
                    </div>
                    <p className="text-[10px] text-slate-600 mt-1.5 leading-tight">{entry.reasons[0]}</p>
                  </button>
                ))}
                {careCoordinationQueue.length === 0 && <div className="rounded-lg bg-white border border-slate-200 p-3 text-[11px] text-slate-500">Belum ada pasien prioritas untuk filter yang aktif.</div>}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2">Jadwal kontrol terdekat</p>
              <div className="space-y-2">
                {nextAppointments.map((patient) => (
                  <div key={patient.id} className="rounded-lg bg-white border border-slate-200 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-xs text-slate-900">{patient.name}</p>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[9px] font-bold">{patient.appointmentDate}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 leading-tight">{patient.followUpFacility || 'Fasilitas follow-up belum diisi'}</p>
                    <p className="text-[10px] text-slate-600 mt-1.5">{getAppointmentDelta(patient) < 0 ? `${Math.abs(getAppointmentDelta(patient))} hari terlewat` : `${getAppointmentDelta(patient)} hari lagi`}</p>
                  </div>
                ))}
                {nextAppointments.length === 0 && <div className="rounded-lg bg-white border border-slate-200 p-3 text-[11px] text-slate-500">Belum ada jadwal kontrol tersimpan.</div>}
              </div>
            </div>
          </div>
        </div>

        <div className="grid xl:grid-cols-[minmax(0,1fr)_320px] gap-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <h3 className="font-black text-sm text-slate-900">Tindak Lanjut Cepat</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Pasien yang perlu segera dihubungi oleh tim Puskesmas.</p>
            </div>
            <div className="p-3 space-y-2">
              {patientsNeedingAttention.map((patient) => (
                <button key={patient.id} type="button" onClick={() => focusOutreachForm(patient.id)} className="w-full text-left rounded-lg border border-slate-200 p-2.5 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-xs text-slate-900">{patient.name}</p>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${patient.risk === 'TINGGI' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{patient.risk}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">TD {patient.sys}/{patient.dia} • GDS {patient.gds}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <h3 className="font-black text-sm text-slate-900">Sinkronisasi Terbaru</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Ringkasan status integrasi discharge dan evaluasi.</p>
            </div>
            <div className="p-3 space-y-2">
              {latestSyncEntries.map((entry) => (
                <div key={entry.id} className={`rounded-lg border p-2.5 text-[11px] ${entry.status === 'FAILED' ? 'bg-red-50 border-red-100' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{entry.patient}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${entry.status === 'FAILED' ? 'bg-red-100 text-red-700' : 'bg-white text-slate-600 border border-slate-200'}`}>{entry.status || 'DONE'}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1 leading-tight">{entry.timestamp} • {entry.from} → {entry.to}</p>
                  <p className="text-[10px] text-slate-600 mt-1 leading-tight">{entry.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}