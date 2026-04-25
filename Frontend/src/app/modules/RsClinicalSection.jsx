import React from 'react';
import { Activity } from 'lucide-react';

export default function RsClinicalSection({
  formData,
  setFormData,
  applyDiagnosisProfile,
  laceLosScore,
  laceAcuteAdmissionScore,
  laceComorbidityScore,
  laceEmergencyVisitScore,
  selectedLaceAcuteAdmission,
  selectedLaceComorbidity,
  selectedLaceEmergencyVisit,
  laceAcuteAdmissionOptions,
  laceComorbidityOptions,
  laceEmergencyVisitOptions,
  laceScore,
  riskPreview,
}) {
  return (
    <div id="rs-klinis">
      <h3 className="text-lg font-bold text-slate-800 border-b pb-2 mb-4 flex items-center gap-2">
        <Activity className="w-5 h-5 text-blue-500" /> Diagnosis & Parameter Klinis
      </h3>
      <div className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Diagnosis Utama (ICD-10)</label>
          <div className="flex gap-2">
            <select className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2.5 border bg-white" value={formData.diagnosis} onChange={e => setFormData({ ...formData, diagnosis: e.target.value })}>
              <option>Diabetes Mellitus Tipe 2 (E11)</option>
              <option>Hipertensi Esensial (I10)</option>
              <option>Diabetes & Hipertensi</option>
              <option>Gagal Jantung (CHF) - Komorbid</option>
            </select>
            <button type="button" onClick={applyDiagnosisProfile} className="shrink-0 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-3 py-2 border border-blue-100 text-sm">
              Prefill
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">LACE Index Otomatis</label>
          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="rounded-xl bg-white border border-blue-100 p-4 min-h-[112px] flex flex-col justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-blue-600">L: Length of Stay</p>
                  <p className="text-3xl font-black text-slate-900 mt-2">{laceLosScore ?? '-'}</p>
                </div>
                <p className="text-xs text-slate-500 mt-3">{formData.los === '' ? 'Isi MRS & KRS terlebih dahulu' : `${formData.los} hari rawat`}</p>
              </div>
              <div className="rounded-xl bg-white border border-blue-100 p-4 min-h-[112px] flex flex-col justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-blue-600">A: Acute Admission</p>
                  <p className="text-3xl font-black text-slate-900 mt-2">{laceAcuteAdmissionScore ?? '-'}</p>
                </div>
                <p className="text-xs text-slate-500 mt-3">{selectedLaceAcuteAdmission?.label || 'Pilih tipe rawat inap'}</p>
              </div>
              <div className="rounded-xl bg-white border border-blue-100 p-4 min-h-[112px] flex flex-col justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-blue-600">C: Comorbidity</p>
                  <p className="text-3xl font-black text-slate-900 mt-2">{laceComorbidityScore ?? '-'}</p>
                </div>
                <p className="text-xs text-slate-500 mt-3">{selectedLaceComorbidity?.points ? `Kategori ${selectedLaceComorbidity.points} poin` : 'Pilih kategori komorbid'}</p>
              </div>
              <div className="rounded-xl bg-white border border-blue-100 p-4 min-h-[112px] flex flex-col justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-blue-600">E: Emergency Visits</p>
                  <p className="text-3xl font-black text-slate-900 mt-2">{laceEmergencyVisitScore ?? '-'}</p>
                </div>
                <p className="text-xs text-slate-500 mt-3">{selectedLaceEmergencyVisit?.label || 'Pilih riwayat IGD'}</p>
              </div>
            </div>

            <div className="rounded-xl border border-white/70 bg-white/80 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Input Komponen LACE</p>
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">A. Rawat Inap Akut</label>
                  <select required className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500" value={formData.laceAcuteAdmission} onChange={e => setFormData({ ...formData, laceAcuteAdmission: e.target.value })}>
                    <option value="">Pilih tipe admission</option>
                    {laceAcuteAdmissionOptions.map((option) => (
                      <option key={option.label} value={option.value}>{option.label} ({option.points})</option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-3 min-h-[36px]">{selectedLaceAcuteAdmission?.description || 'Skor 3 untuk rawat inap akut atau darurat, skor 0 untuk observasi atau rawat terencana.'}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">C. Komorbiditas</label>
                  <select required className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500" value={formData.laceComorbidityScore} onChange={e => setFormData({ ...formData, laceComorbidityScore: e.target.value })}>
                    <option value="">Pilih kategori komorbid</option>
                    {laceComorbidityOptions.map((option) => (
                      <option key={option.label} value={option.value}>{option.label} ({option.points})</option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-3 min-h-[54px]">{selectedLaceComorbidity?.description || 'Gunakan kategori komorbiditas yang paling sesuai. Nilai maksimum komponen C adalah 6 poin.'}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">E. Kunjungan IGD 6 Bulan</label>
                  <select required className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500" value={formData.laceEmergencyVisits} onChange={e => setFormData({ ...formData, laceEmergencyVisits: e.target.value })}>
                    <option value="">Pilih jumlah kunjungan</option>
                    {laceEmergencyVisitOptions.map((option) => (
                      <option key={option.label} value={option.value}>{option.label} ({option.points})</option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-3 min-h-[36px]">{selectedLaceEmergencyVisit?.description || 'Gunakan riwayat kunjungan IGD pasien dalam 6 bulan terakhir.'}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 bg-white px-4 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Total LACE & Stratifikasi</p>
                <p className="text-sm text-slate-500 mt-1">Rendah: 0-4 | Sedang: 5-9 | Tinggi: &ge;10</p>
              </div>
              <div className="flex items-end gap-4 lg:text-right">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Skor Total</p>
                  <p className="text-4xl font-black text-slate-900 mt-1">{laceScore ?? '-'}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Kategori</p>
                  <p className="text-base font-bold text-blue-700 mt-2">Risiko {riskPreview}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Ringkasan Diagnosis / Masalah Aktif</label>
          <textarea className="w-full rounded-lg border-slate-300 shadow-sm p-2.5 border focus:ring-blue-500 min-h-[96px]" value={formData.diagnosisDetail} onChange={e => setFormData({ ...formData, diagnosisDetail: e.target.value })} placeholder="Masalah aktif, faktor risiko, respons terapi selama rawat inap" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Diagnosis Sekunder / Komorbid Utama</label>
          <textarea className="w-full rounded-lg border-slate-300 shadow-sm p-2.5 border focus:ring-blue-500 min-h-[96px]" value={formData.secondaryDiagnosis} onChange={e => setFormData({ ...formData, secondaryDiagnosis: e.target.value })} placeholder="Komorbid atau diagnosis sekunder yang perlu diteruskan" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">
        <div><label className="block text-sm font-semibold text-slate-700 mb-1">Berat Badan (kg)</label><input required type="number" step="0.1" className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2 border" value={formData.weight} onChange={e => setFormData({ ...formData, weight: e.target.value })} /></div>
        <div><label className="block text-sm font-semibold text-slate-700 mb-1">Tinggi Badan (cm)</label><input required type="number" className="w-full rounded-lg border-slate-300 shadow-sm focus:ring-blue-500 p-2 border" value={formData.height} onChange={e => setFormData({ ...formData, height: e.target.value })} /></div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Indeks Massa Tubuh (IMT)</label>
          <div className="flex items-center gap-3">
            <input type="text" readOnly className="w-24 rounded-lg border-slate-300 shadow-sm bg-slate-100 text-slate-700 font-bold p-2 border" value={formData.bmi} />
            {formData.bmi && (
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${formData.bmi < 18.5 ? 'bg-yellow-100 text-yellow-700' : formData.bmi <= 24.9 ? 'bg-green-100 text-green-700' : formData.bmi <= 29.9 ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}`}>
                {formData.bmi < 18.5 ? 'Underweight' : formData.bmi <= 24.9 ? 'Normal' : formData.bmi <= 29.9 ? 'Overweight' : 'Obese'}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
        <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
          <div>
            <label className="block text-sm font-bold text-blue-900">Tanda Vital Terakhir (Saat Pulang)</label>
            <p className="mt-1 text-xs text-blue-700">Kelompokkan tekanan darah, glukosa, dan panel metabolik agar lebih cepat dibaca saat serah terima.</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500">Tekanan Darah</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-500">Sistolik (mmHg)</label>
                <input required type="number" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" value={formData.sys} onChange={e => setFormData({ ...formData, sys: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-slate-500">Diastolik (mmHg)</label>
                <input required type="number" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" value={formData.dia} onChange={e => setFormData({ ...formData, dia: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-cyan-100 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500">Glukosa</p>
              <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-[10px] font-bold text-cyan-700">Wajib: GDS</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-500">GDS (mg/dL)</label>
                <input required type="number" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" value={formData.gds} onChange={e => setFormData({ ...formData, gds: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-slate-500">GDP (mg/dL)</label>
                <input type="number" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" value={formData.gdp} onChange={e => setFormData({ ...formData, gdp: e.target.value })} />
                <p className="mt-1 text-[11px] text-slate-400">Opsional</p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500">Panel Tambahan</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <div>
                <label className="block text-xs text-slate-500">HbA1c (%)</label>
                <input type="number" step="0.1" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" value={formData.hba1c} onChange={e => setFormData({ ...formData, hba1c: e.target.value })} />
                <p className="mt-1 text-[11px] text-slate-400">Opsional</p>
              </div>
              <div>
                <label className="block text-xs text-slate-500">Kolesterol (mg/dL)</label>
                <input type="number" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" value={formData.cholesterol} onChange={e => setFormData({ ...formData, cholesterol: e.target.value })} />
                <p className="mt-1 text-[11px] text-slate-400">Opsional</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Alergi</label>
          <input type="text" className="w-full rounded-lg border-slate-300 shadow-sm p-2.5 border focus:ring-blue-500" value={formData.allergies} onChange={e => setFormData({ ...formData, allergies: e.target.value })} placeholder="Alergi obat / makanan / tidak ada" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Status Fungsional</label>
          <select className="w-full rounded-lg border-slate-300 shadow-sm p-2.5 border bg-white focus:ring-blue-500" value={formData.functionalStatus} onChange={e => setFormData({ ...formData, functionalStatus: e.target.value })}>
            <option>Mandiri</option>
            <option>Mandiri dengan supervisi ringan</option>
            <option>Butuh bantuan sebagian</option>
            <option>Butuh bantuan penuh</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Kondisi Saat Pulang</label>
          <select className="w-full rounded-lg border-slate-300 shadow-sm p-2.5 border bg-white focus:ring-blue-500" value={formData.dischargeCondition} onChange={e => setFormData({ ...formData, dischargeCondition: e.target.value })}>
            <option>Stabil</option>
            <option>Stabil dengan observasi ketat</option>
            <option>Perlu kunjungan rumah dini</option>
          </select>
        </div>
      </div>
    </div>
  );
}