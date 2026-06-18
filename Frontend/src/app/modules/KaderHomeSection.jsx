import React from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Users,
} from 'lucide-react';

export default function KaderHomeSection({
  patients,
  openAlerts,
  urgentPatients,
  visitQueueSummary,
  visitStatus,
  todayQueue,
  upcomingVisits,
  todayAppointmentsCount,
  tomorrowAppointmentsCount,
  onOpenVisit,
  onOpenHistory,
  onUpdateVisitStatus,
  activeQueueFilter,
  onChangeQueueFilter,
  queueFilterCounts,
  getPatientOpenAlerts,
  getRiskTone,
  getAlertSeverityTone,
  getAppointmentDayMeta,
  getVisitStatusMeta,
  formatVisitDate,
  visitStatusEnum,
  queueFilterEnum,
}) {
  const queueFilterOptions = [
    { id: queueFilterEnum.ALL, label: 'Semua' },
    { id: queueFilterEnum.ESCALATED, label: 'Eskalasi' },
    { id: queueFilterEnum.OVERDUE, label: 'Kontrol lewat' },
    { id: queueFilterEnum.DONE, label: 'Selesai' },
  ];

  return (
    <div className="p-4 space-y-4 pb-28">
      <section className="bg-slate-900 text-white rounded-2xl p-3 shadow-lg shadow-slate-900/10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-300 font-semibold">Ringkasan hari ini</p>
            <h3 className="text-sm font-bold mt-0.5">Dashboard kader lapangan</h3>
            <p className="text-[10px] text-slate-300 mt-0.5 leading-relaxed">Pantau pasien prioritas, kunjungan terjadwal, dan sinyal alert sebelum turun ke lapangan.</p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center">
            <ClipboardCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-3 text-[10px]">
          <div className="rounded-xl bg-white/5 border border-white/10 p-2">
            <p className="text-slate-400">Belum visit</p>
            <p className="text-base font-black mt-0.5">{visitQueueSummary[visitStatusEnum.PENDING]}</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-2">
            <p className="text-slate-400">Selesai</p>
            <p className="text-base font-black mt-0.5">{visitQueueSummary[visitStatusEnum.DONE]}</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-2">
            <p className="text-slate-400">Eskalasi</p>
            <p className="text-base font-black mt-0.5">{visitQueueSummary[visitStatusEnum.ESCALATED]}</p>
          </div>
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Antrian hari ini</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Pantau status kunjungan lapangan</h3>
          </div>
          <ClipboardCheck className="w-4 h-4 text-emerald-600" />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 mb-2">
          {queueFilterOptions.map((option) => {
            const isActive = activeQueueFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChangeQueueFilter(option.id)}
                className={`shrink-0 rounded-full border px-3 py-2 text-[11px] font-bold transition-colors ${isActive ? 'border-emerald-300 bg-emerald-100 text-emerald-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                {option.label} ({queueFilterCounts[option.id] || 0})
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          {todayQueue.length > 0 ? todayQueue.map((patient) => {
            const patientAlerts = getPatientOpenAlerts(patient.id);
            const status = visitStatus(patient.id);
            const statusMeta = getVisitStatusMeta(status);

            return (
              <div key={patient.id} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <button type="button" onClick={() => onOpenVisit(patient.id)} className="min-w-0 text-left">
                    <p className="text-xs font-bold text-slate-900 truncate">{patient.name}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate">{patient.followUpFacility || 'Fasilitas follow-up belum diisi'}</p>
                  </button>
                  <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${statusMeta.tone}`}>{statusMeta.shortLabel}</span>
                </div>

                <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatVisitDate(patient.appointmentDate)}</span>
                  <span className={`px-1.5 py-0.5 rounded-full border ${getAppointmentDayMeta(patient.appointmentDate).tone}`}>
                    {getAppointmentDayMeta(patient.appointmentDate).label}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded-full border ${patientAlerts.length ? getAlertSeverityTone(patientAlerts) : getRiskTone(patient.risk)}`}>
                    {patientAlerts.length ? `${patientAlerts.length} alert` : `Risiko ${patient.risk || 'RENDAH'}`}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 mt-2">
                  <button type="button" onClick={() => { void onUpdateVisitStatus(patient.id, visitStatusEnum.PENDING); }} className={`rounded-lg px-2 py-1.5 text-[10px] font-semibold border ${status === visitStatusEnum.PENDING ? 'border-amber-300 bg-amber-100 text-amber-800' : 'border-slate-200 bg-white text-slate-600'}`}>Belum</button>
                  <button type="button" onClick={() => { void onUpdateVisitStatus(patient.id, visitStatusEnum.DONE); }} className={`rounded-lg px-2 py-1.5 text-[10px] font-semibold border ${status === visitStatusEnum.DONE ? 'border-emerald-300 bg-emerald-100 text-emerald-800' : 'border-slate-200 bg-white text-slate-600'}`}>Selesai</button>
                  <button type="button" onClick={() => { void onUpdateVisitStatus(patient.id, visitStatusEnum.ESCALATED); }} className={`rounded-lg px-2 py-1.5 text-[10px] font-semibold border ${status === visitStatusEnum.ESCALATED ? 'border-rose-300 bg-rose-100 text-rose-800' : 'border-slate-200 bg-white text-slate-600'}`}>Eskalasi</button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 mt-1.5">
                  <a href={patient.caregiverPhone ? `tel:${patient.caregiverPhone}` : undefined} className={`rounded-lg px-2 py-1.5 text-center text-[10px] font-semibold border ${patient.caregiverPhone ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100' : 'pointer-events-none border-slate-200 bg-slate-100 text-slate-400'}`}>Telepon</a>
                  <button type="button" onClick={() => onOpenHistory(patient.id)} className="rounded-lg px-2 py-1.5 text-[10px] font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-100">Riwayat</button>
                  <button type="button" onClick={() => onOpenVisit(patient.id)} className="rounded-lg px-2 py-1.5 text-[10px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100">Mulai visit</button>
                </div>
              </div>
            );
          }) : (
            <div className="rounded-[1.25rem] border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
              Tidak ada pasien pada filter ini.
            </div>
          )}
        </div>
      </section>

      <section className="bg-white/95 rounded-2xl border border-emerald-100 p-3 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-slate-400 font-bold">Kasus prioritas</p>
            <h3 className="text-xs font-bold text-slate-800 mt-0.5">Siapkan kunjungan berikutnya</h3>
          </div>
          <Users className="w-4 h-4 text-emerald-600" />
        </div>

        <div className="space-y-2">
          {(urgentPatients.length ? urgentPatients : patients.slice(0, 3)).slice(0, 3).map((patient) => {
            const statusMeta = getVisitStatusMeta(visitStatus(patient.id));
            return (
              <div key={patient.id} className="w-full text-left rounded-xl border border-slate-200 bg-slate-50 p-2.5 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{patient.name}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate">{patient.followUpFacility || 'Fasilitas follow-up belum diisi'}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${statusMeta.tone}`}>{statusMeta.shortLabel}</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatVisitDate(patient.appointmentDate)}</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-semibold">Mulai visit <ChevronRight className="w-3 h-3" /></span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mt-2">
                  <a href={patient.caregiverPhone ? `tel:${patient.caregiverPhone}` : undefined} className={`rounded-lg px-2 py-1.5 text-center text-[10px] font-semibold border ${patient.caregiverPhone ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100' : 'pointer-events-none border-slate-200 bg-slate-100 text-slate-400'}`}>Telepon</a>
                  <button type="button" onClick={() => onOpenHistory(patient.id)} className="rounded-lg px-2 py-1.5 text-[10px] font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-100">Riwayat</button>
                  <button type="button" onClick={() => onOpenVisit(patient.id)} className="rounded-lg px-2 py-1.5 text-[10px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100">Mulai visit</button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-2">
        <div className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
          <div className="flex items-center gap-2 text-slate-700">
            <Clock3 className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-bold">Agenda kontrol</h3>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 mb-2 text-[10px]">
            <div className="rounded-xl border border-rose-100 bg-rose-50 px-2.5 py-1.5 text-rose-800">
              <p className="font-bold">Hari ini</p>
              <p className="mt-0.5 text-base font-black">{todayAppointmentsCount}</p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-blue-800">
              <p className="font-bold">Besok</p>
              <p className="mt-0.5 text-base font-black">{tomorrowAppointmentsCount}</p>
            </div>
          </div>
          <div className="mt-2 space-y-2">
            {upcomingVisits.length ? upcomingVisits.map((patient) => (
              <div key={patient.id} className="text-[10px]">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800 truncate">{patient.name}</p>
                  <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold ${getAppointmentDayMeta(patient.appointmentDate).tone}`}>
                    {getAppointmentDayMeta(patient.appointmentDate).label}
                  </span>
                </div>
                <p className="text-slate-500 mt-0.5">{formatVisitDate(patient.appointmentDate)} {patient.appointmentTime || ''}</p>
              </div>
            )) : <p className="text-[10px] text-slate-500">Belum ada jadwal kontrol.</p>}
          </div>
        </div>

        <div className="bg-white/95 rounded-2xl border border-slate-200 p-3 shadow-sm">
          <div className="flex items-center gap-2 text-slate-700">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-bold">Sinyal lapangan</h3>
          </div>
          <div className="mt-2 space-y-2">
            <div className="rounded-xl bg-rose-50 border border-rose-100 px-2.5 py-1.5 text-[10px] text-rose-800">
              {openAlerts.filter((alert) => alert.level === 'MERAH').length} alert merah perlu respons cepat.
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-100 px-2.5 py-1.5 text-[10px] text-amber-800">
              {patients.filter((patient) => !patient.caregiverName).length} pasien belum punya pendamping tercatat.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}