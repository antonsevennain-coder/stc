import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, X } from 'lucide-react';
import ModuleNotificationCenter from './ModuleNotificationCenter';
import useModuleNotifications from '../useModuleNotifications';
import WorkflowFeedSection from './WorkflowFeedSection';
import WorkflowOverviewSection from './WorkflowOverviewSection';
import WorkflowPatientsSection from './WorkflowPatientsSection';
import {
  WORKFLOW_NAV_ITEMS,
  getWorkflowMetrics,
  getWorkflowNavItemIcon,
  getWorkflowNotificationMeta,
  getWorkflowToastToneStyles,
  getWorkflowUnreadCount,
  getWorkflowUnreadCountsBySubtab,
} from './workflowModuleShared';

export default function ModulWorkflow({
  syncLog = [],
  alerts = [],
  patients = [],
  workflowSteps = [],
  workflowNotifications = [],
  workflowNotificationState = null,
  liveConnectionStatus = 'idle',
  liveConnectionUpdatedAtLabel = '',
  onViewportChange,
  onMarkWorkflowNotificationsRead,
}) {
  const rootRef = useRef(null);
  const badgeAnimationTimersRef = useRef({});
  const summaryAnimationTimersRef = useRef({});
  const summaryDeltaTimersRef = useRef({});
  const summaryVisualCooldownRef = useRef({ redAlerts: 0, pendingReferrals: 0 });
  const previousUnreadCountsRef = useRef({ overview: 0, feed: 0, patients: 0 });
  const previousCriticalMetricsRef = useRef(null);
  const [activeScreen, setActiveScreen] = useState('overview');
  const [selectedStep, setSelectedStep] = useState(workflowSteps[0]?.id || null);
  const [logFilter, setLogFilter] = useState('semua');
  const [animatedSubtabs, setAnimatedSubtabs] = useState({ overview: false, feed: false, patients: false });
  const [animatedSummaryChips, setAnimatedSummaryChips] = useState({ redAlerts: false, pendingReferrals: false });
  const [summaryMetricDeltas, setSummaryMetricDeltas] = useState({ redAlerts: 0, pendingReferrals: 0 });
  const {
    notificationHistory,
    setNotificationHistory,
    isNotificationCenterOpen,
    setIsNotificationCenterOpen,
    clearNotificationHistory,
    markNotificationRead,
    toastNotifications,
    dismissToast,
    pushToast,
  } = useModuleNotifications({
    scopeAttribute: 'workflow',
    enableToasts: true,
    markAllReadOnOpen: false,
    maxHistory: 8,
  });
  const knownNotificationSignaturesRef = useRef(null);

  const metrics = useMemo(() => getWorkflowMetrics(syncLog, alerts, patients), [syncLog, alerts, patients]);
  const unreadNotificationCount = useMemo(() => getWorkflowUnreadCount(workflowNotifications), [workflowNotifications]);
  const unreadCountsBySubtab = useMemo(() => getWorkflowUnreadCountsBySubtab(workflowNotifications), [workflowNotifications]);
  const notificationSignature = JSON.stringify(workflowNotifications.map((item) => `${item.signature}:${item.read ? '1' : '0'}`));
  const liveConnectionMeta = liveConnectionStatus === 'live'
    ? {
        label: 'Workflow live',
        description: liveConnectionUpdatedAtLabel ? `Update terakhir ${liveConnectionUpdatedAtLabel}` : 'Delta backend masuk otomatis',
        className: 'border-emerald-200 bg-emerald-50/90 text-emerald-800',
        dotClassName: 'bg-emerald-500',
      }
    : liveConnectionStatus === 'reconnecting'
      ? {
          label: 'Menyambung ulang',
          description: 'Stream workflow sedang dipulihkan',
          className: 'border-amber-200 bg-amber-50/90 text-amber-800',
          dotClassName: 'bg-amber-500 animate-pulse',
        }
      : liveConnectionStatus === 'connecting'
        ? {
            label: 'Menyambung live',
            description: 'Menghubungkan stream integrasi',
            className: 'border-blue-200 bg-blue-50/90 text-blue-800',
            dotClassName: 'bg-blue-500 animate-pulse',
          }
        : {
            label: 'Live belum aktif',
            description: 'Buka tab ini untuk memulai stream workflow',
            className: 'border-slate-200 bg-white/80 text-slate-700',
            dotClassName: 'bg-slate-400',
          };

  useEffect(() => {
    setNotificationHistory(workflowNotifications);
  }, [notificationSignature, setNotificationHistory, workflowNotifications]);

  useEffect(() => {
    const currentSignatures = new Set(workflowNotifications.map((item) => item.signature));

    if (!knownNotificationSignaturesRef.current) {
      knownNotificationSignaturesRef.current = currentSignatures;
      return;
    }

    workflowNotifications.forEach((item) => {
      if (!item.read && !knownNotificationSignaturesRef.current.has(item.signature)) {
        pushToast(item.message, item.tone === 'danger' ? 'danger' : item.tone === 'warning' ? 'warning' : 'info', {
          targetSubmenu: item.targetSubmenu,
        });
      }
    });

    knownNotificationSignaturesRef.current = currentSignatures;
  }, [pushToast, workflowNotifications]);

  useEffect(() => {
    const previousCounts = previousUnreadCountsRef.current;

    Object.entries(unreadCountsBySubtab).forEach(([subtabId, nextCount]) => {
      if (nextCount > (previousCounts[subtabId] || 0)) {
        setAnimatedSubtabs((current) => ({
          ...current,
          [subtabId]: true,
        }));

        if (badgeAnimationTimersRef.current[subtabId]) {
          window.clearTimeout(badgeAnimationTimersRef.current[subtabId]);
        }

        badgeAnimationTimersRef.current[subtabId] = window.setTimeout(() => {
          setAnimatedSubtabs((current) => ({
            ...current,
            [subtabId]: false,
          }));
        }, 820);
      }
    });

    previousUnreadCountsRef.current = unreadCountsBySubtab;

    return () => {
      Object.values(badgeAnimationTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
      badgeAnimationTimersRef.current = {};
    };
  }, [unreadCountsBySubtab]);

  useEffect(() => {
    const previousMetrics = previousCriticalMetricsRef.current;
    const nextMetrics = {
      redAlerts: metrics.redAlerts,
      pendingReferrals: metrics.pendingReferrals,
    };

    if (!previousMetrics) {
      previousCriticalMetricsRef.current = nextMetrics;
      return undefined;
    }

    Object.entries(nextMetrics).forEach(([metricKey, nextValue]) => {
      const previousValue = previousMetrics[metricKey];

      if (nextValue === previousValue) {
        return;
      }

      const delta = nextValue - previousValue;
      const now = Date.now();
      const isOutsideCooldown = now - (summaryVisualCooldownRef.current[metricKey] || 0) >= 1600;

      setSummaryMetricDeltas((current) => ({
        ...current,
        [metricKey]: delta,
      }));

      if (isOutsideCooldown) {
        summaryVisualCooldownRef.current[metricKey] = now;

        setAnimatedSummaryChips((current) => ({
          ...current,
          [metricKey]: true,
        }));

        if (summaryAnimationTimersRef.current[metricKey]) {
          window.clearTimeout(summaryAnimationTimersRef.current[metricKey]);
        }

        summaryAnimationTimersRef.current[metricKey] = window.setTimeout(() => {
          setAnimatedSummaryChips((current) => ({
            ...current,
            [metricKey]: false,
          }));
        }, 900);
      } else {
        setAnimatedSummaryChips((current) => ({
          ...current,
          [metricKey]: false,
        }));
      }

      if (summaryDeltaTimersRef.current[metricKey]) {
        window.clearTimeout(summaryDeltaTimersRef.current[metricKey]);
      }

      summaryDeltaTimersRef.current[metricKey] = window.setTimeout(() => {
        setSummaryMetricDeltas((current) => ({
          ...current,
          [metricKey]: 0,
        }));
      }, 2400);
    });

    previousCriticalMetricsRef.current = nextMetrics;

    return () => {
      Object.values(summaryAnimationTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
      summaryAnimationTimersRef.current = {};
      Object.values(summaryDeltaTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
      summaryDeltaTimersRef.current = {};
    };
  }, [metrics.pendingReferrals, metrics.redAlerts]);

  useEffect(() => {
    if (!isNotificationCenterOpen || !onMarkWorkflowNotificationsRead) {
      return;
    }

    const unreadSignatures = workflowNotifications.filter((item) => !item.read).map((item) => item.signature);

    if (unreadSignatures.length === 0) {
      return;
    }

    void onMarkWorkflowNotificationsRead({
      readSignatures: Array.from(new Set([
        ...(workflowNotificationState?.readSignatures || []),
        ...unreadSignatures,
      ])),
    }).catch(() => {});
  }, [isNotificationCenterOpen, onMarkWorkflowNotificationsRead, workflowNotificationState, workflowNotifications]);

  useEffect(() => {
    if (!onViewportChange || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const node = rootRef.current;
    if (!node) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        onViewportChange(entry.isIntersecting && entry.intersectionRatio >= 0.35);
      },
      {
        threshold: [0.35, 0.6],
      },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      onViewportChange(false);
    };
  }, [onViewportChange]);

  const handleNotificationOpen = (item) => {
    markNotificationRead(item.id);
    setIsNotificationCenterOpen(false);

    if (item.targetSubmenu) {
      setActiveScreen(item.targetSubmenu);
    }
  };

  return (
    <div ref={rootRef} className="space-y-6 pb-24 md:pb-6 animate-fadeIn">
      {toastNotifications.length > 0 && (
        <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(92vw,380px)] flex-col gap-3">
          {toastNotifications.map((toast) => {
            const toneStyles = getWorkflowToastToneStyles(toast.tone);
            const ToastIcon = toneStyles.icon;

            return (
              <div key={toast.id} className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-lg backdrop-blur ${toneStyles.card}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 rounded-xl p-2 ${toneStyles.badge}`}>
                    <ToastIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${toneStyles.badge}`}>{toneStyles.label}</span>
                      <button type="button" onClick={() => dismissToast(toast.id)} className="rounded-full p-1 text-current/60 transition-colors hover:bg-white/70 hover:text-current">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-2 text-sm font-medium leading-relaxed">{toast.message}</p>
                    <p className="mt-1 text-[11px] text-current/70">{toast.createdAt}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className="rounded-[2rem] bg-gradient-to-br from-purple-700 via-indigo-700 to-blue-700 p-6 text-white shadow-xl shadow-indigo-900/15">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
                <Layers className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.24em] text-indigo-100">Workflow & Integrasi</p>
                <h2 className="mt-1 text-xl font-black tracking-tight">Mesin koordinasi lintas aktor STC</h2>
              </div>
            </div>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-indigo-100/90">Pantau alur antar RS, Puskesmas, Kader, pasien, dan CDSS dari satu workspace yang lebih terstruktur, dengan feed integrasi dan daftar pasien aktif yang konsisten dengan modul lain.</p>
            <div className={`mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-bold backdrop-blur-sm ${liveConnectionMeta.className}`}>
              <span className={`h-2.5 w-2.5 rounded-full ${liveConnectionMeta.dotClassName}`}></span>
              <span>{liveConnectionMeta.label}</span>
            </div>
            <p className="mt-2 text-[11px] text-indigo-100/90">{liveConnectionMeta.description}</p>
          </div>

          <div className="flex flex-col items-end gap-3">
            <ModuleNotificationCenter
              scopeAttribute="workflow"
              unreadCount={unreadNotificationCount}
              hasPulse={unreadNotificationCount > 0}
              activeIconClassName="text-amber-200"
              idleIconClassName="text-indigo-50"
              ringClassName="ring-indigo-700"
              buttonLabel={unreadNotificationCount > 0 ? `${unreadNotificationCount} notifikasi` : notificationHistory.length > 0 ? 'Riwayat integrasi' : 'Notifikasi'}
              isOpen={isNotificationCenterOpen}
              onToggle={() => setIsNotificationCenterOpen((current) => !current)}
              onClose={() => setIsNotificationCenterOpen(false)}
              headerEyebrow="Workflow STC"
              headerTitle="Peringatan koordinasi"
              items={notificationHistory}
              onClear={() => {
                if (!onMarkWorkflowNotificationsRead) {
                  clearNotificationHistory();
                  return;
                }

                void onMarkWorkflowNotificationsRead({
                  readSignatures: workflowNotifications.map((item) => item.signature),
                }).catch(() => {});
              }}
              onOpenItem={handleNotificationOpen}
              getItemMeta={getWorkflowNotificationMeta}
              getItemActionLabel={(item) => item.actionLabel || 'Buka detail'}
              emptyTitle="Belum ada notifikasi"
              emptyDescription="Alert kritis, rujukan pending, dan sinkron gagal akan muncul di sini."
            />

            <div className="grid w-full max-w-xl grid-cols-3 gap-3 text-xs">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <p className="text-indigo-100">Pasien aktif</p>
                <p className="mt-1 text-lg font-black">{metrics.activePatients}</p>
              </div>
              <div className={`rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 backdrop-blur-sm ${animatedSummaryChips.redAlerts ? 'animate-summary-chip-alert' : ''}`}>
                <p className="text-indigo-100">Alert merah</p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="text-lg font-black">{metrics.redAlerts}</p>
                  {summaryMetricDeltas.redAlerts !== 0 && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${summaryMetricDeltas.redAlerts > 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-700'}`}>
                      {summaryMetricDeltas.redAlerts > 0 ? `+${summaryMetricDeltas.redAlerts}` : summaryMetricDeltas.redAlerts}
                    </span>
                  )}
                </div>
              </div>
              <div className={`rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 backdrop-blur-sm ${animatedSummaryChips.pendingReferrals ? 'animate-summary-chip-alert' : ''}`}>
                <p className="text-indigo-100">Rujukan pending</p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="text-lg font-black">{metrics.pendingReferrals}</p>
                  {summaryMetricDeltas.pendingReferrals !== 0 && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${summaryMetricDeltas.pendingReferrals > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                      {summaryMetricDeltas.pendingReferrals > 0 ? `+${summaryMetricDeltas.pendingReferrals}` : summaryMetricDeltas.pendingReferrals}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="hidden flex-wrap gap-2 md:flex">
        {WORKFLOW_NAV_ITEMS.map((item) => {
          const Icon = getWorkflowNavItemIcon(item.id);
          const isActive = activeScreen === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveScreen(item.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black transition-colors ${isActive ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {unreadCountsBySubtab[item.id] > 0 && (
                <span className={`min-w-5 rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${animatedSubtabs[item.id] ? 'animate-badge-pop' : ''} ${isActive ? 'bg-white text-slate-900' : 'bg-rose-500 text-white'}`}>
                  {unreadCountsBySubtab[item.id] > 9 ? '9+' : unreadCountsBySubtab[item.id]}
                </span>
              )}
            </button>
          );
        })}
      </section>

      <section className="sticky top-3 z-20 md:hidden">
        <div className="rounded-[1.5rem] border border-slate-200 bg-white/90 p-3 shadow-lg backdrop-blur">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide text-[11px] font-bold text-slate-600">
            <span className="rounded-full bg-slate-100 px-3 py-1.5 whitespace-nowrap">Pasien aktif {metrics.activePatients}</span>
            <span className={`inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 whitespace-nowrap text-rose-700 ${animatedSummaryChips.redAlerts ? 'animate-summary-chip-alert' : ''}`}>
              <span>Alert merah {metrics.redAlerts}</span>
              {summaryMetricDeltas.redAlerts !== 0 && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${summaryMetricDeltas.redAlerts > 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-700'}`}>
                  {summaryMetricDeltas.redAlerts > 0 ? `+${summaryMetricDeltas.redAlerts}` : summaryMetricDeltas.redAlerts}
                </span>
              )}
            </span>
            <span className={`inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 whitespace-nowrap text-amber-700 ${animatedSummaryChips.pendingReferrals ? 'animate-summary-chip-alert' : ''}`}>
              <span>Rujukan pending {metrics.pendingReferrals}</span>
              {summaryMetricDeltas.pendingReferrals !== 0 && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${summaryMetricDeltas.pendingReferrals > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                  {summaryMetricDeltas.pendingReferrals > 0 ? `+${summaryMetricDeltas.pendingReferrals}` : summaryMetricDeltas.pendingReferrals}
                </span>
              )}
            </span>
            <span className={`rounded-full border px-3 py-1.5 whitespace-nowrap ${liveConnectionMeta.className}`}>{liveConnectionMeta.label}</span>
          </div>
        </div>
      </section>

      {activeScreen === 'overview' && (
        <WorkflowOverviewSection
          metrics={metrics}
          selectedStep={selectedStep}
          setSelectedStep={setSelectedStep}
          syncLog={syncLog}
          workflowSteps={workflowSteps}
        />
      )}

      {activeScreen === 'feed' && <WorkflowFeedSection logFilter={logFilter} setLogFilter={setLogFilter} syncLog={syncLog} />}

      {activeScreen === 'patients' && <WorkflowPatientsSection alerts={alerts} patients={patients} workflowSteps={workflowSteps} />}

      <section className="fixed inset-x-4 bottom-4 z-30 md:hidden">
        <div className="grid grid-cols-3 gap-2 rounded-[1.75rem] border border-slate-200 bg-white/95 p-2 shadow-2xl backdrop-blur">
          {WORKFLOW_NAV_ITEMS.map((item) => {
            const Icon = getWorkflowNavItemIcon(item.id);
            const isActive = activeScreen === item.id;

            return (
              <button
                key={`mobile-${item.id}`}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2 text-[11px] font-black transition-colors ${isActive ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                <span className="relative inline-flex">
                  <Icon className="h-4 w-4" />
                  {unreadCountsBySubtab[item.id] > 0 && (
                    <span className={`absolute -right-2 -top-2 min-w-4 rounded-full px-1 py-0.5 text-[9px] font-black leading-none ${animatedSubtabs[item.id] ? 'animate-badge-pop' : ''} ${isActive ? 'bg-white text-slate-900' : 'bg-rose-500 text-white'}`}>
                      {unreadCountsBySubtab[item.id] > 9 ? '9+' : unreadCountsBySubtab[item.id]}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}