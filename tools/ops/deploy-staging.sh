#!/usr/bin/env bash
# Terapkan versi terbaru ke STAGING untuk simulasi terbatas. Jalankan DI SERVER sebagai root.
# Prasyarat: perubahan sudah di-push ke GitHub main; DNS dan vhost staging sudah aktif.
# Urutan sengaja frontend dulu: frontend baru tetap cocok dengan backend lama (field catatan
# diabaikan), sedangkan backend baru menolak penutupan alert dari frontend lama.
set -euo pipefail
DIR=/www/wwwroot/mstc-staging
API=https://staging-api.stc-subang.tech

PM2=$(command -v pm2 || ls /www/server/nodejs/*/bin/pm2 /usr/local/bin/pm2 /usr/lib/node_modules/pm2/bin/pm2 2>/dev/null | head -1 || true)
[ -n "$PM2" ] || { echo "Binari pm2 tidak ditemukan; set PM2=/path/ke/pm2"; exit 1; }

cd "$DIR"
git pull --ff-only
git log --oneline -1

cd "$DIR/Frontend"
npm ci --no-audit --no-fund
rm -rf dist-new
VITE_API_BASE_URL="$API" ./node_modules/.bin/vite build --outDir dist-new --emptyOutDir
[ -d dist/.well-known ] && cp -a dist/.well-known dist-new/
rm -rf dist-old
[ -d dist ] && mv dist dist-old
mv dist-new dist
chown -R www:www dist

cd "$DIR/backend"
npm ci --omit=dev --no-audit --no-fund
# Migrasi (termasuk 028_alert_resolution_note.sql) dijalankan otomatis saat backend mulai.
"$PM2" restart mstc-backend-staging
sleep 4
curl -fsS http://127.0.0.1:4301/health && echo
echo "Staging diperbarui. Rollback frontend: mv dist dist-baru && mv dist-old dist"
