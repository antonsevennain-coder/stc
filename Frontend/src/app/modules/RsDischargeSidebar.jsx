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
    <aside className="space-y-3 xl:sticky xl:top-24 self-start bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button type="button" onClick={() => toggleSidebarSection('summary')} className="w-full px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-left">
          <div>
            <h3 className="text-xs font-black text-slate-900">Ringkasan Discharge Real-Time</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Validasi kesiapan pulang sebelum sinkronisasi.</p>
          </div>
          <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${sidebarSections.summary ? 'rotate-90' : ''}`} />
        </button>
        {sidebarSections.summary && <div className="p-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-blue-50 border border-blue-100 p-2">
              <p className="text-[9px] uppercase font-bold tracking-wider text-blue-600">LACE</p>
              <p className="text-lg font-black text-blue-900">{laceScore ?? '-'}</p>
              <p className="text-[10px] text-blue-700 mt-0.5">Risiko {riskPreview}</p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
              <p className="text-[9px] uppercase font-bold tracking-wider text-slate-500">LOS</p>
              <p className="text-lg font-black text-slate-900">{formData.los || '-'}</p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-2 space-y-1 text-[11px]">
            <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">Rincian LACE</p>
            <div className="grid grid-cols-2 gap-1 text-slate-700">
              <p>L: Lama rawat</p><p className="font-bold text-right">{laceLosScore ?? '-'}</p>
              <p>A: Acute admission</p><p className="font-bold text-right">{laceAcuteAdmissionScore ?? '-'}</p>
              <p>C: Komorbiditas</p><p className="font-bold text-right">{laceComorbidityScore ?? '-'}</p>
              <p>E: Kunjungan IGD</p><p className="font-bold text-right">{laceEmergencyVisitScore ?? '-'}</p>
            </div>
          </div>

          <div>
            <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Identitas Ringkas</p>
            <div className="rounded-lg border border-slate-200 p-2 space-y-1 text-[11px]">
              <p><span className="font-semibold text-slate-600">Pasien:</span> {formData.name || '-'}</p>
              <p><span className="font-semibold text-slate-600">Domisili:</span> {formatPatientAddress(formData) || '-'}</p>
              <p><span className="font-semibold text-slate-600">Diagnosis:</span> {formData.diagnosis}</p>
              <p><span className="font-semibold text-slate-600">DPJP:</span> {formData.doctorName || '-'}</p>
              <p><span className="font-semibold text-slate-600">Follow-up:</span> {formData.followUpFacility || '-'}</p>
              <p><span className="font-semibold text-slate-600">Override:</span> {formData.followUpOverrideReason || '-'}</p>
            </div>
          </div>

          <div>
            <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Clinical Flags</p>
            {clinicalFlags.length === 0 ? (
              <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-2 text-[11px] text-emerald-700 font-medium">Tidak ada red flag utama dari data yang sudah diisi.</div>
            ) : (
              <div className="space-y-1">
                {clinicalFlags.map((flag) => (
                  <div key={flag} className="rounded-lg bg-amber-50 border border-amber-100 p-2 text-[11px] text-amber-800 flex items-start gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {flag}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Validasi Routing Serah Terima</p>
            <div className="rounded-lg border border-slate-200 p-2 space-y-2">
              <div className={`rounded-lg px-2 py-1 text-[11px] font-bold ${routingQuality.tone}`}>{routingQuality.label}</div>
              <p className="text-[10px] text-slate-500 leading-tight">{routingQuality.note}</p>
              <div className="space-y-1">
                {routingValidationItems.map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-700 leading-tight">{item.label}</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${item.complete ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{item.complete ? 'Lengkap' : 'Belum'}</span>
                  </div>
                ))}
              </div>
              {recommendedPuskesmasOptions.length > 1 && (
                <p className="text-[10px] text-slate-500 leading-tight">Terdapat {recommendedPuskesmasOptions.length} opsi Puskesmas di kecamatan ini. Pilih yang paling sesuai dengan kondisi klinis pasien.</p>
              )}
            </div>
          </div>

          <div>
            <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Komorbid & Prosedur</p>
            <div className="rounded-lg border border-slate-200 p-2 space-y-2">
              <div>
                <p className="text-[10px] font-bold text-slate-500 mb-0.5">Komorbid</p>
                <p className="text-[11px] text-slate-700">{comorbiditiesPreview.length ? comorbiditiesPreview.join(', ') : 'Belum diisi'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-500 mb-0.5">Prosedur / edukasi RS</p>
                <p className="text-[11px] text-slate-700">{proceduresPreview.length ? proceduresPreview.join(', ') : 'Belum diisi'}</p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Checklist Coverage</p>
            <div className="space-y-2">
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-600 mb-0.5"><span>Discharge checklist</span><span>{dischargeReadiness}%</span></div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${dischargeReadiness}%` }} /></div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-slate-600 mb-0.5"><span>Edukasi pasien</span><span>{educationReadiness}%</span></div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-amber-500" style={{ width: `${educationReadiness}%` }} /></div>
              </div>
            </div>
          </div>

          <div>
            <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Tanda Bahaya Terpilih</p>
            <div className="flex flex-wrap gap-1">
              {warningSigns.length ? warningSigns.map((sign) => (
                <span key={sign} className="px-1.5 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-bold border border-red-100">{sign}</span>
              )) : <span className="text-[11px] text-slate-400">Belum ada tanda bahaya yang dicentang</span>}
            </div>
          </div>
        </div>}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button type="button" onClick={() => toggleSidebarSection('actions')} className="w-full px-3 py-2 border-b border-slate-200 bg-blue-50 flex items-center justify-between text-left">
          <div>
            <h3 className="text-xs font-black text-slate-900">Sidebar Aksi Modul RS</h3>
            <p className="text-[10px] text-slate-600 mt-0.5">Checklist singkat sebelum pasien dipulangkan.</p>
          </div>
          <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${sidebarSections.actions ? 'rotate-90' : ''}`} />
        </button>
        {sidebarSections.actions && <div className="p-3 space-y-3 text-[11px]">
          <div className="grid grid-cols-1 gap-1.5">
            {[
              ['Identitas', 'rs-identitas'],
              ['Klinis', 'rs-klinis'],
              ['Tindak lanjut', 'rs-tindak-lanjut'],
            ].map(([label, target]) => (
              <button key={target} type="button" onClick={() => scrollToElement(target)} className="w-full rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-2 text-left font-bold text-slate-700 flex items-center justify-between">
                <span>{label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ))}
          </div>

          {[
            ['1', 'Lengkapi serah terima klinis', 'Diagnosis detail, DPJP, kondisi pulang, dan alergi perlu terisi.'],
            ['2', 'Pastikan pendamping siap', 'Nama, nomor kontak, dan rencana transport harus jelas.'],
            ['3', 'Kunci follow-up', 'Tanggal, jam, fasilitas tujuan, dan rencana perawatan wajib sinkron.'],
          ].map(([step, title, desc]) => (
            <div key={step} className="flex gap-2 rounded-lg border border-slate-200 p-2.5 bg-slate-50">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-black shrink-0 text-[10px]">{step}</div>
              <div>
                <p className="font-bold text-slate-900 leading-tight">{title}</p>
                <p className="text-slate-500 mt-0.5 leading-tight text-[10px]">{desc}</p>
              </div>
            </div>
          ))}

          <div className="rounded-lg border border-amber-100 bg-amber-50 p-3">
            <p className="text-[9px] uppercase tracking-wider font-bold text-amber-700 mb-1.5">Status Operasional</p>
            <div className="space-y-1.5 text-slate-700">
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