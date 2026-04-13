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

function normalizeRoute(value) {
  return String(value || '').trim().toLowerCase();
}

export function getCanonicalMedicationRoute(value) {
  const normalized = normalizeRoute(value);

  if (!normalized) {
    return DEFAULT_MEDICATION_ROUTE;
  }

  return MEDICATION_ROUTE_OPTIONS.find((route) => normalizeRoute(route) === normalized) || DEFAULT_MEDICATION_ROUTE;
}

export function getMedicationAdministrationCopy(route) {
  const canonicalRoute = getCanonicalMedicationRoute(route);

  if (canonicalRoute === 'Oral (mulut)' || canonicalRoute === 'Sublingual & Bukal') {
    return {
      actionLabel: 'minum obat',
      shortPositive: 'Diminum',
      positivePast: 'sudah diminum',
      negativePast: 'belum diminum',
    };
  }

  if (['Intravena (IV)', 'Intramuskular (IM)', 'Subkutan (SC)', 'Intradermal (ID)'].includes(canonicalRoute)) {
    return {
      actionLabel: 'pemberian injeksi',
      shortPositive: 'Disuntikkan',
      positivePast: 'sudah disuntikkan',
      negativePast: 'belum disuntikkan',
    };
  }

  if (canonicalRoute === 'Topikal (Lokal)') {
    return {
      actionLabel: 'pemberian topikal',
      shortPositive: 'Dioleskan/Diteteskan',
      positivePast: 'sudah dioleskan/diteteskan',
      negativePast: 'belum dioleskan/diteteskan',
    };
  }

  if (canonicalRoute === 'Inhalasi & Nebulisasi') {
    return {
      actionLabel: 'terapi inhalasi',
      shortPositive: 'Dihirup/Dinebu',
      positivePast: 'sudah dihirup/dinebu',
      negativePast: 'belum dihirup/dinebu',
    };
  }

  return {
    actionLabel: 'pemberian obat',
    shortPositive: 'Dimasukkan',
    positivePast: 'sudah dimasukkan',
    negativePast: 'belum dimasukkan',
  };
}