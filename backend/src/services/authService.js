import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { getCanonicalInstitutionName } from '../constants/institutions.js';
import { getDb } from '../db/client.js';

function buildPasswordHash(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function hashOpaqueToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseDurationToMs(duration) {
  if (typeof duration === 'number') {
    return duration;
  }

  const match = String(duration).trim().match(/^(\d+)([smhd])$/i);
  if (!match) {
    const parsed = Number(duration);
    return Number.isFinite(parsed) ? parsed : 60 * 60 * 1000;
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multiplier = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  }[unit];

  return value * multiplier;
}

function createExpiryIso(duration) {
  return new Date(Date.now() + parseDurationToMs(duration)).toISOString();
}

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

function normalizeInstitutionScopedOwnProfile(role, nextSettings, currentSettings) {
  if (!['rs', 'puskesmas', 'kader'].includes(role)) {
    return nextSettings;
  }

  const requestedUnitName = String(nextSettings?.unitName || currentSettings?.unitName || '').trim();
  if (!requestedUnitName) {
    const error = new Error('Nama institusi wajib diisi');
    error.status = 400;
    throw error;
  }

  const canonicalUnitName = getCanonicalInstitutionName(role, requestedUnitName);
  if (!canonicalUnitName) {
    const error = new Error(
      role === 'rs'
        ? 'Institusi akun RS harus sesuai daftar rumah sakit yang terdaftar'
        : 'Institusi akun Puskesmas/Kader harus sesuai daftar Puskesmas yang terdaftar',
    );
    error.status = 400;
    throw error;
  }

  return {
    ...nextSettings,
    unitName: canonicalUnitName,
  };
}

async function getUserByUsername(username) {
  const db = await getDb();
  return db.get(
    'SELECT id, username, display_name, password_hash, role, is_active, patient_id, must_change_password, profile_settings FROM users WHERE username = ? LIMIT 1',
    [username],
  );
}

async function getUserById(id) {
  const db = await getDb();
  return db.get(
    'SELECT id, username, display_name, role, is_active, patient_id, must_change_password, profile_settings FROM users WHERE id = ? LIMIT 1',
    [Number(id)],
  );
}

function mapUserClaims(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name || user.displayName,
    role: user.role,
    patientId: user.patient_id ?? user.patientId ?? null,
    mustChangePassword: Boolean(user.must_change_password ?? user.mustChangePassword ?? false),
    profileSettings: user.profile_settings ? parseProfileSettings(user.profile_settings) : user.profileSettings ?? null,
  };
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${buildPasswordHash(password, salt)}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, hash] = storedHash.split(':');
  if (!salt || !hash) {
    return false;
  }

  const inputBuffer = Buffer.from(buildPasswordHash(password, salt), 'hex');
  const storedBuffer = Buffer.from(hash, 'hex');

  if (inputBuffer.length !== storedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(inputBuffer, storedBuffer);
}

export async function authenticateCredentials(username, password) {
  const user = await getUserByUsername(username);

  if (!user || user.is_active !== 1 || !verifyPassword(password, user.password_hash)) {
    return null;
  }

  return mapUserClaims(user);
}

function signAccessToken(user) {
  const expiresAt = createExpiryIso(config.AUTH_TOKEN_TTL);
  const token = jwt.sign(
    {
      sub: String(user.id),
      username: user.username,
      role: user.role,
      name: user.displayName,
      patientId: user.patientId ?? null,
      mustChangePassword: user.mustChangePassword ?? false,
    },
    config.JWT_SECRET,
    { expiresIn: config.AUTH_TOKEN_TTL },
  );

  return {
    token,
    expiresAt,
  };
}

async function createRefreshTokenRecord(userId, refreshToken, tokenId, expiresAt) {
  const db = await getDb();
  await db.run(
    `INSERT INTO refresh_tokens (user_id, token_id, token_hash, expires_at)
     VALUES (?, ?, ?, ?)`,
    [Number(userId), tokenId, hashOpaqueToken(refreshToken), expiresAt],
  );
}

async function revokeStoredRefreshToken(token) {
  const db = await getDb();
  await db.run(
    'UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL',
    [new Date().toISOString(), hashOpaqueToken(token)],
  );
}

async function revokeAllRefreshTokensForUser(userId) {
  const db = await getDb();
  await db.run(
    'UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE user_id = ? AND revoked_at IS NULL',
    [new Date().toISOString(), Number(userId)],
  );
}

function signRefreshToken(user, tokenId) {
  const expiresAt = createExpiryIso(config.REFRESH_TOKEN_TTL);
  const token = jwt.sign(
    {
      sub: String(user.id),
      username: user.username,
      role: user.role,
      type: 'refresh',
      jti: tokenId,
    },
    config.JWT_SECRET,
    { expiresIn: config.REFRESH_TOKEN_TTL },
  );

  return {
    token,
    expiresAt,
  };
}

export async function createAuthSession(user) {
  const access = signAccessToken(user);
  const refreshTokenId = crypto.randomUUID();
  const refresh = signRefreshToken(user, refreshTokenId);
  await createRefreshTokenRecord(user.id, refresh.token, refreshTokenId, refresh.expiresAt);

  return {
    accessToken: access.token,
    refreshToken: refresh.token,
    tokenType: 'Bearer',
    expiresIn: config.AUTH_TOKEN_TTL,
    accessTokenExpiresAt: access.expiresAt,
    refreshTokenExpiresAt: refresh.expiresAt,
    user,
  };
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.JWT_SECRET);
}

export async function refreshAuthSession(refreshToken) {
  let payload;

  try {
    payload = jwt.verify(refreshToken, config.JWT_SECRET);
  } catch {
    const error = new Error('Refresh token tidak valid');
    error.status = 401;
    throw error;
  }

  if (payload.type !== 'refresh' || !payload.jti) {
    const error = new Error('Refresh token tidak valid');
    error.status = 401;
    throw error;
  }

  const db = await getDb();
  const stored = await db.get(
    'SELECT * FROM refresh_tokens WHERE token_id = ? AND token_hash = ? LIMIT 1',
    [payload.jti, hashOpaqueToken(refreshToken)],
  );

  if (!stored || stored.revoked_at || new Date(stored.expires_at).getTime() <= Date.now()) {
    const error = new Error('Refresh token sudah tidak berlaku');
    error.status = 401;
    throw error;
  }

  await db.run(
    'UPDATE refresh_tokens SET revoked_at = ?, replaced_by_token_id = ? WHERE id = ?',
    [new Date().toISOString(), crypto.randomUUID(), stored.id],
  );

  const user = await getUserById(payload.sub);
  if (!user || user.is_active !== 1) {
    const error = new Error('User tidak aktif');
    error.status = 401;
    throw error;
  }

  return createAuthSession(mapUserClaims(user));
}

export async function revokeRefreshToken(refreshToken) {
  if (!refreshToken) {
    return null;
  }

  try {
    const payload = jwt.verify(refreshToken, config.JWT_SECRET);
    const user = await getUserById(payload.sub);
    await revokeStoredRefreshToken(refreshToken);
    return user ? mapUserClaims(user) : null;
  } catch {
    await revokeStoredRefreshToken(refreshToken);
    return null;
  }
}

export async function changeOwnPassword(userId, currentPassword, newPassword) {
  const db = await getDb();
  const user = await db.get(
    'SELECT id, username, display_name, password_hash, role, is_active, patient_id, must_change_password, profile_settings FROM users WHERE id = ? LIMIT 1',
    [Number(userId)],
  );

  if (!user || user.is_active !== 1) {
    const error = new Error('User tidak aktif');
    error.status = 401;
    throw error;
  }

  if (!verifyPassword(currentPassword, user.password_hash)) {
    const error = new Error('Password saat ini tidak valid');
    error.status = 400;
    throw error;
  }

  await db.run(
    `UPDATE users
     SET password_hash = ?, must_change_password = 0, updated_at = ?
     WHERE id = ?`,
    [hashPassword(newPassword), new Date().toISOString(), Number(userId)],
  );

  await revokeAllRefreshTokensForUser(userId);
  const refreshedUser = await getUserById(userId);
  return createAuthSession(mapUserClaims(refreshedUser));
}

export async function getCurrentUserProfile(userId) {
  const user = await getUserById(userId);

  if (!user || user.is_active !== 1) {
    const error = new Error('User tidak aktif');
    error.status = 401;
    throw error;
  }

  return mapUserClaims(user);
}

export async function updateOwnProfile(userId, payload) {
  const db = await getDb();
  const user = await db.get(
    'SELECT id, username, display_name, role, is_active, patient_id, must_change_password, profile_settings FROM users WHERE id = ? LIMIT 1',
    [Number(userId)],
  );

  if (!user || user.is_active !== 1) {
    const error = new Error('User tidak aktif');
    error.status = 401;
    throw error;
  }

  const currentSettings = parseProfileSettings(user.profile_settings) || {};
  const nextSettings = payload.profileSettings
    ? { ...currentSettings, ...payload.profileSettings }
    : currentSettings;

  if ((user.role === 'rs' || user.role === 'puskesmas') && currentSettings.isUnitAdmin === true) {
    nextSettings.unitName = currentSettings.unitName;
    nextSettings.isUnitAdmin = true;
  }

  const normalizedNextSettings = normalizeInstitutionScopedOwnProfile(user.role, nextSettings, currentSettings);

  await db.run(
    `UPDATE users
     SET display_name = ?, profile_settings = ?, updated_at = ?
     WHERE id = ?`,
    [payload.displayName ?? user.display_name, JSON.stringify(normalizedNextSettings), new Date().toISOString(), Number(userId)],
  );

  const refreshedUser = await getUserById(userId);
  return mapUserClaims(refreshedUser);
}