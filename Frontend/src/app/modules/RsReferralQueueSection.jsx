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
    <div className="grid xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-slate-500">Antrean Rujukan Masuk</p>
            <h3 className="text-xl font-black text-slate-900 mt-1">Rujukan ke {currentRsUnit}</h3>
            <p className="text-sm text-slate-500 mt-2">Berikan keputusan dari Modul RS agar statusnya langsung kembali terlihat di Modul Puskesmas.</p>
          </div>
          <div className="grid sm:grid-cols-[minmax(0,1fr)_220px] gap-3 lg:w-[520px]">
            <label className="relative block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={referralSearch}
                onChange={(event) => setReferralSearch(event.target.value)}
                placeholder="Cari pasien, pengirim, unit, atau catatan"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-blue-500"
              />
            </label>
            <select
              value={referralStatusFilter}
              onChange={(event) => setReferralStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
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
          <div className="mx-6 mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-black">Akses respons rujukan dibatasi</p>
            <p className="mt-1 text-amber-800">Antrean tetap dapat dipantau oleh petugas RS, tetapi aksi Terima, Tolak, dan Selesaikan hanya tersedia untuk admin unit RS.</p>
          </div>
        )}

        <div className="divide-y divide-slate-100">
          {referralQueue.length > 0 ? referralQueue.map((log) => {
            const localState = referralQueueState[log.id] || {};
            const effectiveStatus = localState.status || log.status;
            const statusMeta = getReferralStatusMeta(effectiveStatus);

            return (
              <div key={log.id} className="p-6 space-y-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-black text-slate-900">{log.patient}</p>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusMeta.tone}`}>{statusMeta.label}</span>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${log.slaMeta?.tone || 'bg-slate-100 text-slate-700'}`}>{log.slaMeta?.shortLabel || 'SLA -'}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">Dari {log.from || 'Puskesmas'} menuju {log.destination.hospitalName}{log.destination.unitName ? ` • ${log.destination.unitName}` : ''}</p>
                    <p className="mt-1 text-xs text-slate-400">Log {log.timestamp}</p>
                  </div>
                  {log.patientRecord && (
                    <button
                      type="button"
                      onClick={() => onOpenPatient(log.patientRecord)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      Lihat Resume
                    </button>
                  )}
                </div>

                <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr] items-start">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Profil Kasus</p>
                    <p className="text-sm text-slate-700">Diagnosis: <span className="font-bold text-slate-900">{log.patientRecord?.diagnosis || '-'}</span></p>
                    <p className="text-sm text-slate-700">Risiko: <span className="font-bold text-slate-900">{log.patientRecord?.risk || '-'}</span></p>
                    <p className="text-sm text-slate-700">TD terakhir: <span className="font-bold text-slate-900">{log.patientRecord ? `${log.patientRecord.sys}/${log.patientRecord.dia}` : '-'}</span></p>
                    <p className="text-sm text-slate-700">GDS: <span className="font-bold text-slate-900">{log.patientRecord?.gds ?? '-'}</span></p>
                    <p className="text-sm text-slate-700">Pendamping: <span className="font-bold text-slate-900">{log.patientRecord?.caregiverName || '-'}</span></p>
                    <div className={`rounded-xl border px-3 py-3 ${log.slaMeta?.isOverdue ? 'border-rose-200 bg-rose-50' : log.slaMeta?.isDueSoon ? 'border-amber-200 bg-amber-50' : log.slaMeta?.isTracked ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
                      <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Waktu Respons / SLA</p>
                      <p className="mt-1 text-sm font-black text-slate-900">{log.slaMeta?.label || 'Tidak tersedia'}</p>
                      <p className="mt-1 text-xs text-slate-600">Durasi sejak masuk: {log.slaMeta?.elapsedLabel || '-'}</p>
                      <p className="mt-1 text-xs text-slate-600">Batas respons: {log.slaMeta?.dueLabel || '-'}</p>
                      <p className="mt-1 text-xs text-slate-500">{log.slaMeta?.helper || 'Belum ada informasi SLA.'}</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Ringkasan Rujukan</p>
                      <p className="mt-2 text-sm leading-relaxed text-slate-700">{log.detail}</p>
                    </div>
                    {canRespondToReferrals ? (
                      <>
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Catatan respons RS</label>
                          <input
                            value={localState.statusNote || ''}
                            onChange={(event) => handleReferralQueueFieldChange(log.id, 'statusNote', event.target.value)}
                            placeholder="Contoh: Pasien diterima di IGD jam 10.30"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:bg-white"
                            disabled={localState.saving}
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleReferralQueueStatusUpdate(log, 'ACCEPTED_BY_HOSPITAL')}
                            disabled={localState.saving}
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:bg-emerald-300"
                          >
                            <CheckCheck className="h-4 w-4" /> Terima
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReferralQueueStatusUpdate(log, 'REJECTED')}
                            disabled={localState.saving}
                            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-rose-700 disabled:bg-rose-300"
                          >
                            <XCircle className="h-4 w-4" /> Tolak
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReferralQueueStatusUpdate(log, 'COMPLETED')}
                            disabled={localState.saving}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:bg-blue-300"
                          >
                            <Clock3 className="h-4 w-4" /> Selesaikan
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600">
                        Status rujukan hanya dapat diperbarui oleh akun admin unit RS.
                      </div>
                    )}
                    {localState.message && <p className={`text-xs ${localState.message.toLowerCase().includes('gagal') ? 'text-red-600' : 'text-emerald-600'}`}>{localState.message}</p>}
                  </div>
                </div>
              </div>
            );
          }) : (
            <div className="px-6 py-10 text-center text-slate-500">Belum ada rujukan yang cocok dengan filter untuk RS ini.</div>
          )}
        </div>
      </div>

      <aside className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-4">Ringkasan Respons</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            {summaryItems.map((item) => (
              <div key={item.id} className={`rounded-xl border p-4 ${item.tone}`}>
                <p className="text-[10px] uppercase tracking-wider font-bold opacity-80">{item.label}</p>
                <p className="mt-1 text-3xl font-black">{item.total}</p>
                <p className="mt-1 text-xs opacity-80">{item.helper}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <p className="text-xs uppercase tracking-wider font-bold text-slate-500 mb-4">Alur Operasional</p>
          <div className="space-y-3 text-sm text-slate-600">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-bold text-slate-900 inline-flex items-center gap-2"><ArrowRightLeft className="h-4 w-4 text-blue-600" /> Terima</p>
              <p className="mt-1">Gunakan saat RS siap menerima pasien dan informasi ini harus segera kembali ke Puskesmas pengirim.</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-bold text-slate-900 inline-flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-rose-600" /> Tolak</p>
              <p className="mt-1">Gunakan jika kapasitas penuh atau unit tujuan tidak sesuai. Tambahkan alasan singkat pada catatan respons.</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-bold text-slate-900 inline-flex items-center gap-2"><CheckCheck className="h-4 w-4 text-emerald-600" /> Selesaikan</p>
              <p className="mt-1">Gunakan setelah proses penerimaan atau tindak lanjut rujukan di RS sudah selesai ditangani.</p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}