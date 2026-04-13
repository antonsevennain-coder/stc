import { addAuditLog } from '../services/auditLogService.js';
import { createUser, deleteUser, getUserById, getUsers, importUsers, normalizeLegacyUserUnitNames, updateUser } from '../services/userService.js';

function assertSuperadminManagementAllowed(actorRole, targetRole) {
  if (actorRole !== 'superadmin' && targetRole === 'superadmin') {
    const error = new Error('Hanya superadmin yang dapat mengelola akun superadmin');
    error.status = 403;
    throw error;
  }
}

export async function getUsersController(_req, res, next) {
  try {
    res.json(await getUsers(_req.user, _req.query));
  } catch (error) {
    next(error);
  }
}

export async function createUserController(req, res, next) {
  try {
    assertSuperadminManagementAllowed(req.user.role, req.body.role);
    const createdUser = await createUser(req.body, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'user.create',
      entityType: 'user',
      entityId: String(createdUser.id),
      detail: `User ${createdUser.username} dibuat dengan role ${createdUser.role}${createdUser.mustChangePassword ? ' dan wajib ganti password' : ''}`,
    });
    res.status(201).json(createdUser);
  } catch (error) {
    next(error);
  }
}

export async function normalizeLegacyUserUnitNamesController(req, res, next) {
  try {
    const result = await normalizeLegacyUserUnitNames(req.body);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'user.unit_name_normalize',
      entityType: 'user',
      entityId: result.updatedUsers.map((user) => String(user.id)).join(',') || '-',
      detail: `Normalisasi unitName user dijalankan. ${result.updatedCount} diperbarui, ${result.skippedCount} dilewati dari ${result.matchedCount} target.`,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateUserController(req, res, next) {
  try {
    const existingUser = await getUserById(req.params.id);
    const nextRole = req.body.role || existingUser.role;
    assertSuperadminManagementAllowed(req.user.role, existingUser.role);
    assertSuperadminManagementAllowed(req.user.role, nextRole);

    const updatedUser = await updateUser(req.params.id, req.body, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: req.body.password ? 'user.password_reset' : 'user.update',
      entityType: 'user',
      entityId: String(updatedUser.id),
      detail: req.body.password
        ? `Password user ${updatedUser.username} direset dan diwajibkan ganti password`
        : `User ${updatedUser.username} diperbarui ke role ${updatedUser.role}`,
    });
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
}

export async function deleteUserController(req, res, next) {
  try {
    const deletedUserId = Number(req.params.id);
    const existingUser = await getUserById(deletedUserId);
    assertSuperadminManagementAllowed(req.user.role, existingUser.role);
    const result = await deleteUser(deletedUserId, req.user.sub, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'user.delete',
      entityType: 'user',
      entityId: String(deletedUserId),
      detail: `User dengan id ${deletedUserId} dihapus`,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

function assertSuperadminManagementAllowedForRows(actorRole, rows = []) {
  rows.forEach((row) => assertSuperadminManagementAllowed(actorRole, row.role));
}

export async function importUsersController(req, res, next) {
  try {
    assertSuperadminManagementAllowedForRows(req.user.role, req.body.rows);
    const result = await importUsers(req.body.rows, req.user);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'user.import_csv',
      entityType: 'user',
      entityId: result.createdUsers.map((user) => String(user.id)).join(',') || '-',
      detail: `Import CSV user dijalankan. ${result.successCount} berhasil, ${result.failureCount} gagal dari ${result.totalRows} baris.`,
    });
    res.status(result.failureCount > 0 ? 207 : 201).json(result);
  } catch (error) {
    next(error);
  }
}