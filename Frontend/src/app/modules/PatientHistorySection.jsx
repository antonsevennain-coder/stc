import React from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronRight,
  Clock3,
  HeartPulse,
  Pill,
  ShieldAlert,
} from 'lucide-react';
import { formatMedicationSchedule, normalizeMedicationRoute } from '../medicationRoutes';

export default function PatientHistorySection({
  patient,
  appointmentMeta,
  checkInTimeline,
  educationCards,
  medicationTimeline,
  onOpenCheckIn,
  formatVisitDate,
}) {
  const recentVitals = [...(patient.vitalHistory || [])].slice(-5).reverse();

  return (
    <div className="p-4 space-y-3 pb-28">
      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Riwayat klinis</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Progress pemantauan terakhir</h3>
          </div>
          <HeartPulse className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="mt-3 space-y-2">
          {recentVitals.length > 0 ? recentVitals.map((entry) => (
            <div key={`${entry.date}-${entry.sys}-${entry.gds}-${entry.gdp ?? 'na'}-${entry.cholesterol ?? 'na'}`} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-slate-800 text-xs">{formatVisitDate(entry.date)}</p>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[9px] font-bold text-slate-500">Riwayat</span>
              </div>
              <div className="mt-2 grid grid-cols-5 gap-1.5 text-[10px]">
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <p className="text-[9px] text-slate-500">Sistolik</p>
                  <p className="mt-0.5 font-bold text-slate-800">{entry.sys}</p>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <p className="text-[9px] text-slate-500">Diastolik</p>
                  <p className="mt-0.5 font-bold text-slate-800">{entry.dia}</p>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <p className="text-[9px] text-slate-500">GDS</p>
                  <p className="mt-0.5 font-bold text-slate-800">{entry.gds}</p>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <p className="text-[9px] text-slate-500">GDP</p>
                  <p className="mt-0.5 font-bold text-slate-800">{entry.gdp ?? '-'}</p>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <p className="text-[9px] text-slate-500">Kolesterol</p>
                  <p className="mt-0.5 font-bold text-slate-800">{entry.cholesterol ?? '-'}</p>
                </div>
              </div>
            </div>
          )) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-[10px] text-slate-500">
              Belum ada riwayat vital dari backend.
            </div>
          )}
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Timeline obat</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Riwayat pemberian obat per hari</h3>
          </div>
          <Clock3 className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="mt-3 space-y-2">
          {medicationTimeline.length > 0 ? medicationTimeline.map((group) => (
            <div key={group.dateKey} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-slate-800 text-xs">{formatVisitDate(group.dateKey)}</p>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[9px] font-bold text-slate-500">{group.items.length} catatan</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {group.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px]">
                    <div>
                      <p className="font-semibold text-slate-800">{item.medicationLabel}</p>
                      <p className="text-[9px] text-slate-500 mt-0.5">{new Date(item.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${item.taken ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {item.statusLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-[10px] text-slate-500">
              Timeline pemberian obat belum tersedia.
            </div>
          )}
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Timeline check-in</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Riwayat check-in mandiri per hari</h3>
          </div>
          <HeartPulse className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="mt-3 space-y-2">
          {checkInTimeline.length > 0 ? checkInTimeline.map((group) => (
            <div key={group.dateKey} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-slate-800 text-xs">{formatVisitDate(group.dateKey)}</p>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[9px] font-bold text-slate-500">{group.items.length} event</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {group.items.map((item) => (
                  <div key={item.id} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${item.tone}`}>
                        {(item.alertCount || 0) > 0 ? `${item.alertCount} alert` : 'Tersimpan'}
                      </span>
                      <span className="text-[9px] text-slate-500">{item.timeLabel}</span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-5 gap-1.5 text-[9px]">
                      <div className="rounded-md bg-slate-50 px-2 py-1.5">
                        <p className="text-slate-500">Tensi</p>
                        <p className="mt-0.5 font-bold text-slate-800">{item.sys}/{item.dia}</p>
                      </div>
                      <div className="rounded-md bg-slate-50 px-2 py-1.5">
                        <p className="text-slate-500">GDS</p>
                        <p className="mt-0.5 font-bold text-slate-800">{item.gds}</p>
                      </div>
                      <div className="rounded-md bg-slate-50 px-2 py-1.5">
                        <p className="text-slate-500">GDP</p>
                        <p className="mt-0.5 font-bold text-slate-800">{item.gdp ?? '-'}</p>
                      </div>
                      <div className="rounded-md bg-slate-50 px-2 py-1.5">
                        <p className="text-slate-500">Kolesterol</p>
                        <p className="mt-0.5 font-bold text-slate-800">{item.cholesterol ?? '-'}</p>
                      </div>
                      <div className="rounded-md bg-slate-50 px-2 py-1.5">
                        <p className="text-slate-500">Obat</p>
                        <p className="mt-0.5 font-bold text-slate-800">{item.adherence}</p>
                      </div>
                    </div>
                    {item.hba1c ? <p className="mt-1.5 text-[9px] text-slate-500">HbA1c {item.hba1c}%</p> : null}
                    {(item.symptoms || []).length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {item.symptoms.map((symptom) => (
                          <span key={`${item.id}-${symptom}`} className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700">
                            {symptom}
                          </span>
                        ))}
                      </div>
                    )}
                    {item.notes && <p className="mt-1.5 text-slate-700 leading-relaxed">{item.notes}</p>}
                    <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">{item.source}</p>
                  </div>
                ))}
              </div>
            </div>
          )) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-[10px] text-slate-500">
              Timeline check-in mandiri belum tersedia.
            </div>
          )}
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Terapi aktif</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Obat dan warning sign</h3>
          </div>
          <Pill className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="mt-3 space-y-2">
          {(patient.medications || []).map((medication, index) => {
            const normalizedMedication = normalizeMedicationRoute(medication);

            return (
              <div key={`${medication.name}-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700">
                <p className="font-bold text-slate-800">{normalizedMedication.name} {normalizedMedication.dose}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{formatMedicationSchedule(normalizedMedication)}</p>
                <p className="mt-0.5 text-[9px] font-semibold text-indigo-700">{medication.sourceLabel || 'RS discharge'}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl border border-rose-100 bg-rose-50 p-3">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-3.5 h-3.5 mt-0.5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold text-rose-800 text-xs">Warning sign yang perlu diwaspadai</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(patient.warningSigns || []).map((sign) => (
                  <span key={sign} className="rounded-full border border-rose-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-rose-700">{sign}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Edukasi tindak lanjut</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Apa yang perlu Anda lakukan</h3>
          </div>
          <AlertTriangle className="w-4 h-4 text-indigo-600" />
        </div>

        <div className="mt-3 space-y-2 text-xs text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-slate-800">Jadwal kontrol berikutnya</p>
              <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${appointmentMeta.tone}`}>{appointmentMeta.label}</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-500">{formatVisitDate(patient.appointmentDate)} {patient.appointmentTime || ''}</p>
          </div>

          <button type="button" onClick={onOpenCheckIn} className="w-full rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-left text-indigo-800">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-bold">Isi check-in mandiri lagi bila kondisi berubah</p>
                <p className="mt-0.5 text-[10px] text-indigo-700">Kirim data terbaru bila tensi, gula, atau keluhan berubah.</p>
              </div>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            </div>
          </button>

          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-2.5 text-emerald-800">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em]">
              <Calendar className="w-3.5 h-3.5" /> Checklist kontrol
            </div>
            <p className="mt-1 text-xs">Bawa daftar obat, catatan gula darah/tensi, dan keluhan baru.</p>
          </div>

          {educationCards.map((card) => (
            <div key={card.id} className={`rounded-xl border p-2.5 ${card.tone}`}>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em]">{card.badge}</p>
              <p className="mt-1 font-bold">{card.title}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed opacity-90">{card.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}