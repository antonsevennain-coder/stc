import { AlertTriangle, Bell, CheckCircle2 } from 'lucide-react';
import { getMedicationAdministrationCopy } from '../medicationRoutes';

export const SELF_CHECK_STORAGE_KEY = 'stc-pasien-self-check';
export const MEDICATION_TRACKER_STORAGE_KEY = 'stc-pasien-medication-tracker';
export const PATIENT_NOTIFICATION_HISTORY_STORAGE_KEY = 'stc-pasien-notification-history';
export const PATIENT_EDUCATION_STORAGE_KEY = 'stc-pasien-education';
export const PATIENT_BACKEND_ALERT_READ_STORAGE_KEY = 'stc-pasien-backend-alert-read';

export const PATIENT_NAV_ITEMS = [
  { id: 'home', label: 'Beranda' },
  { id: 'checkin', label: 'Periksa' },
  { id: 'history', label: 'Riwayat' },
];

export const SELF_CHECK_DEFAULTS = {
  sys: '',
  dia: '',
  gds: '',
  gdp: '',
  cholesterol: '',
  adherence: 'Ya',
  notes: '',
};

export const PATIENT_SELF_SYMPTOMS = [
  'Pusing berputar/Pingsan',
  'Sesak napas',
  'Nyeri dada',
  'Mual atau muntah',
  'Lemas berlebih',
  'Bengkak kaki',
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

export function formatVisitDate(value) {
  if (!value) {
    return 'Belum dijadwalkan';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getAppointmentMeta(appointmentDate) {
  if (!appointmentDate) {
    return {
      label: 'Belum dijadwalkan',
      tone: 'border-slate-200 bg-slate-100 text-slate-600',
      countdownLabel: 'Belum ada jadwal kontrol',
      daysUntil: null,
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const visitDate = new Date(appointmentDate);
  visitDate.setHours(0, 0, 0, 0);

  const diffDays = Math.round((visitDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: 'Terlambat',
      tone: 'border-rose-200 bg-rose-100 text-rose-700',
      countdownLabel: `${Math.abs(diffDays)} hari terlewat`,
      daysUntil: diffDays,
    };
  }

  if (diffDays === 0) {
    return {
      label: 'Hari ini',
      tone: 'border-amber-200 bg-amber-100 text-amber-700',
      countdownLabel: 'Kontrol hari ini',
      daysUntil: diffDays,
    };
  }

  if (diffDays === 1) {
    return {
      label: 'Besok',
      tone: 'border-blue-200 bg-blue-100 text-blue-700',
      countdownLabel: 'Kontrol besok',
      daysUntil: diffDays,
    };
  }

  return {
    label: 'Terjadwal',
    tone: 'border-emerald-200 bg-emerald-100 text-emerald-700',
    countdownLabel: `${diffDays} hari lagi`,
    daysUntil: diffDays,
  };
}

export function getLatestVitalSummary(patient) {
  if (!patient) {
    return {
      items: [],
      sourceUnit: '',
      date: '-',
    };
  }

  const latestEntry = patient.vitalHistory?.[patient.vitalHistory.length - 1] || null;
  const sourceUnit = latestEntry?.sourceUnit || patient.sourceHospital ? (latestEntry?.sourceUnit || `${patient.sourceHospital} (RS discharge)`) : 'Sumber belum tercatat';

  return {
    sourceUnit,
    date: latestEntry?.date || patient.lastUpdate || patient.appointmentDate || '-',
    items: [
      { id: 'bp', label: 'Tensi akhir', value: `${patient.sys || '-'} / ${patient.dia || '-'}`, tone: 'bg-rose-50 text-rose-700 border-rose-100' },
      { id: 'gds', label: 'GDS akhir', value: patient.gds || '-', tone: 'bg-blue-50 text-blue-700 border-blue-100' },
      { id: 'cholesterol', label: 'Kolesterol', value: patient.cholesterol || '-', tone: 'bg-amber-50 text-amber-700 border-amber-100' },
      { id: 'risk', label: 'Risiko', value: patient.risk || 'RENDAH', tone: 'bg-brand-50 text-brand-700 border-brand-100' },
    ],
  };
}

export function getMedicationCompletion(medications = [], medsTaken = {}) {
  const total = medications.length;
  const completed = medications.filter((medication, index) => Boolean(getMedicationTaken(medsTaken, medication, index))).length;

  return {
    total,
    completed,
    pending: Math.max(total - completed, 0),
  };
}

export function buildPatientNotificationSignals({ patient, appointmentMeta, medicationCompletion, openPatientAlerts = [] }) {
  if (!patient) {
    return [];
  }

  const priorityAlert = openPatientAlerts.find((alert) => alert.level === 'MERAH')
    || openPatientAlerts.find((alert) => alert.level === 'KUNING');

  return [
    priorityAlert
      ? {
          id: `patient-priority-alert-${priorityAlert.level.toLowerCase()}`,
          signature: `patient-priority-alert:${patient.id}:${priorityAlert.id || priorityAlert.message}`,
          tone: priorityAlert.level === 'MERAH' ? 'danger' : 'warning',
          label: priorityAlert.level === 'MERAH' ? 'Peringatan merah' : 'Peringatan kuning',
          title: priorityAlert.level === 'MERAH' ? 'Ada peringatan prioritas tinggi' : 'Ada peringatan yang perlu ditindaklanjuti',
          message: priorityAlert.recommendedAction || priorityAlert.message,
          actionLabel: 'Lihat riwayat & petunjuk',
          targetScreen: 'history',
        }
      : null,
    appointmentMeta.daysUntil === 0
      ? {
          id: 'patient-control-today',
          signature: `patient-control-today:${patient.id}:${patient.appointmentDate}`,
          tone: 'warning',
          label: 'Kontrol hari ini',
          title: 'Jadwal kontrol hari ini',
          message: `Anda punya jadwal kontrol hari ini${patient.appointmentTime ? ` pukul ${patient.appointmentTime}` : ''}.`,
          actionLabel: 'Buka periksa mandiri',
          targetScreen: 'checkin',
        }
      : null,
    appointmentMeta.daysUntil !== null && appointmentMeta.daysUntil < 0
      ? {
          id: 'patient-control-overdue',
          signature: `patient-control-overdue:${patient.id}:${patient.appointmentDate}`,
          tone: 'danger',
          label: 'Kontrol terlewat',
          title: 'Kontrol Anda terlewat',
          message: 'Segera hubungi fasilitas tindak lanjut atau lakukan periksa mandiri hari ini.',
          actionLabel: 'Lihat detail kontrol',
          targetScreen: 'history',
        }
      : null,
    medicationCompletion.pending > 0
      ? {
          id: 'patient-medication-reminder',
          signature: `patient-medication-reminder:${patient.id}:${medicationCompletion.pending}`,
          tone: 'info',
          label: 'Obat hari ini',
          title: 'Masih ada obat belum dikonfirmasi',
          message: `${medicationCompletion.pending} obat rutin belum Anda konfirmasi hari ini.`,
          actionLabel: 'Buka jadwal obat',
          targetScreen: 'home',
        }
      : null,
  ].filter(Boolean);
}

export function buildNotificationHistory(previousHistory, signals) {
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

export function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

export function getMedicationTrackerKey(medication, dateKey = getTodayDateKey(), index = 0) {
  const baseKey = medication?.id ? `med-${medication.id}` : `${medication?.name || 'medication'}-${index}`;
  return `${dateKey}:${baseKey}`;
}

export function getMedicationTaken(tracker, medication, index = 0, dateKey = getTodayDateKey()) {
  const key = getMedicationTrackerKey(medication, dateKey, index);
  return Boolean(tracker?.[key]?.taken ?? tracker?.[key]);
}

export function buildMedicationTimeline(tracker = {}) {
  const entries = Object.values(tracker)
    .filter((entry) => entry && typeof entry === 'object' && entry.dateKey)
    .sort((left, right) => new Date(right.updatedAt || right.dateKey) - new Date(left.updatedAt || left.dateKey));

  const groupedTimeline = entries.reduce((groups, entry, index) => {
    const existingGroup = groups.find((group) => group.dateKey === entry.dateKey);
    const item = {
      id: `${entry.dateKey}-${entry.medicationLabel || index}`,
      medicationLabel: entry.medicationLabel || 'Obat rutin',
      taken: Boolean(entry.taken),
      statusLabel: Boolean(entry.taken)
        ? getMedicationAdministrationCopy(entry.medicationRoute).positivePast
        : getMedicationAdministrationCopy(entry.medicationRoute).negativePast,
      updatedAt: entry.updatedAt || entry.dateKey,
    };

    if (existingGroup) {
      existingGroup.items.push(item);
      return groups;
    }

    return [
      ...groups,
      {
        dateKey: entry.dateKey,
        items: [item],
      },
    ];
  }, []);

  return groupedTimeline.slice(0, 7);
}

function buildDiagnosisEducation(patient) {
  const diagnosisText = `${patient?.diagnosis || ''} ${patient?.secondaryDiagnosis || ''}`.toLowerCase();
  const cards = [];

  if (diagnosisText.includes('hipertensi')) {
    cards.push({
      id: 'edu-hipertensi',
      badge: 'Hipertensi',
      title: 'Jaga tekanan darah tetap stabil',
      description: 'Batasi garam, ukur tensi secara teratur, dan minum obat pada jam yang sama setiap hari.',
      tone: 'border-blue-200 bg-blue-50 text-blue-800',
    });
  }

  if (diagnosisText.includes('diabetes') || diagnosisText.includes('dm')) {
    cards.push({
      id: 'edu-diabetes',
      badge: 'Diabetes',
      title: 'Pantau asupan gula dan makan teratur',
      description: 'Jangan melewatkan makan, cek gula darah bila memungkinkan, dan simpan camilan darurat bila pernah hipoglikemia.',
      tone: 'border-amber-200 bg-amber-50 text-amber-800',
    });
  }

  if (cards.length === 0) {
    cards.push({
      id: 'edu-general',
      badge: 'Perawatan rutin',
      title: 'Lanjutkan pemantauan harian',
      description: 'Catat keluhan baru, siapkan obat harian, dan datang kontrol sesuai jadwal yang sudah ditentukan.',
      tone: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    });
  }

  return cards;
}

function buildAlertEducation(alerts = []) {
  return alerts.slice(0, 2).map((alert, index) => ({
    id: `edu-alert-${alert.id || index}`,
    badge: alert.level === 'MERAH' ? 'Prioritas tinggi' : 'Perlu perhatian',
    title: alert.level === 'MERAH' ? 'Ikuti instruksi eskalasi segera' : 'Perhatikan peringatan terbaru',
    description: alert.recommendedAction || alert.message,
    tone: alert.level === 'MERAH'
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : 'border-orange-200 bg-orange-50 text-orange-800',
  }));
}

export function buildDynamicEducationCards(patient, alerts = []) {
  const diagnosisCards = buildDiagnosisEducation(patient);
  const alertCards = buildAlertEducation(alerts);
  const carePlanCard = patient?.diet || patient?.activityLimit || patient?.followUpNotes
    ? [{
        id: 'edu-plan',
        badge: 'Rencana pulang',
        title: 'Ikuti rencana perawatan dari discharge',
        description: [patient?.diet, patient?.activityLimit, patient?.followUpNotes].filter(Boolean).join(' | '),
        tone: 'border-brand-200 bg-brand-50 text-brand-800',
      }]
    : [];

  return [...alertCards, ...diagnosisCards, ...carePlanCard].slice(0, 4);
}

function extractDateAndTimeFromTimestamp(timestamp) {
  const value = String(timestamp || '').trim();
  const parsedDate = new Date(value);

  if (!Number.isNaN(parsedDate.getTime())) {
    return {
      dateKey: parsedDate.toISOString().slice(0, 10),
      timeLabel: parsedDate.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  }

  const match = value.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})(?:,?\s+|\s+)(\d{1,2})[:.](\d{2})/);

  if (!match) {
    return {
      dateKey: value,
      timeLabel: value,
    };
  }

  const [, day, month, year, hour, minute] = match;
  const normalizedYear = year.length === 2 ? `20${year}` : year;

  return {
    dateKey: `${normalizedYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
    timeLabel: `${hour.padStart(2, '0')}:${minute}`,
  };
}

export function buildCheckInTimeline(selfCheckEntries = []) {
  return selfCheckEntries
    .reduce((groups, entry) => {
      const { dateKey, timeLabel } = extractDateAndTimeFromTimestamp(entry.createdAt);
      const currentGroup = groups.find((item) => item.dateKey === dateKey);
      const timelineItem = {
        id: entry.id,
        source: entry.source,
        sys: entry.sys,
        dia: entry.dia,
        gds: entry.gds,
        gdp: entry.gdp,
        hba1c: entry.hba1c,
        cholesterol: entry.cholesterol,
        adherence: entry.adherence,
        notes: entry.notes,
        symptoms: entry.symptoms || [],
        alertCount: entry.alertCount || 0,
        timeLabel,
        tone: (entry.alertCount || 0) > 0 ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700',
      };

      if (currentGroup) {
        currentGroup.items.push(timelineItem);
        return groups;
      }

      return [...groups, { dateKey, items: [timelineItem] }];
    }, [])
    .slice(0, 7);
}

export function buildBackendEventNotificationSignals(syncLogs = [], patientName = '') {
  return syncLogs
    .filter((entry) => entry.patient === patientName && entry.type === 'ALERT')
    .slice(0, 4)
    .map((entry) => ({
      id: `patient-backend-alert-${entry.id}`,
      signature: `patient-backend-alert:${entry.id}`,
      tone: /merah/i.test(entry.detail) ? 'danger' : 'warning',
      label: /merah/i.test(entry.detail) ? 'Peringatan merah' : 'Peringatan kuning',
      title: 'Event log STC terbaru',
      message: entry.detail,
      actionLabel: 'Buka riwayat periksa',
      targetScreen: 'history',
      createdAt: entry.timestamp,
    }));
}

export function getToastToneStyles(tone) {
  switch (tone) {
    case 'success':
      return {
        label: 'Sukses',
        icon: CheckCircle2,
        card: 'border-emerald-200 bg-emerald-50/95 text-emerald-900',
        badge: 'bg-emerald-100 text-emerald-700',
      };
    case 'error':
      return {
        label: 'Error',
        icon: AlertTriangle,
        card: 'border-rose-200 bg-rose-50/95 text-rose-900',
        badge: 'bg-rose-100 text-rose-700',
      };
    case 'warning':
      return {
        label: 'Perhatian',
        icon: AlertTriangle,
        card: 'border-amber-200 bg-amber-50/95 text-amber-900',
        badge: 'bg-amber-100 text-amber-700',
      };
    default:
      return {
        label: 'Info',
        icon: Bell,
        card: 'border-blue-200 bg-blue-50/95 text-blue-900',
        badge: 'bg-blue-100 text-blue-700',
      };
  }
}

export function getPatientBackendAlertReadKey(patientId) {
  return `${PATIENT_BACKEND_ALERT_READ_STORAGE_KEY}:${patientId || 'unknown'}`;
}

export function getLatestBackendAlertId(syncLogs = [], patientName = '') {
  return syncLogs
    .filter((entry) => entry.patient === patientName && entry.type === 'ALERT')
    .reduce((latestId, entry) => Math.max(latestId, Number(entry.id) || 0), 0);
}

export function getUnreadBackendAlertCount(syncLogs = [], patientName = '', lastReadId = 0) {
  return syncLogs.filter((entry) => entry.patient === patientName && entry.type === 'ALERT' && Number(entry.id) > Number(lastReadId || 0)).length;
}