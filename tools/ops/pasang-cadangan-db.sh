#!/usr/bin/env bash
# Pasang cadangan harian basis data STC (OPS-01). Jalankan DI SERVER sebagai root:
#   bash pasang-cadangan-db.sh
# Hasil: /usr/local/bin/stc-cadangan-db.sh + cron 02.30 WIB, retensi 14 hari,
# lalu satu kali cadangan dan uji pemulihan ke basis data sementara.
set -euo pipefail
PGBIN=/www/server/pgsql/bin
TUJUAN=/www/backup/database/pgsql
RETENSI_HARI=14

[ "$(id -u)" -eq 0 ] || { echo "Jalankan sebagai root"; exit 1; }
[ -x "$PGBIN/pg_dump" ] || { echo "pg_dump tidak ditemukan di $PGBIN"; exit 1; }
# Folder milik root; pg_dump (user postgres) menulis lewat stdout yang dibuka root,
# sebab postgres tidak dapat menembus /www/backup.
mkdir -p "$TUJUAN" && chown root:root "$TUJUAN" && chmod 700 "$TUJUAN"

cat > /usr/local/bin/stc-cadangan-db.sh <<SKRIP
#!/usr/bin/env bash
set -euo pipefail
umask 077
cap=\$(date +%Y%m%d-%H%M)
for db in mstc_production mstc_staging; do
  sudo -u postgres $PGBIN/pg_dump -Fc "\$db" > "$TUJUAN/\$db-\$cap.dump"
done
find "$TUJUAN" -name 'mstc_*.dump' -mtime +$RETENSI_HARI -delete
SKRIP
chmod 750 /usr/local/bin/stc-cadangan-db.sh

# 19.30 UTC = 02.30 WIB
( crontab -l 2>/dev/null | grep -v stc-cadangan-db.sh; echo "30 19 * * * /usr/local/bin/stc-cadangan-db.sh >> /var/log/stc-cadangan-db.log 2>&1" ) | crontab -

echo "== cadangan pertama"
/usr/local/bin/stc-cadangan-db.sh
terbaru=$(ls -t "$TUJUAN"/mstc_production-*.dump | head -1)
ls -lh "$terbaru"

echo "== uji pemulihan ke basis data sementara"
sudo -u postgres $PGBIN/dropdb --if-exists stc_uji_pulih
sudo -u postgres $PGBIN/createdb stc_uji_pulih
sudo -u postgres $PGBIN/pg_restore -d stc_uji_pulih < "$terbaru"
sudo -u postgres $PGBIN/psql -d stc_uji_pulih -tAc \
  "SELECT 'pulih: '||(SELECT count(*) FROM mstc.users)||' pengguna, '||(SELECT count(*) FROM mstc.patients)||' pasien'"
sudo -u postgres $PGBIN/dropdb stc_uji_pulih
echo "Selesai. Salin berkas di $TUJUAN ke luar server secara berkala; cadangan di disk yang sama tidak melindungi dari kerusakan disk."
