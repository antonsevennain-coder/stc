export function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user?.role) {
      const error = new Error('Identitas pengguna tidak ditemukan');
      error.status = 401;
      next(error);
      return;
    }

    if (!roles.includes(req.user.role)) {
      console.warn(
        `[authorize] forbidden ${req.method} ${req.originalUrl} role=${req.user.role} allowed=${roles.join(',')}`,
      );
      const error = new Error('Anda tidak memiliki akses ke modul ini');
      error.status = 403;
      next(error);
      return;
    }

    next();
  };
}