import { authenticateCredentials, changeOwnPassword, createAuthSession, getCurrentUserProfile, refreshAuthSession, revokeRefreshToken, updateOwnProfile } from '../services/authService.js';
import { addAuditLog } from '../services/auditLogService.js';

export async function loginController(req, res, next) {
  try {
    const { username, password } = req.body;
    const user = await authenticateCredentials(username, password);

    if (!user) {
      await addAuditLog({
        actorUsername: username,
        action: 'auth.login.failed',
        entityType: 'auth',
        detail: `Login gagal untuk username ${username}`,
        status: 'FAILED',
      });
      const error = new Error('Username atau password tidak valid');
      error.status = 401;
      throw error;
    }

    const session = await createAuthSession(user);
    await addAuditLog({
      actorUserId: user.id,
      actorUsername: user.username,
      actorRole: user.role,
      action: 'auth.login',
      entityType: 'auth',
      entityId: String(user.id),
      detail: `Login berhasil untuk ${user.username}`,
    });
    res.json(session);
  } catch (error) {
    next(error);
  }
}

export async function refreshController(req, res, next) {
  try {
    const session = await refreshAuthSession(req.body.refreshToken);
    await addAuditLog({
      actorUserId: session.user.id,
      actorUsername: session.user.username,
      actorRole: session.user.role,
      action: 'auth.refresh',
      entityType: 'auth',
      entityId: String(session.user.id),
      detail: `Refresh token digunakan oleh ${session.user.username}`,
    });
    res.json(session);
  } catch (error) {
    next(error);
  }
}

export async function logoutController(req, res, next) {
  try {
    const user = await revokeRefreshToken(req.body.refreshToken);
    if (user) {
      await addAuditLog({
        actorUserId: user.id,
        actorUsername: user.username,
        actorRole: user.role,
        action: 'auth.logout',
        entityType: 'auth',
        entityId: String(user.id),
        detail: `Logout dilakukan oleh ${user.username}`,
      });
    }
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

export async function changePasswordController(req, res, next) {
  try {
    const session = await changeOwnPassword(req.user.sub, req.body.currentPassword, req.body.newPassword);
    await addAuditLog({
      actorUserId: session.user.id,
      actorUsername: session.user.username,
      actorRole: session.user.role,
      action: 'auth.password_change',
      entityType: 'auth',
      entityId: String(session.user.id),
      detail: `Password diubah oleh ${session.user.username}`,
    });
    res.json(session);
  } catch (error) {
    next(error);
  }
}

export function meController(req, res, next) {
  getCurrentUserProfile(req.user.sub)
    .then((user) => res.json(user))
    .catch((error) => next(error));
}

export async function updateOwnProfileController(req, res, next) {
  try {
    const updatedUser = await updateOwnProfile(req.user.sub, req.body);
    await addAuditLog({
      actorUserId: Number(req.user.sub),
      actorUsername: req.user.username,
      actorRole: req.user.role,
      action: 'auth.profile_update',
      entityType: 'user',
      entityId: String(updatedUser.id),
      detail: `Profil pengguna ${updatedUser.username} diperbarui`,
    });
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
}