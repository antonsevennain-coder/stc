import React from 'react';
import { ArrowDownRight, BarChart3, CheckCircle, ClipboardList, Layers, RefreshCw } from 'lucide-react';
import { WORKFLOW_COLOR_MAP, getWorkflowStepActivityCount } from './workflowModuleShared';

export default function WorkflowOverviewSection({ metrics, selectedStep, setSelectedStep, syncLog, workflowSteps }) {
  if (!workflowSteps.length) {
    return (
      <div className="bg-indigo-50/80 p-3 rounded-2xl border border-indigo-100 shadow-sm">
        <section className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center shadow-sm">
          <ClipboardList className="mx-auto h-8 w-8 text-slate-300" />
          <h3 className="mt-3 text-sm font-black text-slate-900">Tahapan workflow belum tersedia</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">Workflow akan muncul di sini setelah definisi tahapan koordinasi dimuat dari backend.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-indigo-50/80 p-3 rounded-2xl border border-indigo-100 shadow-sm space-y-4">
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: 'Total sinkronisasi', value: metrics.totalSyncs, tone: 'text-purple-600 bg-purple-50', icon: RefreshCw },
          { label: 'Aktor terhubung', value: metrics.uniqueActors, tone: 'text-blue-600 bg-blue-50', icon: Layers },
          { label: 'Alert kritis', value: metrics.redAlerts, tone: 'text-rose-600 bg-rose-50', icon: ClipboardList },
          { label: 'Rujukan pending', value: metrics.pendingReferrals, tone: 'text-amber-600 bg-amber-50', icon: BarChart3 },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div className={`rounded-xl p-2 ${item.tone}`}>
                <item.icon className="h-4 w-4" />
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">Live</span>
            </div>
            <p className="mt-3 text-xl font-black text-slate-900">{item.value}</p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-500">{item.label}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-3">
          <h3 className="flex items-center gap-2 text-xs font-black text-slate-900">
            <ClipboardList className="h-4 w-4 text-purple-600" />
            Timeline Workflow Koordinasi
          </h3>
          <p className="mt-1 text-[10px] text-slate-500">Klik satu tahapan untuk melihat aktivitas aktor dan konteks integrasi.</p>
        </div>

        <div className="p-4">
          <div className="relative">
            {workflowSteps.map((step, index) => {
              const palette = WORKFLOW_COLOR_MAP[step.color] || WORKFLOW_COLOR_MAP.blue;
              const Icon = step.icon;
              const isSelected = selectedStep === step.id;
              const isLast = index === workflowSteps.length - 1;

              return (
                <div key={step.id} className="relative flex items-start gap-4">
                  {!isLast && <div className="absolute left-[22px] top-[48px] h-[calc(100%-24px)] w-0.5 bg-gradient-to-b from-slate-300 to-slate-200" />}

                  <button
                    type="button"
                    onClick={() => setSelectedStep(isSelected ? null : step.id)}
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm transition-all ${
                      isSelected
                        ? `${palette.headerBg} text-white ring-4 ${palette.ring}/25 scale-105`
                        : `${palette.bg} ${palette.text} border ${palette.border} hover:scale-105`
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>

                  <div className="flex-1 pb-8">
                    <button
                      type="button"
                      onClick={() => setSelectedStep(isSelected ? null : step.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-all ${
                        isSelected ? `${palette.bg} ${palette.border} shadow-md` : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] ${palette.bg} ${palette.text}`}>
                            Tahap {step.id}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{step.actor}</span>
                        </div>
                        {isLast ? <RefreshCw className="h-4 w-4 text-rose-400" /> : <ArrowDownRight className="h-4 w-4 text-slate-300" />}
                      </div>

                      <h4 className="mt-2 text-xs font-black text-slate-900">{step.label}</h4>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{step.description}</p>

                      {isSelected && (
                        <div className={`mt-4 grid grid-cols-1 gap-3 border-t pt-4 md:grid-cols-3 ${palette.border}`}>
                          <div className="rounded-2xl border border-white bg-white/80 p-3">
                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">Status</p>
                            <p className="mt-2 flex items-center gap-2 text-sm font-bold text-emerald-700">
                              <CheckCircle className="h-4 w-4" /> Aktif
                            </p>
                          </div>
                          <div className="rounded-2xl border border-white bg-white/80 p-3">
                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">Aktivitas log</p>
                            <p className="mt-2 text-sm font-bold text-slate-800">{getWorkflowStepActivityCount(syncLog, step)} kejadian</p>
                          </div>
                          <div className="rounded-2xl border border-white bg-white/80 p-3">
                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">Makna tahap</p>
                            <p className="mt-2 text-xs leading-relaxed text-slate-600">{step.description}</p>
                          </div>
                        </div>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="ml-14 mt-2 flex items-center gap-2 text-xs text-slate-400">
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-rose-400" style={{ animationDuration: '4s' }} />
            <span>Siklus berulang: data kembali ke CDSS untuk evaluasi dan koordinasi lanjutan.</span>
          </div>
        </div>
      </section>
    </div>
  );
}