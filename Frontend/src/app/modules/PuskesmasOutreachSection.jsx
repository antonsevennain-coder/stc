import React from 'react';
import { ChevronDown, PhoneOutgoing, Plus, Send, Trash2 } from 'lucide-react';
import { getPatientLaceSummary } from '../helpers';
import { createDefaultMedication, MEDICATION_ROUTE_OPTIONS } from '../medicationRoutes';

export default function PuskesmasOutreachSection({
  handleSubmitOutreach,
  selectedOutreachPatientId,
  setSelectedOutreachPatientId,
  filteredPatients,
  selectedOutreachPatient,
  isOutreachSpotlightVisible,
  getPatientOpenAlerts,
  getPatientLaceComponent,
  getPatientFollowUpStatus,
  outreachForm,
  setOutreachForm,
  outreachDecisionSupport,
  outreachFeedback,
  outreachSymptomOptions,
  toggleOutreachSymptom,
  isSubmittingOutreach,
  patientsNeedingAttention,
  canAddTherapyChange,
}) {
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100">
      <div id="puskesmas-outreach" className={`min-w-0 bg-white rounded-xl shadow-sm border overflow-hidden transition-all ${isOutreachSpotlightVisible ? 'border-teal-300 ring-2 ring-teal-100' : 'border-slate-200'}`}>
        <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
          <div className="min-w-0">
            <h2 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
              <PhoneOutgoing className="w-4 h-4 text-teal-500" /> Tindak Lanjut Puskesmas
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Tombol outreach membuka form ini untuk pasien yang dipilih. Setelah itu petugas menyimpan hasil telemonitoring, kunjungan, atau review obat di sini.</p>
          </div>
          <span className="self-start sm:self-auto text-[10px] bg-teal-100 text-teal-700 px-2 py-1 rounded-full font-bold whitespace-nowrap">Form outreach aktif</span>
        </div>

        <form onSubmit={handleSubmitOutreach} className="p-4 grid xl:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] gap-4">
          <div className="min-w-0 space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Pasien Target</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Pilih pasien, lalu isi parameter inti tanpa harus membuka semua detail klinis.</p>
                </div>
                {selectedOutreachPatient && (
                  <span className={`self-start rounded-full px-2 py-0.5 text-[9px] font-bold whitespace-nowrap ${selectedOutreachPatient.risk === 'TINGGI' ? 'bg-red-100 text-red-700' : selectedOutreachPatient.risk === 'SEDANG' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                    Risiko {selectedOutreachPatient.risk}
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Daftar Pasien</label>
                  <select value={selectedOutreachPatientId} onChange={(event) => setSelectedOutreachPatientId(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500">
                    {filteredPatients.map((patient) => (
                      <option key={patient.id} value={patient.id}>{patient.name} - {patient.diagnosis}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Jenis Tindak Lanjut</label>
                  <select value={outreachForm.outreachType} onChange={(event) => setOutreachForm((prev) => ({ ...prev, outreachType: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500">
                    <option>Telemonitoring</option>
                    <option>Review Obat</option>
                    <option>Koordinasi Keluarga</option>
                    <option>Kunjungan rumah terjadwal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Rencana Berikutnya</label>
                  <select value={outreachForm.nextAction} onChange={(event) => setOutreachForm((prev) => ({ ...prev, nextAction: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500">
                    <option>Tindak lanjut 24 jam</option>
                    <option>Tindak lanjut 48 jam</option>
                    <option>Edukasi ulang obat</option>
                    <option>Koordinasi kader</option>
                    <option>Rujuk ulang / konsultasi dokter</option>
                  </select>
                </div>
              </div>
            </div>

            {selectedOutreachPatient && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-[11px] min-w-0 overflow-hidden">
                <div className="flex flex-col gap-2 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 break-words min-w-0 text-[11px]">{selectedOutreachPatient.name}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 break-words">{selectedOutreachPatient.diagnosis}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 break-words">{selectedOutreachPatient.gender || '-'} • {selectedOutreachPatient.age} tahun • NIK {selectedOutreachPatient.nik}</p>
                    </div>
                    <p className="text-[10px] text-slate-500">Kontrol {selectedOutreachPatient.appointmentDate || '-'} {selectedOutreachPatient.appointmentTime || ''}</p>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    <div className="rounded-lg bg-white border border-slate-200 p-2">
                      <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">TD</p>
                      <p className="font-bold text-slate-900 mt-0.5">{selectedOutreachPatient.sys}/{selectedOutreachPatient.dia}</p>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-2">
                      <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">GDS</p>
                      <p className="font-bold text-slate-900 mt-0.5">{selectedOutreachPatient.gds}</p>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-2">
                      <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">GDP</p>
                      <p className="font-bold text-slate-900 mt-0.5">{selectedOutreachPatient.gdp ?? '-'}</p>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-2">
                      <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">Kolesterol</p>
                      <p className="font-bold text-slate-900 mt-0.5">{selectedOutreachPatient.cholesterol ?? '-'}</p>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-2">
                      <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">Alert</p>
                      <p className="font-bold text-slate-900 mt-0.5">{getPatientOpenAlerts(selectedOutreachPatient.id).length}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold break-words ${getPatientLaceComponent(selectedOutreachPatient, 'comorbidity') >= 3 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>Komorbid {getPatientLaceComponent(selectedOutreachPatient, 'comorbidity')}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold break-words ${getPatientLaceComponent(selectedOutreachPatient, 'emergencyVisits') >= 2 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>IGD {getPatientLaceComponent(selectedOutreachPatient, 'emergencyVisits')}</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold break-words bg-sky-100 text-sky-700">LACE {selectedOutreachPatient.laceScore ?? '-'}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold break-words ${getPatientFollowUpStatus(selectedOutreachPatient).tone}`}>{getPatientFollowUpStatus(selectedOutreachPatient).label}</span>
                </div>

                <details className="group rounded-lg border border-slate-200 bg-white">
                  <summary className="list-none cursor-pointer px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Detail Pasien</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 truncate">{getPatientLaceSummary(selectedOutreachPatient)}</p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="px-3 pb-3 space-y-2 text-[10px] text-slate-600 border-t border-slate-100">
                    <div className="pt-2 space-y-1.5">
                      <p>Fasilitas: <span className="font-medium text-slate-700 break-words">{selectedOutreachPatient.followUpFacility || '-'}</span></p>
                      <p>Pendamping: <span className="font-medium text-slate-700 break-words">{selectedOutreachPatient.caregiverName || '-'}</span></p>
                      <p>Alamat: <span className="font-medium text-slate-700 break-words">{selectedOutreachPatient.addressLine || '-'}</span></p>
                    </div>
                  </div>
                </details>
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-3">
            <div className="rounded-xl border border-teal-100 bg-teal-50 p-3">
              <p className="text-[10px] uppercase tracking-wider font-bold text-teal-700">Form Tindak Lanjut</p>
              <p className="text-[11px] text-teal-800 mt-0.5">Parameter inti selalu terbuka. Detail tambahan cukup dibuka saat memang diperlukan.</p>
            </div>

            <div className={`rounded-xl border p-3 ${outreachDecisionSupport.level === 'MERAH' ? 'border-red-200 bg-red-50' : outreachDecisionSupport.level === 'KUNING' ? 'border-amber-200 bg-amber-50' : 'border-emerald-200 bg-emerald-50'}`}>
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-2">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-slate-500">Rekomendasi CDSS Saat Ini</p>
                  <p className={`mt-1 text-[11px] font-black ${outreachDecisionSupport.level === 'MERAH' ? 'text-red-700' : outreachDecisionSupport.level === 'KUNING' ? 'text-amber-700' : 'text-emerald-700'}`}>{outreachDecisionSupport.title}</p>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-relaxed">{outreachDecisionSupport.recommendedAction}</p>
                </div>
                <div className="rounded-lg bg-white/80 border border-white px-2 py-1.5 text-[9px] text-slate-600">
                  <p className="font-bold text-slate-800">Tujuan eskalasi</p>
                  <p className="mt-0.5">{outreachDecisionSupport.escalationTarget}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {outreachDecisionSupport.recipients.map((recipient) => (
                  <span key={recipient} className="rounded-full border border-white bg-white/80 px-2 py-0.5 text-[9px] font-bold text-slate-700">{recipient}</span>
                ))}
              </div>
            </div>

            {outreachFeedback && (
              <div className={`rounded-lg px-3 py-2 text-[11px] ${outreachFeedback.toLowerCase().includes('berhasil') ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
                {outreachFeedback}
              </div>
            )}

            <div className="grid sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Sistolik</label>
                <input type="number" value={outreachForm.sys} onChange={(event) => setOutreachForm((prev) => ({ ...prev, sys: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" required />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Diastolik</label>
                <input type="number" value={outreachForm.dia} onChange={(event) => setOutreachForm((prev) => ({ ...prev, dia: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" required />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">GDS</label>
                <input type="number" value={outreachForm.gds} onChange={(event) => setOutreachForm((prev) => ({ ...prev, gds: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" required />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">GDP</label>
                <input type="number" value={outreachForm.gdp} onChange={(event) => setOutreachForm((prev) => ({ ...prev, gdp: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">HbA1c (%) - Opsional</label>
              <input type="number" step="0.1" value={outreachForm.hba1c} onChange={(event) => setOutreachForm((prev) => ({ ...prev, hba1c: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Kolesterol (mg/dL) - Opsional</label>
              <input type="number" value={outreachForm.cholesterol} onChange={(event) => setOutreachForm((prev) => ({ ...prev, cholesterol: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" />
            </div>

            <div className="grid sm:grid-cols-[0.8fr_1.2fr] gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Kepatuhan Obat</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {['Ya', 'Tidak'].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setOutreachForm((prev) => ({ ...prev, adherence: value, nonAdherenceReason: value === 'Ya' ? '' : prev.nonAdherenceReason }))}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${outreachForm.adherence === value ? value === 'Ya' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                    >
                      {value === 'Ya' ? 'Patuh' : 'Tidak patuh'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Alasan Tidak Patuh</label>
                <input type="text" value={outreachForm.nonAdherenceReason} onChange={(event) => setOutreachForm((prev) => ({ ...prev, nonAdherenceReason: event.target.value }))} disabled={outreachForm.adherence !== 'Tidak'} className="w-full rounded-lg border border-slate-200 bg-slate-50 disabled:bg-slate-100 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" placeholder="Cth: obat habis / lupa / takut efek samping" />
              </div>
            </div>

            <details className="group rounded-xl border border-slate-200 bg-slate-50" open>
              <summary className="list-none cursor-pointer px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Gejala & Catatan</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{outreachForm.symptoms.length ? `${outreachForm.symptoms.length} gejala dipilih` : 'Belum ada gejala dipilih'}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-3 pb-3 space-y-3 border-t border-slate-200">
                <div className="pt-3">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Gejala Saat Tindak Lanjut</label>
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-1.5">
                    {outreachSymptomOptions.map((symptom) => (
                      <button
                        key={symptom}
                        type="button"
                        onClick={() => toggleOutreachSymptom(symptom)}
                        className={`min-w-0 rounded-lg border px-2 py-1.5 text-[11px] text-left break-words transition-colors ${outreachForm.symptoms.includes(symptom) ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                      >
                        {symptom}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Catatan Outreach</label>
                  <textarea value={outreachForm.notes} onChange={(event) => setOutreachForm((prev) => ({ ...prev, notes: event.target.value }))} className="w-full min-h-[60px] rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] outline-none focus:border-teal-500" placeholder="Catat hasil telepon, edukasi, dan keputusan tindak lanjut." />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Edukasi Tindak Lanjut</label>
                  <textarea value={outreachForm.educationNotes} onChange={(event) => setOutreachForm((prev) => ({ ...prev, educationNotes: event.target.value }))} className="w-full min-h-[60px] rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] outline-none focus:border-teal-500" placeholder="Catat edukasi tambahan dari Puskesmas: obat, diet, aktivitas, kontrol, tanda bahaya." />
                </div>
              </div>
            </details>

            <details className="group rounded-xl border border-slate-200 bg-white" open={outreachForm.additionalMedications.length > 0}>
              <summary className="list-none cursor-pointer px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Resep Tambahan Puskesmas</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {canAddTherapyChange ? 'Tambahkan obat baru untuk dimasukkan ke regimen pasien dan jejak perubahan terapi.' : 'Fitur terapi tambahan belum tersedia.'}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-3 pb-3 border-t border-slate-100 space-y-3">
                <div className="pt-3 flex items-center justify-between gap-2">
                  <p className="text-[10px] text-slate-500">Obat yang ditambahkan di sini akan diberi penanda sumber Puskesmas.</p>
                  <button
                    type="button"
                    disabled={!canAddTherapyChange}
                    onClick={() => setOutreachForm((prev) => ({
                      ...prev,
                      additionalMedications: [...prev.additionalMedications, createDefaultMedication()],
                    }))}
                    className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-1.5 text-[11px] font-bold text-teal-700 transition-colors hover:bg-teal-100 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <span className="inline-flex items-center gap-1"><Plus className="w-3 h-3" /> Tambah obat</span>
                  </button>
                </div>

                {outreachForm.additionalMedications.length === 0 && (
                  <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500">
                    Belum ada resep tambahan dari Puskesmas pada kunjungan ini.
                  </div>
                )}

                {outreachForm.additionalMedications.map((medication, index) => (
                  <div key={`additional-medication-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Obat tambahan {index + 1}</p>
                      <button
                        type="button"
                        onClick={() => setOutreachForm((prev) => ({
                          ...prev,
                          additionalMedications: prev.additionalMedications.filter((_, medicationIndex) => medicationIndex !== index),
                        }))}
                        className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 transition-colors hover:bg-rose-100"
                      >
                        <span className="inline-flex items-center gap-1"><Trash2 className="w-3 h-3" /> Hapus</span>
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-1">Nama obat</label>
                        <input type="text" value={medication.name} onChange={(event) => setOutreachForm((prev) => ({
                          ...prev,
                          additionalMedications: prev.additionalMedications.map((item, medicationIndex) => medicationIndex === index ? { ...item, name: event.target.value } : item),
                        }))} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500" placeholder="Cth: Metformin" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-1">Dosis</label>
                        <input type="text" value={medication.dose} onChange={(event) => setOutreachForm((prev) => ({
                          ...prev,
                          additionalMedications: prev.additionalMedications.map((item, medicationIndex) => medicationIndex === index ? { ...item, dose: event.target.value } : item),
                        }))} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500" placeholder="Cth: 500 mg" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-1">Frekuensi</label>
                        <input type="text" value={medication.freq} onChange={(event) => setOutreachForm((prev) => ({
                          ...prev,
                          additionalMedications: prev.additionalMedications.map((item, medicationIndex) => medicationIndex === index ? { ...item, freq: event.target.value } : item),
                        }))} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500" placeholder="Cth: 2x1" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-1">Waktu</label>
                        <input type="text" value={medication.time} onChange={(event) => setOutreachForm((prev) => ({
                          ...prev,
                          additionalMedications: prev.additionalMedications.map((item, medicationIndex) => medicationIndex === index ? { ...item, time: event.target.value } : item),
                        }))} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500" placeholder="Cth: Pagi dan malam" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-1">Durasi</label>
                        <input type="text" value={medication.duration} onChange={(event) => setOutreachForm((prev) => ({
                          ...prev,
                          additionalMedications: prev.additionalMedications.map((item, medicationIndex) => medicationIndex === index ? { ...item, duration: event.target.value } : item),
                        }))} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500" placeholder="Cth: 30 hari" />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-1">Rute</label>
                        <select value={medication.route} onChange={(event) => setOutreachForm((prev) => ({
                          ...prev,
                          additionalMedications: prev.additionalMedications.map((item, medicationIndex) => medicationIndex === index ? { ...item, route: event.target.value } : item),
                        }))} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500">
                          {MEDICATION_ROUTE_OPTIONS.map((route) => <option key={route} value={route}>{route}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </details>

            <details className="group rounded-xl border border-slate-200 bg-white">
              <summary className="list-none cursor-pointer px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Parameter Tambahan</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">GDP, nadi, dan berat hanya dibuka saat dibutuhkan.</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-3 pb-3 border-t border-slate-100">
                <div className="pt-3 grid sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">GDP</label>
                    <input type="number" value={outreachForm.gdp} onChange={(event) => setOutreachForm((prev) => ({ ...prev, gdp: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" placeholder="Opsional" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Nadi</label>
                    <input type="number" value={outreachForm.pulse} onChange={(event) => setOutreachForm((prev) => ({ ...prev, pulse: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Berat</label>
                    <input type="number" step="0.1" value={outreachForm.weight} onChange={(event) => setOutreachForm((prev) => ({ ...prev, weight: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-teal-500 focus:bg-white" />
                  </div>
                </div>
              </div>
            </details>

            <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between mt-2">
              <div className="text-[10px] text-slate-500">
                Entri ini akan masuk sebagai evaluasi pasien dengan sumber Puskesmas dan memicu CDSS bila nilai melewati ambang aman.
              </div>
              <button type="submit" disabled={isSubmittingOutreach || !selectedOutreachPatient} className="rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-bold px-4 py-2 text-[11px] transition-colors inline-flex items-center gap-1.5 justify-center">
                <Send className="w-3.5 h-3.5" />
                {isSubmittingOutreach ? 'Menyimpan...' : 'Simpan Tindak Lanjut'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <aside className="min-w-0 space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 min-w-0">
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2">Pasien Prioritas Hari Ini</p>
          <div className="space-y-2">
            {patientsNeedingAttention.length ? patientsNeedingAttention.map((patient) => (
              <button key={patient.id} type="button" onClick={() => setSelectedOutreachPatientId(String(patient.id))} className={`w-full text-left rounded-lg border p-2 transition-colors min-w-0 ${String(patient.id) === selectedOutreachPatientId ? 'border-teal-200 bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 min-w-0">
                  <p className="font-bold text-xs text-slate-900 break-words min-w-0">{patient.name}</p>
                  <span className={`self-start sm:self-auto text-[9px] px-1.5 py-0.5 rounded-full font-bold whitespace-nowrap ${patient.risk === 'TINGGI' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{patient.risk}</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5 break-words">{patient.diagnosis}</p>
                <p className="text-[10px] text-slate-600 mt-1">Alert aktif: {getPatientOpenAlerts(patient.id).length} • LACE {patient.laceScore}</p>
              </button>
            )) : <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-500">Tidak ada pasien prioritas tambahan.</div>}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 min-w-0">
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2">Panduan Aksi</p>
          <div className="space-y-2 text-[11px]">
            {[
              ['Telemonitoring', 'Gunakan untuk pasien stabil dengan kebutuhan cek vital dan kepatuhan.'],
              ['Review obat', 'Pastikan regimen dipahami, obat tersedia, dan tidak ada efek samping berat.'],
              ['Koordinasi keluarga', 'Aktifkan pendamping bila ada gap kepatuhan atau kontrol terlewat.'],
              ['Kunjungan rumah', 'Prioritaskan pada pasien risiko tinggi, keterbatasan mobilitas, atau alert merah.'],
            ].map(([title, description]) => (
              <div key={title} className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <p className="font-bold text-slate-900">{title}</p>
                <p className="text-slate-500 mt-0.5">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}