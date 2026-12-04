import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle, CheckSquare, Info, PhoneOutgoing, Printer, ShieldAlert } from 'lucide-react';
import { subangReferralHospitals } from '../constants';
import { statusTunggu } from '../alertTiming';

export default function PuskesmasAlertsSection({
  merahAlerts,
  kuningAlerts,
  referralSection,
  alertCards,
  totalAlertCards,
  getReferralDraft,
  getAlertCommunicationHistory,
  workflowSaveState,
  updateReferralDraft,
  getCommunicationStatusMeta,
  focusOutreachForm,
  onRequestResolveAlert,
  episodePerPasien = new Map(),
  waktuSekarang = new Date(),
  jumlahAlertLewatBatas = 0,
  handleEscalateHospitalReferral,
  handlePrintReferralLetter,
  alertResolutionRate,
  recentCommunicationLogs,
  alertPage,
  alertTotalPages,
  onAlertPageChange,
  visibleAlertPages,
  alertPageSize,
  onAlertPageSizeChange,
  pageSizeOptions,
}) {
  const [referralSearchTerms, setReferralSearchTerms] = useState({});

  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
      <div className="space-y-4">
        <div id="puskesmas-alerts" className="bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
            <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-500" /> Alert dan Tindak Lanjut
            </h2>
            <div className="flex items-center gap-1.5">
              <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">{merahAlerts.length} Merah</span>
              <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold">{kuningAlerts.length} Kuning</span>
              {jumlahAlertLewatBatas > 0 && (
                <span className="text-xs bg-rose-600 text-white px-2 py-0.5 rounded-full font-bold" title="MERAH lebih dari 1 jam atau KUNING lebih dari 24 jam belum ditutup">{jumlahAlertLewatBatas} lewat batas waktu</span>
              )}
            </div>
          </div>
          <div className="divide-y divide-slate-100 bg-white">
            {totalAlertCards === 0 ? (
              <div className="p-8 text-center text-slate-500 flex flex-col items-center">
                <CheckCircle className="w-12 h-12 text-green-300 mb-2" />
                <p className="font-medium">Tidak ada alert yang cocok dengan filter saat ini.</p>
              </div>
            ) : (
              alertCards.map((alertCard) => {
              const alertAction = alertCard.actionMeta;
              const referralDraft = getReferralDraft(alertCard);
              const alertCommunicationHistory = getAlertCommunicationHistory(alertCard.primaryAlert);
              const saveState = workflowSaveState[alertCard.patientId];
              const isGroupedEmergency = alertCard.alerts.length > 1 && alertAction.actionType === 'REFER_TO_HOSPITAL';
              const selectedHospitalMeta = subangReferralHospitals.find((hospital) => hospital.name === referralDraft.hospitalName) || null;
              const tunggu = statusTunggu(alertCard.alerts, waktuSekarang);
              const episode = episodePerPasien.get(String(alertCard.patientId)) || null;

              return (
                <div key={alertCard.id} className={`p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 transition-colors hover:bg-slate-50 ${alertCard.level === 'MERAH' ? 'bg-red-50/30' : ''}`}>
                  <div className={`p-2.5 rounded-full shrink-0 ${alertCard.level === 'MERAH' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'}`}>
                    {alertCard.level === 'MERAH' ? <AlertTriangle className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="font-bold text-slate-900 truncate">{alertCard.patientName}</h3>
                      <span className="text-xs text-slate-500 bg-white border px-1.5 py-0.5 rounded shadow-sm">{alertCard.timestamp}</span>
                      {isGroupedEmergency && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">{alertCard.alerts.length} emergensi digabung</span>}
                      {tunggu && (
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-bold ${tunggu.lewatBatas ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                          title={`Batas respons ${alertCard.level}: ${tunggu.batasJam} jam sejak alert masuk (jam kalender)`}
                        >
                          Menunggu {tunggu.label}{tunggu.lewatBatas ? ` · lewat batas ${tunggu.batasJam} jam` : ''}
                        </span>
                      )}
                      {episode && (
                        <span className="text-xs bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded-full font-bold" title="Algoritma klinis: tangani sebagai satu episode perburukan, asesmen menyeluruh sebelum menutup">
                          Episode perburukan · {episode.jumlah} alert/24 jam
                        </span>
                      )}
                    </div>
                    {alertCard.alerts.length === 1 ? (
                      <p className={`text-xs font-semibold leading-snug ${alertCard.level === 'MERAH' ? 'text-red-700' : 'text-yellow-700'}`}>
                        {alertCard.primaryAlert.message}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {alertCard.alerts.map((item) => (
                          <div key={item.id} className="rounded-xl border border-red-100 bg-white/80 px-3 py-2.5">
                            <p className="text-[13px] font-semibold leading-snug text-red-700">{item.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <Info className="w-3 h-3" /> Dipicu oleh: {alertCard.source}
                    </p>
                    <div className="mt-3 space-y-2">
                      <div className={`rounded-xl border px-3 py-2.5 text-[13px] ${alertAction.actionType === 'REFER_TO_HOSPITAL' ? 'border-red-200 bg-red-50 text-red-800' : alertAction.actionType === 'CALL_PATIENT' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-slate-200 bg-white text-slate-700'}`}>
                        <p className="text-[11px] uppercase tracking-wider font-bold mb-1">Tindakan</p>
                        <p className="font-semibold leading-snug">{alertAction.recommendedAction}</p>
                        <p className="text-xs mt-1 opacity-80">Tujuan eskalasi: {alertAction.escalationTarget}</p>
                      </div>
                      {alertAction.actionType === 'REFER_TO_HOSPITAL' && (
                        <div className="rounded-xl border border-slate-200 bg-white px-3 py-3">
                          <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-2">Tujuan Rujukan RS</p>
                          <div className="mb-2">
                            <input
                              value={referralSearchTerms[alertCard.draftKey] || ''}
                              onChange={(event) => setReferralSearchTerms((prev) => ({
                                ...prev,
                                [alertCard.draftKey]: event.target.value,
                              }))}
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] outline-none focus:border-red-400 focus:bg-white"
                              placeholder="Cari nama / kode / tipe / alamat RS"
                            />
                          </div>
                          {(() => {
                            const hospitalQuery = (referralSearchTerms[alertCard.draftKey] || '').trim().toLowerCase();
                            const normalizedPatientDistrict = (alertCard.patientDistrict || '').toLowerCase();
                            const filteredHospitals = (hospitalQuery
                              ? subangReferralHospitals.filter((hospital) => `${hospital.code || ''} ${hospital.name} ${hospital.type || ''} ${hospital.hospitalClass || ''} ${hospital.district || ''} ${hospital.address || ''}`.toLowerCase().includes(hospitalQuery))
                              : subangReferralHospitals)
                              .slice()
                              .sort((left, right) => {
                                const leftPriority = normalizedPatientDistrict && left.district?.toLowerCase() === normalizedPatientDistrict ? 0 : 1;
                                const rightPriority = normalizedPatientDistrict && right.district?.toLowerCase() === normalizedPatientDistrict ? 0 : 1;
                                return leftPriority - rightPriority || left.name.localeCompare(right.name);
                              });

                            return (
                          <>
                          {alertCard.patientDistrict && (
                            <div className="mb-2 flex flex-wrap gap-2 text-xs font-bold">
                              <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700 ring-1 ring-red-200">Prioritas dekat: Kec. {alertCard.patientDistrict}</span>
                            </div>
                          )}
                          <div className="grid gap-2 sm:grid-cols-2">
                            <select
                              value={referralDraft.hospitalName}
                              onChange={(event) => {
                                const selectedHospital = subangReferralHospitals.find((item) => item.name === event.target.value);
                                updateReferralDraft(alertCard.draftKey, {
                                  hospitalName: event.target.value,
                                  unitName: selectedHospital?.unit || referralDraft.unitName,
                                  contactNumber: selectedHospital?.phone || referralDraft.contactNumber,
                                  address: selectedHospital?.address || referralDraft.address,
                                });
                              }}
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] outline-none focus:border-red-400 focus:bg-white"
                            >
                              {filteredHospitals.map((hospital) => (
                                <option key={hospital.name} value={hospital.name}>{hospital.code ? `${hospital.code} • ` : ''}{hospital.name} {hospital.district ? `• ${hospital.district}` : ''}</option>
                              ))}
                            </select>
                            <input value={referralDraft.unitName} onChange={(event) => updateReferralDraft(alertCard.draftKey, { unitName: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] outline-none focus:border-red-400 focus:bg-white" placeholder="Unit tujuan / poli / IGD" />
                            <input value={referralDraft.contactNumber} onChange={(event) => updateReferralDraft(alertCard.draftKey, { contactNumber: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] outline-none focus:border-red-400 focus:bg-white" placeholder="Kontak tujuan" />
                            <input value={referralDraft.transportPlan} onChange={(event) => updateReferralDraft(alertCard.draftKey, { transportPlan: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] outline-none focus:border-red-400 focus:bg-white" placeholder="Transport ambulans / keluarga" />
                          </div>
                          </>
                            );
                          })()}
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-[13px] text-slate-700">
                            <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Alamat RS Tujuan</p>
                            <p className="mt-2 font-bold text-slate-900">{referralDraft.hospitalName}</p>
                            <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                              <span className="rounded-full bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">{selectedHospitalMeta?.type || 'RS'}</span>
                              <span className="rounded-full bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">Tipe {selectedHospitalMeta?.hospitalClass || '-'}</span>
                              <span className="rounded-full bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">Kec. {selectedHospitalMeta?.district || '-'}</span>
                            </div>
                            <p className="mt-2 text-xs leading-relaxed text-slate-600">{referralDraft.address || 'Alamat belum tersedia.'}</p>
                            <p className="mt-1 text-xs font-bold text-slate-700">Telepon: {referralDraft.contactNumber || selectedHospitalMeta?.phone || '-'}</p>
                          </div>
                        </div>
                      )}
                      {alertAction.recipients.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {alertAction.recipients.map((recipient) => (
                            <span key={`${alertCard.id}-${recipient}`} className="rounded-full bg-white border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600">{recipient}</span>
                          ))}
                        </div>
                      )}
                      {alertCommunicationHistory.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                          <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Jejak Notifikasi</p>
                          <div className="mt-2 space-y-1.5 text-[13px] text-slate-600">
                            {alertCommunicationHistory.map((entry) => {
                              const statusMeta = getCommunicationStatusMeta(entry.status);
                              return (
                                <div key={entry.id} className="flex items-center justify-between gap-2">
                                  <p><span className="font-bold text-slate-700">{entry.type === 'REFERRAL' ? 'Rujukan' : 'Notif'}</span> ke {entry.target || entry.to} · {entry.timestamp}</p>
                                  <span className={`rounded-full px-2 py-1 text-xs font-bold ${statusMeta.tone}`}>{statusMeta.label}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {saveState?.message && (
                        <p className={`text-[13px] ${saveState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-emerald-600'}`}>{saveState.message}</p>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 w-full sm:w-auto mt-2 sm:mt-0 flex flex-col gap-2">
                    {alertAction.actionType === 'REFER_TO_HOSPITAL' && (
                      <button onClick={() => handleEscalateHospitalReferral(alertCard)} className="w-full sm:w-auto px-3 py-2 text-[13px] font-bold bg-red-50 border border-red-200 rounded-lg shadow-sm hover:bg-red-100 hover:text-red-800 transition-colors flex items-center justify-center gap-1 text-red-700">
                        <ArrowRight className="w-3.5 h-3.5" /> Rujuk ke {alertAction.escalationTarget || 'RS'}
                      </button>
                    )}
                    {alertAction.actionType === 'REFER_TO_HOSPITAL' && (
                      <button onClick={() => handlePrintReferralLetter(alertCard)} className="w-full sm:w-auto px-3 py-2 text-[13px] font-bold bg-white border border-slate-300 rounded-lg shadow-sm hover:bg-slate-50 hover:text-slate-900 transition-colors flex items-center justify-center gap-1 text-slate-700">
                        <Printer className="w-3.5 h-3.5" /> Cetak Surat Rujukan
                      </button>
                    )}
                    <button onClick={() => focusOutreachForm(alertCard.patientId)} className="w-full sm:w-auto px-3 py-2 text-[13px] font-bold bg-teal-50 border border-teal-200 rounded-lg shadow-sm hover:bg-teal-100 hover:text-teal-800 transition-colors flex items-center justify-center gap-1 text-teal-700">
                      <PhoneOutgoing className="w-3.5 h-3.5" /> Tindak Lanjut
                    </button>
                    <button
                      onClick={() => onRequestResolveAlert(alertCard.alerts, alertCard.patientName)}
                      className="w-full sm:w-auto px-3 py-2 text-[13px] font-bold bg-white border border-slate-300 rounded-lg shadow-sm hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 transition-colors flex items-center justify-center gap-1 text-slate-700"
                    >
                      <CheckSquare className="w-3.5 h-3.5" /> {alertCard.alerts.length > 1 ? 'Tandai Semua Selesai' : 'Tandai Selesai'}
                    </button>
                  </div>
                </div>
              );
              })
            )}
          </div>
          {totalAlertCards > 0 && (
            <div className="border-t border-slate-200 bg-slate-50 px-4 py-4 sm:px-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <p className="text-[13px] text-slate-500">
                  Menampilkan {((alertPage - 1) * alertPageSize) + 1}-{Math.min(alertPage * alertPageSize, totalAlertCards)} dari {totalAlertCards} alert.
                </p>
                <label className="flex items-center gap-2 text-[13px] text-slate-500">
                  <span>Item per halaman</span>
                  <select
                    value={alertPageSize}
                    onChange={(event) => {
                      onAlertPageSizeChange(Number(event.target.value));
                      onAlertPageChange(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-[13px] font-bold text-slate-700 outline-none focus:border-orange-400"
                  >
                    {pageSizeOptions.map((option) => (
                      <option key={`alert-page-size-${option}`} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
              {alertTotalPages > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAlertPageChange((page) => Math.max(1, page - 1))}
                    disabled={alertPage === 1}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Sebelumnya
                  </button>
                  {visibleAlertPages.map((page) => (
                    <button
                      key={`alert-page-${page}`}
                      type="button"
                      onClick={() => onAlertPageChange(page)}
                      className={`min-w-8 rounded-xl px-2.5 py-1.5 text-[13px] font-bold transition-colors ${alertPage === page ? 'bg-orange-500 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'}`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onAlertPageChange((page) => Math.min(alertTotalPages, page + 1))}
                    disabled={alertPage === alertTotalPages}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Berikutnya
                  </button>
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {referralSection ? referralSection : null}
      </div>

      <aside className="space-y-4">
        <div className="bg-cyan-50/80 rounded-2xl border border-cyan-100 shadow-sm p-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Distribusi Alert</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-red-50 border border-red-100 p-3">
                <p className="text-xs uppercase tracking-wider font-bold text-red-600">Merah</p>
                <p className="text-xl font-black text-red-700 mt-0.5">{merahAlerts.length}</p>
              </div>
              <div className="rounded-xl bg-yellow-50 border border-yellow-100 p-3">
                <p className="text-xs uppercase tracking-wider font-bold text-yellow-600">Kuning</p>
                <p className="text-xl font-black text-yellow-700 mt-0.5">{kuningAlerts.length}</p>
              </div>
              <div className="rounded-xl bg-green-50 border border-green-100 p-3 col-span-2">
                <p className="text-xs uppercase tracking-wider font-bold text-green-600">Tingkat penyelesaian</p>
                <p className="text-xl font-black text-green-700 mt-0.5">{alertResolutionRate}%</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-3">Aturan Triage</p>
            <div className="space-y-2 text-[13px]">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="font-bold text-slate-900">Alert merah</p>
                <p className="text-slate-500 mt-0.5">Prioritaskan outreach segera. Bila rekomendasi CDSS menunjukkan rujuk RS/IGD, aktifkan rujukan dan informasikan keluarga.</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="font-bold text-slate-900">Alert kuning</p>
                <p className="text-slate-500 mt-0.5">Jadwalkan tindak lanjut cepat, telepon pasien, dan konfirmasi kepatuhan obat serta rencana kontrol.</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Notifikasi & Rujukan Otomatis</p>
              <span className="text-[11px] bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full font-bold">{recentCommunicationLogs.length} terbaru</span>
            </div>
            <div className="space-y-2 text-[13px]">
              {recentCommunicationLogs.length > 0 ? recentCommunicationLogs.map((entry) => (
                <div key={entry.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-900">{entry.type === 'REFERRAL' ? 'Rujukan' : 'Notifikasi'} ke {entry.target || entry.to}</p>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${getCommunicationStatusMeta(entry.status).tone}`}>{getCommunicationStatusMeta(entry.status).label}</span>
                      <span className="text-[11px] text-slate-500">{entry.timestamp}</span>
                    </div>
                  </div>
                  <p className="text-slate-500 mt-1">Pasien: {entry.patient}</p>
                  <p className="text-slate-600 mt-1 leading-relaxed">{entry.detail}</p>
                </div>
              )) : <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-500">Belum ada log notifikasi atau rujukan otomatis.</div>}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}