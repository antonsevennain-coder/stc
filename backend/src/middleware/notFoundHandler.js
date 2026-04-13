export function notFoundHandler(_req, _res, next) {
  const error = new Error('Endpoint tidak ditemukan');
  error.status = 404;
  next(error);
}