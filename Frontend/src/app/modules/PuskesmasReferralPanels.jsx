import React from 'react';
import { ArrowRight, ChevronDown, PhoneOutgoing, Printer } from 'lucide-react';

function escapeRegExp(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(text, query) {
  const sourceText = String(text || '');
  const searchQuery = String(query || '').trim();
  const normalizedQuery = searchQuery.toLowerCase();

  if (!searchQuery) {
    return sourceText;
  }

  const matcher = new RegExp(`(${escapeRegExp(searchQuery)})`, 'ig');
  const parts = sourceText.split(matcher);

  return parts.map((part, index) => (
    part.toLowerCase() === normalizedQuery
      ? <span key={`${part}-${index}`} className="rounded bg-amber-100 px-0.5 text-inherit">{part}</span>
      : <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>
  ));
}

function ReferralActiveSearchControls({
  referralActiveSearch,
  isReferralActiveSearchPending,
  setReferralActiveSearch,
}) {
  return (
    <div className="border-b border-slate-200 bg-white px-6 py-4">
      <input
        type="search"
        value={referralActiveSearch}
        onChange={(event) => setReferralActiveSearch(event.target.value)}
        placeholder="Cari nama pasien atau RS tujuan pada antrean rujukan aktif"
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:bg-white"
      />
      {isReferralActiveSearchPending && (
        <p className="mt-2 text-xs font-medium text-slate-500">Memperbarui hasil antrean rujukan aktif...</p>
      )}
    </div>
  );
}

function ReferralResultsIndicator({
  count,
  total,
  label,
  query,
}) {
  return (
    <div className="border-b border-slate-200 bg-slate-50/80 px-6 py-3 text-sm text-slate-600">
      <span className="font-bold text-slate-800">{count}</span> hasil ditemukan untuk {label}
      {total !== count ? <span className="text-slate-500"> dari total {total} data</span> : null}
      {String(query || '').trim() ? <span className="text-slate-500"> dengan kata kunci “{query.trim()}”</span> : null}
    </div>
  );
}

function getReferralEmptyStateMessage({ referralViewTab, query }) {
  const normalizedQuery = String(query || '').trim();

  if (normalizedQuery) {
    return referralViewTab === 'history'
      ? `Tidak ada hasil untuk kata kunci "${normalizedQuery}" pada riwayat rujukan.`
      : `Tidak ada hasil untuk kata kunci "${normalizedQuery}" pada antrean rujukan aktif.`;
  }

  return referralViewTab === 'history'
    ? 'Belum ada riwayat rujukan untuk ditampilkan.'
    : 'Belum ada rujukan aktif untuk dipantau.';
}

function ReferralHistoryControls({
  referralHistoryStatusCounts,
  referralHistoryStatusFilter,
  setReferralHistoryStatusFilter,
  referralHistorySort,
  setReferralHistorySort,
  referralHistorySearch,
  isReferralHistorySearchPending,
  setReferralHistorySearch,
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-700">Selesai {referralHistoryStatusCounts.COMPLETED}</span>
        <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-black text-rose-700">Ditolak {referralHistoryStatusCounts.REJECTED}</span>
        <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[10px] font-black text-red-700">Gagal {referralHistoryStatusCounts.FAILED}</span>
        <select
          value={referralHistoryStatusFilter}
          onChange={(event) => setReferralHistoryStatusFilter(event.target.value)}
          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-black text-slate-700 outline-none focus:border-slate-400"
        >
          <option value="ALL">Semua riwayat</option>
          <option value="COMPLETED">Selesai</option>
          <option value="REJECTED">Ditolak</option>
          <option value="FAILED">Gagal</option>
        </select>
        <select
          value={referralHistorySort}
          onChange={(event) => setReferralHistorySort(event.target.value)}
          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-black text-slate-700 outline-none focus:border-slate-400"
        >
          <option value="completed-first">Status selesai dulu</option>
          <option value="newest">Terbaru</option>
          <option value="destination">RS tujuan</option>
        </select>
      </div>
      <div className="border-b border-slate-200 bg-white px-6 py-4">
        <input
          type="search"
          value={referralHistorySearch}
          onChange={(event) => setReferralHistorySearch(event.target.value)}
          placeholder="Cari nama pasien atau RS tujuan pada riwayat rujukan"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400 focus:bg-white"
        />
        {isReferralHistorySearchPending && (
          <p className="mt-2 text-xs font-medium text-slate-500">Memperbarui hasil riwayat rujukan...</p>
        )}
      </div>
    </>
  );
}

function CompactReferralCard({
  log,
  index,
  referralViewTab,
  appliedReferralActiveSearch,
  appliedReferralHistorySearch,
  referralQueueState,
  getCommunicationStatusMeta,
  getReferralHospitalReference,
  handleReferralQueueFieldChange,
  handleReferralQueueStatusUpdate,
  focusOutreachForm,
  handlePrintReferralLetter,
}) {
  const localState = referralQueueState[log.id] || {};
  const effectiveStatus = localState.status || log.status;
  const statusMeta = getCommunicationStatusMeta(effectiveStatus);
  const referralHospital = getReferralHospitalReference(log.to) || getReferralHospitalReference(log.detail);
  const shouldOpenCompactReferral = index === 0;
  const activeQuery = referralViewTab === 'active' ? appliedReferralActiveSearch : '';
  const historyQuery = referralViewTab === 'history' ? appliedReferralHistorySearch : '';
  const searchQuery = historyQuery || activeQuery;

  return (
    <details className="group bg-slate-50/30 px-6 py-4" open={shouldOpenCompactReferral}>
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-2xl">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-black text-slate-900">{renderHighlightedText(log.patient, searchQuery)}</p>
            <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${statusMeta.tone}`}>{statusMeta.label}</span>
            <span className="text-[11px] text-slate-500">{log.timestamp}</span>
          </div>
          <p className="line-clamp-2 text-sm text-slate-600">{renderHighlightedText(log.detail, searchQuery)}</p>
        </div>
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition group-open:rotate-180">
          <ChevronDown className="w-4 h-4" />
        </span>
      </summary>
      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_220px] xl:items-start">
        <div className="space-y-3">
          {referralHospital && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-900">
              <p className="text-[10px] uppercase tracking-wider font-bold text-red-700">Alamat RS Tujuan</p>
              <p className="mt-1 font-semibold">{renderHighlightedText(referralHospital.name, searchQuery)}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-bold">
                <span className="rounded-full bg-white px-2.5 py-1 text-red-700 ring-1 ring-red-200">{referralHospital.type || 'RS'}</span>
                <span className="rounded-full bg-white px-2.5 py-1 text-red-700 ring-1 ring-red-200">Tipe {referralHospital.hospitalClass || '-'}</span>
                <span className="rounded-full bg-white px-2.5 py-1 text-red-700 ring-1 ring-red-200">Kec. {referralHospital.district || '-'}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-red-800">{renderHighlightedText(referralHospital.address, searchQuery)}</p>
              <p className="mt-2 text-xs font-semibold text-red-800">Telepon: {referralHospital.phone || '-'}</p>
            </div>
          )}
          <div className="grid gap-2 lg:grid-cols-[minmax(170px,0.34fr)_minmax(220px,0.46fr)_minmax(120px,0.2fr)]">
            <select value={effectiveStatus} onChange={(event) => handleReferralQueueFieldChange(log.id, 'status', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-red-400 focus:bg-white" disabled={localState.saving}>
              <option value="PENDING_CONFIRMATION">Menunggu konfirmasi</option>
              <option value="ACCEPTED_BY_HOSPITAL">Diterima RS</option>
              <option value="REJECTED">Ditolak RS</option>
              <option value="COMPLETED">Selesai</option>
              <option value="FAILED">Gagal</option>
            </select>
            <input value={localState.statusNote || ''} onChange={(event) => handleReferralQueueFieldChange(log.id, 'statusNote', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-red-400 focus:bg-white" placeholder="Catatan status rujukan" disabled={localState.saving} />
            <button type="button" onClick={() => handleReferralQueueStatusUpdate(log)} disabled={localState.saving} className="rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white px-4 py-2.5 text-sm font-bold transition-colors">{localState.saving ? 'Menyimpan...' : 'Simpan'}</button>
          </div>
          {localState.message && <p className={`text-xs ${localState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-emerald-600'}`}>{localState.message}</p>}
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1 xl:self-end">
          {log.patientRecord && <button type="button" onClick={() => focusOutreachForm(log.patientRecord.id)} className="w-full rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 px-3.5 py-2 text-xs font-bold text-teal-700 transition-colors">Buka tindak lanjut</button>}
          {log.linkedAlert && <button type="button" onClick={() => handlePrintReferralLetter(log.linkedAlert)} className="w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition-colors">Cetak surat</button>}
        </div>
      </div>
    </details>
  );
}

function FullReferralCard({
  log,
  index,
  referralViewTab,
  appliedReferralActiveSearch,
  appliedReferralHistorySearch,
  referralQueueState,
  getCommunicationStatusMeta,
  getReferralHospitalReference,
  getReferralCaseTimeline,
  handleReferralQueueFieldChange,
  handleReferralQueueStatusUpdate,
  focusOutreachForm,
  handlePrintReferralLetter,
}) {
  const localState = referralQueueState[log.id] || {};
  const effectiveStatus = localState.status || log.status;
  const statusMeta = getCommunicationStatusMeta(effectiveStatus);
  const patient = log.patientRecord;
  const linkedAlert = log.linkedAlert;
  const referralHospital = getReferralHospitalReference(log.to) || getReferralHospitalReference(log.detail);
  const caseTimeline = getReferralCaseTimeline(log);
  const notificationEntries = caseTimeline.filter((entry) => entry.type === 'NOTIFICATION');
  const isCompletedHistory = referralViewTab === 'history' && String(effectiveStatus || '').trim().toUpperCase() === 'COMPLETED';
  const shouldAutoExpandHistory = referralViewTab === 'history' && index === 0;
  const shouldOpenTimeline = referralViewTab === 'active' || shouldAutoExpandHistory;
  const shouldOpenNotifications = (referralViewTab === 'active' && notificationEntries.length <= 1) || shouldAutoExpandHistory;
  const activeQuery = referralViewTab === 'active' ? appliedReferralActiveSearch : '';
  const historyQuery = referralViewTab === 'history' ? appliedReferralHistorySearch : '';
  const searchQuery = historyQuery || activeQuery;

  return (
    <div className={`p-5 space-y-4 ${isCompletedHistory ? 'bg-emerald-50/70' : ''}`}>
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
        <div className="min-w-0">
          <p className="font-black text-slate-900 break-words">{renderHighlightedText(log.patient, searchQuery)}</p>
          <p className="text-sm text-slate-500 mt-1 break-words">{patient?.diagnosis || 'Diagnosis tidak tersedia'}{patient ? ` • Risiko ${patient.risk}` : ''}</p>
          <p className="text-xs text-slate-500 mt-2">Tujuan saat ini: {renderHighlightedText(log.to, searchQuery)}</p>
          {referralHospital && (
            <div className="mt-1 space-y-1">
              <div className="flex flex-wrap gap-2 text-[10px] font-bold">
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700 ring-1 ring-red-200">{referralHospital.type || 'RS'}</span>
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700 ring-1 ring-red-200">Tipe {referralHospital.hospitalClass || '-'}</span>
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700 ring-1 ring-red-200">Kec. {referralHospital.district || '-'}</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">Alamat RS: {renderHighlightedText(referralHospital.address, searchQuery)}</p>
              <p className="text-xs text-slate-500">Telepon RS: {referralHospital.phone || '-'}</p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusMeta.tone}`}>{statusMeta.label}</span>
          {isCompletedHistory && <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-black text-emerald-700 ring-1 ring-emerald-200">Riwayat utama</span>}
          <span className="text-[11px] text-slate-500">{log.timestamp}</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Ringkasan Rujukan</p>
        <p className="text-sm text-slate-700 mt-2 leading-relaxed">{renderHighlightedText(log.detail, searchQuery)}</p>
      </div>

      <details className="rounded-xl border border-slate-200 bg-white p-4 group" open={shouldOpenTimeline}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Timeline Kasus</p>
            <p className="mt-1 text-xs text-slate-500">{caseTimeline.length} kejadian tersusun per episode rujukan.</p>
          </div>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition group-open:rotate-180">
            <ChevronDown className="w-4 h-4" />
          </span>
        </summary>
        <div className="mt-3 space-y-3">
          {caseTimeline.map((entry) => {
            const timelineStatus = getCommunicationStatusMeta(entry.status);
            return (
              <div key={entry.id} className="flex gap-3">
                <div className="pt-1">
                  <span className={`block h-2.5 w-2.5 rounded-full ${entry.type === 'REFERRAL' ? 'bg-red-500' : entry.type === 'NOTIFICATION' ? 'bg-sky-500' : entry.type === 'ALERT' ? 'bg-amber-500' : 'bg-slate-400'}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{entry.type}</p>
                    <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${timelineStatus.tone}`}>{timelineStatus.label}</span>
                    <span className="text-[11px] text-slate-400">{entry.timestamp}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{renderHighlightedText(entry.detail, searchQuery)}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{renderHighlightedText(entry.from, searchQuery)} → {renderHighlightedText(entry.to, searchQuery)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </details>

      <div className="grid gap-3 lg:grid-cols-[0.72fr_1.28fr] items-start">
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Parameter Pasien</p>
          <p className="text-sm text-slate-700">TD: <span className="font-bold text-slate-900">{patient ? `${patient.sys}/${patient.dia}` : '-'}</span></p>
          <p className="text-sm text-slate-700">GDS: <span className="font-bold text-slate-900">{patient?.gds ?? '-'}</span></p>
          <p className="text-sm text-slate-700">Pendamping: <span className="font-bold text-slate-900">{patient?.caregiverName || '-'}</span></p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Status Rujukan</label>
              <select value={effectiveStatus} onChange={(event) => handleReferralQueueFieldChange(log.id, 'status', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-red-400 focus:bg-white" disabled={localState.saving}>
                <option value="PENDING_CONFIRMATION">Menunggu konfirmasi</option>
                <option value="ACCEPTED_BY_HOSPITAL">Diterima RS</option>
                <option value="REJECTED">Ditolak RS</option>
                <option value="COMPLETED">Selesai</option>
                <option value="FAILED">Gagal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Catatan Status</label>
              <input value={localState.statusNote || ''} onChange={(event) => handleReferralQueueFieldChange(log.id, 'statusNote', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-red-400 focus:bg-white" placeholder="Cth: RS menerima pasien jam 10.30" disabled={localState.saving} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => handleReferralQueueStatusUpdate(log)} disabled={localState.saving} className="rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white px-4 py-2.5 text-sm font-bold transition-colors">{localState.saving ? 'Menyimpan...' : 'Perbarui Status'}</button>
            {linkedAlert && <button type="button" onClick={() => handlePrintReferralLetter(linkedAlert)} className="rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2.5 text-sm font-bold transition-colors inline-flex items-center gap-2"><Printer className="w-4 h-4" /> Cetak Ulang</button>}
            {patient && <button type="button" onClick={() => focusOutreachForm(patient.id)} className="rounded-xl bg-teal-50 border border-teal-200 hover:bg-teal-100 text-teal-700 px-4 py-2.5 text-sm font-bold transition-colors inline-flex items-center gap-2"><PhoneOutgoing className="w-4 h-4" /> Buka Tindak Lanjut</button>}
          </div>

          {localState.message && <p className={`text-xs ${localState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-emerald-600'}`}>{localState.message}</p>}
        </div>
      </div>

      {notificationEntries.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-white p-4 group" open={shouldOpenNotifications}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Konfirmasi Notifikasi Penerima</p>
              <p className="mt-1 text-xs text-slate-500">{notificationEntries.length} notifikasi terkait penerima rujukan.</p>
            </div>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition group-open:rotate-180">
              <ChevronDown className="w-4 h-4" />
            </span>
          </summary>
          <div className="mt-3 space-y-3">
            {notificationEntries.map((entry) => {
              const notificationState = referralQueueState[entry.id] || {};
              const effectiveNotificationStatus = notificationState.status || entry.status;
              return (
                <div key={entry.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{renderHighlightedText(entry.to, searchQuery)}</p>
                      <p className="text-xs text-slate-500 mt-1">{renderHighlightedText(entry.detail, searchQuery)}</p>
                    </div>
                    <span className={`self-start rounded-full px-2 py-1 text-[10px] font-bold ${getCommunicationStatusMeta(effectiveNotificationStatus).tone}`}>{getCommunicationStatusMeta(effectiveNotificationStatus).label}</span>
                  </div>
                  <div className="mt-3 grid sm:grid-cols-[0.38fr_0.62fr_auto] gap-2 items-center">
                    <select value={effectiveNotificationStatus} onChange={(event) => handleReferralQueueFieldChange(entry.id, 'status', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white" disabled={notificationState.saving}>
                      <option value="SENT">Terkirim</option>
                      <option value="COMPLETED">Diterima/terkonfirmasi</option>
                      <option value="FAILED">Gagal</option>
                    </select>
                    <input value={notificationState.statusNote || ''} onChange={(event) => handleReferralQueueFieldChange(entry.id, 'statusNote', event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white" placeholder="Catatan konfirmasi penerima" disabled={notificationState.saving} />
                    <button type="button" onClick={() => handleReferralQueueStatusUpdate(entry)} disabled={notificationState.saving} className="rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-300 text-white px-4 py-2 text-sm font-bold transition-colors">{notificationState.saving ? 'Menyimpan...' : 'Simpan'}</button>
                  </div>
                  {notificationState.message && <p className={`mt-2 text-xs ${notificationState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-emerald-600'}`}>{notificationState.message}</p>}
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}

export function PuskesmasReferralCompactSection(props) {
  const {
    embedded = false,
    referralViewTab,
    setReferralViewTab,
    activeReferralQueue,
    filteredActiveReferralQueue,
    referralHistoryQueue,
    referralHistoryStatusCounts,
    referralActiveSearch,
    appliedReferralActiveSearch,
    isReferralActiveSearchPending,
    setReferralActiveSearch,
    referralHistoryStatusFilter,
    setReferralHistoryStatusFilter,
    referralHistorySort,
    setReferralHistorySort,
    referralHistorySearch,
    appliedReferralHistorySearch,
    isReferralHistorySearchPending,
    setReferralHistorySearch,
    paginatedReferralQueue,
    referralQueue,
    referralQueueState,
    getCommunicationStatusMeta,
    getReferralHospitalReference,
    handleReferralQueueFieldChange,
    handleReferralQueueStatusUpdate,
    focusOutreachForm,
    handlePrintReferralLetter,
    referralPage,
    referralPageSize,
    setReferralPage,
    setReferralPageSize,
    referralTotalPages,
    pageSizeOptions,
    getVisiblePageNumbers,
  } = props;

  return (
    <div className={embedded ? 'bg-white overflow-hidden' : 'bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm overflow-hidden flex flex-col'}>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-200 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="max-w-2xl">
          <h3 className="font-black text-sm text-slate-900 flex items-center gap-2"><ArrowRight className="w-4 h-4 text-red-500" /> Rujukan RS</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Pasien tetap ada di daftar aktif, sementara rujukan dipisah menjadi antrean aktif dan riwayat.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
          <button type="button" onClick={() => setReferralViewTab('active')} className={`rounded-full px-3 py-1.5 text-[10px] font-black transition-colors ${referralViewTab === 'active' ? 'bg-red-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>Rujukan Aktif {activeReferralQueue.length}</button>
          <button type="button" onClick={() => setReferralViewTab('history')} className={`rounded-full px-3 py-1.5 text-[10px] font-black transition-colors ${referralViewTab === 'history' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>Riwayat {referralHistoryQueue.length}</button>
          {referralViewTab === 'history' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-700">Selesai {referralHistoryStatusCounts.COMPLETED}</span>
              <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-black text-rose-700">Ditolak {referralHistoryStatusCounts.REJECTED}</span>
              <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[10px] font-black text-red-700">Gagal {referralHistoryStatusCounts.FAILED}</span>
            </div>
          )}
        </div>
      </div>
      {referralViewTab === 'history' ? (
        <>
          <ReferralHistoryControls
            referralHistoryStatusCounts={referralHistoryStatusCounts}
            referralHistoryStatusFilter={referralHistoryStatusFilter}
            setReferralHistoryStatusFilter={setReferralHistoryStatusFilter}
            referralHistorySort={referralHistorySort}
            setReferralHistorySort={setReferralHistorySort}
            referralHistorySearch={referralHistorySearch}
            isReferralHistorySearchPending={isReferralHistorySearchPending}
            setReferralHistorySearch={setReferralHistorySearch}
          />
          <ReferralResultsIndicator
            count={referralQueue.length}
            total={referralHistoryQueue.length}
            label="riwayat rujukan"
            query={appliedReferralHistorySearch}
          />
        </>
      ) : (
        <>
          <ReferralActiveSearchControls
            referralActiveSearch={referralActiveSearch}
            isReferralActiveSearchPending={isReferralActiveSearchPending}
            setReferralActiveSearch={setReferralActiveSearch}
          />
          <ReferralResultsIndicator
            count={filteredActiveReferralQueue.length}
            total={activeReferralQueue.length}
            label="antrean rujukan aktif"
            query={appliedReferralActiveSearch}
          />
        </>
      )}
      <div className="divide-y divide-slate-100">
        {referralQueue.length > 0 ? paginatedReferralQueue.map((log, index) => (
          <CompactReferralCard
            key={`compact-referral-${log.id}`}
            log={log}
            index={index}
            referralViewTab={referralViewTab}
            appliedReferralActiveSearch={appliedReferralActiveSearch}
            appliedReferralHistorySearch={appliedReferralHistorySearch}
            referralQueueState={referralQueueState}
            getCommunicationStatusMeta={getCommunicationStatusMeta}
            getReferralHospitalReference={getReferralHospitalReference}
            handleReferralQueueFieldChange={handleReferralQueueFieldChange}
            handleReferralQueueStatusUpdate={handleReferralQueueStatusUpdate}
            focusOutreachForm={focusOutreachForm}
            handlePrintReferralLetter={handlePrintReferralLetter}
          />
        )) : <div className="px-6 py-10 text-center text-slate-500">{getReferralEmptyStateMessage({ referralViewTab, query: referralViewTab === 'history' ? appliedReferralHistorySearch : appliedReferralActiveSearch })}</div>}
      </div>
      {referralQueue.length > 0 && (
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <p className="text-[11px] text-slate-500">Menampilkan {((referralPage - 1) * referralPageSize) + 1}-{Math.min(referralPage * referralPageSize, referralQueue.length)} dari {referralQueue.length} {referralViewTab === 'history' ? 'riwayat rujukan' : 'rujukan aktif'}.</p>
            <label className="flex items-center gap-2 text-[11px] text-slate-500">
              <span>Item per halaman</span>
              <select value={referralPageSize} onChange={(event) => { setReferralPageSize(Number(event.target.value)); setReferralPage(1); }} className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-700 outline-none focus:border-red-400">
                {pageSizeOptions.map((option) => <option key={`referral-page-size-${option}`} value={option}>{option}</option>)}
              </select>
            </label>
          </div>
          {referralTotalPages > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => setReferralPage((page) => Math.max(1, page - 1))} disabled={referralPage === 1} className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50">Sebelumnya</button>
              {getVisiblePageNumbers(referralPage, referralTotalPages).map((page) => <button key={`referral-page-${page}`} type="button" onClick={() => setReferralPage(page)} className={`min-w-8 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors ${referralPage === page ? 'bg-red-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'}`}>{page}</button>)}
              <button type="button" onClick={() => setReferralPage((page) => Math.min(referralTotalPages, page + 1))} disabled={referralPage === referralTotalPages} className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50">Berikutnya</button>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

export function PuskesmasReferralWorkspaceSection(props) {
  const {
    referralViewTab,
    setReferralViewTab,
    activeReferralQueue,
    filteredActiveReferralQueue,
    referralHistoryQueue,
    referralHistoryStatusCounts,
    referralActiveSearch,
    appliedReferralActiveSearch,
    isReferralActiveSearchPending,
    setReferralActiveSearch,
    referralHistoryStatusFilter,
    setReferralHistoryStatusFilter,
    referralHistorySort,
    setReferralHistorySort,
    referralHistorySearch,
    appliedReferralHistorySearch,
    isReferralHistorySearchPending,
    setReferralHistorySearch,
    referralQueue,
    referralQueueState,
    allReferralQueue,
    getCommunicationStatusMeta,
    getReferralHospitalReference,
    getReferralCaseTimeline,
    handleReferralQueueFieldChange,
    handleReferralQueueStatusUpdate,
    focusOutreachForm,
    handlePrintReferralLetter,
  } = props;

  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
      <div className="bg-cyan-50/80 p-3 rounded-2xl border border-cyan-100 shadow-sm overflow-hidden flex flex-col">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div>
            <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2"><ArrowRight className="w-4 h-4 text-red-500" /> Antrean Rujukan Rumah Sakit</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Pantau rujukan aktif, lalu arsipkan episode yang sudah selesai atau ditolak ke riwayat rujukan.</p>
          </div>
          <div className="flex flex-wrap items-center xl:justify-end gap-2">
            <button type="button" onClick={() => setReferralViewTab('active')} className={`rounded-full px-3 py-1.5 text-[10px] font-black transition-colors ${referralViewTab === 'active' ? 'bg-red-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>Rujukan Aktif {activeReferralQueue.length}</button>
            <button type="button" onClick={() => setReferralViewTab('history')} className={`rounded-full px-3 py-1.5 text-[10px] font-black transition-colors ${referralViewTab === 'history' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>Riwayat Rujukan {referralHistoryQueue.length}</button>
            {referralViewTab === 'history' && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-700">Selesai {referralHistoryStatusCounts.COMPLETED}</span>
                <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-black text-rose-700">Ditolak {referralHistoryStatusCounts.REJECTED}</span>
                <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[10px] font-black text-red-700">Gagal {referralHistoryStatusCounts.FAILED}</span>
              </div>
            )}
          </div>
        </div>
        {referralViewTab === 'history' ? (
          <>
            <ReferralHistoryControls
              referralHistoryStatusCounts={referralHistoryStatusCounts}
              referralHistoryStatusFilter={referralHistoryStatusFilter}
              setReferralHistoryStatusFilter={setReferralHistoryStatusFilter}
              referralHistorySort={referralHistorySort}
              setReferralHistorySort={setReferralHistorySort}
              referralHistorySearch={referralHistorySearch}
              isReferralHistorySearchPending={isReferralHistorySearchPending}
              setReferralHistorySearch={setReferralHistorySearch}
            />
            <ReferralResultsIndicator
              count={referralQueue.length}
              total={referralHistoryQueue.length}
              label="riwayat rujukan"
              query={appliedReferralHistorySearch}
            />
          </>
        ) : (
          <>
            <ReferralActiveSearchControls
              referralActiveSearch={referralActiveSearch}
              isReferralActiveSearchPending={isReferralActiveSearchPending}
              setReferralActiveSearch={setReferralActiveSearch}
            />
            <ReferralResultsIndicator
              count={filteredActiveReferralQueue.length}
              total={activeReferralQueue.length}
              label="antrean rujukan aktif"
              query={appliedReferralActiveSearch}
            />
          </>
        )}

        <div className="divide-y divide-slate-100">
          {referralQueue.length > 0 ? referralQueue.map((log, index) => (
            <FullReferralCard
              key={log.id}
              log={log}
              index={index}
              referralViewTab={referralViewTab}
              appliedReferralActiveSearch={appliedReferralActiveSearch}
              appliedReferralHistorySearch={appliedReferralHistorySearch}
              referralQueueState={referralQueueState}
              getCommunicationStatusMeta={getCommunicationStatusMeta}
              getReferralHospitalReference={getReferralHospitalReference}
              getReferralCaseTimeline={getReferralCaseTimeline}
              handleReferralQueueFieldChange={handleReferralQueueFieldChange}
              handleReferralQueueStatusUpdate={handleReferralQueueStatusUpdate}
              focusOutreachForm={focusOutreachForm}
              handlePrintReferralLetter={handlePrintReferralLetter}
            />
          )) : <div className="p-8 text-center text-slate-500">{getReferralEmptyStateMessage({ referralViewTab, query: referralViewTab === 'history' ? appliedReferralHistorySearch : appliedReferralActiveSearch })}</div>}
        </div>
      </div>
      </div>

      <aside className="space-y-4">
        <div className="bg-cyan-50/80 rounded-2xl border border-cyan-100 shadow-sm p-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-3">Distribusi Status Rujukan</p>
            <div className="grid grid-cols-2 gap-2">
              {['PENDING_CONFIRMATION', 'ACCEPTED_BY_HOSPITAL', 'COMPLETED', 'FAILED'].map((status) => {
                const statusMeta = getCommunicationStatusMeta(status);
                const total = allReferralQueue.filter((entry) => entry.status === status).length;
                return (
                  <div key={status} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className={`text-[10px] uppercase tracking-wider font-bold line-clamp-1 ${statusMeta.tone}`}>{statusMeta.label}</p>
                    <p className="text-xl font-black text-slate-900 mt-0.5">{total}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-3">Panduan Pengelolaan Rujukan</p>
            <div className="space-y-2 text-[11px] text-slate-600">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="font-bold text-slate-900">Menunggu konfirmasi</p>
                <p className="mt-0.5">Gunakan saat surat sudah dikirim tetapi RS tujuan belum memberi jawaban.</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="font-bold text-slate-900">Diterima RS</p>
                <p className="mt-0.5">Tandai setelah ada kepastian pasien diterima dan proses rujukan berjalan di rumah sakit tujuan.</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="font-bold text-slate-900">Selesai</p>
                <p className="mt-0.5">Gunakan ketika episode rujukan selesai dan kasus berpindah ke riwayat untuk audit tindak lanjut.</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="font-bold text-slate-900">Ditolak / Gagal</p>
                <p className="mt-0.5">Simpan alasannya agar tim Puskesmas dapat menentukan rujukan ulang, perubahan tujuan, atau tindak lanjut alternatif.</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}