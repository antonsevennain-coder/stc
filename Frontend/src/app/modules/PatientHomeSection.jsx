import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  ChevronRight,
  CheckCircle,
  Clock3,
  HeartPulse,
  Pill,
  Smartphone,
} from 'lucide-react';
import { formatMedicationSchedule, getMedicationAdministrationCopy, normalizeMedicationRoute } from '../medicationRoutes';

const expeditedStatusIconMap = {
  pending: Clock3,
  accepted: CheckCircle,
  rescheduled: Calendar,
  referred: AlertTriangle,
};

function getExpeditedStatusVisualMeta(statusMeta) {
  if (!statusMeta?.iconKey) {
    return {
      badgeClassName: '',
      iconClassName: '',
      cardAccentClassName: '',
    };
  }

  if (statusMeta.iconKey === 'pending') {
    return {
      badgeClassName: 'shadow-sm shadow-amber-200/80',
      iconClassName: 'animate-pulse',
      cardAccentClassName: 'ring-1 ring-amber-200/80',
    };
  }

  if (statusMeta.iconKey === 'referred') {
    return {
      badgeClassName: 'shadow-sm shadow-rose-200/80',
      iconClassName: 'animate-pulse',
      cardAccentClassName: 'ring-1 ring-rose-200/80',
    };
  }

  return {
    badgeClassName: '',
    iconClassName: '',
    cardAccentClassName: '',
  };
}

export default function PatientHomeSection({
  patient,
  medsTaken,
  medicationCompletion,
  appointmentMeta,
  latestVitalSummary,
  educationCards,
  onToggleMedication,
  onOpenCheckIn,
  onOpenHistory,
  onOpenExpeditedControl,
  expeditedControlStatusMeta,
}) {
  const ExpeditedStatusIcon = expeditedControlStatusMeta?.iconKey
    ? expeditedStatusIconMap[expeditedControlStatusMeta.iconKey] || Clock3
    : null;
  const expeditedStatusVisualMeta = getExpeditedStatusVisualMeta(expeditedControlStatusMeta);

  return (
    <div className="p-4 space-y-3 pb-28">
      <section className="bg-slate-900 text-white rounded-2xl p-3 shadow-lg shadow-slate-900/10">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-300 font-semibold">Ringkasan pribadi</p>
            <h3 className="text-sm font-bold mt-0.5">Dashboard pasien STC</h3>
            <p className="text-[10px] text-slate-300 mt-0.5 leading-relaxed">Pantau obat, cek kondisi mandiri, dan siapkan kontrol lanjutan dari satu layar.</p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center">
            <Smartphone className="w-4 h-4" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-3 text-[10px]">
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
            <p className="text-slate-400">Obat selesai</p>
            <p className="text-base font-black mt-0.5">{medicationCompletion.completed}/{medicationCompletion.total}</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
            <p className="text-slate-400">Kontrol</p>
            <p className="text-xs font-black mt-0.5">{appointmentMeta.label}</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
            <p className="text-slate-400">Risiko</p>
            <p className="text-xs font-black mt-0.5">{patient.risk || 'RENDAH'}</p>
          </div>
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Jadwal tindak lanjut</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Kontrol berikutnya</h3>
          </div>
          <Calendar className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="mt-3 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 p-3 text-white">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[9px] uppercase tracking-[0.24em] text-indigo-100 font-bold">Fasilitas follow-up</p>
              <p className="text-xs font-bold mt-0.5">{patient.followUpFacility || 'Belum ditentukan'}</p>
              <p className="text-[10px] text-indigo-100 mt-1">{patient.appointmentDate || 'Belum ada tanggal'} {patient.appointmentTime || ''}</p>
            </div>
            <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${appointmentMeta.tone}`}>
              {appointmentMeta.label}
            </span>
          </div>
          <p className="mt-2 text-xs font-semibold">{appointmentMeta.countdownLabel}</p>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button type="button" onClick={onOpenCheckIn} className="rounded-lg bg-white text-indigo-700 px-2 py-1.5 text-[10px] font-bold">Periksa</button>
            <button type="button" onClick={onOpenHistory} className="rounded-lg bg-white/10 border border-white/15 px-2 py-1.5 text-[10px] font-bold">Lihat riwayat</button>
          </div>
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Obat hari ini</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Konfirmasi pemberian obat rutin</h3>
          </div>
          <Pill className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="space-y-2">
          {patient.medications?.map((medication, index) => {
            const normalizedMedication = normalizeMedicationRoute(medication);
            const administrationCopy = getMedicationAdministrationCopy(normalizedMedication.route);
            const isTaken = Boolean(medsTaken[index]);

            return (
              <div key={`${medication.name}-${index}`} className={`rounded-xl border p-2.5 transition-colors ${isTaken ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`text-xs font-bold truncate ${isTaken ? 'text-indigo-800 line-through opacity-80' : 'text-slate-800'}`}>{normalizedMedication.name} {normalizedMedication.dose}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{formatMedicationSchedule(normalizedMedication)}</p>
                    <p className="text-[9px] font-semibold text-indigo-700 mt-0.5">{medication.sourceLabel || 'RS discharge'}</p>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${isTaken ? 'border-indigo-200 bg-white text-indigo-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                    {isTaken ? administrationCopy.shortPositive : 'Belum'}
                  </span>
                </div>

                <button type="button" onClick={() => onToggleMedication(index)} className={`mt-2 w-full rounded-lg px-2 py-2 text-[10px] font-bold transition-colors ${isTaken ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                  {isTaken ? administrationCopy.revertAction : administrationCopy.confirmAction}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold truncate">Snapshot vital terbaru</p>
          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[9px] font-bold text-slate-600 truncate max-w-[50%]">
            {latestVitalSummary?.sourceUnit || 'Sumber belum tercatat'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {latestVitalSummary.items.map((item) => (
          <div key={item.id} className={`rounded-xl border p-2.5 shadow-sm ${item.tone} overflow-hidden`}>
            <div className="flex items-start gap-1.5">
              <HeartPulse className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <p className="text-[9px] uppercase tracking-wider font-bold leading-tight break-words min-w-0">{item.label}</p>
            </div>
            <p className="mt-1.5 text-xs font-black break-words min-w-0">{item.value}</p>
          </div>
        ))}
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Edukasi personal</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Sesuai diagnosis dan sinyal CDSS</h3>
          </div>
          <BookOpen className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="mt-3 space-y-2">
          {educationCards.map((card) => (
            <div key={card.id} className={`rounded-xl border p-2.5 ${card.tone}`}>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em]">{card.badge}</span>
              <p className="mt-2 text-xs font-bold">{card.title}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed opacity-90">{card.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Aksi cepat</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Lanjutkan aktivitas harian</h3>
          </div>
          <Clock3 className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <button type="button" onClick={onOpenCheckIn} className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-left text-indigo-800">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em]">Check-in mandiri</p>
            <p className="mt-1 text-xs font-semibold">Kirim tensi, gula darah, & keluhan</p>
          </button>
          <button type="button" onClick={onOpenHistory} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-slate-800">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em]">Riwayat STC</p>
            <p className="mt-1 text-xs font-semibold">Lihat progres vital & edukasi</p>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenExpeditedControl}
          className={`mt-3 flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left text-xs transition-all duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${expeditedControlStatusMeta ? `${expeditedControlStatusMeta.cardTone} ${expeditedStatusVisualMeta.cardAccentClassName} shadow-sm focus-visible:ring-current/30` : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 active:bg-indigo-100 focus-visible:ring-indigo-300'}`}
        >
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-bold">Bila kondisi memburuk</p>
              {expeditedControlStatusMeta ? (
                <span className={`inline-flex items-center gap-1 rounded-full border border-current/15 bg-white/80 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-[0.14em] ${expeditedStatusVisualMeta.badgeClassName}`}>
                  {ExpeditedStatusIcon ? <ExpeditedStatusIcon className={`h-3 w-3 ${expeditedStatusVisualMeta.iconClassName}`} /> : null}
                  {expeditedControlStatusMeta.shortLabel}
                </span>
              ) : null}
            </div>
            <p className={`mt-0.5 text-[10px] ${expeditedControlStatusMeta ? 'text-current/80' : 'text-slate-500'}`}>
              {expeditedControlStatusMeta
                ? 'Permintaan percepatan tercatat. Tekan untuk detail.'
                : 'Buka permintaan kontrol dipercepat.'}
            </p>
          </div>
          <ChevronRight className={`w-3.5 h-3.5 ${expeditedControlStatusMeta ? 'text-current/70' : 'text-slate-400'}`} />
        </button>
      </section>
    </div>
  );
}