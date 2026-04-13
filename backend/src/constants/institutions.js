function normalizeValue(value) {
  return String(value || '').trim().toLowerCase();
}

function toTitleCase(value) {
  return String(value || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

const rsInstitutionEntries = [
  { name: 'RSUD Kabupaten Subang', aliases: ['RS Umum Daerah Subang'] },
  { name: 'RS Hamori' },
  { name: 'RS Karisma' },
  { name: 'RS Rayhan' },
  { name: 'RS Umum Mutiara Hati' },
  { name: 'RS Umum Pamanukan Medical Center' },
  { name: 'RS Khusus Ibu dan Anak Grha Mutiara' },
  { name: 'RS Umum PTPN VIII' },
  { name: 'RS Mitra Plumbon Subang' },
];

const puskesmasInstitutionNames = [
  'Puskesmas Subang Kota',
  'PUSKESMAS SERANGPANJANG',
  'PUSKESMAS SAGALAHERANG',
  'PUSKESMAS JALAN CAGAK',
  'PUSKESMAS PALASARI',
  'PUSKESMAS KASOMALANG',
  'PUSKESMAS CISALAK',
  'PUSKESMAS TANJUNGSIANG',
  'PUSKESMAS TANJUNGWANGI',
  'PUSKESMAS CIRANGKONG',
  'PUSKESMAS CIPUNAGARA',
  'PUSKESMAS CIBOGO',
  'PUSKESMAS SUKARAHAYU',
  'PUSKESMAS KALIJATI',
  'PUSKESMAS RAWALELE',
  'PUSKESMAS CIPEUNDEUY',
  'PUSKESMAS PABUARAN',
  'PUSKESMAS PRINGKASAP',
  'PUSKESMAS RANCABANGO',
  'PUSKESMAS PATOKBEUSI',
  'PUSKESMAS PURWADADI',
  'PUSKESMAS CIKAUM',
  'PUSKESMAS PAGADEN',
  'PUSKESMAS PEGADEN BARAT',
  'PUSKESMAS GUNUNGSEMBUNG',
  'PUSKESMAS COMPRENG',
  'PUSKESMAS JATIREJA',
  'PUSKESMAS BINONG',
  'PUSKESMAS TAMBAK DAHAN',
  'PUSKESMAS CIKALAPA',
  'PUSKESMAS MARIUK',
  'PUSKESMAS MANDALA WANGI',
  'PUSKESMAS CIASEM',
  'PUSKESMAS JATIBARU',
  'PUSKESMAS PAMANUKAN',
  'PUSKESMAS BATANGSARI',
  'PUSKESMAS PUSAKA NAGARA',
  'PUSKESMAS KARANGANYAR',
  'PUSKESMAS LEGONKULON',
  'PUSKESMAS BLANAKAN',
  'PUSKESMAS CILAMAYA GIRANG',
];

function buildCatalog(entries) {
  const canonicalNames = [];
  const aliases = new Map();

  for (const entry of entries) {
    const name = String(entry.name || '').trim();
    if (!name) {
      continue;
    }

    canonicalNames.push(name);
    aliases.set(normalizeValue(name), name);

    for (const alias of entry.aliases || []) {
      const aliasName = String(alias || '').trim();
      if (aliasName) {
        aliases.set(normalizeValue(aliasName), name);
      }
    }
  }

  return {
    canonicalNames,
    aliases,
  };
}

const puskesmasInstitutionEntries = puskesmasInstitutionNames.map((name) => ({
  name,
  aliases: name.startsWith('PUSKESMAS ')
    ? [toTitleCase(name)]
    : [],
}));

const institutionCatalogByRole = {
  rs: buildCatalog(rsInstitutionEntries),
  puskesmas: buildCatalog(puskesmasInstitutionEntries),
  kader: buildCatalog(puskesmasInstitutionEntries),
};

export function getInstitutionOptionsByRole(role) {
  return institutionCatalogByRole[role]?.canonicalNames || [];
}

export function getCanonicalInstitutionName(role, value) {
  const normalizedValue = normalizeValue(value);
  if (!normalizedValue) {
    return '';
  }

  return institutionCatalogByRole[role]?.aliases.get(normalizedValue) || '';
}

export function isInstitutionNameAllowed(role, value) {
  return Boolean(getCanonicalInstitutionName(role, value));
}