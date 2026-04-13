export const MEDICATION_ROUTE_OPTIONS = [
  'Oral (mulut)',
  'Sublingual & Bukal',
  'Intravena (IV)',
  'Intramuskular (IM)',
  'Subkutan (SC)',
  'Intradermal (ID)',
  'Topikal (Lokal)',
  'Inhalasi & Nebulisasi',
  'Rektal & Vaginal',
];

export const DEFAULT_MEDICATION_ROUTE = 'Oral (mulut)';

const ROUTE_COPY = {
  'Oral (mulut)': {
    shortPositive: 'Diminum',
    positivePast: 'Sudah diminum',
    negativePast: 'Belum diminum',
    confirmAction: 'Konfirmasi minum',
    revertAction: 'Batalkan konfirmasi minum',
    pendingReasonLabel: 'Alasan obat ini belum diminum',
  },
  'Sublingual & Bukal': {
    shortPositive: 'Diminum',
    positivePast: 'Sudah diminum',
    negativePast: 'Belum diminum',
    confirmAction: 'Konfirmasi pemberian',
    revertAction: 'Batalkan konfirmasi pemberian',
    pendingReasonLabel: 'Alasan obat ini belum diberikan',
  },
  'Intravena (IV)': {
    shortPositive: 'Disuntikkan',
    positivePast: 'Sudah disuntikkan',
    negativePast: 'Belum disuntikkan',
    confirmAction: 'Konfirmasi penyuntikan',
    revertAction: 'Batalkan konfirmasi penyuntikan',
    pendingReasonLabel: 'Alasan obat ini belum disuntikkan',
  },
  'Intramuskular (IM)': {
    shortPositive: 'Disuntikkan',
    positivePast: 'Sudah disuntikkan',
    negativePast: 'Belum disuntikkan',
    confirmAction: 'Konfirmasi penyuntikan',
    revertAction: 'Batalkan konfirmasi penyuntikan',
    pendingReasonLabel: 'Alasan obat ini belum disuntikkan',
  },
  'Subkutan (SC)': {
    shortPositive: 'Disuntikkan',
    positivePast: 'Sudah disuntikkan',
    negativePast: 'Belum disuntikkan',
    confirmAction: 'Konfirmasi penyuntikan',
    revertAction: 'Batalkan konfirmasi penyuntikan',
    pendingReasonLabel: 'Alasan obat ini belum disuntikkan',
  },
  'Intradermal (ID)': {
    shortPositive: 'Disuntikkan',
    positivePast: 'Sudah disuntikkan',
    negativePast: 'Belum disuntikkan',
    confirmAction: 'Konfirmasi penyuntikan',
    revertAction: 'Batalkan konfirmasi penyuntikan',
    pendingReasonLabel: 'Alasan obat ini belum disuntikkan',
  },
  'Topikal (Lokal)': {
    shortPositive: 'Dioleskan/Diteteskan',
    positivePast: 'Sudah dioleskan/diteteskan',
    negativePast: 'Belum dioleskan/diteteskan',
    confirmAction: 'Konfirmasi pemberian topikal',
    revertAction: 'Batalkan konfirmasi pemberian topikal',
    pendingReasonLabel: 'Alasan obat ini belum dioleskan/diteteskan',
  },
  'Inhalasi & Nebulisasi': {
    shortPositive: 'Dihirup/Dinebu',
    positivePast: 'Sudah dihirup/dinebu',
    negativePast: 'Belum dihirup/dinebu',
    confirmAction: 'Konfirmasi inhalasi',
    revertAction: 'Batalkan konfirmasi inhalasi',
    pendingReasonLabel: 'Alasan obat ini belum dihirup/dinebu',
  },
  'Rektal & Vaginal': {
    shortPositive: 'Dimasukkan',
    positivePast: 'Sudah dimasukkan',
    negativePast: 'Belum dimasukkan',
    confirmAction: 'Konfirmasi pemberian',
    revertAction: 'Batalkan konfirmasi pemberian',
    pendingReasonLabel: 'Alasan obat ini belum dimasukkan',
  },
};

export function getCanonicalMedicationRoute(route) {
  const normalizedRoute = String(route || '').trim().toLowerCase();
  const matchedRoute = MEDICATION_ROUTE_OPTIONS.find((option) => option.toLowerCase() === normalizedRoute);
  return matchedRoute || DEFAULT_MEDICATION_ROUTE;
}

export function getMedicationAdministrationCopy(route) {
  return ROUTE_COPY[getCanonicalMedicationRoute(route)] || ROUTE_COPY[DEFAULT_MEDICATION_ROUTE];
}

export function createDefaultMedication(overrides = {}) {
  return {
    name: '',
    dose: '',
    freq: '1x1',
    time: 'Pagi',
    duration: '30 Hari',
    route: DEFAULT_MEDICATION_ROUTE,
    ...overrides,
    route: getCanonicalMedicationRoute(overrides.route),
  };
}

export function normalizeMedicationRoute(medication = {}) {
  return {
    ...medication,
    route: getCanonicalMedicationRoute(medication.route),
  };
}

export function formatMedicationSchedule(medication = {}) {
  const normalizedMedication = normalizeMedicationRoute(medication);
  return [
    normalizedMedication.route,
    normalizedMedication.freq || '-',
    normalizedMedication.time || '-',
    normalizedMedication.duration || '-',
  ].filter(Boolean).join(' · ');
}