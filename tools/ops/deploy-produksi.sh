#!/usr/bin/env bash
# Deploy STC ke PRODUKSI. Jalankan DARI MAC di akar repositori:
#   bash tools/ops/deploy-produksi.sh
#
# Langkah: (1) push main ke GitHub setelah konfirmasi, (2) di server: cadangan basis data
# mstc_production, git pull, build frontend ke dist-new lalu tukar, restart backend
# (migrasi baru dijalankan otomatis saat backend mulai), cek kesehatan dan migrasi.
#
# Frontend ditukar lebih dulu: frontend baru tetap cocok dengan backend lama, sedangkan
# backend baru menolak penutupan alert tanpa catatan dari frontend lama.
# Migrasi 028/029 hanya menambah kolom dan melonggarkan NOT NULL, jadi rollback kode
# tidak memerlukan pemulihan basis data.
set -euo pipefail

SERVER=root@76.13.193.100
KUNCI="$HOME/.ssh/id_ed25519_stc"
AKAR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$AKAR"

# ---------- 1. Pemeriksaan lokal ----------
[ "$(git branch --show-current)" = "main" ] || { echo "Bukan di branch main; batal."; exit 1; }
if git status --porcelain -- backend Frontend/src Frontend/package.json Frontend/package-lock.json | grep -v '\.DS_Store' | grep -q .; then
  echo "Ada perubahan kode yang belum di-commit di backend/ atau Frontend/; batal."
  git status --short -- backend Frontend/src
  exit 1
fi

git fetch -q origin main
echo "== Commit yang akan dikirim ke produksi (origin/main..main):"
git log --oneline origin/main..main || true
if [ -z "$(git log --oneline origin/main..main)" ]; then
  echo "   (tidak ada commit baru; server tetap di-pull dan dibangun ulang)"
fi
read -r -p "Push ke GitHub lalu deploy ke PRODUKSI? [y/N] " jawab
[ "$jawab" = "y" ] || [ "$jawab" = "Y" ] || { echo "Dibatalkan."; exit 0; }

git push origin main

# ---------- 2. Di server ----------
ssh -i "$KUNCI" -o ConnectTimeout=20 "$SERVER" 'bash -s' <<'REMOTE'
set -euo pipefail
DIR=/www/wwwroot/mstc-production
API=https://api.stc-subang.tech
PORT=4302
APP=mstc-backend-production
PGBIN=/www/server/pgsql/bin
CADANGAN=/www/backup/database/pgsql
CAP=$(date +%Y%m%d-%H%M)

PM2=$(command -v pm2 || ls /usr/local/bin/pm2 /usr/lib/node_modules/pm2/bin/pm2 /www/server/nodejs/*/bin/pm2 2>/dev/null | head -1 || true)
[ -n "$PM2" ] || { echo "Binari pm2 tidak ditemukan; batal sebelum mengubah apa pun."; exit 1; }

cd "$DIR"
LAMA=$(git rev-parse HEAD)
echo "== Versi server sebelum deploy: $(git log --oneline -1)"

echo "== Cadangan basis data sebelum migrasi"
# Folder milik root; pg_dump (user postgres) menulis lewat stdout yang dibuka root,
# sebab postgres tidak dapat menembus /www/backup.
mkdir -p "$CADANGAN" && chown root:root "$CADANGAN" && chmod 700 "$CADANGAN"
BERKAS="$CADANGAN/mstc_production-pradeploy-$CAP.dump"
( umask 077; sudo -u postgres "$PGBIN/pg_dump" -Fc mstc_production > "$BERKAS" )
[ -s "$BERKAS" ] || { echo "Cadangan kosong; batal."; exit 1; }
ls -lh "$BERKAS"

echo "== git pull"
git pull --ff-only
BARU=$(git rev-parse HEAD)
echo "   versi baru: $(git log --oneline -1)"

berubah() { [ "$LAMA" != "$BARU" ] && ! git -C "$DIR" diff --quiet "$LAMA" "$BARU" -- "$1"; }
jumlah_restart() {
  "$PM2" jlist 2>/dev/null | python3 -c 'import json,sys
for a in json.load(sys.stdin):
    if a.get("name") == sys.argv[1]: print(a["pm2_env"].get("restart_time", 0)); break' "$APP" || echo "?"
}

echo "== Frontend"
cd "$DIR/Frontend"
if berubah Frontend/package-lock.json || [ ! -x node_modules/.bin/vite ]; then
  npm ci --no-audit --no-fund
fi
rm -rf dist-new
VITE_API_BASE_URL="$API" ./node_modules/.bin/vite build --outDir dist-new --emptyOutDir 2>&1 | tail -3
grep -rlq "$API" dist-new/assets/*.js || { echo "URL API tidak ada di bundle; dist lama dipertahankan."; exit 1; }
[ -d dist/.well-known ] && cp -a dist/.well-known dist-new/
rm -rf dist-old
mv dist dist-old
mv dist-new dist
chown -R www:www dist
echo "   dist ditukar (versi sebelumnya di dist-old)"

echo "== Backend"
cd "$DIR/backend"
if berubah backend/package-lock.json; then
  npm ci --omit=dev --no-audit --no-fund
fi
"$PM2" restart "$APP" >/dev/null
SEHAT=""
for _ in $(seq 1 15); do
  sleep 2
  if SEHAT=$(curl -fsS "http://127.0.0.1:$PORT/health" 2>/dev/null); then break; fi
done
if [ -z "$SEHAT" ]; then
  echo "!! Backend tidak sehat setelah restart. 30 baris log galat terakhir:"
  tail -n 30 "/root/.pm2/logs/$APP-error.log" 2>/dev/null || true
  echo "!! Rollback backend: cd $DIR && git checkout $LAMA -- backend && $PM2 restart $APP"
  exit 1
fi
echo "   health: $SEHAT"
R1=$(jumlah_restart); sleep 12; R2=$(jumlah_restart)
if [ "$R1" != "$R2" ]; then
  echo "!! PERINGATAN: $APP restart sendiri ($R1 -> $R2) dalam 12 detik; kemungkinan crash loop."
  tail -n 20 "/root/.pm2/logs/$APP-error.log" 2>/dev/null || true
else
  echo "   stabil 12 detik (restart_time=$R2)"
fi

echo "== Migrasi tercatat"
SKEMA=$(grep -E '^DB_SCHEMA=' "$DIR/backend/.env" 2>/dev/null | cut -d= -f2 | tr -d '"'"'"' ' || true)
SKEMA=${SKEMA:-mstc}
sudo -u postgres "$PGBIN/psql" -d mstc_production -tAc \
  "SELECT name FROM \"$SKEMA\".schema_migrations WHERE name >= '028' ORDER BY name"

cat <<INFO

Deploy selesai: $(git -C "$DIR" log --oneline -1)
Cadangan basis data: $BERKAS
Rollback bila perlu:
  frontend : cd $DIR/Frontend && mv dist dist-gagal && mv dist-old dist
  backend  : cd $DIR && git checkout $LAMA -- backend && $PM2 restart $APP
             (sebelum deploy berikutnya: git checkout HEAD -- backend)
  basis data (jarang perlu; migrasi 028/029 hanya menambah kolom):
    sudo -u postgres $PGBIN/pg_restore --clean --if-exists -d mstc_production < $BERKAS
INFO
REMOTE

echo
echo "Selesai. Buka https://stc-subang.tech (muat ulang paksa) lalu pasang APK baru di HP."
