import React from 'react';
import { ArrowRight, ChevronRight, ShieldAlert } from 'lucide-react';

export default function RsDischargeSidebar({
  sidebarSections,
  toggleSidebarSection,
  laceScore,
  riskPreview,
  formData,
  formatPatientAddress,
  clinicalFlags,
  routingQuality,
  routingValidationItems,
  recommendedPuskesmasOptions,
  comorbiditiesPreview,
  proceduresPreview,
  dischargeReadiness,
  educationReadiness,
  warningSigns,
  scrollToElement,
  meds,
  dischargeChecklistOptions,
  educationChecklistOptions,
  laceLosScore,
  laceAcuteAdmissionScore,
  laceComorbidityScore,
  laceEmergencyVisitScore,
}) {
  const routingToneText = routingQuality.tone.split(' ').slice(-1)[0];

  return (
    <aside className="space-y-6 xl:sticky xl:top-24 self-start">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <button type="button" onClick={() => toggleSidebarSection('summary')} className="w-full px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-left">
          <div>
            <h3 className="font-black text-slate-900">Ringkasan Discharge Real-Time</h3>
            <p className="text-sm text-slate-500 mt-1">Validasi kesiapan pulang sebelum sinkronisasi.</p>
          </div>
          <ChevronRight className={`w-5 h-5 text-slate-500 transition-transform ${sidebarSections.summary ? 'rotate-90' : ''}`} />
        </button>
        {sidebarSections.summary && <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-blue-50 border border-blue-100 p-3">
              <p className="text-[10px] uppercase font-bold tracking-wider text-blue-600">LACE</p>
              <p className="text-2xl font-black text-blue-900">{laceScore ?? '-'}</p>
              <p className="text-xs text-blue-700 mt-1">Risiko {riskPreview}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">LOS</p>
              <p className="text-2xl font-black text-slate-900">{formData.los || '-'}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Rincian LACE</p>
            <div className="grid grid-cols-2 gap-2 text-slate-700">
              <p>L: Lama rawat</p><p className="font-bold text-right">{laceLosScore ?? '-'}</p>
              <p>A: Acute admission</p><p className="font-bold text-right">{laceAcuteAdmissionScore ?? '-'}</p>
              <p>C: Komorbiditas</p><p className="font-bold text-right">{laceComorbidityScore ?? '-'}</p>
              <p>E: Kunjungan IGD</p><p className="font-bold text-right">{laceEmergencyVisitScore ?? '-'}</p>
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-2">Identitas Ringkas</p>
            <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
              <p><span className="font-semibold text-slate-600">Pasien:</span> {formData.name || '-'}</p>
              <p><span className="font-semibold text-slate-600">Domisili:</span> {formatPatientAddress(formData) || '-'}</p>
              <p><span className="font-semibold text-slate-600">Diagnosis:</span> {formData.diagnosis}</p>
              <p><span className="font-semibold text-slate-600">DPJP:</span> {formData.doctorName || '-'}</p>
              <p><span className="font-semibold text-slate-600">Follow-up:</span> {formData.followUpFacility || '-'}</p>
              <p><span className="font-semibold text-slate-600">Override:</span> {formData.followUpOverrideReason || '-'}</p>
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-2">Clinical Flags</p>
            {clinicalFlags.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-700 font-medium">Tidak ada red flag utama dari data yang sudah diisi.</div>
            ) : (
              <div className="space-y-2">
                {clinicalFlags.map((flag) => (
                  <div key={flag} className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-sm text-amber-800 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" /> {flag}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-2">Validasi Routing Serah Terima</p>
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className={`rounded-xl px-3 py-2 text-sm font-bold ${routingQuality.tone}`}>{routingQuality.label}</div>
              <p className="text-xs text-slate-500">{routingQuality.note}</p>
              <div className="space-y-2">
                {routingValidationItems.map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-700">{item.label}</span>
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${item.complete ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{item.complete ? 'Lengkap' : 'Belum'}</span>
                  </div>
                ))}
              </div>
              {recommendedPuskesmasOptions.length > 1 && (
                <p className="text-xs text-slate-500">Terdapat {recommendedPuskesmasOptions.length} opsi Puskesmas di kecamatan ini. Pilih yang paling sesuai dengan kondisi klinis pasien.</p>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-2">Komorbid & Prosedur</p>
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-500 mb-1">Komorbid</p>
                <p className="text-sm text-slate-700">{comorbiditiesPreview.length ? comorbiditiesPreview.join(', ') : 'Belum diisi'}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 mb-1">Prosedur / edukasi RS</p>
                <p className="text-sm text-slate-700">{proceduresPreview.length ? proceduresPreview.join(', ') : 'Belum diisi'}</p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-2">Checklist Coverage</p>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1"><span>Discharge checklist</span><span>{dischargeReadiness}%</span></div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${dischargeReadiness}%` }} /></div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1"><span>Edukasi pasien</span><span>{educationReadiness}%</span></div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-amber-500" style={{ width: `${educationReadiness}%` }} /></div>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-2">Tanda Bahaya Terpilih</p>
            <div className="flex flex-wrap gap-2">
              {warningSigns.length ? warningSigns.map((sign) => (
                <span key={sign} className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold border border-red-100">{sign}</span>
              )) : <span className="text-sm text-slate-400">Belum ada tanda bahaya yang dicentang</span>}
            </div>
          </div>
        </div>}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <button type="button" onClick={() => toggleSidebarSection('actions')} className="w-full px-5 py-4 border-b border-slate-200 bg-blue-50 flex items-center justify-between text-left">
          <div>
            <h3 className="font-black text-slate-900">Sidebar Aksi Modul RS</h3>
            <p className="text-sm text-slate-600 mt-1">Checklist singkat sebelum pasien dipulangkan.</p>
          </div>
          <ChevronRight className={`w-5 h-5 text-slate-500 transition-transform ${sidebarSections.actions ? 'rotate-90' : ''}`} />
        </button>
        {sidebarSections.actions && <div className="p-5 space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-2">
            {[
              ['Identitas', 'rs-identitas'],
              ['Klinis', 'rs-klinis'],
              ['Tindak lanjut', 'rs-tindak-lanjut'],
            ].map(([label, target]) => (
              <button key={target} type="button" onClick={() => scrollToElement(target)} className="w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-3 text-left font-bold text-slate-700 flex items-center justify-between">
                <span>{label}</span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            ))}
          </div>

          {[
            ['1', 'Lengkapi serah terima klinis', 'Diagnosis detail, DPJP, kondisi pulang, dan alergi perlu terisi.'],
            ['2', 'Pastikan pendamping siap', 'Nama, nomor kontak, dan rencana transport harus jelas.'],
            ['3', 'Kunci follow-up', 'Tanggal, jam, fasilitas tujuan, dan rencana perawatan wajib sinkron.'],
          ].map(([step, title, desc]) => (
            <div key={step} className="flex gap-3 rounded-xl border border-slate-200 p-3.5 bg-slate-50">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-black shrink-0">{step}</div>
              <div>
                <p className="font-bold text-slate-900">{title}</p>
                <p className="text-slate-500 mt-1 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}

          <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
            <p className="text-xs uppercase tracking-wider font-bold text-amber-700 mb-2">Status Operasional</p>
            <div className="space-y-2 text-slate-700">
              <p className="flex items-center justify-between"><span>Daftar obat</span><span className="font-bold">{meds.filter((med) => med.name).length} item</span></p>
              <p className="flex items-center justify-between"><span>Checklist discharge</span><span className="font-bold">{formData.dischargeChecklist.length}/{dischargeChecklistOptions.length}</span></p>
              <p className="flex items-center justify-between"><span>Checklist edukasi</span><span className="font-bold">{formData.educationChecklist.length}/{educationChecklistOptions.length}</span></p>
              <p className="flex items-center justify-between"><span>Routing Puskesmas</span><span className={`font-bold ${routingToneText}`}>{routingQuality.label}</span></p>
            </div>
          </div>
        </div>}
      </div>
    </aside>
  );
}