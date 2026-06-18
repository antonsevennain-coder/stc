import React from 'react';
import { UserRound, Users } from 'lucide-react';
import { WORKFLOW_COLOR_MAP, getWorkflowPatientSummary } from './workflowModuleShared';

export default function WorkflowPatientsSection({ alerts, patients, workflowSteps }) {
  if (!patients.length) {
    return (
      <div className="bg-indigo-50/80 p-3 rounded-2xl border border-indigo-100 shadow-sm">
        <section className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center shadow-sm">
          <Users className="mx-auto h-8 w-8 text-slate-300" />
          <h3 className="mt-3 text-sm font-black text-slate-900">Belum ada pasien aktif</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">Daftar pasien aktif akan muncul ketika ada kasus discharge, follow-up, atau alert yang sedang berjalan di workflow STC.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-indigo-50/80 p-3 rounded-2xl border border-indigo-100 shadow-sm">
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-3">
          <h3 className="flex items-center gap-2 text-xs font-black text-slate-900">
            <Users className="h-4 w-4 text-teal-600" />
            Pasien Aktif dalam Workflow
          </h3>
          <p className="mt-1 text-[10px] text-slate-500">Pantau posisi pasien dalam alur integrasi dan alert yang masih terbuka.</p>
        </div>

        <div className="divide-y divide-slate-100">
          {patients.map((patient) => {
            const summary = getWorkflowPatientSummary(patient, alerts);

            return (
              <div key={patient.id} className="px-4 py-3 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                      <UserRound className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black text-slate-900">{patient.name}</p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">{patient.diagnosis || '-'} • Risiko {patient.risk || '-'}</p>
                    </div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] ${summary.statusTone}`}>{summary.statusLabel}</span>
              </div>

              <div className="mt-4 flex items-center gap-1 overflow-x-auto pb-1">
                {workflowSteps.map((step, index) => {
                  const palette = WORKFLOW_COLOR_MAP[step.color] || WORKFLOW_COLOR_MAP.blue;
                  const isActive = index < summary.stepIndex;
                  const isCurrent = index === summary.stepIndex - 1;

                  return (
                    <div key={`${patient.id}-${step.id}`} className="flex items-center gap-1">
                      <div
                        title={step.label}
                        className={`flex h-7 w-7 items-center justify-center rounded-xl text-[10px] font-black transition-all ${
                          isCurrent
                            ? `${palette.headerBg} text-white ring-2 ${palette.ring}/25`
                            : isActive
                              ? `${palette.bg} ${palette.text}`
                              : 'bg-slate-100 text-slate-300'
                        }`}
                      >
                        {index + 1}
                      </div>
                      {index < workflowSteps.length - 1 && <div className={`h-0.5 w-4 rounded ${isActive ? palette.dot : 'bg-slate-200'}`} />}
                    </div>
                  );
                })}
              </div>

              {summary.alerts.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {summary.alerts.slice(0, 3).map((alert) => (
                    <span
                      key={alert.id}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${alert.level === 'MERAH' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}
                    >
                      {alert.message}
                    </span>
                  ))}
                  {summary.alerts.length > 3 && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">+{summary.alerts.length - 3} lainnya</span>
                  )}
                </div>
              )}
            </div>
          );
          })}
        </div>
      </section>
    </div>
  );
}