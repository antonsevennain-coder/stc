import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  ClipboardCheck,
  HeartPulse,
  MapPin,
  Pill,
  ShieldAlert,
  Stethoscope,
  User,
  XCircle,
} from 'lucide-react';
import { formatPatientAddress } from '../helpers';
import { formatMedicationSchedule, getMedicationAdministrationCopy, normalizeMedicationRoute } from '../medicationRoutes';
import { ACCOMPANYING_SYMPTOMS } from '../clinicalSymptoms';

export default function KaderVisitSection({
  patients,
  selectedPatient,
  selectedPatientId,
  selectedPatientStatus,
  selectedPatientStatusMeta,
  vitals,
  symptoms,
  onSubmit,
  onSelectPatient,
  onSetVitals,
  onSetMedicationAdherenceStatus,
  onSetMedicationAdherenceReason,
  onToggleSymptom,
  onUpdateVisitStatus,
  dangerSymptoms,
  visitStatusEnum,
}) {
  const submitRevealRef = useRef(null);
  const [showSubmitAction, setShowSubmitAction] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const fieldProgressItems = useMemo(() => {
    const medicationEntries = Object.entries(vitals.medicationAdherence || {});
    const medicationCount = selectedPatient?.medications?.length || 0;
    const medicationReviewed = medicationCount === 0 || (
      medicationEntries.length >= medicationCount
      && medicationEntries.every(([, entry]) => entry?.status && (entry.status === 'Ya' || Boolean(entry.reason?.trim())))
    );
    const hasSystolic = Number(vitals.sys) > 0;
    const hasDiastolic = Number(vitals.dia) > 0;
    const hasGlucose = (vitals.gds === '' || Number(vitals.gds) > 0) && (vitals.gdp === '' || Number(vitals.gdp) > 0);
    const hasPulse = vitals.pulse === '' || Number(vitals.pulse) > 0;
    const hasWeight = vitals.weight === '' || Number(vitals.weight) > 0;
    const hasObservationContext = symptoms.length > 0 || Boolean(vitals.notes?.trim());

    return [
      { label: 'Pasien target', done: Boolean(selectedPatientId || selectedPatient?.id), required: true },
      { label: 'Sistolik', done: hasSystolic, required: true },
      { label: 'Diastolik', done: hasDiastolic, required: true },
      { label: 'Review obat', done: medicationReviewed, required: true },
      { label: 'GDS/GDP', done: hasGlucose, required: false },
      { label: 'Kolesterol', done: vitals.cholesterol === '' || Number(vitals.cholesterol) > 0, required: false },
      { label: 'Nadi', done: hasPulse, required: false },
      { label: 'Berat badan', done: hasWeight, required: false },
      { label: 'Observasi', done: hasObservationContext, required: false },
    ];
  }, [selectedPatient?.id, selectedPatient?.medications?.length, selectedPatientId, symptoms.length, vitals.cholesterol, vitals.dia, vitals.gdp, vitals.gds, vitals.medicationAdherence, vitals.notes, vitals.pulse, vitals.sys, vitals.weight]);
  const requiredItems = fieldProgressItems.filter((item) => item.required);
  const completedRequiredCount = requiredItems.filter((item) => item.done).length;
  const completedFieldCount = fieldProgressItems.filter((item) => item.done).length;
  const totalFieldCount = fieldProgressItems.length;
  const progressPercentage = Math.round((completedFieldCount / totalFieldCount) * 100);
  const isSubmitEnabled = completedRequiredCount === requiredItems.length;
  const remainingRequiredLabels = requiredItems.filter((item) => !item.done).map((item) => item.label);
  const missingRequiredLabel = remainingRequiredLabels[0] || '';
  const medicationEntries = Object.entries(vitals.medicationAdherence || {});
  const medicationCount = selectedPatient?.medications?.length || 0;
  const medicationReviewed = medicationCount === 0 || (
    medicationEntries.length >= medicationCount
    && medicationEntries.every(([, entry]) => entry?.status && (entry.status === 'Ya' || Boolean(entry.reason?.trim())))
  );
  const hasSelectedPatient = Boolean(selectedPatientId || selectedPatient?.id);
  const hasSystolic = Number(vitals.sys) > 0;
  const hasDiastolic = Number(vitals.dia) > 0;
  const showPatientError = attemptedSubmit && !hasSelectedPatient;
  const showSysError = attemptedSubmit && !hasSystolic;
  const showDiaError = attemptedSubmit && !hasDiastolic;
  const showMedicationError = attemptedSubmit && !medicationReviewed;

  useEffect(() => {
    const target = submitRevealRef.current;

    if (!target || typeof IntersectionObserver === 'undefined') {
      setShowSubmitAction(true);
      return undefined;
    }

    const scrollRoot = target.closest('[data-module-scroll-root="true"]');
    const observer = new IntersectionObserver(
      ([entry]) => setShowSubmitAction(entry.isIntersecting),
      {
        root: scrollRoot ?? null,
        rootMargin: '0px 0px 160px 0px',
        threshold: 0.01,
      },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const handleSubmit = (event) => {
    if (!isSubmitEnabled) {
      event.preventDefault();
      setAttemptedSubmit(true);
      return;
    }

    onSubmit(event);
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-full flex flex-col">
      <div className="p-4 space-y-4 pb-6">
        <section className={`bg-white/95 p-3 rounded-2xl shadow-sm border ${showPatientError ? 'border-rose-300 bg-rose-50/70' : 'border-emerald-100/70'}`}>
          <div className="flex items-center justify-between gap-3 mb-2">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Target kunjungan</p>
              <h3 className="text-sm font-bold text-slate-800 mt-0.5">Pilih pasien untuk dikunjungi</h3>
            </div>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
          </div>

          <select className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800 focus:ring-emerald-500 focus:border-emerald-500" value={selectedPatientId || String(selectedPatient?.id || '')} onChange={(event) => onSelectPatient(event.target.value)} required>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.name} ({patient.risk})
              </option>
            ))}
          </select>
          {showPatientError ? <p className="mt-1 text-xs font-medium text-rose-700">Pilih pasien target kunjungan terlebih dahulu.</p> : null}

          {selectedPatient ? (
            <div className="mt-3 space-y-2">
              <div className="rounded-2xl bg-slate-900 text-white p-3 shadow-lg shadow-slate-900/10">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-slate-300 font-semibold">Profil singkat</p>
                    <h4 className="text-base font-bold mt-0.5">{selectedPatient.name}</h4>
                    <p className="text-xs text-slate-300 mt-0.5">{selectedPatient.primaryDiagnosis || selectedPatient.diagnosis || 'Pasien transisi pasca perawatan rumah sakit'}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{selectedPatient.gender || '-'} • {selectedPatient.age} tahun • NIK {selectedPatient.nik}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full border text-xs font-bold ${selectedPatientStatusMeta.tone}`}>{selectedPatientStatusMeta.label}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                    <p className="text-slate-400">Kontrol berikutnya</p>
                    <p className="font-semibold text-slate-100 mt-0.5">{selectedPatient.appointmentDate || '-'} {selectedPatient.appointmentTime || ''}</p>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                    <p className="text-slate-400">Fasilitas lanjut</p>
                    <p className="font-semibold text-slate-100 mt-0.5">{selectedPatient.followUpFacility || '-'}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-100 p-2.5 text-xs text-amber-900">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-3.5 h-3.5 mt-0.5 text-amber-600" />
                  <div>
                    <p className="font-bold">Fokus kunjungan</p>
                    <p className="mt-0.5 leading-relaxed">Perhatikan tanda bahaya, kepatuhan obat, & kesiapan pasien untuk kontrol.</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-xs">
                <button type="button" onClick={() => { void onUpdateVisitStatus(selectedPatient.id, visitStatusEnum.PENDING); }} className={`rounded-lg px-2 py-1.5 font-semibold border ${selectedPatientStatus === visitStatusEnum.PENDING ? 'border-amber-300 bg-amber-100 text-amber-800' : 'border-slate-200 bg-white text-slate-600'}`}>Belum</button>
                <button type="button" onClick={() => { void onUpdateVisitStatus(selectedPatient.id, visitStatusEnum.DONE); }} className={`rounded-lg px-2 py-1.5 font-semibold border ${selectedPatientStatus === visitStatusEnum.DONE ? 'border-emerald-300 bg-emerald-100 text-emerald-800' : 'border-slate-200 bg-white text-slate-600'}`}>Selesai</button>
                <button type="button" onClick={() => { void onUpdateVisitStatus(selectedPatient.id, visitStatusEnum.ESCALATED); }} className={`rounded-lg px-2 py-1.5 font-semibold border ${selectedPatientStatus === visitStatusEnum.ESCALATED ? 'border-rose-300 bg-rose-100 text-rose-800' : 'border-slate-200 bg-white text-slate-600'}`}>Eskalasi</button>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-3 text-xs text-slate-600 space-y-2">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 text-emerald-600" />
                  <div>
                    <p className="font-bold text-slate-800">Alamat kunjungan</p>
                    <p className="mt-0.5 leading-relaxed">{formatPatientAddress(selectedPatient) || 'Alamat belum tersedia di backend.'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2">
                    <p className="text-slate-500">Pendamping</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{selectedPatient.caregiverName || '-'}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2">
                    <p className="text-slate-500">Telepon</p>
                    <p className="font-semibold text-slate-800 mt-0.5">{selectedPatient.caregiverPhone || '-'}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-emerald-100/80 bg-white/90 p-3 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Kelengkapan isian</p>
              <p className="mt-0.5 text-sm font-bold text-slate-800">{completedFieldCount}/{totalFieldCount} isian kunjungan terisi</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">{progressPercentage}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300" style={{ width: `${progressPercentage}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Field wajib: {completedRequiredCount}/{requiredItems.length}
            {isSubmitEnabled ? ' · siap sinkron' : ` · kurang ${remainingRequiredLabels.join(', ')}`}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {fieldProgressItems.map((section) => (
              <span
                key={section.label}
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${section.done ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : section.required ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'}`}
              >
                {section.required ? `${section.label} *` : section.label}
              </span>
            ))}
          </div>
        </section>

        <section className="bg-white/95 p-3 rounded-2xl shadow-sm border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5"><HeartPulse className="w-3.5 h-3.5 text-emerald-600" /> Hasil pengukuran di rumah</h3>
            <span className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Vital sign</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className={`p-2.5 rounded-xl border ${showSysError ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-100'}`}>
              <label className="block text-xs uppercase font-bold text-slate-500 mb-0.5">Sistolik</label>
              <div className="flex items-end gap-1">
                <input required type="number" placeholder="120" className="w-full p-1 bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none font-bold text-base text-slate-800" value={vitals.sys} onChange={(event) => onSetVitals({ ...vitals, sys: event.target.value })} />
                <span className="text-xs text-slate-400 font-medium mb-1 shrink-0">mmHg</span>
              </div>
              {showSysError ? <p className="mt-1 text-xs font-medium text-rose-700">Sistolik wajib diisi.</p> : null}
            </div>
            <div className={`p-2.5 rounded-xl border ${showDiaError ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-100'}`}>
              <label className="block text-xs uppercase font-bold text-slate-500 mb-0.5">Diastolik</label>
              <div className="flex items-end gap-1">
                <input required type="number" placeholder="80" className="w-full p-1 bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none font-bold text-base text-slate-800" value={vitals.dia} onChange={(event) => onSetVitals({ ...vitals, dia: event.target.value })} />
                <span className="text-xs text-slate-400 font-medium mb-1 shrink-0">mmHg</span>
              </div>
              {showDiaError ? <p className="mt-1 text-xs font-medium text-rose-700">Diastolik wajib diisi.</p> : null}
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <label className="block text-xs uppercase font-bold text-slate-500 mb-0.5">GDS</label>
              <div className="flex items-end gap-1">
                <input type="number" placeholder={selectedPatient?.gds ? String(selectedPatient.gds) : '-'} className="w-full p-1 bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none font-bold text-base text-slate-800" value={vitals.gds} onChange={(event) => onSetVitals({ ...vitals, gds: event.target.value })} />
                <span className="text-xs text-slate-400 font-medium mb-1 shrink-0">mg/dL</span>
              </div>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <label className="block text-xs uppercase font-bold text-slate-500 mb-0.5">GDP</label>
              <div className="flex items-end gap-1">
                <input type="number" placeholder={selectedPatient?.gdp ? String(selectedPatient.gdp) : '-'} className="w-full p-1 bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none font-bold text-base text-slate-800" value={vitals.gdp} onChange={(event) => onSetVitals({ ...vitals, gdp: event.target.value })} />
                <span className="text-xs text-slate-400 font-medium mb-1 shrink-0">mg/dL</span>
              </div>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <label className="block text-xs uppercase font-bold text-slate-500 mb-0.5">Kolesterol</label>
              <div className="flex items-end gap-1">
                <input type="number" placeholder={selectedPatient?.cholesterol ? String(selectedPatient.cholesterol) : '-'} className="w-full p-1 bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none font-bold text-base text-slate-800" value={vitals.cholesterol} onChange={(event) => onSetVitals({ ...vitals, cholesterol: event.target.value })} />
                <span className="text-xs text-slate-400 font-medium mb-1 shrink-0">mg/dL</span>
              </div>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <label className="block text-xs uppercase font-bold text-slate-500 mb-0.5">Nadi</label>
              <div className="flex items-end gap-1">
                <input type="number" placeholder="84" className="w-full p-1 bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none font-bold text-base text-slate-800" value={vitals.pulse} onChange={(event) => onSetVitals({ ...vitals, pulse: event.target.value })} />
                <span className="text-xs text-slate-400 font-medium mb-1 shrink-0">x/mnt</span>
              </div>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 col-span-2">
              <label className="block text-xs uppercase font-bold text-slate-500 mb-0.5">Berat badan</label>
              <div className="flex items-end gap-1">
                <input type="number" step="0.1" placeholder={selectedPatient?.weight ? String(selectedPatient.weight) : '-'} className="w-full p-1 bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none font-bold text-base text-slate-800" value={vitals.weight} onChange={(event) => onSetVitals({ ...vitals, weight: event.target.value })} />
                <span className="text-xs text-slate-400 font-medium mb-1 shrink-0">kg</span>
              </div>
            </div>
          </div>
        </section>

        <section className={`bg-white/95 p-3 rounded-2xl shadow-sm border space-y-2.5 ${showMedicationError ? 'border-rose-300 bg-rose-50/70' : 'border-slate-200/80'}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5"><Pill className="w-3.5 h-3.5 text-emerald-600" /> Kepatuhan pemberian obat</h3>
            <span className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Kepatuhan</span>
          </div>

          {selectedPatient?.medications?.length ? (
            <>
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2.5 text-xs text-emerald-900">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">Obat dari resep pulang</p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">{selectedPatient.medications.length} item</span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {selectedPatient.medications.map((medication, index) => {
                    const normalizedMedication = normalizeMedicationRoute(medication);
                    const administrationCopy = getMedicationAdministrationCopy(normalizedMedication.route);

                    return (
                    <div key={medication.id || `${medication.name}-${index}`} className="rounded-lg border border-emerald-100 bg-white/80 px-2.5 py-2">
                      <p className="font-semibold text-emerald-950">{normalizedMedication.name}</p>
                      <p className="mt-0.5 leading-relaxed text-emerald-900">
                        {normalizedMedication.dose || '-'} · {formatMedicationSchedule(normalizedMedication)}
                      </p>
                      <div className="mt-2 flex gap-1.5">
                        {['Ya', 'Tidak'].map((value) => {
                          const medicationKey = String(medication.id || `${medication.name}-${index}`);
                          const isActive = (vitals.medicationAdherence?.[medicationKey]?.status || 'Ya') === value;
                          return (
                            <button
                              key={`${medicationKey}-${value}`}
                              type="button"
                              onClick={() => onSetMedicationAdherenceStatus(medicationKey, value)}
                              className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors ${isActive ? value === 'Ya' ? 'border-emerald-300 bg-emerald-100 text-emerald-800' : 'border-rose-300 bg-rose-100 text-rose-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                            >
                              {value === 'Ya' ? administrationCopy.shortPositive : 'Belum'}
                            </button>
                          );
                        })}
                      </div>
                      {(vitals.medicationAdherence?.[String(medication.id || `${medication.name}-${index}`)]?.status || 'Ya') === 'Tidak' ? (
                        <div className="pt-2 animate-in fade-in">
                          <label className="block text-xs uppercase font-bold text-slate-500 mb-1">{administrationCopy.pendingReasonLabel}</label>
                          <input
                            type="text"
                            value={vitals.medicationAdherence?.[String(medication.id || `${medication.name}-${index}`)]?.reason || ''}
                            onChange={(event) => onSetMedicationAdherenceReason(String(medication.id || `${medication.name}-${index}`), event.target.value)}
                            className="w-full rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-800 outline-none focus:border-rose-400"
                            placeholder="Cth: obat habis / lupa / takut efek samping"
                          />
                        </div>
                      ) : null}
                    </div>
                    );
                  })}
                </div>
              </div>
              <div className={`rounded-xl border px-2.5 py-2.5 ${vitals.adherence === 'Tidak' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                <div className="flex items-center gap-1.5">
                  {vitals.adherence === 'Tidak' ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                  <p className="font-bold text-xs">Ringkasan: {vitals.adherence === 'Tidak' ? 'Ada regimen obat yang belum diberikan' : 'Semua regimen obat sudah dikonfirmasi sesuai rute'}</p>
                </div>
                {vitals.adherence === 'Tidak' ? <p className="mt-0.5 text-xs leading-relaxed">Pastikan setiap regimen yang belum diberikan memiliki alasan agar penilaian sistem dan tindak lanjut Puskesmas tetap akurat.</p> : null}
              </div>
              {showMedicationError ? <p className="text-xs font-medium text-rose-700">Tinjau semua obat dari resep pulang dan isi alasan bila ada yang belum diberikan.</p> : null}
            </>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-xs text-slate-500">
              Belum ada obat dari resep pulang yang tercatat untuk pasien ini.
            </div>
          )}
        </section>

        <section className="bg-rose-50/95 p-3 rounded-2xl shadow-sm border border-rose-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-rose-800 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Tanda bahaya saat kunjungan</h3>
            <span className="text-xs uppercase tracking-[0.12em] text-rose-500 font-bold">Penapisan</span>
          </div>
          <p className="text-xs text-rose-700 leading-relaxed">Tandai semua gejala yang dilaporkan pasien saat ini agar Puskesmas bisa memprioritaskan tindak lanjut.</p>

          {/* Gejala penyerta tidak memicu alert merah sendirian (isu I-8); ditampilkan terpisah
              agar kader tidak mengira centangnya sudah cukup untuk memanggil respons cepat. */}
          <div className="space-y-1.5">
            {dangerSymptoms.filter((symptom) => !ACCOMPANYING_SYMPTOMS.includes(symptom)).map((symptom) => (
              <label key={symptom} className={`flex items-start gap-2 text-sm p-2 rounded-xl border transition-colors ${symptoms.includes(symptom) ? 'bg-white border-rose-300 shadow-sm' : 'bg-white/80 border-rose-100'}`}>
                <input type="checkbox" className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 w-3.5 h-3.5 border-slate-300" checked={symptoms.includes(symptom)} onChange={() => onToggleSymptom(symptom)} />
                <span className="font-medium leading-tight text-slate-700">{symptom}</span>
              </label>
            ))}
          </div>

          {dangerSymptoms.some((symptom) => ACCOMPANYING_SYMPTOMS.includes(symptom)) && (
            <div className="pt-1 space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">Gejala penyerta — bermakna bila tensi rendah</p>
              {dangerSymptoms.filter((symptom) => ACCOMPANYING_SYMPTOMS.includes(symptom)).map((symptom) => (
                <label key={symptom} className={`flex items-start gap-2 text-sm p-2 rounded-xl border transition-colors ${symptoms.includes(symptom) ? 'bg-white border-amber-300 shadow-sm' : 'bg-white/80 border-slate-200'}`}>
                  <input type="checkbox" className="mt-0.5 rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5 border-slate-300" checked={symptoms.includes(symptom)} onChange={() => onToggleSymptom(symptom)} />
                  <span className="font-medium leading-tight text-slate-700">{symptom}</span>
                </label>
              ))}
              <p className="text-xs text-slate-500 leading-relaxed">Bila pasien tampak lemah berat atau tidak membaik, hubungi Puskesmas tanpa menunggu alert.</p>
            </div>
          )}
        </section>

        <section className="bg-white/95 p-3 rounded-2xl shadow-sm border border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5"><ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" /> Catatan kunjungan</h3>
            <span className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Observasi</span>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-100 p-2 text-xs text-slate-600 flex items-start gap-2">
            <Stethoscope className="w-3.5 h-3.5 mt-0.5 text-emerald-600" />
            <p className="leading-relaxed">Catat kondisi rumah, dukungan keluarga, stok obat, dan hambatan hadir kontrol untuk membantu tindak lanjut Puskesmas.</p>
          </div>

          <div>
            <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Catatan tambahan</label>
            <textarea placeholder="Tuliskan observasi lingkungan, keluhan tambahan, atau tindak lanjut yang perlu segera dilakukan..." className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-[13px] text-slate-700 focus:ring-emerald-500 focus:border-emerald-500 min-h-[72px]" value={vitals.notes} onChange={(event) => onSetVitals({ ...vitals, notes: event.target.value })}></textarea>
          </div>
        </section>
      </div>

      <div ref={submitRevealRef} className="px-4 pb-4 pt-1">
        <div className={`overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl shadow-slate-900/10 backdrop-blur-md transition-all duration-300 ${showSubmitAction ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Tombol kirim muncul saat finalisasi</span>
            <span>{isSubmitEnabled ? 'Siap sinkron' : `${requiredItems.length - completedRequiredCount} wajib lagi`}</span>
          </div>
          {!isSubmitEnabled && attemptedSubmit ? (
            <div className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
              Lengkapi dulu isian wajib. Berikutnya: {missingRequiredLabel}.
            </div>
          ) : null}
          <button type={isSubmitEnabled ? 'submit' : 'button'} onClick={() => { if (!isSubmitEnabled) { setAttemptedSubmit(true); } }} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-3 rounded-xl shadow-lg shadow-emerald-600/25 transition-transform active:scale-[0.99] flex justify-center gap-1.5 items-center text-base disabled:cursor-not-allowed disabled:bg-emerald-300 disabled:shadow-none">
            Sinkronkan kunjungan <ArrowRight className="w-4 h-4" />
          </button>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 px-1">
            <span className="flex items-center gap-1"><Activity className="w-3 h-3 text-emerald-600" /> Data dikirim ke sistem STC</span>
            <span>{isSubmitEnabled ? 'Siap kirim' : 'Lengkapi isian wajib dulu'}</span>
          </div>
        </div>
      </div>
    </form>
  );
}