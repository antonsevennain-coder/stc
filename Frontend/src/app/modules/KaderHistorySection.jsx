import React from 'react';
import { HeartPulse, History, Phone } from 'lucide-react';
import { labelSumberData } from '../labelTampilan';

export default function KaderHistorySection({
  recentVisitHistory,
  selectedPatient,
  selectedPatientVitals,
  selectedPatientAlerts,
  onSelectPatient,
  onOpenVisit,
  getLatestVitalSummary,
  getPatientOpenAlerts,
  getVisitStatusMeta,
  getPatientVisitStatus,
  formatVisitDate,
}) {
  return (
    <div className="p-5 space-y-5 pb-28">
      <section className="bg-white/95 rounded-[1.75rem] border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-slate-400 font-bold">Riwayat terbaru</p>
            <h3 className="text-base font-bold text-slate-800 mt-1">Pemantauan pasien terakhir</h3>
          </div>
          <History className="w-5 h-5 text-emerald-600" />
        </div>

        <div className="space-y-3">
          {recentVisitHistory.map((patient) => {
            const latestVitals = getLatestVitalSummary(patient);
            const statusMeta = getVisitStatusMeta(getPatientVisitStatus(patient.id));
            const isSelected = Number(selectedPatient?.id) === Number(patient.id);
            return (
              <button
                key={patient.id}
                type="button"
                onClick={() => onSelectPatient(patient.id)}
                className={`w-full text-left rounded-[1.25rem] border p-3.5 transition-all ${isSelected ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-200 shadow-sm shadow-emerald-100/80' : 'border-slate-200 bg-slate-50 hover:bg-white'}`}
                aria-pressed={isSelected}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{patient.name}</p>
                    <p className={`text-sm mt-1 ${isSelected ? 'text-emerald-700' : 'text-slate-500'}`}>Update terakhir {formatVisitDate(latestVitals.date)}</p>
                    <p className={`text-[13px] mt-1 truncate ${isSelected ? 'text-emerald-800' : 'text-slate-500'}`}>Sumber: {labelSumberData(latestVitals.sourceUnit)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isSelected ? <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-sm">Terpilih</span> : null}
                    <span className={`px-2.5 py-1 rounded-full border text-xs font-bold ${statusMeta.tone}`}>{statusMeta.shortLabel}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3 text-[13px] text-slate-600">
                  <div className={`rounded-xl px-2.5 py-2 ${isSelected ? 'bg-white border border-emerald-200 text-emerald-900' : 'bg-white border border-slate-200'}`}>TD {latestVitals.sys}/{latestVitals.dia}</div>
                  <div className={`rounded-xl px-2.5 py-2 ${isSelected ? 'bg-white border border-emerald-200 text-emerald-900' : 'bg-white border border-slate-200'}`}>GDS {latestVitals.gds}</div>
                  <div className={`rounded-xl px-2.5 py-2 truncate ${isSelected ? 'bg-white border border-emerald-200 text-emerald-900' : 'bg-white border border-slate-200'}`}>{patient.followUpFacility || '-'}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedPatient ? (
        <section className="bg-slate-900 text-white rounded-[1.75rem] p-4 shadow-lg shadow-slate-900/10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-slate-300 font-semibold">Detail pasien terpilih</p>
              <h3 className="text-base font-bold mt-1">{selectedPatient.name}</h3>
              <p className="text-sm text-slate-300 mt-1">{selectedPatient.followUpNotes || 'Belum ada catatan tindak lanjut tambahan.'}</p>
            </div>
            <button type="button" onClick={() => onOpenVisit(selectedPatient.id)} className="px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-sm font-semibold">Buka kunjungan</button>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
              <p className="text-slate-400">Kontrol</p>
              <p className="font-semibold text-slate-100 mt-1">{selectedPatient.appointmentDate || '-'} {selectedPatient.appointmentTime || ''}</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
              <p className="text-slate-400">Pendamping</p>
              <p className="font-semibold text-slate-100 mt-1">{selectedPatient.caregiverName || '-'}</p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="grid grid-cols-1 gap-3">
        <div className="bg-white/95 rounded-[1.5rem] border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-slate-700 mb-3">
            <HeartPulse className="w-4 h-4 text-emerald-600" />
            <h3 className="text-base font-bold">Hasil pemeriksaan terakhir</h3>
          </div>
          <div className="mb-3">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-600">Sumber: {labelSumberData(selectedPatientVitals.sourceUnit)}</span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-slate-500">TD</p>
              <p className="font-bold text-slate-900 mt-1">{selectedPatientVitals.sys}/{selectedPatientVitals.dia}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-slate-500">GDS</p>
              <p className="font-bold text-slate-900 mt-1">{selectedPatientVitals.gds}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-slate-500">Update</p>
              <p className="font-bold text-slate-900 mt-1">{formatVisitDate(selectedPatientVitals.date)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white/95 rounded-[1.5rem] border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-slate-700 mb-3">
            <Phone className="w-4 h-4 text-emerald-600" />
            <h3 className="text-base font-bold">Peringatan tindak lanjut</h3>
          </div>
          <div className="space-y-2 text-sm">
            {(selectedPatient?.warningSigns?.length ? selectedPatient.warningSigns : ['Belum ada warning sign tersimpan']).map((warning) => (
              <div key={warning} className="rounded-xl bg-amber-50 border border-amber-100 px-3 py-2 text-amber-800">{warning}</div>
            ))}
            {selectedPatientAlerts.map((alert) => (
              <div key={alert.id} className={`rounded-xl border px-3 py-2 ${alert.level === 'MERAH' ? 'bg-rose-50 border-rose-100 text-rose-800' : 'bg-amber-50 border-amber-100 text-amber-800'}`}>
                {alert.message}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}