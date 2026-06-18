import React from 'react';
import { BarChart3, RefreshCw } from 'lucide-react';
import { WORKFLOW_LOG_FILTERS, filterWorkflowLog, formatWorkflowTimestamp, getWorkflowLogTone } from './workflowModuleShared';

export default function WorkflowFeedSection({ logFilter, setLogFilter, syncLog }) {
  const filteredLog = filterWorkflowLog(syncLog, logFilter);
  const hasAnyLog = syncLog.length > 0;

  return (
    <div className="bg-indigo-50/80 p-3 rounded-2xl border border-indigo-100 shadow-sm">
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="flex items-center gap-2 text-xs font-black text-slate-900">
              <BarChart3 className="h-4 w-4 text-indigo-600" />
              Feed Integrasi Data
            </h3>
            <p className="mt-1 text-[10px] text-slate-500">{filteredLog.length} kejadian workflow yang sesuai filter saat ini.</p>
          </div>

        <div className="flex flex-wrap gap-1.5">
          {WORKFLOW_LOG_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setLogFilter(filter.id)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-black transition-colors ${
                logFilter === filter.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[560px] overflow-y-auto">
        {filteredLog.length === 0 ? (
          <div className="px-6 py-12 text-center text-slate-400">
            <RefreshCw className="mx-auto h-8 w-8 opacity-30" />
            <p className="mt-3 text-sm font-semibold">{hasAnyLog ? 'Tidak ada log untuk filter ini' : 'Belum ada aktivitas integrasi'}</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              {hasAnyLog
                ? 'Coba pindah filter untuk melihat alur dari aktor lain atau tunggu event workflow berikutnya masuk secara live.'
                : 'Saat discharge, alert CDSS, atau perubahan status rujukan terjadi, event integrasi akan muncul di feed ini.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredLog.map((entry) => {
              const tone = getWorkflowLogTone(entry);
              const ToneIcon = tone.icon;

              return (
                <div key={entry.id} className="px-4 py-3 hover:bg-slate-50/80 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 rounded-xl p-2 ${tone.bg} ${tone.text}`}>
                      <ToneIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-[0.16em] ${tone.bg} ${tone.text}`}>{tone.label}</span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{entry.type}</span>
                        <span className="ml-auto text-[10px] text-slate-400">{formatWorkflowTimestamp(entry.timestamp)}</span>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-slate-900">{entry.source} → {entry.target}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{entry.detail}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-500">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold">Pasien: {entry.patient || '-'}</span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold">Status: {entry.status || 'SUCCESS'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </section>
    </div>
  );
}