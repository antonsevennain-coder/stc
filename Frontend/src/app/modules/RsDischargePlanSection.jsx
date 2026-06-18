import React, { useState } from 'react';
import { Pill, Plus, Trash2 } from 'lucide-react';
import { MEDICATION_ROUTE_OPTIONS } from '../medicationRoutes';

export default function RsDischargePlanSection({
  formData,
  setFormData,
  meds,
  updateMed,
  removeMed,
  addMed,
  recommendedPuskesmasOptions,
  subangPuskesmasDirectory,
  selectedFollowUpFacility,
  recommendedPuskesmas,
  routingQuality,
  selectedFacilityIsRecommended,
  warningOptions,
  warningSigns,
  handleWarningToggle,
  dischargeChecklistOptions,
  educationChecklistOptions,
  handleChecklistToggle,
}) {
  const [customWarningText, setCustomWarningText] = useState('');

  const handleAddCustomWarning = () => {
    const value = customWarningText.trim();
    if (value && !warningSigns.includes(value)) {
      handleWarningToggle(value);
      setCustomWarningText('');
    }
  };

  const customWarnings = warningSigns.filter(w => !warningOptions.includes(w));

  return (
    <div id="rs-tindak-lanjut" className="bg-slate-50/80 p-4 rounded-2xl border border-slate-100 space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-3 flex items-center gap-2">
          <Pill className="w-4 h-4 text-blue-500" /> Rencana Tindak Lanjut & Edukasi
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Komorbid (pisahkan koma / baris baru)</label>
            <textarea className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 min-h-[64px] bg-slate-50" value={formData.comorbiditiesText} onChange={e => setFormData({ ...formData, comorbiditiesText: e.target.value })} placeholder="Cth: Dislipidemia, CKD stage 3" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Prosedur / Edukasi yang Sudah Dilakukan</label>
            <textarea className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 min-h-[64px] bg-slate-50" value={formData.proceduresText} onChange={e => setFormData({ ...formData, proceduresText: e.target.value })} placeholder="Cth: Edukasi diet, konseling farmasi, pelatihan alat" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
        <label className="block text-xs font-bold text-slate-700">Regimen Obat Pulang</label>
        {meds.map((med, idx) => (
          <div key={idx} className="flex flex-wrap md:flex-nowrap gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
            <input placeholder="Nama Obat" className="flex-1 min-w-[120px] p-1.5 rounded border border-slate-300 text-xs bg-white" value={med.name} onChange={e => updateMed(idx, 'name', e.target.value)} required />
            <input placeholder="Dosis" className="w-16 p-1.5 rounded border border-slate-300 text-xs bg-white" value={med.dose} onChange={e => updateMed(idx, 'dose', e.target.value)} required />
            <select className="w-32 p-1.5 rounded border border-slate-300 text-xs bg-white" value={med.route} onChange={e => updateMed(idx, 'route', e.target.value)}>
              {MEDICATION_ROUTE_OPTIONS.map((route) => <option key={route} value={route}>{route}</option>)}
            </select>
            <select className="w-16 p-1.5 rounded border border-slate-300 text-xs bg-white" value={med.freq} onChange={e => updateMed(idx, 'freq', e.target.value)}>
              <option>1x1</option><option>2x1</option><option>3x1</option><option>1x1/2</option>
            </select>
            <select className="w-24 p-1.5 rounded border border-slate-300 text-xs bg-white" value={med.time} onChange={e => updateMed(idx, 'time', e.target.value)}>
              <option>Pagi</option><option>Malam</option><option>Pagi & Malam</option><option>Bebas</option>
            </select>
            <input placeholder="Durasi" className="w-20 p-1.5 rounded border border-slate-300 text-xs bg-white" value={med.duration} onChange={e => updateMed(idx, 'duration', e.target.value)} required />
            {meds.length > 1 && (
              <button type="button" onClick={() => removeMed(idx)} className="p-1.5 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
            )}
          </div>
        ))}
        <button type="button" onClick={addMed} className="text-xs text-blue-600 font-bold flex items-center gap-1 hover:underline"><Plus className="w-3.5 h-3.5" /> Tambah Obat</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
        <div>
          <label className="block text-xs font-bold text-blue-900 mb-1.5">Tanggal Kontrol Puskesmas</label>
          <input required type="date" className="w-full rounded-lg border-blue-200 shadow-sm focus:ring-blue-500 p-2 text-xs border bg-white" value={formData.appointmentDate} onChange={e => setFormData({ ...formData, appointmentDate: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-bold text-blue-900 mb-1.5">Waktu Kontrol</label>
          <input required type="time" className="w-full rounded-lg border-blue-200 shadow-sm focus:ring-blue-500 p-2 text-xs border bg-white" value={formData.appointmentTime} onChange={e => setFormData({ ...formData, appointmentTime: e.target.value })} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Fasilitas Follow-Up</label>
            <select required className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 bg-slate-50" value={formData.followUpFacility} onChange={e => setFormData({ ...formData, followUpFacility: e.target.value })}>
              <option value="">Pilih fasilitas follow-up</option>
              {recommendedPuskesmasOptions.length > 0 && (
                <optgroup label="Rekomendasi domisili pasien">
                  {recommendedPuskesmasOptions.map((facility) => <option key={`recommended-${facility.name}`} value={facility.name}>{facility.name} - {facility.type}</option>)}
                </optgroup>
              )}
              <optgroup label="Seluruh Puskesmas Subang">
                {subangPuskesmasDirectory.map((facility) => <option key={facility.name} value={facility.name}>{facility.name} - {facility.district} - {facility.type}</option>)}
              </optgroup>
            </select>
            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Detail Fasilitas</p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">{selectedFollowUpFacility?.name || recommendedPuskesmas?.name || 'Belum ada fasilitas dipilih'}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{selectedFollowUpFacility ? `${selectedFollowUpFacility.type} • ${selectedFollowUpFacility.address}` : recommendedPuskesmas ? `${recommendedPuskesmas.type} • ${recommendedPuskesmas.address}` : 'Isi alamat pasien agar fasilitas follow-up terarah.'}</p>
                  {recommendedPuskesmas?.matchReasons?.length > 0 && (
                    <p className="text-[10px] text-cyan-700 mt-1.5">Kecocokan alamat: {recommendedPuskesmas.matchReasons.join(', ')}</p>
                  )}
                  <div className="mt-1.5 inline-flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${routingQuality.tone}`}>{routingQuality.label}</span>
                    <span className="text-[10px] text-slate-500">{routingQuality.note}</span>
                  </div>
                </div>
                {recommendedPuskesmas && formData.followUpFacility !== recommendedPuskesmas.name && (
                  <button type="button" onClick={() => setFormData({ ...formData, followUpFacility: recommendedPuskesmas.name })} className="shrink-0 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white px-2.5 py-1.5 text-[10px] font-bold transition-colors">
                    Gunakan rekomendasi
                  </button>
                )}
              </div>
            </div>
            {recommendedPuskesmasOptions.length > 0 && !selectedFacilityIsRecommended && (
              <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1">Alasan Override Fasilitas</label>
                <textarea
                  value={formData.followUpOverrideReason}
                  onChange={e => setFormData({ ...formData, followUpOverrideReason: e.target.value })}
                  className="w-full rounded-lg border border-amber-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-amber-400 min-h-[56px]"
                  placeholder="Contoh: pasien terdaftar prolanis di fasilitas lain..."
                />
              </div>
            )}
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Rencana Transport Pulang</label>
              <input type="text" className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 bg-slate-50" value={formData.transportPlan} onChange={e => setFormData({ ...formData, transportPlan: e.target.value })} placeholder="Ambulans / keluarga / layanan rujukan" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Pendamping</label>
                <input type="text" className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 bg-slate-50" value={formData.caregiverName} onChange={e => setFormData({ ...formData, caregiverName: e.target.value })} placeholder="Nama" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Telepon</label>
                <input type="text" className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 bg-slate-50" value={formData.caregiverPhone} onChange={e => setFormData({ ...formData, caregiverPhone: e.target.value })} placeholder="No. HP" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
        <p className="text-xs font-bold text-violet-900 mb-2.5">Pembuatan Akun Mobile Otomatis</p>
        <div className="grid gap-2.5 md:grid-cols-3">
          <label className={`rounded-xl border p-2.5 cursor-pointer transition-colors ${formData.accessAccountMode === 'keluarga' ? 'border-violet-400 bg-white shadow-sm' : 'border-violet-200 bg-violet-50/40 hover:bg-white'}`}>
            <input
              type="radio"
              name="accessAccountMode"
              value="keluarga"
              checked={formData.accessAccountMode === 'keluarga'}
              onChange={e => setFormData({ ...formData, accessAccountMode: e.target.value })}
              className="mr-2"
            />
            <span className="font-bold text-xs text-slate-800">Buat akun keluarga</span>
            <p className="mt-0.5 text-[10px] text-slate-500">Username otomatis untuk pendamping.</p>
          </label>
          <label className={`rounded-xl border p-2.5 cursor-pointer transition-colors ${formData.accessAccountMode === 'pasien' ? 'border-violet-400 bg-white shadow-sm' : 'border-violet-200 bg-violet-50/40 hover:bg-white'}`}>
            <input
              type="radio"
              name="accessAccountMode"
              value="pasien"
              checked={formData.accessAccountMode === 'pasien'}
              onChange={e => setFormData({ ...formData, accessAccountMode: e.target.value })}
              className="mr-2"
            />
            <span className="font-bold text-xs text-slate-800">Buat akun pasien</span>
            <p className="mt-0.5 text-[10px] text-slate-500">Jika pasien memantau sendiri.</p>
          </label>
          <label className={`rounded-xl border p-2.5 cursor-pointer transition-colors ${formData.accessAccountMode === 'none' ? 'border-violet-400 bg-white shadow-sm' : 'border-violet-200 bg-violet-50/40 hover:bg-white'}`}>
            <input
              type="radio"
              name="accessAccountMode"
              value="none"
              checked={formData.accessAccountMode === 'none'}
              onChange={e => setFormData({ ...formData, accessAccountMode: e.target.value })}
              className="mr-2"
            />
            <span className="font-bold text-xs text-slate-800">Jangan buat sekarang</span>
            <p className="mt-0.5 text-[10px] text-slate-500">Akan dibuat belakangan.</p>
          </label>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Diet Khusus</label>
            <input type="text" placeholder="Cth: Diet Rendah Garam, DM 1500 Kal" className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 bg-slate-50" value={formData.diet} onChange={e => setFormData({ ...formData, diet: e.target.value })} required />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Batasan Aktivitas</label>
            <input type="text" placeholder="Cth: Hindari angkat berat, Jalan santai 30mnt" className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 bg-slate-50" value={formData.activityLimit} onChange={e => setFormData({ ...formData, activityLimit: e.target.value })} required />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Rencana Perawatan di Rumah</label>
            <textarea className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 min-h-[64px] bg-slate-50" value={formData.carePlan} onChange={e => setFormData({ ...formData, carePlan: e.target.value })} placeholder="Instruksi monitoring di rumah, target, siapa yang follow-up" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Catatan Tambahan untuk Puskesmas</label>
            <textarea className="w-full rounded-lg border-slate-300 shadow-sm p-2 text-xs border focus:ring-blue-500 min-h-[64px] bg-slate-50" value={formData.followUpNotes} onChange={e => setFormData({ ...formData, followUpNotes: e.target.value })} placeholder="Hal yang perlu dipantau/ditindaklanjuti setelah pasien pulang" />
          </div>
        </div>
      </div>

      <div className="bg-red-50 p-4 rounded-xl border border-red-100">
        <label className="block text-xs font-bold text-red-800 mb-2">Tanda Bahaya yang Harus Diwaspadai Pasien (Checklist Edukasi)</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {warningOptions.map((sym) => (
            <label key={sym} className="flex items-start gap-1.5 text-xs text-slate-700 bg-white p-2 rounded-lg border border-red-100 cursor-pointer hover:bg-red-50/50 transition-colors">
              <input type="checkbox" className="mt-0.5 rounded text-red-600 focus:ring-red-500 border-slate-300"
                checked={warningSigns.includes(sym)}
                onChange={() => handleWarningToggle(sym)}
              />
              <span className="font-bold leading-tight">{sym}</span>
            </label>
          ))}
          {customWarnings.map((sym) => (
            <label key={sym} className="flex items-start gap-1.5 text-xs text-slate-700 bg-white p-2 rounded-lg border border-red-200 shadow-sm cursor-pointer hover:bg-red-50 transition-colors">
              <input type="checkbox" className="mt-0.5 rounded text-red-600 focus:ring-red-500 border-slate-300"
                checked={warningSigns.includes(sym)}
                onChange={() => handleWarningToggle(sym)}
              />
              <span className="font-bold leading-tight">{sym}</span>
            </label>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <input 
            type="text" 
            placeholder="Tambah tanda bahaya lainnya..." 
            className="flex-1 rounded-lg border border-slate-300 shadow-sm p-2 text-xs focus:border-red-500 focus:ring-red-500 bg-white"
            value={customWarningText}
            onChange={(e) => setCustomWarningText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomWarning();
              }
            }}
          />
          <button 
            type="button" 
            onClick={handleAddCustomWarning}
            disabled={!customWarningText.trim()}
            className="shrink-0 px-3 py-2 bg-red-100 text-red-700 rounded-lg text-xs font-bold hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
          <label className="block text-xs font-bold text-emerald-900 mb-2.5">Checklist Kesiapan Discharge</label>
          <div className="space-y-1.5">
            {dischargeChecklistOptions.map((item) => (
              <label key={item.id} className="flex items-start gap-1.5 text-xs bg-white p-2 rounded-lg border border-emerald-100 cursor-pointer hover:bg-emerald-50/50">
                <input type="checkbox" className="mt-0.5 rounded border-slate-300 text-emerald-600" checked={formData.dischargeChecklist.includes(item.id)} onChange={() => handleChecklistToggle('dischargeChecklist', item.id)} />
                <span className="font-bold text-slate-700">{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
          <label className="block text-xs font-bold text-amber-900 mb-2.5">Checklist Edukasi Pasien/Pendamping</label>
          <div className="space-y-1.5">
            {educationChecklistOptions.map((item) => (
              <label key={item.id} className="flex items-start gap-1.5 text-xs bg-white p-2 rounded-lg border border-amber-100 cursor-pointer hover:bg-amber-50/50">
                <input type="checkbox" className="mt-0.5 rounded border-slate-300 text-amber-600" checked={formData.educationChecklist.includes(item.id)} onChange={() => handleChecklistToggle('educationChecklist', item.id)} />
                <span className="font-bold text-slate-700">{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}