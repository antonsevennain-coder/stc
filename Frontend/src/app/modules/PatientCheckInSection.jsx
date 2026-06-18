import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  CheckCircle,
  HeartPulse,
  Pill,
  Thermometer,
  XCircle,
  Plus,
} from 'lucide-react';

export default function PatientCheckInSection({
  patient,
  selfCheck,
  symptoms,
  draftSyncStatus,
  draftUpdatedAtLabel,
  onSetSelfCheck,
  onToggleSymptom,
  onSubmit,
  symptomOptions,
}) {
  const submitRevealRef = useRef(null);
  const [showSubmitAction, setShowSubmitAction] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [hasChosenAdherence, setHasChosenAdherence] = useState(Boolean(draftUpdatedAtLabel));
  const [customSymptomText, setCustomSymptomText] = useState('');

  const handleAddCustomSymptom = () => {
    const value = customSymptomText.trim();
    if (value && !symptoms.includes(value)) {
      onToggleSymptom(value);
      setCustomSymptomText('');
    }
  };

  const customSymptoms = symptoms.filter(s => !symptomOptions.includes(s));
  const draftStatusMeta = draftSyncStatus === 'syncing'
    ? {
        icon: Cloud,
        label: 'Sedang sinkron',
        tone: 'bg-amber-50 text-amber-700 border-amber-200',
      }
    : draftSyncStatus === 'saved'
      ? {
          icon: CheckCircle2,
          label: 'Tersimpan',
          tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        }
      : draftSyncStatus === 'error'
        ? {
            icon: AlertTriangle,
            label: 'Gagal sinkron',
            tone: 'bg-rose-50 text-rose-700 border-rose-200',
          }
        : {
            icon: Cloud,
            label: 'Belum ada perubahan',
            tone: 'bg-slate-50 text-slate-600 border-slate-200',
          };
  const DraftIcon = draftStatusMeta.icon;
  const fieldProgressItems = useMemo(() => {
    const hasSystolic = Number(selfCheck.sys) > 0;
    const hasDiastolic = Number(selfCheck.dia) > 0;
    const hasGlucose = (selfCheck.gds === '' || Number(selfCheck.gds) > 0) && (selfCheck.gdp === '' || Number(selfCheck.gdp) > 0);
    const hasAdherenceReview = ['Ya', 'Tidak'].includes(selfCheck.adherence);
    const hasContextNotes = symptoms.length > 0 || Boolean(selfCheck.notes?.trim());

    return [
      { label: 'Profil pasien', done: Boolean(patient?.name), required: true },
      { label: 'Sistolik', done: hasSystolic, required: true },
      { label: 'Diastolik', done: hasDiastolic, required: true },
      { label: 'Review kepatuhan', done: hasAdherenceReview, required: true },
      { label: 'GDS/GDP', done: hasGlucose, required: false },
      { label: 'Kolesterol', done: selfCheck.cholesterol === '' || Number(selfCheck.cholesterol) > 0, required: false },
      { label: 'Gejala/catatan', done: hasContextNotes, required: false },
    ];
  }, [patient?.name, selfCheck.adherence, selfCheck.cholesterol, selfCheck.dia, selfCheck.gdp, selfCheck.gds, selfCheck.notes, selfCheck.sys, symptoms.length]);
  const requiredItems = fieldProgressItems.filter((item) => item.required);
  const completedRequiredCount = requiredItems.filter((item) => item.done).length;
  const completedFieldCount = fieldProgressItems.filter((item) => item.done).length;
  const totalFieldCount = fieldProgressItems.length;
  const progressPercentage = Math.round((completedFieldCount / totalFieldCount) * 100);
  const isSubmitEnabled = completedRequiredCount === requiredItems.length;
  const remainingRequiredLabels = requiredItems.filter((item) => !item.done).map((item) => item.label);
  const missingRequiredLabel = remainingRequiredLabels[0] || '';
  const hasSystolic = Number(selfCheck.sys) > 0;
  const hasDiastolic = Number(selfCheck.dia) > 0;
  const hasAdherenceReview = hasChosenAdherence && ['Ya', 'Tidak'].includes(selfCheck.adherence);
  const showSysError = attemptedSubmit && !hasSystolic;
  const showDiaError = attemptedSubmit && !hasDiastolic;
  const showAdherenceError = attemptedSubmit && !hasAdherenceReview;

  useEffect(() => {
    if (draftUpdatedAtLabel) {
      setHasChosenAdherence(true);
    }
  }, [draftUpdatedAtLabel]);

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
      <div className="p-4 space-y-3 pb-6">
        <section className="bg-white/95 rounded-2xl border border-indigo-100 p-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Check-in hari ini</p>
              <h3 className="text-xs font-bold text-slate-800 mt-0.5">Isi kondisi mandiri dari rumah</h3>
            </div>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-slate-900 p-3 text-white">
            <p className="text-[9px] uppercase tracking-[0.24em] text-slate-300 font-semibold">Profil aktif</p>
            <h4 className="text-sm font-bold mt-0.5">{patient.name}</h4>
            <p className="text-[10px] text-slate-300 mt-0.5">{patient.diagnosis || 'Monitoring mandiri pasien STC'}</p>
            <p className="text-[9px] text-slate-400 mt-1">{patient.gender || '-'} • {patient.age} tahun • NIK {patient.nik}</p>
            <div className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[9px] font-bold ${draftStatusMeta.tone}`}>
              <DraftIcon className="w-3 h-3" />
              <span>{draftStatusMeta.label}</span>
              {draftUpdatedAtLabel ? <span className="text-current/70">· {draftUpdatedAtLabel}</span> : null}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-indigo-100/80 bg-white/90 p-3 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-slate-400">Progress Form</p>
              <p className="mt-0.5 text-xs font-bold text-slate-800">{completedFieldCount}/{totalFieldCount} field penting sudah tervalidasi</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-bold text-indigo-700">{progressPercentage}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300" style={{ width: `${progressPercentage}%` }} />
          </div>
          <p className="mt-2 text-[10px] text-slate-500">
            Field wajib selesai: {completedRequiredCount}/{requiredItems.length}
            {isSubmitEnabled ? ' · siap kirim' : ` · kurang ${remainingRequiredLabels.join(', ')}`}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {fieldProgressItems.map((section) => (
              <span
                key={section.label}
                className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${section.done ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : section.required ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'}`}
              >
                {section.required ? `${section.label} *` : section.label}
              </span>
            ))}
          </div>
        </section>

        <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5"><HeartPulse className="w-3.5 h-3.5 text-indigo-600" /> Pengukuran mandiri</h3>
            <span className="text-[9px] uppercase tracking-[0.24em] text-slate-400 font-bold">Vital</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className={`rounded-xl border p-2.5 ${showSysError ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-100'}`}>
              <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">Sistolik</label>
              <input type="number" value={selfCheck.sys} onChange={(event) => onSetSelfCheck({ ...selfCheck, sys: event.target.value })} placeholder={String(patient.sys || 120)} className="w-full bg-transparent border-b-2 border-slate-300 focus:border-indigo-500 outline-none font-bold text-base text-slate-800" />
              {showSysError ? <p className="mt-1.5 text-[10px] font-medium text-rose-700">Sistolik wajib diisi.</p> : null}
            </div>
            <div className={`rounded-xl border p-2.5 ${showDiaError ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-100'}`}>
              <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">Diastolik</label>
              <input type="number" value={selfCheck.dia} onChange={(event) => onSetSelfCheck({ ...selfCheck, dia: event.target.value })} placeholder={String(patient.dia || 80)} className="w-full bg-transparent border-b-2 border-slate-300 focus:border-indigo-500 outline-none font-bold text-base text-slate-800" />
              {showDiaError ? <p className="mt-1.5 text-[10px] font-medium text-rose-700">Diastolik wajib diisi.</p> : null}
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">GDS</label>
              <div className="flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-blue-500" />
                <input type="number" value={selfCheck.gds} onChange={(event) => onSetSelfCheck({ ...selfCheck, gds: event.target.value })} placeholder={String(patient.gds || 140)} className="w-full bg-transparent border-b-2 border-slate-300 focus:border-indigo-500 outline-none font-bold text-base text-slate-800" />
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">GDP</label>
              <div className="flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-cyan-500" />
                <input type="number" value={selfCheck.gdp} onChange={(event) => onSetSelfCheck({ ...selfCheck, gdp: event.target.value })} placeholder={String(patient.gdp || '')} className="w-full bg-transparent border-b-2 border-slate-300 focus:border-indigo-500 outline-none font-bold text-base text-slate-800" />
              </div>
            </div>
            <div className="col-span-2 rounded-xl bg-slate-50 border border-slate-100 p-2.5">
              <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">Kolesterol</label>
              <div className="flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                <input type="number" value={selfCheck.cholesterol} onChange={(event) => onSetSelfCheck({ ...selfCheck, cholesterol: event.target.value })} placeholder={String(patient.cholesterol || '')} className="w-full bg-transparent border-b-2 border-slate-300 focus:border-indigo-500 outline-none font-bold text-base text-slate-800" />
              </div>
            </div>
          </div>
        </section>

        <section className={`bg-white/95 rounded-2xl border p-3 shadow-sm space-y-2.5 ${showAdherenceError ? 'border-rose-300 bg-rose-50/70' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5"><Pill className="w-3.5 h-3.5 text-indigo-600" /> Kepatuhan obat</h3>
            <span className="text-[9px] uppercase tracking-[0.24em] text-slate-400 font-bold">Adherence</span>
          </div>

          <div className="flex gap-2">
            <label className={`flex-1 flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all ${selfCheck.adherence === 'Ya' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-500 bg-slate-50'}`}>
              <input type="radio" name="patient-adherence" value="Ya" className="sr-only" checked={selfCheck.adherence === 'Ya'} onChange={(event) => { setHasChosenAdherence(true); onSetSelfCheck({ ...selfCheck, adherence: event.target.value }); }} />
              <CheckCircle className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-bold">Teratur</span>
            </label>
            <label className={`flex-1 flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all ${selfCheck.adherence === 'Tidak' ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-500 bg-slate-50'}`}>
              <input type="radio" name="patient-adherence" value="Tidak" className="sr-only" checked={selfCheck.adherence === 'Tidak'} onChange={(event) => { setHasChosenAdherence(true); onSetSelfCheck({ ...selfCheck, adherence: event.target.value }); }} />
              <XCircle className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-bold">Ada kendala</span>
            </label>
          </div>
          {showAdherenceError ? <p className="text-[10px] font-medium text-rose-700 mt-1">Pilih status kepatuhan obat terlebih dahulu.</p> : null}
        </section>

        <section className="bg-rose-50/95 rounded-2xl border border-rose-100 p-3 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-rose-800 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Keluhan hari ini</h3>
            <span className="text-[9px] uppercase tracking-[0.24em] text-rose-500 font-bold">Screening</span>
          </div>

          <div className="space-y-2">
            {symptomOptions.map((symptom) => (
              <label key={symptom} className={`flex items-start gap-2 rounded-xl border p-2.5 text-[11px] transition-colors ${symptoms.includes(symptom) ? 'bg-white border-rose-300 shadow-sm' : 'bg-white/80 border-rose-100'}`}>
                <input type="checkbox" className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500" checked={symptoms.includes(symptom)} onChange={() => onToggleSymptom(symptom)} />
                <span className="font-medium leading-tight text-slate-700">{symptom}</span>
              </label>
            ))}
            {customSymptoms.map((symptom) => (
              <label key={symptom} className={`flex items-start gap-2 rounded-xl border p-2.5 text-[11px] transition-colors bg-white border-rose-200 shadow-sm`}>
                <input type="checkbox" className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500" checked={symptoms.includes(symptom)} onChange={() => onToggleSymptom(symptom)} />
                <span className="font-medium leading-tight text-slate-700">{symptom}</span>
              </label>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <input 
              type="text" 
              placeholder="Tambah keluhan lainnya..." 
              className="flex-1 rounded-lg border border-rose-200 shadow-sm p-2 text-[11px] focus:border-rose-500 focus:ring-rose-500 bg-white"
              value={customSymptomText}
              onChange={(e) => setCustomSymptomText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomSymptom();
                }
              }}
            />
            <button 
              type="button" 
              onClick={handleAddCustomSymptom}
              disabled={!customSymptomText.trim()}
              className="shrink-0 px-3 py-2 bg-rose-100 text-rose-700 rounded-lg text-[11px] font-bold hover:bg-rose-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah
            </button>
          </div>
        </section>

        <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
          <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1.5">Catatan tambahan</label>
          <textarea value={selfCheck.notes} onChange={(event) => onSetSelfCheck({ ...selfCheck, notes: event.target.value })} placeholder="Ceritakan keluhan tambahan, stok obat, atau kendala hadir kontrol..." className="min-h-[90px] w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:ring-indigo-500" />
        </section>
      </div>

      <div ref={submitRevealRef} className="px-4 pb-4 pt-1">
        <div className={`overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-2.5 shadow-xl shadow-slate-900/10 backdrop-blur-md transition-all duration-300 ${showSubmitAction ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2 py-1.5 text-[10px] text-slate-500">
            <span className="font-semibold text-slate-700">Aksi kirim muncul saat Anda sudah mendekati akhir form</span>
            <span>{isSubmitEnabled ? 'Siap kirim' : `${requiredItems.length - completedRequiredCount} wajib lagi`}</span>
          </div>
          {!isSubmitEnabled && attemptedSubmit ? (
            <div className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10px] font-medium text-rose-700">
              Lengkapi field wajib terlebih dahulu. Fokus berikutnya: {missingRequiredLabel}.
            </div>
          ) : null}
          <button type={isSubmitEnabled ? 'submit' : 'button'} onClick={() => { if (!isSubmitEnabled) { setAttemptedSubmit(true); } }} disabled={false} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition-transform active:scale-[0.99] hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300 disabled:shadow-none">
            Kirim hasil pemeriksaan <ArrowRight className="w-4 h-4" />
          </button>
          <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-slate-500">
            <span className="flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-indigo-600" /> Data masuk ke sistem STC</span>
            <span>{isSubmitEnabled ? patient.name : 'Lengkapi field wajib dulu'}</span>
          </div>
        </div>
      </div>
    </form>
  );
}