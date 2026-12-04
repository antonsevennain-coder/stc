import React from 'react';
import { BookOpen, Calendar, HeartPulse, Pill } from 'lucide-react';
import { formatMedicationSchedule, getMedicationAdministrationCopy, normalizeMedicationRoute } from '../medicationRoutes';
import { labelSumberData, labelSumberObat } from '../labelTampilan';

// Permintaan kontrol dipercepat tidak lagi diulang di sini: banner permanen di
// ModulPasien sudah menampilkan aksi dan statusnya di semua layar.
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
}) {
  return (
    <div className="p-4 space-y-3 pb-28">
      <section className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Obat diminum</p>
          <p className="mt-0.5 text-xl font-bold text-slate-900">{medicationCompletion.completed}/{medicationCompletion.total}</p>
          <p className="text-xs text-slate-500">hari ini</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Tingkat risiko</p>
          <p className="mt-0.5 text-xl font-bold text-slate-900">{patient.risk || 'RENDAH'}</p>
          <p className="text-xs text-slate-500">dari penilaian terakhir</p>
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Jadwal tindak lanjut</p>
            <h3 className="text-sm font-bold text-slate-800 mt-0.5">Kontrol berikutnya</h3>
          </div>
          <Calendar className="w-4 h-4 text-brand-600" />
        </div>

        <div className="mt-3 rounded-xl bg-gradient-to-br from-brand-600 to-brand-700 p-3 text-white">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-brand-100 font-bold">Fasilitas kontrol lanjutan</p>
              <p className="text-sm font-bold mt-0.5">{patient.followUpFacility || 'Belum ditentukan'}</p>
              <p className="text-xs text-brand-100 mt-1">{patient.appointmentDate || 'Belum ada tanggal'} {patient.appointmentTime || ''}</p>
            </div>
            <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${appointmentMeta.tone}`}>
              {appointmentMeta.label}
            </span>
          </div>
          <p className="mt-2 text-sm font-semibold">{appointmentMeta.countdownLabel}</p>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button type="button" onClick={onOpenCheckIn} className="rounded-lg bg-white text-brand-700 px-2 py-1.5 text-xs font-bold">Periksa</button>
            <button type="button" onClick={onOpenHistory} className="rounded-lg bg-white/10 border border-white/15 px-2 py-1.5 text-xs font-bold">Lihat riwayat</button>
          </div>
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Obat hari ini</p>
            <h3 className="text-sm font-bold text-slate-800 mt-0.5">Konfirmasi pemberian obat rutin</h3>
          </div>
          <Pill className="w-4 h-4 text-brand-600" />
        </div>

        <div className="space-y-2">
          {patient.medications?.map((medication, index) => {
            const normalizedMedication = normalizeMedicationRoute(medication);
            const administrationCopy = getMedicationAdministrationCopy(normalizedMedication.route);
            const isTaken = Boolean(medsTaken[index]);

            return (
              <div key={`${medication.name}-${index}`} className={`rounded-xl border p-2.5 transition-colors ${isTaken ? 'border-brand-200 bg-brand-50' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`text-sm font-bold truncate ${isTaken ? 'text-brand-800 line-through opacity-80' : 'text-slate-800'}`}>{normalizedMedication.name} {normalizedMedication.dose}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{formatMedicationSchedule(normalizedMedication)}</p>
                    <p className="text-xs font-semibold text-brand-700 mt-0.5">{labelSumberObat(medication.sourceLabel)}</p>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${isTaken ? 'border-brand-200 bg-white text-brand-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                    {isTaken ? administrationCopy.shortPositive : 'Belum'}
                  </span>
                </div>

                <button type="button" onClick={() => onToggleMedication(index)} className={`mt-2 w-full rounded-lg px-2 py-2 text-xs font-bold transition-colors ${isTaken ? 'bg-brand-100 text-brand-700 hover:bg-brand-200' : 'bg-brand-600 text-white hover:bg-brand-700'}`}>
                  {isTaken ? administrationCopy.revertAction : administrationCopy.confirmAction}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Hasil pemeriksaan terakhir</p>
          <span className="max-w-full rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-bold text-slate-600">
            {labelSumberData(latestVitalSummary?.sourceUnit) || 'Sumber belum tercatat'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {latestVitalSummary.items.map((item) => (
          <div key={item.id} className={`rounded-xl border p-2.5 shadow-sm ${item.tone} overflow-hidden`}>
            <div className="flex items-start gap-1.5">
              <HeartPulse className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <p className="text-xs uppercase tracking-wider font-bold leading-tight break-words min-w-0">{item.label}</p>
            </div>
            <p className="mt-1.5 text-sm font-bold break-words min-w-0">{item.value}</p>
          </div>
        ))}
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Panduan untuk Anda</p>
            <h3 className="text-sm font-bold text-slate-800 mt-0.5">Sesuai kondisi dan peringatan terbaru</h3>
          </div>
          <BookOpen className="w-4 h-4 text-brand-600" />
        </div>

        <div className="mt-3 space-y-2">
          {educationCards.map((card) => (
            <div key={card.id} className={`rounded-xl border p-2.5 ${card.tone}`}>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-bold uppercase tracking-[0.1em]">{card.badge}</span>
              <p className="mt-2 text-sm font-bold">{card.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed opacity-90">{card.description}</p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}