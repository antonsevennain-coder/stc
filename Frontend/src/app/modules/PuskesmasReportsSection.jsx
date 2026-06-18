import React from 'react';
import { Activity, Eye, PhoneOutgoing, Printer } from 'lucide-react';
import { getPatientLaceSummary } from '../helpers';

export default function PuskesmasReportsSection({
  puskesmasPrintHeader,
  puskesmasReportRiskFilter,
  setPuskesmasReportRiskFilter,
  puskesmasReportStatusFilter,
  setPuskesmasReportStatusFilter,
  puskesmasReportPostClosedActivityFilter,
  setPuskesmasReportPostClosedActivityFilter,
  puskesmasReportFacilityFilter,
  setPuskesmasReportFacilityFilter,
  puskesmasReportTherapyFilter,
  setPuskesmasReportTherapyFilter,
  puskesmasReportStartDate,
  setPuskesmasReportStartDate,
  puskesmasReportEndDate,
  setPuskesmasReportEndDate,
  puskesmasFacilityOptions,
  puskesmasReportSummary,
  puskesmasReportPatients,
  puskesmasTherapyReportEntries,
  puskesmasReportByFacility,
  expeditedControlReportQueue,
  getPuskesmasReportStatus,
  getExpeditedControlSlaMeta,
  getAppointmentDelta,
  getPatientFollowUpStatus,
  getPostClosedActivityMeta,
  getPatientOpenAlerts,
  hasCriticalVitals,
  getPuskesmasTherapyChangeCount,
  onOpenPatientDetail,
  onOpenPatientOutreach,
}) {
  const reportDate = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const therapyChangeLabelMap = {
    ADD_MEDICATION: 'Tambah obat',
    UPDATE_MEDICATION: 'Ubah regimen',
    STOP_MEDICATION: 'Stop obat',
    REACTIVATE_MEDICATION: 'Aktifkan kembali',
  };
  const formatEntryDate = (value) => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value || '-';
    }

    return parsed.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  const postClosedActivitySummary = [
    {
      value: 'RECORDED_ONLY',
      label: 'Aktivitas Baru',
      note: 'Self-check baru tercatat, workflow tetap closed.',
      tone: 'border-violet-200 bg-violet-50',
      countTone: 'text-violet-700',
    },
    {
      value: 'MANUAL_REVIEW',
      label: 'Review Manual',
      note: 'Perlu verifikasi manual oleh petugas Puskesmas.',
      tone: 'border-amber-200 bg-amber-50',
      countTone: 'text-amber-700',
    },
    {
      value: 'REOPENED',
      label: 'Reopen Otomatis',
      note: 'Workflow dibuka kembali dan perlu tindak lanjut aktif.',
      tone: 'border-rose-200 bg-rose-50',
      countTone: 'text-rose-700',
    },
  ].map((item) => ({
    ...item,
    total: puskesmasReportPatients.filter((patient) => getPostClosedActivityMeta(patient).value === item.value).length,
  }));

  return (
    <div className="report-print-root grid xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start print:shadow-none print:block print:bg-white print:p-0 print:max-w-none">
      <div className="space-y-4">
        <div className="hidden print:block border-b-4 border-slate-800 pb-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="bg-slate-800 p-3 rounded-lg"><Activity className="w-8 h-8 text-white" /></div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">{puskesmasPrintHeader.unitName}</h1>
              <p className="text-sm text-slate-600 font-medium">Laporan Operasional Monitoring & Follow-Up Puskesmas</p>
              <p className="text-xs text-slate-500 mt-1">{puskesmasPrintHeader.roleLabel} • {puskesmasPrintHeader.officerName} • Ext {puskesmasPrintHeader.extension}</p>
              <p className="text-xs text-slate-500 mt-1">Filter cetak: Risiko {puskesmasReportRiskFilter === 'ALL' ? 'Semua' : puskesmasReportRiskFilter} • Status {puskesmasReportStatusFilter === 'ALL' ? 'Semua' : puskesmasReportStatusFilter} • Aktivitas pasca-closed {puskesmasReportPostClosedActivityFilter === 'ALL' ? 'Semua' : puskesmasReportPostClosedActivityFilter === 'RECORDED_ONLY' ? 'Aktivitas baru' : puskesmasReportPostClosedActivityFilter === 'MANUAL_REVIEW' ? 'Review manual' : 'Reopen otomatis'} • Terapi {puskesmasReportTherapyFilter === 'ALL' ? 'Semua' : puskesmasReportTherapyFilter === 'WITH_CHANGES' ? 'Dengan perubahan terapi' : 'Tanpa perubahan terapi'} • Fasilitas {puskesmasReportFacilityFilter === 'ALL' ? 'Semua' : puskesmasReportFacilityFilter} • Tanggal {puskesmasReportStartDate || puskesmasReportEndDate ? `${puskesmasReportStartDate || 'Awal'} s.d. ${puskesmasReportEndDate || 'Akhir'}` : 'Semua'}</p>
            </div>
          </div>
        </div>

        <div className="bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm print:hidden">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Laporan Puskesmas</p>
              <h3 className="text-lg font-black text-slate-900 mt-0.5">Rekap monitoring pasien transisi</h3>
              <p className="text-[11px] text-slate-500 mt-1">{puskesmasPrintHeader.unitName} • {puskesmasPrintHeader.roleLabel} • Ext {puskesmasPrintHeader.extension}</p>
            </div>
            <button type="button" onClick={() => window.print()} className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 text-[11px] font-bold transition-colors inline-flex items-center gap-1.5 print:hidden">
              <Printer className="w-3.5 h-3.5" /> Cetak Laporan
            </button>
          </div>

          <div className="grid md:grid-cols-3 xl:grid-cols-7 gap-2 mb-4">
            <select value={puskesmasReportRiskFilter} onChange={(event) => setPuskesmasReportRiskFilter(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500">
              <option value="ALL">Semua risiko</option>
              <option value="TINGGI">Risiko tinggi</option>
              <option value="SEDANG">Risiko sedang</option>
              <option value="RENDAH">Risiko rendah</option>
            </select>
            <select value={puskesmasReportStatusFilter} onChange={(event) => setPuskesmasReportStatusFilter(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500">
              <option value="ALL">Semua status</option>
              <option value="urgent">Mendesak</option>
              <option value="overdue">Kontrol terlewat</option>
              <option value="handoff_gap">Serah terima belum lengkap</option>
              <option value="followup_active">Tindak lanjut aktif</option>
              <option value="due_soon">Kontrol dekat</option>
              <option value="monitoring">Monitoring rutin</option>
            </select>
            <select value={puskesmasReportPostClosedActivityFilter} onChange={(event) => setPuskesmasReportPostClosedActivityFilter(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500">
              <option value="ALL">Semua aktivitas pasca-closed</option>
              <option value="RECORDED_ONLY">Aktivitas baru</option>
              <option value="MANUAL_REVIEW">Review manual</option>
              <option value="REOPENED">Reopen otomatis</option>
            </select>
            <select value={puskesmasReportFacilityFilter} onChange={(event) => setPuskesmasReportFacilityFilter(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500">
              <option value="ALL">Semua fasilitas</option>
              {puskesmasFacilityOptions.map((facility) => (
                <option key={facility} value={facility}>{facility}</option>
              ))}
            </select>
            <select value={puskesmasReportTherapyFilter} onChange={(event) => setPuskesmasReportTherapyFilter(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500">
              <option value="ALL">Semua terapi</option>
              <option value="WITH_CHANGES">Dengan perubahan terapi</option>
              <option value="WITHOUT_CHANGES">Tanpa perubahan terapi</option>
            </select>
            <input type="date" value={puskesmasReportStartDate} onChange={(event) => setPuskesmasReportStartDate(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500" />
            <input type="date" value={puskesmasReportEndDate} onChange={(event) => setPuskesmasReportEndDate(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500" />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            {puskesmasReportSummary.map((item) => (
              <div key={item.label} className={`rounded-xl border p-3 ${item.tone}`}>
                <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">{item.label}</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{item.total}</p>
              </div>
            ))}
          </div>
        </div>
        </div>

        <div className="hidden print:block print:shadow-none border border-slate-300 rounded-none bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-300 bg-slate-100">
            <h3 className="text-base font-black text-slate-900">Tabel Rekap Monitoring Pasien</h3>
            <p className="text-xs text-slate-600 mt-1">Ringkasan operasional follow-up, alert, dan status monitoring pasien transisi.</p>
          </div>
          <table className="w-full text-left text-xs text-slate-700 border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-300">
                <th className="px-3 py-2 font-bold">Pasien</th>
                <th className="px-3 py-2 font-bold">Diagnosis</th>
                <th className="px-3 py-2 font-bold">Status</th>
                <th className="px-3 py-2 font-bold">Kontrol</th>
                <th className="px-3 py-2 font-bold">Fasilitas</th>
                <th className="px-3 py-2 font-bold">Alert</th>
              </tr>
            </thead>
            <tbody>
              {puskesmasReportPatients.map((patient) => {
                const reportStatus = getPuskesmasReportStatus(patient);
                const appointmentDelta = getAppointmentDelta(patient);
                const expeditedControlSlaMeta = getExpeditedControlSlaMeta(patient);
                const postClosedActivityMeta = getPostClosedActivityMeta(patient);

                return (
                  <tr key={`puskesmas-print-${patient.id}`} className="border-b border-slate-200 align-top">
                    <td className="px-3 py-3">
                      <p className="font-bold text-slate-900">{patient.name}</p>
                      <p className="mt-1 text-[11px] text-slate-500">NIK: {patient.nik}</p>
                      <p className="mt-1 text-[11px] text-slate-500">HP: {patient.phone || '-'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{patient.diagnosis}</p>
                      <p className="mt-1 text-[11px] text-slate-500">LACE {patient.laceScore ?? '-'} • Risiko {patient.risk}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{reportStatus.label}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{getPatientFollowUpStatus(patient).label}</p>
                      {postClosedActivityMeta.value !== 'NONE' && <p className="mt-1 text-[11px] font-semibold text-slate-700">{postClosedActivityMeta.label}</p>}
                      {expeditedControlSlaMeta && <p className="mt-1 text-[11px] font-semibold text-rose-700">{expeditedControlSlaMeta.label}</p>}
                      {getPuskesmasTherapyChangeCount(patient) > 0 && <p className="mt-1 text-[11px] font-semibold text-teal-700">{getPuskesmasTherapyChangeCount(patient)} perubahan terapi</p>}
                    </td>
                    <td className="px-3 py-3">
                      <p>{patient.appointmentDate || '-'}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{appointmentDelta === null ? 'Belum dijadwalkan' : appointmentDelta < 0 ? `${Math.abs(appointmentDelta)} hari terlewat` : `${appointmentDelta} hari lagi`}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p>{patient.followUpFacility || '-'}</p>
                      <p className="mt-1 text-[11px] text-slate-500">Pendamping: {patient.caregiverName || '-'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{getPatientOpenAlerts(patient.id).length} aktif</p>
                      <p className="mt-1 text-[11px] text-slate-500">{hasCriticalVitals(patient) ? 'Vital perlu perhatian' : 'Vital relatif stabil'}</p>
                    </td>
                  </tr>
                );
              })}
              {puskesmasReportPatients.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-3 py-6 text-center text-slate-500">Belum ada data monitoring untuk dicetak.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="hidden print:block print:shadow-none border border-slate-300 rounded-none bg-white overflow-hidden mt-6">
          <div className="px-4 py-3 border-b border-slate-300 bg-slate-100">
            <h3 className="text-base font-black text-slate-900">Antrean Kontrol Cepat Puskesmas</h3>
            <p className="text-xs text-slate-600 mt-1">Antrean permintaan kontrol dipercepat yang masih aktif, termasuk status batas respons untuk audit operasional.</p>
          </div>
          <table className="w-full text-left text-xs text-slate-700 border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-300">
                <th className="px-3 py-2 font-bold">Pasien</th>
                <th className="px-3 py-2 font-bold">Pengaju</th>
                <th className="px-3 py-2 font-bold">Alasan</th>
                <th className="px-3 py-2 font-bold">Batas respons</th>
                <th className="px-3 py-2 font-bold">Preferensi</th>
              </tr>
            </thead>
            <tbody>
              {expeditedControlReportQueue.map((patient) => {
                const expeditedControlSlaMeta = getExpeditedControlSlaMeta(patient);

                return (
                  <tr key={`expedited-print-${patient.id}`} className="border-b border-slate-200 align-top">
                    <td className="px-3 py-3">
                      <p className="font-bold text-slate-900">{patient.name}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{patient.diagnosis}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{patient.expeditedControlRequest?.requestedByName || '-'}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{patient.expeditedControlRequest?.requestedByRole || '-'}</p>
                    </td>
                    <td className="px-3 py-3">{patient.expeditedControlRequest?.reason || '-'}</td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{expeditedControlSlaMeta?.label || 'Batas respons belum dihitung'}</p>
                      <p className="mt-1 text-[11px] text-slate-500">Jatuh tempo: {formatEntryDate(patient.expeditedControlRequest?.slaDueAt)}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p>{patient.expeditedControlRequest?.preferredDate || 'Secepatnya'}</p>
                      <p className="mt-1 text-[11px] text-slate-500">Diajukan: {formatEntryDate(patient.expeditedControlRequest?.requestedAt)}</p>
                    </td>
                  </tr>
                );
              })}
              {expeditedControlReportQueue.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-3 py-6 text-center text-slate-500">Tidak ada permintaan kontrol cepat aktif pada filter laporan saat ini.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="hidden print:block print:shadow-none border border-slate-300 rounded-none bg-white overflow-hidden mt-6">
          <div className="px-4 py-3 border-b border-slate-300 bg-slate-100">
            <h3 className="text-base font-black text-slate-900">Histori Perubahan Terapi Puskesmas</h3>
            <p className="text-xs text-slate-600 mt-1">Daftar lengkap perubahan terapi per tanggal untuk kebutuhan review klinis dan audit internal.</p>
          </div>
          <table className="w-full text-left text-xs text-slate-700 border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-300">
                <th className="px-3 py-2 font-bold">Tanggal</th>
                <th className="px-3 py-2 font-bold">Pasien</th>
                <th className="px-3 py-2 font-bold">Aksi</th>
                <th className="px-3 py-2 font-bold">Obat</th>
                <th className="px-3 py-2 font-bold">Regimen</th>
                <th className="px-3 py-2 font-bold">Catatan</th>
              </tr>
            </thead>
            <tbody>
              {puskesmasTherapyReportEntries.map((entry) => (
                <tr key={`therapy-print-${entry.id}`} className="border-b border-slate-200 align-top">
                  <td className="px-3 py-3">{formatEntryDate(entry.createdAt)}</td>
                  <td className="px-3 py-3">
                    <p className="font-bold text-slate-900">{entry.patientName}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{entry.followUpFacility}</p>
                  </td>
                  <td className="px-3 py-3">{therapyChangeLabelMap[entry.changeType] || entry.changeType}</td>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-slate-900">{entry.medicationName}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{entry.dose || '-'}</p>
                  </td>
                  <td className="px-3 py-3">{[entry.freq, entry.time, entry.duration, entry.route].filter(Boolean).join(' • ') || '-'}</td>
                  <td className="px-3 py-3">{entry.clinicalNotes || entry.educationNotes || '-'}</td>
                </tr>
              ))}
              {puskesmasTherapyReportEntries.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-3 py-6 text-center text-slate-500">Belum ada histori terapi yang cocok dengan filter.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm print:hidden">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h3 className="font-black text-[13px] text-slate-900">Status Monitoring Pasien</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Pantau prioritas follow-up, serah terima, dan kontrol pasien per fasilitas.</p>
          </div>
          <div className="divide-y divide-slate-100">
            {puskesmasReportPatients.map((patient) => {
              const reportStatus = getPuskesmasReportStatus(patient);
              const expeditedControlSlaMeta = getExpeditedControlSlaMeta(patient);
              const postClosedActivityMeta = getPostClosedActivityMeta(patient);

              return (
                <div key={patient.id} className="px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                  <div>
                    <p className="font-bold text-[11px] text-slate-900">{patient.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{patient.diagnosis} • {patient.followUpFacility || 'Fasilitas belum diisi'}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Kontrol: {patient.appointmentDate || '-'} • Alert aktif: {getPatientOpenAlerts(patient.id).length}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${reportStatus.tone}`}>{reportStatus.label}</span>
                    {postClosedActivityMeta.value !== 'NONE' && <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${postClosedActivityMeta.tone}`}>{postClosedActivityMeta.label}</span>}
                    {expeditedControlSlaMeta && <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold ${expeditedControlSlaMeta.tone}`}>{expeditedControlSlaMeta.label}</span>}
                    <span className="px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-700 text-[10px] font-bold">{getPatientLaceSummary(patient)}</span>
                    {getPuskesmasTherapyChangeCount(patient) > 0 && <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold">{getPuskesmasTherapyChangeCount(patient)} perubahan terapi</span>}
                    {(postClosedActivityMeta.value === 'MANUAL_REVIEW' || postClosedActivityMeta.value === 'REOPENED') && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenPatientDetail(patient)}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Detail Pasien
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPatientOutreach(patient.id)}
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px] font-bold transition-colors ${postClosedActivityMeta.value === 'REOPENED' ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100' : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'}`}
                        >
                          <PhoneOutgoing className="h-3.5 w-3.5" /> Form Outreach
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {puskesmasReportPatients.length === 0 && <div className="px-4 py-8 text-center text-[11px] text-slate-500">Tidak ada data pasien yang cocok dengan filter laporan.</div>}
          </div>
        </div>
        </div>

        <div className="bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm print:hidden">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h3 className="font-black text-[13px] text-slate-900">Antrean Laporan Kontrol Cepat</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Pantau permintaan kontrol dipercepat aktif beserta badge batas respons langsung dari halaman laporan.</p>
          </div>
          <div className="divide-y divide-slate-100">
            {expeditedControlReportQueue.map((patient) => {
              const expeditedControlSlaMeta = getExpeditedControlSlaMeta(patient);

              return (
                <div key={`expedited-report-${patient.id}`} className="px-4 py-3 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2">
                  <div>
                    <p className="font-bold text-[11px] text-slate-900">{patient.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{patient.diagnosis} • Pengaju: {patient.expeditedControlRequest?.requestedByName || '-'} ({patient.expeditedControlRequest?.requestedByRole || '-'})</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Preferensi: {patient.expeditedControlRequest?.preferredDate || 'Secepatnya'} • Jatuh tempo: {formatEntryDate(patient.expeditedControlRequest?.slaDueAt)}</p>
                    <p className="text-[10px] text-slate-500 mt-1">{patient.expeditedControlRequest?.reason || '-'}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {expeditedControlSlaMeta && <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold ${expeditedControlSlaMeta.tone}`}>{expeditedControlSlaMeta.label}</span>}
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">{patient.followUpFacility || 'Fasilitas belum diisi'}</span>
                  </div>
                </div>
              );
            })}
            {expeditedControlReportQueue.length === 0 && <div className="px-4 py-8 text-center text-[11px] text-slate-500">Tidak ada antrean kontrol cepat aktif pada filter laporan saat ini.</div>}
          </div>
        </div>
        </div>

        <div className="bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm print:hidden">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h3 className="font-black text-[13px] text-slate-900">Histori Perubahan Terapi Per Tanggal</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">Tabel ini memisahkan histori terapi dari ringkasan pasien, sehingga perubahan regimen bisa ditinjau kronologis.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px] text-left text-slate-700">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-bold">Tanggal</th>
                  <th className="px-3 py-2 font-bold">Pasien</th>
                  <th className="px-3 py-2 font-bold">Aksi</th>
                  <th className="px-3 py-2 font-bold">Obat</th>
                  <th className="px-3 py-2 font-bold">Regimen</th>
                  <th className="px-3 py-2 font-bold">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {puskesmasTherapyReportEntries.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="px-3 py-2 text-[11px] text-slate-600">{formatEntryDate(entry.createdAt)}</td>
                    <td className="px-3 py-2">
                      <p className="font-bold text-slate-900">{entry.patientName}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{entry.diagnosis} • {entry.followUpFacility}</p>
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700">{therapyChangeLabelMap[entry.changeType] || entry.changeType}</span>
                    </td>
                    <td className="px-3 py-2">
                      <p className="font-semibold text-slate-900">{entry.medicationName}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{entry.dose || '-'}</p>
                    </td>
                    <td className="px-3 py-2 text-[11px] text-slate-600">{[entry.freq, entry.time, entry.duration, entry.route].filter(Boolean).join(' • ') || '-'}</td>
                    <td className="px-3 py-2 text-[11px] text-slate-600">{entry.clinicalNotes || entry.educationNotes || '-'}</td>
                  </tr>
                ))}
                {puskesmasTherapyReportEntries.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-3 py-6 text-center text-[11px] text-slate-500">Tidak ada histori perubahan terapi yang sesuai dengan filter laporan.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>

        <div className="hidden print:block mt-8 pt-6 border-t border-slate-300">
          <div className="grid grid-cols-2 gap-8 text-sm text-slate-700">
            <div>
              <p>Tanggal cetak: {reportDate}</p>
              <p className="mt-2">Jumlah pasien pada laporan: {puskesmasReportPatients.length}</p>
              <p className="mt-2">Jumlah antrean kontrol cepat: {expeditedControlReportQueue.length}</p>
              <p className="mt-2">Jumlah histori terapi: {puskesmasTherapyReportEntries.length}</p>
            </div>
            <div className="text-center">
              <p>Subang, {reportDate}</p>
              <p className="mt-20 font-bold underline">{puskesmasPrintHeader.officerName}</p>
              <p className="text-xs text-slate-500 mt-1">{puskesmasPrintHeader.roleLabel} • Ext {puskesmasPrintHeader.extension}</p>
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-4 print:mt-4">
        <div className="bg-cyan-50/80 rounded-2xl border border-cyan-100 shadow-sm p-4 print:hidden space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Aktivitas Pasca-Closed</p>
                <p className="text-[11px] text-slate-500 mt-1">Ringkasan cepat untuk memilah kasus baru, review manual, dan reopen otomatis.</p>
              </div>
              {puskesmasReportPostClosedActivityFilter !== 'ALL' && (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">
                  Filter aktif
                </span>
              )}
            </div>
            <div className="space-y-3">
              {postClosedActivitySummary.map((item) => {
                const isActive = puskesmasReportPostClosedActivityFilter === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setPuskesmasReportPostClosedActivityFilter(isActive ? 'ALL' : item.value)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${item.tone} ${isActive ? 'ring-2 ring-slate-300' : 'hover:brightness-[0.98]'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-[11px] text-slate-900">{item.label}</p>
                        <p className="text-[10px] text-slate-600 mt-0.5">{item.note}</p>
                      </div>
                      <span className={`text-2xl font-black ${item.countTone}`}>{item.total}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-3">Distribusi Fasilitas Follow-Up</p>
            <div className="space-y-2">
              {puskesmasReportByFacility.map(([facility, total]) => (
                <div key={facility} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[11px] text-slate-900">{facility}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Tujuan monitoring / kontrol</p>
                  </div>
                  <span className="text-xl font-black text-slate-900">{total}</span>
                </div>
              ))}
              {puskesmasReportByFacility.length === 0 && <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500">Belum ada distribusi fasilitas follow-up.</div>}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-3">Catatan Laporan</p>
            <div className="space-y-2 text-[11px]">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-bold text-slate-900">Prioritas kunjungan</p>
                <p className="text-slate-500 mt-0.5">Gunakan status urgent dan kontrol terlewat sebagai dasar prioritas outreach lapangan.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-bold text-slate-900">Validasi serah terima</p>
                <p className="text-slate-500 mt-0.5">Pasien dengan gap serah terima sebaiknya dikonfirmasi ulang ke RS sebelum follow-up rutin.</p>
              </div>
              <button type="button" onClick={() => { setPuskesmasReportRiskFilter('ALL'); setPuskesmasReportStatusFilter('ALL'); setPuskesmasReportPostClosedActivityFilter('ALL'); setPuskesmasReportFacilityFilter('ALL'); setPuskesmasReportTherapyFilter('ALL'); setPuskesmasReportStartDate(''); setPuskesmasReportEndDate(''); }} className="w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700 transition-colors">
                Reset filter laporan
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}