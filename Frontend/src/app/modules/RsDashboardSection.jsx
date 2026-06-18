import React from 'react';
import { getPatientLaceSummary } from '../helpers';

export default function RsDashboardSection({
  rsPatients,
  rsHighRiskPatients,
  rsTodayDischarges,
  rsPendingFollowUp,
  setRsSubmenu,
  setDischargedPatient,
}) {
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_300px] gap-4 bg-slate-50/80 p-4 rounded-2xl border border-slate-100">
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Discharge Terbaru</h3>
                <p className="text-xs text-slate-500 mt-0.5">Daftar pasien pulang terbaru untuk monitoring RS.</p>
              </div>
              <button type="button" onClick={() => setRsSubmenu('form')} className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 text-xs font-bold transition-colors">
                Buat E-Discharge Baru
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {rsPatients.slice(0, 6).map((patient) => (
              <button key={patient.id} type="button" onClick={() => { setDischargedPatient(patient); setRsSubmenu('list'); }} className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-slate-900">{patient.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{patient.diagnosis} • KRS {patient.krsDate} • {patient.followUpFacility || 'Follow-up belum diisi'}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2 lg:mt-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${patient.risk === 'TINGGI' ? 'bg-red-100 text-red-700' : patient.risk === 'SEDANG' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>Risiko {patient.risk}</span>
                    <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 text-[10px] font-bold">{getPatientLaceSummary(patient)}</span>
                  </div>
                </div>
              </button>
            ))}
            {rsPatients.length === 0 && <div className="px-4 py-6 text-center text-xs text-slate-500">Belum ada pasien discharge yang tersimpan.</div>}
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2.5">Aksi Cepat Subang Transisi Care</p>
          <div className="space-y-2">
            <button type="button" onClick={() => setRsSubmenu('form')} className="w-full rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-2 text-left transition-colors">
              <p className="font-bold text-sm text-blue-900">Input e-discharge baru</p>
              <p className="text-xs text-blue-700 mt-0.5">Buka form discharge planning lengkap.</p>
            </button>
            <button type="button" onClick={() => setRsSubmenu('list')} className="w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-left transition-colors">
              <p className="font-bold text-sm text-slate-900">Telusuri daftar discharge</p>
              <p className="text-xs text-slate-600 mt-0.5">Cari pasien berdasarkan nama, NIK, atau risiko.</p>
            </button>
            <button type="button" onClick={() => setRsSubmenu('settings')} className="w-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-left transition-colors">
              <p className="font-bold text-sm text-slate-900">Kelola profil unit</p>
              <p className="text-xs text-slate-600 mt-0.5">Atur identitas unit dan preferensi kerja RS.</p>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2.5">Checklist Manajerial</p>
          <div className="space-y-2 text-xs">
            {[
              ['Pastikan resume pulang lengkap', `${rsPatients.length} resume tersimpan di modul RS`],
              ['Validasi risiko tinggi', `${rsHighRiskPatients.length} pasien membutuhkan koordinasi ketat`],
              ['Tuntaskan serah terima', `${rsPendingFollowUp.length} pasien masih punya gap serah terima`],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-bold text-slate-900">{title}</p>
                <p className="text-slate-500 mt-0.5">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}