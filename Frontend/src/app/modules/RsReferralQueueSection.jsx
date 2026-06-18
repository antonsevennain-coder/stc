import React from 'react';
import { ArrowRightLeft, CheckCheck, Clock3, Search, ShieldAlert, XCircle } from 'lucide-react';

function getReferralStatusMeta(status) {
  switch (status) {
    case 'ACCEPTED_BY_HOSPITAL':
      return { label: 'Diterima RS', tone: 'bg-emerald-100 text-emerald-700' };
    case 'REJECTED':
      return { label: 'Ditolak RS', tone: 'bg-rose-100 text-rose-700' };
    case 'COMPLETED':
      return { label: 'Selesai', tone: 'bg-blue-100 text-blue-700' };
    case 'FAILED':
      return { label: 'Gagal', tone: 'bg-slate-200 text-slate-700' };
    case 'SENT':
      return { label: 'Terkirim', tone: 'bg-amber-100 text-amber-700' };
    case 'PENDING_CONFIRMATION':
    default:
      return { label: 'Menunggu respons', tone: 'bg-amber-100 text-amber-700' };
  }
}

export default function RsReferralQueueSection({
  currentRsUnit,
  canRespondToReferrals,
  referralQueue,
  totalReferralQueue,
  pendingReferralCount,
  acceptedReferralCount,
  overdueReferralCount,
  dueSoonReferralCount,
  referralSearch,
  setReferralSearch,
  referralStatusFilter,
  setReferralStatusFilter,
  referralQueueState,
  handleReferralQueueFieldChange,
  handleReferralQueueStatusUpdate,
  onOpenPatient,
}) {
  const summaryItems = [
    {
      id: 'pending',
      label: 'Menunggu respons',
      total: pendingReferralCount,
      tone: 'border-amber-200 bg-amber-50 text-amber-900',
      helper: 'Perlu jawaban Terima atau Tolak dari RS tujuan.',
    },
    {
      id: 'accepted',
      label: 'Sudah diterima',
      total: acceptedReferralCount,
      tone: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      helper: 'Kasus yang sudah siap diteruskan ke penanganan klinis RS.',
    },
    {
      id: 'all',
      label: 'Total antrean',
      total: totalReferralQueue,
      tone: 'border-violet-200 bg-violet-50 text-violet-900',
      helper: 'Semua rujukan yang ditujukan ke RS ini.',
    },
    {
      id: 'overdue',
      label: 'SLA terlewat',
      total: overdueReferralCount,
      tone: 'border-rose-200 bg-rose-50 text-rose-900',
      helper: 'Rujukan yang harus didahulukan karena melewati target respons.',
    },
    {
      id: 'due-soon',
      label: 'Mendekati SLA',
      total: dueSoonReferralCount,
      tone: 'border-amber-200 bg-amber-50 text-amber-900',
      helper: 'Rujukan yang harus segera dijawab sebelum melewati batas.',
    },
  ];

  if (!currentRsUnit) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <p className="text-xs font-black uppercase tracking-[0.2em]">Antrean Rujukan Masuk</p>
        <h3 className="mt-2 text-xl font-black">Profil rumah sakit belum lengkap</h3>
        <p className="mt-2 text-sm text-amber-800">Isi institusi RS pada pengaturan profil agar sistem dapat memetakan rujukan yang ditujukan ke rumah sakit ini.</p>
      </div>
    );
  }

  return (
    <div className="bg-teal-50/80 p-4 rounded-2xl border border-teal-100">
      <div className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Antrean Rujukan Masuk</p>
              <h3 className="text-sm font-bold text-slate-900 mt-0.5">Rujukan ke {currentRsUnit}</h3>
              <p className="text-[11px] text-slate-500 mt-1">Berikan keputusan agar statusnya terlihat di Puskesmas.</p>
            </div>
            <div className="grid sm:grid-cols-[minmax(0,1fr)_180px] gap-2 lg:w-[420px]">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={referralSearch}
                  onChange={(event) => setReferralSearch(event.target.value)}
                  placeholder="Cari pasien, pengirim..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-[11px] outline-none focus:border-blue-500"
                />
              </label>
              <select
                value={referralStatusFilter}
                onChange={(event) => setReferralStatusFilter(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] outline-none focus:border-blue-500"
              >
                <option value="ALL">Semua status</option>
                <option value="PENDING_CONFIRMATION">Menunggu respons</option>
                <option value="ACCEPTED_BY_HOSPITAL">Diterima RS</option>
                <option value="REJECTED">Ditolak RS</option>
                <option value="COMPLETED">Selesai</option>
                <option value="FAILED">Gagal</option>
              </select>
            </div>
          </div>

          {!canRespondToReferrals && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] text-amber-900">
              <p className="font-bold">Akses respons rujukan dibatasi</p>
              <p className="mt-0.5 text-amber-800">Antrean dapat dipantau, tetapi aksi Terima/Tolak hanya untuk admin unit.</p>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="divide-y divide-slate-100">
              {referralQueue.length > 0 ? referralQueue.map((log) => {
                const localState = referralQueueState[log.id] || {};
                const effectiveStatus = localState.status || log.status;
                const statusMeta = getReferralStatusMeta(effectiveStatus);

                return (
                  <div key={log.id} className="p-4 space-y-3">
                    <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-slate-900">{log.patient}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${statusMeta.tone}`}>{statusMeta.label}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${log.slaMeta?.tone || 'bg-slate-100 text-slate-700'}`}>{log.slaMeta?.shortLabel || 'SLA -'}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">Dari {log.from || 'Puskesmas'} ke {log.destination.hospitalName}{log.destination.unitName ? ` • ${log.destination.unitName}` : ''}</p>
                        <p className="text-[10px] text-slate-400">Log {log.timestamp}</p>
                      </div>
                      {log.patientRecord && (
                        <button
                          type="button"
                          onClick={() => onOpenPatient(log.patientRecord)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          Lihat Resume
                        </button>
                      )}
                    </div>

                    <div className="grid gap-3 lg:grid-cols-[0.9fr_1.1fr] items-start">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">Profil Kasus</p>
                        <p className="text-[11px] text-slate-700">Diagnosis: <span className="font-bold text-slate-900">{log.patientRecord?.diagnosis || '-'}</span></p>
                        <p className="text-[11px] text-slate-700">Risiko: <span className="font-bold text-slate-900">{log.patientRecord?.risk || '-'}</span></p>
                        <p className="text-[11px] text-slate-700">TD: <span className="font-bold text-slate-900">{log.patientRecord ? `${log.patientRecord.sys}/${log.patientRecord.dia}` : '-'}</span></p>
                        <p className="text-[11px] text-slate-700">GDS: <span className="font-bold text-slate-900">{log.patientRecord?.gds ?? '-'}</span></p>
                        <p className="text-[11px] text-slate-700">Pendamping: <span className="font-bold text-slate-900">{log.patientRecord?.caregiverName || '-'}</span></p>
                        <div className={`rounded-lg border px-2.5 py-2 ${log.slaMeta?.isOverdue ? 'border-rose-200 bg-rose-50' : log.slaMeta?.isDueSoon ? 'border-amber-200 bg-amber-50' : log.slaMeta?.isTracked ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
                          <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">Waktu Respons / SLA</p>
                          <p className="mt-0.5 text-[11px] font-bold text-slate-900">{log.slaMeta?.label || 'Tidak tersedia'}</p>
                          <p className="text-[10px] text-slate-600">Durasi: {log.slaMeta?.elapsedLabel || '-'}</p>
                          <p className="text-[10px] text-slate-600">Batas: {log.slaMeta?.dueLabel || '-'}</p>
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                        <div>
                          <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">Ringkasan Rujukan</p>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-700">{log.detail}</p>
                        </div>
                        {canRespondToReferrals ? (
                          <>
                            <div>
                              <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-1">Catatan respons RS</label>
                              <input
                                value={localState.statusNote || ''}
                                onChange={(event) => handleReferralQueueFieldChange(log.id, 'statusNote', event.target.value)}
                                placeholder="Contoh: Pasien diterima..."
                                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-blue-500"
                                disabled={localState.saving}
                              />
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleReferralQueueStatusUpdate(log, 'ACCEPTED_BY_HOSPITAL')}
                                disabled={localState.saving}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-emerald-700 disabled:bg-emerald-300"
                              >
                                <CheckCheck className="h-3 w-3" /> Terima
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReferralQueueStatusUpdate(log, 'REJECTED')}
                                disabled={localState.saving}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-rose-700 disabled:bg-rose-300"
                              >
                                <XCircle className="h-3 w-3" /> Tolak
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReferralQueueStatusUpdate(log, 'COMPLETED')}
                                disabled={localState.saving}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-blue-700 disabled:bg-blue-300"
                              >
                                <Clock3 className="h-3 w-3" /> Selesai
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600">
                            Status rujukan hanya dapat diperbarui oleh akun admin unit RS.
                          </div>
                        )}
                        {localState.message && <p className={`text-[10px] ${localState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-emerald-600'}`}>{localState.message}</p>}
                      </div>
                    </div>
                  </div>
                );
              }) : (
                <div className="p-6 text-center text-[11px] text-slate-500">Belum ada rujukan yang cocok dengan filter untuk RS ini.</div>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-3">Ringkasan</p>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
              {summaryItems.map((item) => (
                <div key={item.id} className={`rounded-lg border p-3 ${item.tone}`}>
                  <p className="text-[9px] uppercase tracking-wider font-bold opacity-80">{item.label}</p>
                  <p className="mt-0.5 text-xl font-black">{item.total}</p>
                  <p className="mt-0.5 text-[10px] opacity-80 leading-tight">{item.helper}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-3">Alur Operasional</p>
            <div className="space-y-2 text-[11px] text-slate-600">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <p className="font-bold text-slate-900 inline-flex items-center gap-1.5"><ArrowRightLeft className="h-3.5 w-3.5 text-blue-600" /> Terima</p>
                <p className="mt-0.5 leading-tight">Gunakan saat RS siap menerima pasien.</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <p className="font-bold text-slate-900 inline-flex items-center gap-1.5"><ShieldAlert className="h-3.5 w-3.5 text-rose-600" /> Tolak</p>
                <p className="mt-0.5 leading-tight">Gunakan jika kapasitas penuh/unit tidak sesuai.</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <p className="font-bold text-slate-900 inline-flex items-center gap-1.5"><CheckCheck className="h-3.5 w-3.5 text-emerald-600" /> Selesaikan</p>
                <p className="mt-0.5 leading-tight">Gunakan setelah tindak lanjut selesai.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}