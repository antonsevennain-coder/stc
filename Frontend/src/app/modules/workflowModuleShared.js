import { AlertTriangle, Bell, CheckCircle2, Clock3, Layers, RefreshCw, UserRound } from 'lucide-react';

export const WORKFLOW_NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'feed', label: 'Feed' },
  { id: 'patients', label: 'Pasien' },
];

export const WORKFLOW_COLOR_MAP = {
  blue: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', ring: 'ring-blue-400', dot: 'bg-blue-500', headerBg: 'bg-blue-600' },
  purple: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', ring: 'ring-purple-400', dot: 'bg-purple-500', headerBg: 'bg-purple-600' },
  teal: { bg: 'bg-teal-50', border: 'border-teal-200', text: 'text-teal-700', ring: 'ring-teal-400', dot: 'bg-teal-500', headerBg: 'bg-teal-600' },
  emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', ring: 'ring-emerald-400', dot: 'bg-emerald-500', headerBg: 'bg-emerald-600' },
  indigo: { bg: 'bg-indigo-50', border: 'border-indigo-200', text: 'text-indigo-700', ring: 'ring-indigo-400', dot: 'bg-indigo-500', headerBg: 'bg-indigo-600' },
  rose: { bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-700', ring: 'ring-rose-400', dot: 'bg-rose-500', headerBg: 'bg-rose-600' },
};

export const WORKFLOW_LOG_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'rs', label: 'RS' },
  { id: 'puskesmas', label: 'Puskesmas' },
  { id: 'kader', label: 'Kader' },
  { id: 'sistem', label: 'Sistem' },
];

export function safeJsonParse(value, fallback) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function formatWorkflowTimestamp(value) {
  if (!value) {
    return '-';
  }

  const parsed = new Date(value);

  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return String(value);
}

export function getWorkflowMetrics(syncLog = [], alerts = [], patients = []) {
  const uniqueActors = new Set();

  syncLog.forEach((entry) => {
    if (entry.source) {
      uniqueActors.add(entry.source);
    }
    if (entry.target) {
      uniqueActors.add(entry.target);
    }
  });

  return {
    totalSyncs: syncLog.length,
    uniqueActors: uniqueActors.size,
    totalAlerts: alerts.length,
    redAlerts: alerts.filter((entry) => entry.level === 'MERAH').length,
    activePatients: patients.length,
    pendingReferrals: syncLog.filter((entry) => entry.type === 'REFERRAL' && entry.status === 'PENDING_CONFIRMATION').length,
  };
}

export function getWorkflowLogTone(entry) {
  if (entry.status === 'FAILED') {
    return {
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      dot: 'bg-rose-500',
      label: 'Gagal',
      icon: AlertTriangle,
    };
  }

  if (entry.type === 'ALERT' || entry.level === 'warning') {
    return {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      dot: 'bg-amber-500',
      label: 'Alert',
      icon: Bell,
    };
  }

  if (entry.type === 'REFERRAL' || entry.status === 'PENDING_CONFIRMATION') {
    return {
      bg: 'bg-blue-50',
      text: 'text-blue-700',
      dot: 'bg-blue-500',
      label: 'Rujukan',
      icon: Clock3,
    };
  }

  return {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
    label: 'Sinkron',
    icon: CheckCircle2,
  };
}

export function filterWorkflowLog(syncLog = [], logFilter = 'semua') {
  if (logFilter === 'semua') {
    return syncLog;
  }

  return syncLog.filter((entry) => {
    const haystack = [entry.source, entry.target, entry.type, entry.detail, entry.patient]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (logFilter === 'sistem') {
      return /sistem|cdss/.test(haystack);
    }

    return haystack.includes(logFilter);
  });
}

export function getWorkflowStepActivityCount(syncLog = [], step) {
  const actorKey = String(step?.actor || '').toLowerCase();

  return syncLog.filter((entry) => {
    const source = String(entry.source || '').toLowerCase();
    const target = String(entry.target || '').toLowerCase();
    return source.includes(actorKey) || target.includes(actorKey);
  }).length;
}

const WORKFLOW_STATUS_STEP_INDEX = {
  draft_handoff: 1,
  resume_completed: 1,
  sync_pending: 2,
  awaiting_puskesmas: 3,
  followup_active: 4,
  closed: 6,
};

export function getWorkflowPatientSummary(patient, alerts = []) {
  const patientAlerts = alerts.filter((entry) => Number(entry.patientId) === Number(patient.id));
  const hasRed = patientAlerts.some((entry) => entry.level === 'MERAH');
  const hasYellow = patientAlerts.some((entry) => entry.level === 'KUNING');
  const workflowStep = WORKFLOW_STATUS_STEP_INDEX[patient.workflowStatus] || (hasRed ? 2 : hasYellow ? 3 : 4);

  if (hasRed) {
    return {
      statusLabel: 'Kritis',
      statusTone: 'bg-rose-50 text-rose-700',
      stepIndex: workflowStep,
      alerts: patientAlerts,
    };
  }

  if (hasYellow) {
    return {
      statusLabel: 'Perlu perhatian',
      statusTone: 'bg-amber-50 text-amber-700',
      stepIndex: workflowStep,
      alerts: patientAlerts,
    };
  }

  return {
    statusLabel: patient.workflowStatus === 'closed' ? 'Selesai' : 'Stabil',
    statusTone: patient.workflowStatus === 'closed' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700',
    stepIndex: workflowStep,
    alerts: patientAlerts,
  };
}

export function buildWorkflowNotificationSignals({ syncLog = [], alerts = [], patients = [] }) {
  const redAlerts = alerts.filter((entry) => entry.level === 'MERAH' && entry.status === 'OPEN');
  const pendingReferrals = syncLog.filter((entry) => entry.type === 'REFERRAL' && entry.status === 'PENDING_CONFIRMATION');
  const failedSyncs = syncLog.filter((entry) => entry.status === 'FAILED');

  return [
    redAlerts.length > 0
      ? {
          id: 'workflow-red-alerts',
          signature: `workflow-red-alerts:${redAlerts.map((entry) => entry.id).join(',')}`,
          tone: 'danger',
          label: 'Alert kritis',
          message: `${redAlerts.length} alert merah aktif memerlukan koordinasi cepat antartim.`,
          actionLabel: 'Buka feed integrasi',
          targetSubmenu: 'feed',
        }
      : null,
    pendingReferrals.length > 0
      ? {
          id: 'workflow-pending-referrals',
          signature: `workflow-pending-referrals:${pendingReferrals.map((entry) => entry.id).join(',')}`,
          tone: 'warning',
          label: 'Rujukan pending',
          message: `${pendingReferrals.length} rujukan belum dikonfirmasi oleh tujuan dan perlu dipantau.`,
          actionLabel: 'Buka alur rujukan',
          targetSubmenu: 'feed',
        }
      : null,
    failedSyncs.length > 0
      ? {
          id: 'workflow-failed-syncs',
          signature: `workflow-failed-syncs:${failedSyncs.map((entry) => entry.id).join(',')}`,
          tone: 'danger',
          label: 'Sinkron gagal',
          message: `${failedSyncs.length} transaksi integrasi gagal dan perlu investigasi.`,
          actionLabel: 'Buka feed integrasi',
          targetSubmenu: 'feed',
        }
      : null,
    patients.length > 0
      ? {
          id: 'workflow-patient-volume',
          signature: `workflow-patient-volume:${patients.length}`,
          tone: 'info',
          label: 'Pasien aktif',
          message: `${patients.length} pasien aktif sedang bergerak dalam workflow STC saat ini.`,
          actionLabel: 'Buka daftar pasien',
          targetSubmenu: 'patients',
        }
      : null,
  ].filter(Boolean);
}

export function buildWorkflowNotificationHistory(previousHistory, signals) {
  const previousBySignature = new Map(previousHistory.map((item) => [item.signature, item]));

  return signals.map((signal) => {
    const previousItem = previousBySignature.get(signal.signature);

    if (previousItem) {
      return {
        ...previousItem,
        ...signal,
      };
    }

    return {
      ...signal,
      id: `${signal.id}-${Date.now()}`,
      createdAt: new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      read: false,
    };
  });
}

export function getWorkflowNotificationMeta(item) {
  if (item.tone === 'danger') {
    return {
      icon: AlertTriangle,
      cardClass: item.read ? 'border-slate-200 bg-slate-50/80' : 'border-rose-200 bg-rose-50/90',
      iconBadgeClass: item.read ? 'bg-white text-slate-500 border border-slate-200' : 'bg-rose-100 text-rose-700',
      badgeClass: item.read ? 'bg-white text-slate-500 border border-slate-200' : 'bg-rose-100 text-rose-700',
      label: item.read ? 'Dibaca' : item.label,
    };
  }

  if (item.tone === 'warning') {
    return {
      icon: Clock3,
      cardClass: item.read ? 'border-slate-200 bg-slate-50/80' : 'border-amber-200 bg-amber-50/90',
      iconBadgeClass: item.read ? 'bg-white text-slate-500 border border-slate-200' : 'bg-amber-100 text-amber-700',
      badgeClass: item.read ? 'bg-white text-slate-500 border border-slate-200' : 'bg-amber-100 text-amber-700',
      label: item.read ? 'Dibaca' : item.label,
    };
  }

  return {
    icon: Layers,
    cardClass: item.read ? 'border-slate-200 bg-slate-50/80' : 'border-blue-200 bg-blue-50/90',
    iconBadgeClass: item.read ? 'bg-white text-slate-500 border border-slate-200' : 'bg-blue-100 text-blue-700',
    badgeClass: item.read ? 'bg-white text-slate-500 border border-slate-200' : 'bg-blue-100 text-blue-700',
    label: item.read ? 'Dibaca' : item.label,
  };
}

export function getWorkflowToastToneStyles(tone) {
  if (tone === 'danger') {
    return {
      label: 'Kritis',
      icon: AlertTriangle,
      card: 'border-rose-200 bg-rose-50/95 text-rose-900',
      badge: 'bg-rose-100 text-rose-700',
    };
  }

  if (tone === 'warning') {
    return {
      label: 'Perhatian',
      icon: Clock3,
      card: 'border-amber-200 bg-amber-50/95 text-amber-900',
      badge: 'bg-amber-100 text-amber-700',
    };
  }

  return {
    label: 'Info',
    icon: RefreshCw,
    card: 'border-blue-200 bg-blue-50/95 text-blue-900',
    badge: 'bg-blue-100 text-blue-700',
  };
}

export function getWorkflowNavItemIcon(itemId) {
  switch (itemId) {
    case 'feed':
      return Bell;
    case 'patients':
      return UserRound;
    default:
      return Layers;
  }
}

export function getWorkflowUnreadCount(items = []) {
  return items.filter((item) => !item.read).length;
}

export function getWorkflowUnreadCountsBySubtab(items = []) {
  return items.reduce((summary, item) => {
    if (item.read) {
      return summary;
    }

    const targetKey = item.targetSubmenu || 'overview';
    summary[targetKey] = (summary[targetKey] || 0) + 1;
    return summary;
  }, {
    overview: 0,
    feed: 0,
    patients: 0,
  });
}