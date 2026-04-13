export function healthController(_req, res) {
  res.json({
    status: 'ok',
    service: 'stc-backend',
    timestamp: new Date().toISOString(),
  });
}