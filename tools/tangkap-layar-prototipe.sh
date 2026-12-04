#!/usr/bin/env bash
# Tangkap layar prototipe STC dengan data contoh (tanpa backend) untuk lampiran instrumen validasi.
# Pemakaian: jalankan `npm run dev` di Frontend (port 8088), lalu: bash tools/tangkap-layar-prototipe.sh
set -euo pipefail
AKAR="$(cd "$(dirname "$0")/.." && pwd)"
FE="$AKAR/Frontend"
OUT="$AKAR/docs/gambar/prototipe"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p "$OUT"
cp "$AKAR/tools/pratinjau/__uipreview.jsx" "$FE/src/__uipreview.jsx"
cp "$AKAR/tools/pratinjau/preview.html" "$FE/preview.html"
trap 'rm -f "$FE/src/__uipreview.jsx" "$FE/preview.html"' EXIT
sleep 2
# Chrome headless punya lebar jendela minimum ±500 px, jadi layar ponsel diambil pada 500 px.
for spec in pasien-beranda:500,1000 pasien-periksa:500,1000 pasien-cekulang:500,1000 kader-kunjungan:500,1000 \
            puskesmas-alert:1280,860 puskesmas-tutup:1280,860 rs-discharge:1280,860; do
  nama=${spec%%:*}; ukuran=${spec##*:}
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --virtual-time-budget=4000 --window-size="$ukuran" --screenshot="$OUT/$nama.png" \
    "http://localhost:8088/preview.html?layar=$nama" >/dev/null 2>&1
  echo "  $nama.png"
done
