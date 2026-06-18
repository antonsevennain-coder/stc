import React from 'react';
import { Activity, Printer } from 'lucide-react';
import { formatPatientAddress, getPatientLaceSummary } from '../helpers';

export default function RsReportsSection({
  printHeader,
  rsReportRiskFilter,
  setRsReportRiskFilter,
  rsReportWorkflowFilter,
  setRsReportWorkflowFilter,
  rsReportFacilityFilter,
  setRsReportFacilityFilter,
  rsReportPatients,
  rsReportFacilityOptions,
  rsReportRiskSummary,
  rsReportPatientsByFacility,
  getRsWorkflowStatus,
}) {
  const reportDate = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="report-print-root bg-cyan-50/80 p-4 rounded-2xl border border-cyan-100 print:bg-white print:border-none print:p-0">
      <div className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-4 print:block print:max-w-none">
        <div className="space-y-4">
          <div className="hidden print:block border-b-2 border-slate-800 pb-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-slate-800 p-2.5 rounded-lg"><Activity className="w-6 h-6 text-white" /></div>
              <div>
                <h1 className="text-xl font-black text-slate-900 tracking-tight">{printHeader.hospitalName}</h1>
                <p className="text-xs text-slate-600 font-medium">Laporan Rekap Discharge & Transisi Pasien</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{printHeader.roleLabel} • {printHeader.officerName} • Ext {printHeader.extension}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Filter cetak: Risiko {rsReportRiskFilter === 'ALL' ? 'Semua' : rsReportRiskFilter} • Workflow {rsReportWorkflowFilter === 'ALL' ? 'Semua' : rsReportWorkflowFilter} • Fasilitas {rsReportFacilityFilter === 'ALL' ? 'Semua' : rsReportFacilityFilter}</p>
              </div>
            </div>
          </div>

          <div className="hidden print:block print:shadow-none border border-slate-300 rounded-none bg-white overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-300 bg-slate-100">
              <h3 className="text-sm font-black text-slate-900">Tabel Rekap Discharge Pasien</h3>
              <p className="text-[10px] text-slate-600 mt-0.5">Ringkasan operasional untuk cetak laporan discharge dan transisi pasien.</p>
            </div>
            <table className="w-full text-left text-[11px] text-slate-700 border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-300">
                  <th className="px-2.5 py-1.5 font-bold">Pasien</th>
                  <th className="px-2.5 py-1.5 font-bold">Domisili</th>
                  <th className="px-2.5 py-1.5 font-bold">Diagnosis</th>
                  <th className="px-2.5 py-1.5 font-bold">LACE</th>
                  <th className="px-2.5 py-1.5 font-bold">Follow-Up</th>
                  <th className="px-2.5 py-1.5 font-bold">Workflow</th>
                </tr>
              </thead>
              <tbody>
                {rsReportPatients.map((patient) => {
                  const workflowStatus = getRsWorkflowStatus(patient);

                  return (
                    <tr key={`print-${patient.id}`} className="border-b border-slate-200 align-top">
                      <td className="px-2.5 py-2">
                        <p className="font-bold text-slate-900">{patient.name}</p>
                        <p className="mt-0.5 text-[9px] text-slate-500">NIK: {patient.nik}</p>
                        <p className="mt-0.5 text-[9px] text-slate-500">HP: {patient.phone || '-'}</p>
                      </td>
                      <td className="px-2.5 py-2">
                        <p>{formatPatientAddress(patient) || '-'}</p>
                        <p className="mt-0.5 text-[9px] text-slate-500">Pendamping: {patient.caregiverName || '-'} {patient.caregiverPhone ? `(${patient.caregiverPhone})` : ''}</p>
                      </td>
                      <td className="px-2.5 py-2">
                        <div className="max-w-[14rem] break-words whitespace-normal">
                          <p className="font-semibold leading-relaxed text-slate-900">{patient.diagnosis}</p>
                          <p className="mt-0.5 text-[9px] leading-relaxed text-slate-500">{patient.diagnosisDetail || patient.secondaryDiagnosis || '-'}</p>
                        </div>
                      </td>
                      <td className="px-2.5 py-2">
                        <p className="font-bold text-slate-900">{patient.laceScore ?? '-'} • {patient.risk || '-'}</p>
                        <p className="mt-0.5 text-[9px] text-slate-500">{getPatientLaceSummary(patient)}</p>
                        <p className="mt-0.5 text-[9px] text-slate-500">MRS {patient.mrsDate || '-'} | KRS {patient.krsDate || '-'} | LOS {patient.los || '-'} hr</p>
                      </td>
                      <td className="px-2.5 py-2">
                        <div className="max-w-[14rem] break-words whitespace-normal">
                          <p className="font-semibold leading-relaxed text-slate-900">{patient.followUpFacility || '-'}</p>
                          <p className="mt-0.5 text-[9px] leading-relaxed text-slate-500">Kontrol: {patient.appointmentDate || '-'} {patient.appointmentTime || ''}</p>
                        </div>
                        {patient.followUpOverrideReason && <p className="mt-0.5 text-[9px] text-amber-700">Override: {patient.followUpOverrideReason}</p>}
                      </td>
                      <td className="px-2.5 py-2">
                        <p className="font-semibold text-slate-900">{workflowStatus.label}</p>
                        <p className="mt-0.5 text-[9px] text-slate-500">{workflowStatus.note}</p>
                      </td>
                    </tr>
                  );
                })}
                {rsReportPatients.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-2.5 py-4 text-center text-slate-500">Belum ada data discharge untuk dicetak.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 print:hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Laporan Discharge</p>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">Rekap discharge dan transisi pasien</h3>
                <p className="text-[11px] text-slate-500 mt-1">{printHeader.hospitalName} • {printHeader.roleLabel} • Ext {printHeader.extension}</p>
              </div>
              <button type="button" onClick={() => window.print()} className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 text-xs font-bold transition-colors inline-flex items-center justify-center gap-2 print:hidden w-full lg:w-auto">
                <Printer className="w-3.5 h-3.5" /> Cetak Laporan
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-2.5 mb-4">
              <select value={rsReportRiskFilter} onChange={(event) => setRsReportRiskFilter(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-blue-500">
                <option value="ALL">Semua risiko</option>
                <option value="TINGGI">Risiko tinggi</option>
                <option value="SEDANG">Risiko sedang</option>
                <option value="RENDAH">Risiko rendah</option>
              </select>
              <select value={rsReportWorkflowFilter} onChange={(event) => setRsReportWorkflowFilter(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-blue-500">
                <option value="ALL">Semua workflow</option>
                <option value="draft_handoff">Draf serah terima</option>
                <option value="resume_completed">Resume selesai</option>
                <option value="ready_transition">Siap transisi</option>
                <option value="sync_pending">Menunggu sinkronisasi</option>
                <option value="awaiting_puskesmas">Perlu konfirmasi Puskesmas</option>
                <option value="followup_active">Tindak lanjut berjalan</option>
                <option value="closed">Kasus ditutup</option>
              </select>
              <select value={rsReportFacilityFilter} onChange={(event) => setRsReportFacilityFilter(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-blue-500">
                <option value="ALL">Semua fasilitas</option>
                {rsReportFacilityOptions.map((facility) => (
                  <option key={facility} value={facility}>{facility}</option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              {rsReportRiskSummary.map((item) => (
                <div key={item.risk} className={`rounded-xl border p-3 ${item.risk === 'TINGGI' ? 'bg-rose-50 border-rose-100' : item.risk === 'SEDANG' ? 'bg-amber-50 border-amber-100' : 'bg-emerald-50 border-emerald-100'}`}>
                  <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">Risiko {item.risk}</p>
                  <p className="text-xl font-black text-slate-900 mt-0.5">{item.total}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden print:hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <h3 className="text-xs font-bold text-slate-900">Status Workflow Discharge</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Pantau status tiap pasien dari resume, sinkronisasi, hingga follow-up.</p>
            </div>
            <div className="divide-y divide-slate-100">
              {rsReportPatients.map((patient) => {
                const workflowStatus = getRsWorkflowStatus(patient);

                return (
                  <div key={patient.id} className="px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{patient.name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{patient.diagnosis} • {patient.followUpFacility || 'Fasilitas belum diisi'}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{workflowStatus.note}</p>
                      {patient.followUpOverrideReason && <p className="text-[10px] text-amber-700 mt-0.5">Override: {patient.followUpOverrideReason}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${workflowStatus.tone}`}>{workflowStatus.label}</span>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 text-[9px] font-bold">{getPatientLaceSummary(patient)}</span>
                    </div>
                  </div>
                );
              })}
              {rsReportPatients.length === 0 && <div className="px-4 py-6 text-center text-[11px] text-slate-500">Tidak ada data discharge yang cocok dengan filter laporan.</div>}
            </div>
          </div>

          <div className="hidden print:block mt-6 pt-4 border-t border-slate-300">
            <div className="grid grid-cols-2 gap-6 text-[11px] text-slate-700">
              <div>
                <p>Tanggal cetak: {reportDate}</p>
                <p className="mt-1">Jumlah pasien pada laporan: {rsReportPatients.length}</p>
              </div>
              <div className="text-center">
                <p>Subang, {reportDate}</p>
                <p className="mt-16 font-bold underline">{printHeader.officerName}</p>
                <p className="text-[9px] text-slate-500 mt-0.5">{printHeader.roleLabel} • Ext {printHeader.extension}</p>
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-4 print:mt-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 print:hidden">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-3">Distribusi Fasilitas Follow-Up</p>
            <div className="space-y-2.5">
              {rsReportPatientsByFacility.map(([facility, total]) => (
                <div key={facility} className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2.5">
                  <div>
                    <p className="text-[11px] font-bold text-slate-900">{facility}</p>
                    <p className="text-[9px] text-slate-500 mt-0.5">Tujuan kontrol / rujuk balik</p>
                  </div>
                  <span className="text-lg font-black text-slate-900">{total}</span>
                </div>
              ))}
              {rsReportPatientsByFacility.length === 0 && <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500">Belum ada distribusi fasilitas follow-up.</div>}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 print:hidden">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-3">Catatan Laporan</p>
            <div className="space-y-2.5 text-[11px]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="font-bold text-slate-900">Resume tersinkron</p>
                <p className="text-slate-500 mt-0.5">Prioritaskan verifikasi lintas layanan untuk status di luar draf.</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="font-bold text-slate-900">Fokus risiko tinggi</p>
                <p className="text-slate-500 mt-0.5">Kombinasi status workflow & LACE untuk menilai kesiapan pulang.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}