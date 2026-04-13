function parseCsvRow(line, delimiter = ',') {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const nextChar = line[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
      continue;
    }

    current += char;
  }

  cells.push(current.trim());
  return cells;
}

function detectDelimiter(line = '') {
  const trimmedLine = String(line || '').trim();
  if (trimmedLine.toLowerCase().startsWith('sep=')) {
    return trimmedLine.slice(4, 5) || ';';
  }

  const semicolonCount = (trimmedLine.match(/;/g) || []).length;
  const commaCount = (trimmedLine.match(/,/g) || []).length;
  return semicolonCount > commaCount ? ';' : ',';
}

function normalizeBoolean(value, fallback) {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) {
    return fallback;
  }

  return ['true', '1', 'ya', 'yes'].includes(normalized);
}

function buildProfileSettings(role, row) {
  if (!['rs', 'puskesmas', 'kader'].includes(role)) {
    return undefined;
  }

  const profileSettings = {
    ...(role !== 'kader' && row.roleLabel ? { roleLabel: row.roleLabel } : {}),
    ...(row.unitName ? { unitName: row.unitName } : {}),
    ...(['rs', 'puskesmas'].includes(role) ? { isUnitAdmin: normalizeBoolean(row.isUnitAdmin, false) } : {}),
  };

  return Object.keys(profileSettings).length > 0 ? profileSettings : undefined;
}

export function parseUserCsv(text) {
  const rawLines = String(text || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const delimiter = detectDelimiter(rawLines[0] || rawLines[1] || '');
  const lines = rawLines[0]?.toLowerCase().startsWith('sep=')
    ? rawLines.slice(1)
    : rawLines;

  if (lines.length < 2) {
    throw new Error('CSV minimal berisi header dan satu baris data');
  }

  const headers = parseCsvRow(lines[0], delimiter).map((header) => header.trim());

  return lines.slice(1).map((line, index) => {
    const values = parseCsvRow(line, delimiter);
    const row = Object.fromEntries(headers.map((header, headerIndex) => [header, values[headerIndex] || '']));
    const role = String(row.role || '').trim();

    return {
      csvRowNumber: index + 2,
      username: String(row.username || '').trim(),
      displayName: String(row.displayName || '').trim(),
      password: String(row.password || '').trim(),
      role,
      patientId: row.patientId ? Number(row.patientId) : null,
      patientNik: String(row.patientNik || '').trim() || undefined,
      profileSettings: buildProfileSettings(role, row),
      mustChangePassword: normalizeBoolean(row.mustChangePassword, true),
      isActive: normalizeBoolean(row.isActive, true),
    };
  });
}

export function buildUserCsvTemplate({ isUnitAdmin = false, unitRole = 'rs', unitName = '' } = {}) {
  const delimiter = ';';
  const headers = ['username', 'displayName', 'password', 'role', 'roleLabel', 'unitName', 'patientId', 'patientNik', 'mustChangePassword', 'isActive', 'isUnitAdmin'];
  const sampleRows = isUnitAdmin
    ? [
        [
          `${unitRole}-operator-baru`,
          unitRole === 'rs' ? 'Perawat RS Baru' : 'Perawat Puskesmas Baru',
          'TempPass123!',
          unitRole,
          unitRole === 'rs' ? 'Perawat RS' : 'Perawat Puskesmas',
          unitName,
          '',
          '',
          'true',
          'true',
          'false',
        ],
      ]
    : [
        ['dokter-rs-baru', 'dr. Operator RS', 'TempPass123!', 'rs', 'Dokter RS', 'RSUD Kabupaten Subang', '', '', 'true', 'true', 'false'],
        ['kader-subangkota-baru', 'Kader Subang Kota Baru', 'TempPass123!', 'kader', '', 'Puskesmas Subang Kota', '', '', 'true', 'true', 'false'],
        ['pasien-import-baru', 'Pasien Import Baru', 'TempPass123!', 'pasien', '', '', '', '3213012345670001', 'true', 'true', 'false'],
      ];

  return [`sep=${delimiter}`, headers.join(delimiter), ...sampleRows.map((row) => row.join(delimiter))].join('\n');
}