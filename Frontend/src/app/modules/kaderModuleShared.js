export const DEFAULT_VITALS = {
  sys: '',
  dia: '',
  gds: '',
  gdp: '',
  cholesterol: '',
  pulse: '',
  weight: '',
  adherence: 'Ya',
  nonAdherenceReason: '',
  medicationAdherence: {},
  notes: '',
};

export const DANGER_SYMPTOMS = [
  'Nyeri dada',
  'Sesak napas',
  'Pusing berputar/Pingsan',
  'Lemas/lelah berlebihan',
  'Luka tidak sembuh',
  'Penglihatan kabur mendadak',
  'Kesemutan parah/lumpuh',
];

export const MOBILE_NAV_ITEMS = [
  { id: 'home', label: 'Beranda' },
  { id: 'visit', label: 'Kunjungan' },
  { id: 'history', label: 'Riwayat' },
];

export const VISIT_STATUS = {
  PENDING: 'BELUM_DIKUNJUNGI',
  DONE: 'SUDAH_DIKUNJUNGI',
  ESCALATED: 'PERLU_ESKALASI',
};

export function getRiskTone(risk) {
  switch (String(risk || '').toUpperCase()) {
    case 'TINGGI':
      return 'bg-rose-100 text-rose-700 border-rose-200';
    case 'SEDANG':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    default:
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  }
}

export function getVisitProgress(vitals, symptoms, selectedPatientId) {
  return [
    Boolean(selectedPatientId),
    Boolean(vitals.sys && vitals.dia),
    Boolean(vitals.adherence || Object.keys(vitals.medicationAdherence || {}).length >= 0),
    Array.isArray(symptoms),
  ].filter(Boolean).length;
}

export function getAlertSeverityTone(alerts) {
  if (alerts.some((alert) => alert.level === 'MERAH')) {
    return 'bg-rose-100 text-rose-700 border-rose-200';
  }

  if (alerts.some((alert) => alert.level === 'KUNING')) {
    return 'bg-amber-100 text-amber-700 border-amber-200';
  }

  return 'bg-emerald-100 text-emerald-700 border-emerald-200';
}

export function formatVisitDate(dateValue) {
  if (!dateValue) {
    return '-';
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return dateValue;
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function getLatestVitalSummary(patient) {
  const latestEntry = patient?.vitalHistory?.[patient.vitalHistory.length - 1];
  return {
    sys: latestEntry?.sys ?? patient?.sys ?? '-',
    dia: latestEntry?.dia ?? patient?.dia ?? '-',
    gds: latestEntry?.gds ?? patient?.gds ?? '-',
    gdp: latestEntry?.gdp ?? patient?.gdp ?? '-',
    cholesterol: latestEntry?.cholesterol ?? patient?.cholesterol ?? '-',
    date: latestEntry?.date || patient?.appointmentDate || '-',
    sourceUnit: latestEntry?.sourceUnit || (patient?.sourceHospital ? `${patient.sourceHospital} (RS discharge)` : 'Sumber belum tercatat'),
  };
}

export function getDefaultVisitStatus(alerts) {
  if (alerts.some((alert) => alert.level === 'MERAH')) {
    return VISIT_STATUS.ESCALATED;
  }

  return VISIT_STATUS.PENDING;
}

export function getVisitStatusMeta(status) {
  switch (status) {
    case VISIT_STATUS.DONE:
      return {
        label: 'Sudah dikunjungi',
        shortLabel: 'Selesai',
        tone: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      };
    case VISIT_STATUS.ESCALATED:
      return {
        label: 'Perlu eskalasi',
        shortLabel: 'Eskalasi',
        tone: 'bg-rose-100 text-rose-700 border-rose-200',
      };
    default:
      return {
        label: 'Belum dikunjungi',
        shortLabel: 'Belum',
        tone: 'bg-amber-100 text-amber-700 border-amber-200',
      };
  }
}

export function getQueueOrder(status) {
  return {
    [VISIT_STATUS.ESCALATED]: 0,
    [VISIT_STATUS.PENDING]: 1,
    [VISIT_STATUS.DONE]: 2,
  }[status] ?? 99;
}

export function isAppointmentOverdue(appointmentDate) {
  if (!appointmentDate) {
    return false;
  }

  const date = new Date(appointmentDate);
  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const today = new Date();
  const normalizedToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const normalizedAppointment = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return normalizedAppointment < normalizedToday;
}

export function isAppointmentToday(appointmentDate) {
  if (!appointmentDate) {
    return false;
  }

  const date = new Date(appointmentDate);
  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const today = new Date();
  return date.getFullYear() === today.getFullYear()
    && date.getMonth() === today.getMonth()
    && date.getDate() === today.getDate();
}

export function isAppointmentTomorrow(appointmentDate) {
  if (!appointmentDate) {
    return false;
  }

  const date = new Date(appointmentDate);
  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  return date.getFullYear() === tomorrow.getFullYear()
    && date.getMonth() === tomorrow.getMonth()
    && date.getDate() === tomorrow.getDate();
}

export function getAppointmentDayMeta(appointmentDate) {
  if (isAppointmentToday(appointmentDate)) {
    return {
      label: 'Hari ini',
      tone: 'bg-rose-100 text-rose-700 border-rose-200',
    };
  }

  if (isAppointmentTomorrow(appointmentDate)) {
    return {
      label: 'Besok',
      tone: 'bg-blue-100 text-blue-700 border-blue-200',
    };
  }

  if (isAppointmentOverdue(appointmentDate)) {
    return {
      label: 'Terlambat',
      tone: 'bg-amber-100 text-amber-700 border-amber-200',
    };
  }

  return {
    label: 'Terjadwal',
    tone: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  };
}

export function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
}