import { getDb } from '../db/client.js';
import { getCanonicalInstitutionName, getInstitutionOptionsByRole } from '../constants/institutions.js';
import { hashPassword } from '../utils/passwordHash.js';
import { getViewerUnitName } from './accessScopeService.js';

function parseProfileSettings(value) {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeProfileSettings(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const nextSettings = Object.entries(value).reduce((result, [key, entryValue]) => {
    if (typeof entryValue === 'string') {
      const trimmed = entryValue.trim();
      if (trimmed) {
        result[key] = trimmed;
      }
      return result;
    }

    if (typeof entryValue === 'boolean') {
      result[key] = entryValue;
    }

    return result;
  }, {});

  return Object.keys(nextSettings).length > 0 ? nextSettings : null;
}

function normalizeScopeValue(value) {
  return String(value || '').trim().toLowerCase();
}

function buildLowerJsonFieldLikePattern(fieldName, value) {
  return `%"${String(fieldName || '').trim().toLowerCase()}":"${normalizeScopeValue(value)}"%`;
}

export function isUnitAdminUser(viewer = null) {
  return ['rs', 'puskesmas'].includes(viewer?.role)
    && viewer?.profileSettings?.isUnitAdmin === true;
}

function isUnitScopedRole(role = '') {
  return ['rs', 'puskesmas', 'kader'].includes(role);
}

export function hasUserManagementAccess(viewer = null) {
  return ['superadmin', 'admin'].includes(viewer?.role) || isUnitAdminUser(viewer);
}

function canViewerManageRole(viewer = null, role = '') {
  if (['superadmin', 'admin'].includes(viewer?.role)) {
    return true;
  }

  if (isUnitAdminUser(viewer)) {
    return role === viewer.role;
  }

  return false;
}

function canViewerManageUnit(viewer = null, unitName = '') {
  if (['superadmin', 'admin'].includes(viewer?.role)) {
    return true;
  }

  if (isUnitAdminUser(viewer)) {
    return normalizeScopeValue(getViewerUnitName(viewer)) === normalizeScopeValue(unitName);
  }

  return false;
}

function assertViewerHasUserManagementAccess(viewer = null) {
  if (hasUserManagementAccess(viewer)) {
    return;
  }

  const error = new Error('Anda tidak memiliki akses untuk mengelola akun pengguna');
  error.status = 403;
  throw error;
}

function assertViewerCanManageTargetPayload(viewer = null, payload = {}, currentRole = null) {
  assertViewerHasUserManagementAccess(viewer);

  const targetRole = payload.role ?? currentRole ?? '';
  if (!canViewerManageRole(viewer, targetRole)) {
    const error = new Error('Anda hanya dapat mengelola akun sesuai unit dan modul Anda');
    error.status = 403;
    throw error;
  }

  if (isUnitAdminUser(viewer)) {
    const targetUnit = payload.profileSettings?.unitName || getViewerUnitName(viewer);
    if (!canViewerManageUnit(viewer, targetUnit)) {
      const error = new Error('Admin unit hanya dapat mengelola akun pada institusi/unit yang sama');
      error.status = 403;
      throw error;
    }
  }
}

function canViewerManageExistingUser(viewer = null, user = null) {
  if (!user || !hasUserManagementAccess(viewer)) {
    return false;
  }

  if (['superadmin', 'admin'].includes(viewer?.role)) {
    return true;
  }

  return user.role === viewer.role
    && normalizeScopeValue(user.profileSettings?.unitName) === normalizeScopeValue(getViewerUnitName(viewer));
}

function applyUnitAdminConstraints(viewer = null, role, profileSettings) {
  if (!isUnitAdminUser(viewer)) {
    return profileSettings;
  }

  const constrainedSettings = {
    ...(profileSettings || {}),
    unitName: getViewerUnitName(viewer),
  };

  return constrainedSettings;
}

function buildUnitMappingKey(user) {
  if (Number.isInteger(Number(user?.userId)) && Number(user.userId) > 0) {
    return `id:${Number(user.userId)}`;
  }

  const username = String(user?.username || '').trim().toLowerCase();
  return username ? `username:${username}` : '';
}

async function getCanonicalUnitNames(db) {
  const canonicalUnits = new Map();

  for (const role of ['rs', 'puskesmas', 'kader']) {
    for (const unitName of getInstitutionOptionsByRole(role)) {
      canonicalUnits.set(normalizeScopeValue(unitName), unitName);
    }
  }

  const unitSources = await Promise.all([
    db.all("SELECT DISTINCT source_hospital AS unit_name FROM patients WHERE COALESCE(source_hospital, '') <> '' ORDER BY source_hospital ASC"),
    db.all("SELECT DISTINCT follow_up_facility AS unit_name FROM patients WHERE COALESCE(follow_up_facility, '') <> '' ORDER BY follow_up_facility ASC"),
    db.all("SELECT profile_settings FROM users WHERE COALESCE(profile_settings, '') <> '' ORDER BY id ASC"),
  ]);

  for (const row of unitSources[0]) {
    const unitName = String(row.unit_name || '').trim();
    if (unitName) {
      canonicalUnits.set(normalizeScopeValue(unitName), unitName);
    }
  }

  for (const row of unitSources[1]) {
    const unitName = String(row.unit_name || '').trim();
    if (unitName && !canonicalUnits.has(normalizeScopeValue(unitName))) {
      canonicalUnits.set(normalizeScopeValue(unitName), unitName);
    }
  }

  for (const row of unitSources[2]) {
    const profileSettings = parseProfileSettings(row.profile_settings);
    const unitName = String(profileSettings?.unitName || '').trim();
    if (unitName && !canonicalUnits.has(normalizeScopeValue(unitName))) {
      canonicalUnits.set(normalizeScopeValue(unitName), unitName);
    }
  }

  return canonicalUnits;
}

async function inferUserUnitName(db, user, explicitMappingByUserKey, canonicalUnitNames) {
  const explicitMapping = explicitMappingByUserKey.get(buildUnitMappingKey(user));
  if (explicitMapping) {
    const explicitUnitName = String(explicitMapping.unitName || '').trim();
    if (explicitUnitName) {
      const normalizedExplicitUnitName = normalizeScopeValue(explicitUnitName);
      return canonicalUnitNames.get(normalizedExplicitUnitName) || explicitUnitName;
    }
  }

  const currentUnitName = String(user.profileSettings?.unitName || '').trim();
  const normalizedCurrentUnitName = normalizeScopeValue(currentUnitName);
  if (normalizedCurrentUnitName) {
    return canonicalUnitNames.get(normalizedCurrentUnitName) || currentUnitName;
  }

  if (user.role === 'kader') {
    const assignedFacilities = await db.all(
      `SELECT DISTINCT follow_up_facility AS unit_name
       FROM patients
       WHERE assigned_kader_user_id = ? AND COALESCE(follow_up_facility, '') <> ''
       ORDER BY follow_up_facility ASC`,
      [Number(user.id)],
    );

    if (assignedFacilities.length === 1) {
      const inferredUnitName = String(assignedFacilities[0].unit_name || '').trim();
      if (inferredUnitName) {
        const normalizedInferredUnitName = normalizeScopeValue(inferredUnitName);
        return canonicalUnitNames.get(normalizedInferredUnitName) || inferredUnitName;
      }
    }
  }

  return '';
}

function assertClinicalProfileSettings(role, profileSettings) {
  if (!isUnitScopedRole(role)) {
    return;
  }

  if (!profileSettings?.unitName) {
    const error = new Error('Akun RS, Puskesmas, dan Kader wajib memiliki nama institusi/unit');
    error.status = 400;
    throw error;
  }

  if (['rs', 'puskesmas'].includes(role) && !profileSettings?.roleLabel) {
    const error = new Error('Akun RS dan Puskesmas wajib memiliki jabatan dan nama institusi/unit');
    error.status = 400;
    throw error;
  }
}

function canonicalizeInstitutionScopedProfileSettings(role, profileSettings) {
  if (!profileSettings || !isUnitScopedRole(role)) {
    return profileSettings;
  }

  const canonicalUnitName = getCanonicalInstitutionName(role, profileSettings.unitName);
  if (!canonicalUnitName) {
    const error = new Error(
      role === 'rs'
        ? 'Institusi akun RS harus memakai nama rumah sakit yang terdaftar di database referensi STC'
        : 'Institusi akun Puskesmas/Kader harus memakai nama Puskesmas yang terdaftar di database referensi STC',
    );
    error.status = 400;
    throw error;
  }

  return {
    ...profileSettings,
    unitName: canonicalUnitName,
  };
}

function mapUser(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    patientId: row.patient_id,
    patientName: row.patient_name || null,
    mustChangePassword: row.must_change_password === 1,
    profileSettings: parseProfileSettings(row.profile_settings),
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const USER_SELECT = `
  SELECT users.*, patients.name AS patient_name
  FROM users
  LEFT JOIN patients ON patients.id = users.patient_id
`;

async function resolveLinkedPatientId(db, role, patientId, excludeUserId = null) {
  if (role !== 'pasien') {
    return null;
  }

  if (!patientId) {
    const error = new Error('Akun pasien wajib ditautkan ke data pasien');
    error.status = 400;
    throw error;
  }

  const normalizedPatientId = Number(patientId);
  const patient = await db.get('SELECT id FROM patients WHERE id = ? LIMIT 1', [normalizedPatientId]);
  if (!patient) {
    const error = new Error('Data pasien untuk akun ini tidak ditemukan');
    error.status = 400;
    throw error;
  }

  const existingLink = Number.isInteger(Number(excludeUserId)) && Number(excludeUserId) > 0
    ? await db.get(
      'SELECT id FROM users WHERE patient_id = ? AND id <> ? LIMIT 1',
      [normalizedPatientId, Number(excludeUserId)],
    )
    : await db.get(
      'SELECT id FROM users WHERE patient_id = ? LIMIT 1',
      [normalizedPatientId],
    );

  if (existingLink) {
    const error = new Error('Data pasien tersebut sudah ditautkan ke akun lain');
    error.status = 409;
    throw error;
  }

  return normalizedPatientId;
}

async function resolvePatientIdByNik(db, patientNik) {
  const normalizedPatientNik = String(patientNik || '').trim();
  if (!normalizedPatientNik) {
    return null;
  }

  const patient = await db.get('SELECT id FROM patients WHERE nik = ? LIMIT 1', [normalizedPatientNik]);
  if (!patient) {
    const error = new Error(`Data pasien dengan NIK ${normalizedPatientNik} tidak ditemukan`);
    error.status = 400;
    throw error;
  }

  return Number(patient.id);
}

async function resolveUserPatientReference(db, payload, role, excludeUserId = null) {
  const patientIdFromNik = await resolvePatientIdByNik(db, payload.patientNik);
  return resolveLinkedPatientId(db, role, payload.patientId ?? patientIdFromNik, excludeUserId);
}

export async function getUsers(viewer = null, query = {}) {
  assertViewerHasUserManagementAccess(viewer);
  const db = await getDb();
  const normalizedSearch = String(query.search || '').trim().toLowerCase();
  const normalizedRole = String(query.role || '').trim().toLowerCase();
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 10));
  const whereClauses = [];
  const whereParams = [];

  if (!['superadmin', 'admin'].includes(viewer?.role)) {
    whereClauses.push('users.role = ?');
    whereParams.push(String(viewer?.role || ''));

    whereClauses.push("LOWER(COALESCE(users.profile_settings, '')) LIKE ?");
    whereParams.push(buildLowerJsonFieldLikePattern('unitName', getViewerUnitName(viewer)));
  }

  if (normalizedRole) {
    whereClauses.push('LOWER(users.role) = ?');
    whereParams.push(normalizedRole);
  }

  if (normalizedSearch) {
    whereClauses.push(`(
      LOWER(COALESCE(users.display_name, '')) LIKE ?
      OR LOWER(COALESCE(users.username, '')) LIKE ?
      OR LOWER(COALESCE(users.role, '')) LIKE ?
      OR LOWER(COALESCE(patients.name, '')) LIKE ?
      OR LOWER(COALESCE(users.profile_settings, '')) LIKE ?
      OR LOWER(COALESCE(users.profile_settings, '')) LIKE ?
      OR (CASE WHEN users.is_active = 1 THEN 'aktif' ELSE 'nonaktif' END) LIKE ?
    )`);
    const searchTerm = `%${normalizedSearch}%`;
    whereParams.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const totalRow = await db.get(
    `SELECT COUNT(*) AS total
     FROM users
     LEFT JOIN patients ON patients.id = users.patient_id
     ${whereSql}`,
    whereParams,
  );

  const total = Number(totalRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const rows = await db.all(
    `${USER_SELECT}
     ${whereSql}
     ORDER BY users.id ASC
     LIMIT ? OFFSET ?`,
    [...whereParams, pageSize, startIndex],
  );

  return {
    items: rows.map(mapUser),
    meta: {
      total,
      page: currentPage,
      pageSize,
      totalPages,
      hasPreviousPage: currentPage > 1,
      hasNextPage: currentPage < totalPages,
    },
  };
}

export async function getAssignableKaderUsers(viewer = null) {
  const db = await getDb();
  const viewerUnit = getViewerUnitName(viewer);
  const rows = await db.all(`${USER_SELECT} WHERE users.role = 'kader' AND users.is_active = 1 ORDER BY users.display_name ASC`);
  const mappedRows = rows.map(mapUser);

  if (['superadmin', 'admin'].includes(viewer?.role)) {
    return mappedRows;
  }

  if (viewer?.role === 'puskesmas') {
    return mappedRows.filter((user) => normalizeScopeValue(user.profileSettings?.unitName) === normalizeScopeValue(viewerUnit));
  }

  return [];
}

export async function normalizeLegacyUserUnitNames(payload = {}) {
  const db = await getDb();
  const targetRoles = Array.isArray(payload.roles) && payload.roles.length > 0
    ? Array.from(new Set(payload.roles.map((role) => String(role || '').trim()).filter(Boolean)))
    : ['rs', 'puskesmas', 'kader'];
  const targetUserIds = Array.isArray(payload.userIds)
    ? Array.from(new Set(payload.userIds.map((userId) => Number(userId)).filter((userId) => Number.isInteger(userId) && userId > 0)))
    : [];
  const explicitMappings = Array.isArray(payload.mappings) ? payload.mappings : [];
  const explicitMappingByUserKey = new Map();

  for (const mapping of explicitMappings) {
    const mappingKey = buildUnitMappingKey(mapping);
    const unitName = String(mapping?.unitName || '').trim();
    if (mappingKey && unitName) {
      explicitMappingByUserKey.set(mappingKey, { unitName });
    }
  }

  const canonicalUnitNames = await getCanonicalUnitNames(db);
  for (const mapping of explicitMappings) {
    const unitName = String(mapping?.unitName || '').trim();
    if (unitName) {
      canonicalUnitNames.set(normalizeScopeValue(unitName), unitName);
    }
  }

  const whereClauses = [];
  const params = [];

  if (targetRoles.length > 0) {
    whereClauses.push(`users.role IN (${targetRoles.map(() => '?').join(', ')})`);
    params.push(...targetRoles);
  }

  if (targetUserIds.length > 0) {
    whereClauses.push(`users.id IN (${targetUserIds.map(() => '?').join(', ')})`);
    params.push(...targetUserIds);
  }

  const rows = await db.all(
    `${USER_SELECT}
     ${whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''}
     ORDER BY users.id ASC`,
    params,
  );

  const updatedUsers = [];
  const skippedUsers = [];

  for (const row of rows) {
    const user = mapUser(row);
    const currentProfileSettings = user.profileSettings || {};
    const currentUnitName = String(currentProfileSettings.unitName || '').trim();
    const nextUnitName = await inferUserUnitName(db, user, explicitMappingByUserKey, canonicalUnitNames);

    if (!nextUnitName) {
      skippedUsers.push({
        id: user.id,
        username: user.username,
        role: user.role,
        reason: 'Tidak ada unitName yang dapat dinormalisasi atau diinferensikan',
      });
      continue;
    }

    if (currentUnitName === nextUnitName) {
      continue;
    }

    const nextProfileSettings = normalizeProfileSettings({
      ...currentProfileSettings,
      unitName: nextUnitName,
    });

    await db.run(
      'UPDATE users SET profile_settings = ?, updated_at = ? WHERE id = ?',
      [nextProfileSettings ? JSON.stringify(nextProfileSettings) : null, new Date().toISOString(), user.id],
    );

    updatedUsers.push(await getUserById(user.id));
  }

  return {
    matchedCount: rows.length,
    updatedCount: updatedUsers.length,
    skippedCount: skippedUsers.length,
    updatedUsers,
    skippedUsers,
  };
}

export async function getUserById(userId) {
  const db = await getDb();
  const row = await db.get(`${USER_SELECT} WHERE users.id = ?`, [Number(userId)]);

  if (!row) {
    const error = new Error('User tidak ditemukan');
    error.status = 404;
    throw error;
  }

  return mapUser(row);
}

export async function createUser(payload, viewer = null) {
  const db = await getDb();
  const now = new Date().toISOString();
  const passwordHash = hashPassword(payload.password);
  const patientId = await resolveUserPatientReference(db, payload, payload.role);
  const mustChangePassword = payload.mustChangePassword ?? true;
  const rawProfileSettings = normalizeProfileSettings(applyUnitAdminConstraints(viewer, payload.role, payload.profileSettings));
  assertViewerCanManageTargetPayload(viewer, { ...payload, profileSettings: rawProfileSettings });

  const profileSettings = canonicalizeInstitutionScopedProfileSettings(
    payload.role,
    rawProfileSettings,
  );

  assertClinicalProfileSettings(payload.role, profileSettings);

  try {
    const result = await db.run(
      `INSERT INTO users (username, display_name, password_hash, role, patient_id, must_change_password, is_active, profile_settings, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` ,
      [
        payload.username,
        payload.displayName,
        passwordHash,
        payload.role,
        patientId,
        mustChangePassword ? 1 : 0,
        payload.isActive ? 1 : 0,
        profileSettings ? JSON.stringify(profileSettings) : null,
        now,
        now,
      ],
    );

    return getUserById(result.lastID);
  } catch (error) {
    if ((error.message || '').includes('UNIQUE')) {
      const uniqueError = new Error('Username sudah digunakan');
      uniqueError.status = 409;
      throw uniqueError;
    }
    throw error;
  }
}

export async function updateUser(userId, payload, viewer = null) {
  const db = await getDb();
  const existing = await db.get('SELECT * FROM users WHERE id = ?', [Number(userId)]);

  if (!existing) {
    const error = new Error('User tidak ditemukan');
    error.status = 404;
    throw error;
  }

  const existingUser = mapUser(existing);
  if (!canViewerManageExistingUser(viewer, existingUser)) {
    const error = new Error('Anda tidak dapat mengubah akun di luar institusi/unit Anda');
    error.status = 403;
    throw error;
  }

  const nextUsername = payload.username ?? existing.username;
  const nextDisplayName = payload.displayName ?? existing.display_name;
  const nextRole = payload.role ?? existing.role;
  const nextIsActive = payload.isActive ?? (existing.is_active === 1);
  const nextPasswordHash = payload.password ? hashPassword(payload.password) : existing.password_hash;
  const nextPatientId = await resolveUserPatientReference(
    db,
    { ...payload, patientId: payload.patientId ?? existing.patient_id },
    nextRole,
    Number(userId),
  );
  const nextMustChangePassword = payload.mustChangePassword ?? (payload.password ? true : existing.must_change_password === 1);
  const currentProfileSettings = parseProfileSettings(existing.profile_settings) || {};
  const rawNextProfileSettings = payload.profileSettings
    ? { ...currentProfileSettings, ...payload.profileSettings }
    : currentProfileSettings;
  const normalizedRawNextProfileSettings = normalizeProfileSettings(applyUnitAdminConstraints(viewer, nextRole, rawNextProfileSettings));

  assertViewerCanManageTargetPayload(viewer, { role: nextRole, profileSettings: normalizedRawNextProfileSettings }, existing.role);

  const nextProfileSettings = canonicalizeInstitutionScopedProfileSettings(
    nextRole,
    normalizedRawNextProfileSettings,
  );

  assertClinicalProfileSettings(nextRole, nextProfileSettings);

  try {
    await db.run(
      `UPDATE users
       SET username = ?, display_name = ?, password_hash = ?, role = ?, patient_id = ?, must_change_password = ?, is_active = ?, profile_settings = ?, updated_at = ?
       WHERE id = ?`,
      [
        nextUsername,
        nextDisplayName,
        nextPasswordHash,
        nextRole,
        nextPatientId,
        nextMustChangePassword ? 1 : 0,
        nextIsActive ? 1 : 0,
        nextProfileSettings ? JSON.stringify(nextProfileSettings) : null,
        new Date().toISOString(),
        Number(userId),
      ],
    );

    return getUserById(userId);
  } catch (error) {
    if ((error.message || '').includes('UNIQUE')) {
      const uniqueError = new Error('Username sudah digunakan');
      uniqueError.status = 409;
      throw uniqueError;
    }
    throw error;
  }
}

export async function deleteUser(userId, actorId, viewer = null) {
  if (Number(userId) === Number(actorId)) {
    const error = new Error('Anda tidak dapat menghapus akun sendiri');
    error.status = 400;
    throw error;
  }

  const db = await getDb();
  const existing = await db.get('SELECT id FROM users WHERE id = ?', [Number(userId)]);
  const existingUser = existing ? await getUserById(Number(userId)) : null;

  if (!existing) {
    const error = new Error('User tidak ditemukan');
    error.status = 404;
    throw error;
  }

  if (!canViewerManageExistingUser(viewer, existingUser)) {
    const error = new Error('Anda tidak dapat menghapus akun di luar institusi/unit Anda');
    error.status = 403;
    throw error;
  }

  await db.run('DELETE FROM users WHERE id = ?', [Number(userId)]);
  return { success: true };
}

export async function importUsers(rows = [], viewer = null) {
  assertViewerHasUserManagementAccess(viewer);

  const createdUsers = [];
  const failedRows = [];

  for (const [index, row] of rows.entries()) {
    try {
      createdUsers.push(await createUser(row, viewer));
    } catch (error) {
      failedRows.push({
        rowNumber: index + 1,
        username: row.username,
        displayName: row.displayName,
        role: row.role,
        message: error.message || 'Gagal membuat user dari CSV',
      });
    }
  }

  return {
    totalRows: rows.length,
    successCount: createdUsers.length,
    failureCount: failedRows.length,
    createdUsers,
    failedRows,
  };
}