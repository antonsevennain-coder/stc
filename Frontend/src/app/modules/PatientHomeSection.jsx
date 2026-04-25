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
    <div className="p-5 space-y-5 pb-28">
      <section className="bg-slate-900 text-white rounded-[1.75rem] p-4 shadow-lg shadow-slate-900/10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-300 font-semibold">Ringkasan pribadi</p>
            <h3 className="text-base font-bold mt-1">Dashboard pasien STC</h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">Pantau obat, cek kondisi mandiri, dan siapkan kontrol lanjutan dari satu layar.</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
            <Smartphone className="w-5 h-5" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-4 text-xs">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
            <p className="text-slate-400">Obat selesai</p>
            <p className="text-lg font-black mt-1">{medicationCompletion.completed}/{medicationCompletion.total}</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
            <p className="text-slate-400">Kontrol</p>
            <p className="text-sm font-black mt-1">{appointmentMeta.label}</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
            <p className="text-slate-400">Risiko</p>
            <p className="text-sm font-black mt-1">{patient.risk || 'RENDAH'}</p>
          </div>
        </div>
      </section>

      <section className="bg-white/95 rounded-[1.75rem] border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Jadwal tindak lanjut</p>
            <h3 className="text-sm font-bold text-slate-800 mt-1">Kontrol berikutnya</h3>
          </div>
          <Calendar className="w-5 h-5 text-indigo-600" />
        </div>

        <div className="mt-4 rounded-[1.5rem] bg-gradient-to-br from-indigo-600 to-indigo-700 p-4 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-indigo-100 font-bold">Fasilitas follow-up</p>
              <p className="text-sm font-bold mt-1">{patient.followUpFacility || 'Belum ditentukan'}</p>
              <p className="text-xs text-indigo-100 mt-2">{patient.appointmentDate || 'Belum ada tanggal'} {patient.appointmentTime || ''}</p>
            </div>
            <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${appointmentMeta.tone}`}>
              {appointmentMeta.label}
            </span>
          </div>
          <p className="mt-3 text-sm font-semibold">{appointmentMeta.countdownLabel}</p>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <button type="button" onClick={onOpenCheckIn} className="rounded-xl bg-white text-indigo-700 px-3 py-2 text-xs font-bold">Periksa</button>
            <button type="button" onClick={onOpenHistory} className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-bold">Lihat riwayat</button>
          </div>
        </div>
      </section>

      <section className="bg-white/95 rounded-[1.75rem] border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Obat hari ini</p>
            <h3 className="text-sm font-bold text-slate-800 mt-1">Konfirmasi pemberian obat rutin</h3>
          </div>
          <Pill className="w-5 h-5 text-indigo-600" />
        </div>

        <div className="space-y-3">
          {patient.medications?.map((medication, index) => {
            const normalizedMedication = normalizeMedicationRoute(medication);
            const administrationCopy = getMedicationAdministrationCopy(normalizedMedication.route);
            const isTaken = Boolean(medsTaken[index]);

            return (
              <div key={`${medication.name}-${index}`} className={`rounded-[1.25rem] border p-3.5 transition-colors ${isTaken ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`font-bold truncate ${isTaken ? 'text-indigo-800 line-through opacity-80' : 'text-slate-800'}`}>{normalizedMedication.name} {normalizedMedication.dose}</p>
                    <p className="text-xs text-slate-500 mt-1">{formatMedicationSchedule(normalizedMedication)}</p>
                    <p className="text-[11px] font-semibold text-indigo-700 mt-1">{medication.sourceLabel || 'RS discharge'}</p>
                  </div>
                  <span className={`rounded-full border px-2 py-1 text-[10px] font-bold ${isTaken ? 'border-indigo-200 bg-white text-indigo-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                    {isTaken ? administrationCopy.shortPositive : 'Belum'}
                  </span>
                </div>

                <button type="button" onClick={() => onToggleMedication(index)} className={`mt-3 w-full rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${isTaken ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                  {isTaken ? administrationCopy.revertAction : administrationCopy.confirmAction}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Snapshot vital terbaru</p>
          <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600">
            {latestVitalSummary?.sourceUnit || 'Sumber belum tercatat'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {latestVitalSummary.items.map((item) => (
          <div key={item.id} className={`rounded-[1.5rem] border p-4 shadow-sm ${item.tone}`}>
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4" />
              <p className="text-[10px] uppercase tracking-[0.16em] font-bold">{item.label}</p>
            </div>
            <p className="mt-3 text-sm font-black">{item.value}</p>
          </div>
        ))}
        </div>
      </section>

      <section className="bg-white/95 rounded-[1.75rem] border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Edukasi personal</p>
            <h3 className="text-sm font-bold text-slate-800 mt-1">Sesuai diagnosis dan sinyal CDSS</h3>
          </div>
          <BookOpen className="w-5 h-5 text-indigo-600" />
        </div>

        <div className="mt-4 space-y-3">
          {educationCards.map((card) => (
            <div key={card.id} className={`rounded-[1.25rem] border p-3.5 ${card.tone}`}>
              <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em]">{card.badge}</span>
              <p className="mt-3 text-sm font-bold">{card.title}</p>
              <p className="mt-1 text-xs leading-relaxed opacity-90">{card.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white/95 rounded-[1.75rem] border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Aksi cepat</p>
            <h3 className="text-sm font-bold text-slate-800 mt-1">Lanjutkan aktivitas harian</h3>
          </div>
          <Clock3 className="w-5 h-5 text-indigo-600" />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <button type="button" onClick={onOpenCheckIn} className="rounded-[1.25rem] border border-indigo-200 bg-indigo-50 p-4 text-left text-indigo-800">
            <p className="text-xs font-bold uppercase tracking-[0.16em]">Check-in mandiri</p>
            <p className="mt-2 text-sm font-semibold">Kirim tensi, gula darah, dan keluhan</p>
          </button>
          <button type="button" onClick={onOpenHistory} className="rounded-[1.25rem] border border-slate-200 bg-slate-50 p-4 text-left text-slate-800">
            <p className="text-xs font-bold uppercase tracking-[0.16em]">Riwayat STC</p>
            <p className="mt-2 text-sm font-semibold">Lihat progres vital dan edukasi</p>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenExpeditedControl}
          className={`mt-4 flex w-full items-center justify-between gap-3 rounded-[1.25rem] border p-3 text-left text-sm transition-all duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${expeditedControlStatusMeta ? `${expeditedControlStatusMeta.cardTone} ${expeditedStatusVisualMeta.cardAccentClassName} shadow-sm focus-visible:ring-current/30` : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 active:bg-indigo-100 focus-visible:ring-indigo-300'}`}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-bold">Bila kondisi memburuk</p>
              {expeditedControlStatusMeta ? (
                <span className={`inline-flex items-center gap-1 rounded-full border border-current/15 bg-white/80 px-2 py-1 text-[10px] font-black uppercase tracking-[0.14em] ${expeditedStatusVisualMeta.badgeClassName}`}>
                  {ExpeditedStatusIcon ? <ExpeditedStatusIcon className={`h-3.5 w-3.5 ${expeditedStatusVisualMeta.iconClassName}`} /> : null}
                  {expeditedControlStatusMeta.shortLabel}
                </span>
              ) : null}
            </div>
            <p className={`mt-1 text-xs ${expeditedControlStatusMeta ? 'text-current/80' : 'text-slate-500'}`}>
              {expeditedControlStatusMeta
                ? 'Permintaan percepatan sudah tercatat. Tekan lagi untuk melihat atau perbarui detail permintaan.'
                : 'Buka permintaan kontrol dipercepat agar Puskesmas meninjau lebih cepat.'}
            </p>
          </div>
          <ChevronRight className={`w-4 h-4 ${expeditedControlStatusMeta ? 'text-current/70' : 'text-slate-400'}`} />
        </button>
      </section>
    </div>
  );
}