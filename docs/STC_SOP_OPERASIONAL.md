# SOP Operasional STC

Dokumen ini berisi SOP operasional, tata kelola, dan SOP teknis untuk menjalankan STC secara aman dan konsisten.

## 1. Tujuan SOP

SOP ini memastikan:

1. proses kerja lintas RS, Puskesmas, kader, pasien, dan admin berjalan seragam
2. keselamatan pasien tetap menjadi prioritas
3. data sistem konsisten dan dapat diaudit
4. operasional server, deploy, dan pemulihan gangguan dapat dilakukan dengan cepat

## 2. Ruang Lingkup

SOP ini mencakup:

1. akses pengguna
2. pembuatan dan pengelolaan akun
3. discharge planning RS
4. handoff ke Puskesmas
5. alert management
6. kunjungan kader
7. self-check pasien
8. kontrol dipercepat dan rujukan
9. audit, backup, deploy, dan incident response

## 3. Tanggung Jawab Peran

1. `superadmin`: otoritas konfigurasi dan pengawasan sistem menyeluruh.
2. `admin`: monitoring workflow, audit, dan administrasi sistem sesuai akses.
3. `RS`: membuat discharge, melengkapi serah terima, dan menindak antrean rujukan yang masuk ke unit RS tujuan.
4. `Puskesmas`: asesmen lanjutan, alert management, assignment kader, terapi lanjutan, dan penutupan kasus.
5. `Kader`: kunjungan lapangan, edukasi dasar, pelaporan kondisi, dan eskalasi ke Puskesmas.
6. `Pasien`: self-check, kepatuhan obat, dan pelaporan kebutuhan kontrol dipercepat.

## 4. SOP Akses dan Keamanan Akun

### 4.1 Pembuatan Akun

1. Akun hanya dibuat oleh pihak yang berwenang.
2. Role akun harus sesuai fungsi kerja nyata.
3. Untuk role `rs`, `puskesmas`, dan `kader`, unit institusi wajib sesuai data master.
4. Akun baru wajib di-set `must change password`.
5. Password awal tidak boleh dibagikan di grup publik.

### 4.2 Reset Password

1. Reset hanya dilakukan setelah verifikasi identitas pengguna.
2. Password sementara diberikan melalui kanal internal yang aman.
3. Pengguna wajib mengganti password pada login berikutnya.
4. Catat tindakan reset dalam audit atau log administrasi internal unit.

### 4.3 Penonaktifan Akun

1. Akun petugas yang pindah, cuti panjang, atau tidak berwenang lagi harus dinonaktifkan.
2. Jangan menghapus akun bila histori audit masih diperlukan.
3. Nonaktifkan akun pasien hanya bila ada alasan administrasi yang sah.

## 5. SOP Discharge Planning RS

### 5.1 Tujuan

Menjamin pasien pulang membawa informasi klinis, rencana tindak lanjut, dan koordinasi lanjutan yang lengkap.

### 5.2 Langkah Operasional

1. Petugas RS membuka `Form E-Discharge Planning`.
2. Verifikasi identitas pasien terhadap sumber resmi.
3. Isi diagnosis utama dan diagnosis sekunder.
4. Isi tanda vital dan parameter klinis terakhir.
5. Isi komponen LACE dan risiko pasien.
6. Isi caregiver atau pendamping.
7. Isi jadwal kontrol dan fasilitas follow-up.
8. Isi checklist discharge dan edukasi.
9. Isi obat pulang dan warning signs.
10. Simpan discharge dan cetak resume bila diperlukan.

### 5.3 Kriteria Wajib Lengkap

Resume belum boleh dianggap final bila salah satu di bawah belum ada:

1. alamat domisili yang memadai
2. fasilitas tindak lanjut
3. kontak pasien atau pendamping
4. jadwal kontrol
5. ringkasan edukasi dan warning signs

### 5.4 Bila Pasien Sudah Pernah Punya Resume

1. Gunakan arsip resume sebagai referensi awal.
2. Jika episode baru, buat discharge baru dari arsip.
3. Jangan mengubah episode lama untuk kunjungan baru.

## 6. SOP Penerimaan dan Tindak Lanjut Puskesmas

### 6.1 Tujuan

Menjamin setiap pasien pasca-discharge ditindaklanjuti sesuai risiko dan kebutuhan klinis.

### 6.2 Langkah Operasional

1. Buka `Dasbor` dan `Pasien & Tindak Lanjut`.
2. Identifikasi pasien baru, pasien risiko tinggi, dan alert aktif.
3. Buka detail pasien.
4. Tinjau data discharge terbaru dan riwayat resume lama.
5. Lakukan outreach, telemonitoring, atau penjadwalan follow-up.
6. Tentukan status workflow.
7. Assign kader jika butuh kunjungan lapangan.
8. Tambahkan perubahan terapi atau pembaruan obat bila diperlukan.

### 6.3 SLA Internal yang Disarankan

1. Pasien baru risiko tinggi: ditinjau pada hari yang sama.
2. Alert merah: respons segera.
3. Alert kuning: ditinjau pada hari kerja yang sama.
4. Permintaan kontrol dipercepat: respons secepat mungkin, idealnya kurang dari 1 hari kerja.

## 7. SOP Alert Management

### 7.1 Prinsip Umum

1. Alert adalah sinyal klinis, bukan notifikasi kosmetik.
2. Alert hanya boleh ditutup setelah ada tindak lanjut yang jelas.
3. Semua tindakan harus proporsional terhadap tingkat risiko.

### 7.2 Tindakan per Level

1. `MERAH`: verifikasi segera, hubungi pasien atau keluarga, koordinasikan evaluasi langsung, dan rujuk ke IGD atau RS bila perlu.
2. `KUNING`: lakukan telepon, telemonitoring, atau kunjungan cepat, lalu putuskan perlunya eskalasi.
3. `OPEN`: pertahankan status sampai tindakan selesai.

### 7.3 Penutupan Alert

Alert dapat di-resolve bila:

1. evaluasi sudah dilakukan
2. rencana tindak lanjut sudah diputuskan
3. keputusan klinis terdokumentasi

## 8. SOP Assignment dan Kunjungan Kader

### 8.1 Assignment

1. Puskesmas memilih pasien yang membutuhkan follow-up lapangan.
2. Kader dipilih berdasarkan unit atau wilayah kerja yang sesuai.
3. Assignment disimpan di sistem.
4. Perubahan assignment harus diinformasikan bila berdampak pada kunjungan hari itu.

### 8.2 Kunjungan Lapangan

1. Kader membuka daftar kunjungan.
2. Kader memverifikasi identitas pasien.
3. Kader mencatat vital sign, gejala, dan kepatuhan obat.
4. Kader menentukan status kunjungan.
5. Jika ditemukan gejala bahaya, gunakan status `perlu eskalasi`.
6. Catatan harus dikirim pada hari yang sama.

### 8.3 Larangan

1. Kader tidak boleh mengubah terapi medis tanpa instruksi tenaga kesehatan.
2. Kader tidak boleh menutup kasus klinis sendiri.

## 9. SOP Self-Check Pasien

1. Pasien mengisi self-check pada menu `Periksa`.
2. Draft boleh tersimpan sebelum submit final.
3. Bila ada gejala bahaya, pasien diarahkan untuk menghubungi fasilitas atau menggunakan permintaan kontrol dipercepat.
4. Self-check pasca-closed tetap harus dimonitor karena dapat memicu review manual atau reopen otomatis.

## 10. SOP Permintaan Kontrol Dipercepat

### 10.1 Sumber Permintaan

Permintaan dapat berasal dari:

1. pasien
2. kader

### 10.2 Langkah Respons Puskesmas

1. Tinjau alasan permintaan.
2. Periksa riwayat klinis terbaru dan alert aktif.
3. Tentukan keputusan:
   a. `ACCEPTED`
   b. `RESCHEDULED`
   c. `REFERRED`
4. Simpan keputusan dan instruksi tindak lanjut.

### 10.3 Kapan Dirujuk

Rujuk ke RS bila:

1. kondisi akut atau memburuk cepat
2. ada dugaan kegawatan yang tidak bisa ditangani di Puskesmas
3. ada indikasi pemeriksaan atau intervensi lanjutan di rumah sakit

## 11. SOP Rujukan RS

1. Pastikan alasan rujukan jelas.
2. Pastikan data identitas dan klinis penting lengkap.
3. Pantau status rujukan sampai ada respons.
4. RS tujuan harus memantau `Antrean Rujukan` dan merespons sesuai SLA internal.
5. Semua perubahan status harus tercermin di sistem.

## 12. SOP Penutupan dan Reopen Kasus

### 12.1 Kriteria Closed

Kasus dapat ditutup bila:

1. follow-up klinis utama selesai
2. pasien stabil
3. tidak ada alert aktif yang belum selesai
4. rencana monitoring lanjutan sudah jelas

### 12.2 Reopen

Kasus closed dapat dibuka ulang bila:

1. self-check baru menunjukkan masalah klinis
2. ada alert baru yang relevan
3. Puskesmas memerlukan review manual lanjutan

## 13. SOP Audit dan Koreksi Data

1. Semua koreksi data harus berdasarkan sumber yang dapat diverifikasi.
2. Untuk kesalahan input minor, lakukan koreksi secepatnya oleh pihak yang berwenang.
3. Untuk data yang berdampak pada keputusan klinis, koreksi harus disertai verifikasi ulang.
4. Gunakan audit log untuk menelusuri aktivitas penting.
5. Jangan menghapus histori hanya untuk menyamarkan kesalahan operasional.

## 14. SOP Monitoring Harian dan Mingguan

### 14.1 Monitoring Harian Unit RS

1. cek discharge hari ini
2. cek pasien risiko tinggi
3. cek antrean rujukan

### 14.2 Monitoring Harian Puskesmas

1. cek alert merah dan kuning
2. cek pasien baru dari RS
3. cek permintaan kontrol dipercepat
4. cek sync gagal

### 14.3 Monitoring Harian Admin

1. cek workflow live
2. cek jumlah rujukan pending
3. cek audit aktivitas penting

### 14.4 Review Mingguan

1. jumlah discharge
2. jumlah alert merah
3. jumlah pasien dengan follow-up aktif
4. jumlah rujukan pending atau terlambat
5. jumlah sync gagal

## 15. SOP Deploy Production aaPanel

Bagian ini adalah SOP teknis yang disesuaikan dengan server production STC saat ini.

### 15.1 Parameter Production Saat Ini

1. frontend production: `https://stc-subang.tech`
2. API production: `https://api.stc-subang.tech`
3. source code server: `/www/wwwroot/mstc-production`
4. backend port production: `4302`
5. backend listen lokal: `127.0.0.1:4302`
6. Node path non-login shell: `/www/server/nvm/versions/node/v24.14.1/bin`
7. perintah reload nginx yang valid di server ini: `/etc/init.d/nginx reload`

### 15.2 Prinsip Deploy Aman

1. Pastikan working tree bersih sebelum deploy.
2. Jangan build frontend langsung ke `dist` bila ada file `.user.ini` yang harus dipertahankan.
3. Build ke `dist-release`, lalu sinkronkan ke `dist`.
4. Verifikasi health frontend dan backend setelah deploy.
5. Jangan mengandalkan PM2 bila memang tidak tersedia pada user server yang dipakai.

### 15.3 Urutan Deploy Production via Terminal aaPanel

```bash
cd /www/wwwroot/mstc-production
export PATH=/www/server/nvm/versions/node/v24.14.1/bin:$PATH
git fetch origin
git checkout main
git pull --ff-only origin main

cd /www/wwwroot/mstc-production/backend
npm install
npm run migrate
OLD_PID=$(ss -ltnp | grep ':4302 ' | sed -n 's/.*pid=\([0-9]\+\).*/\1/p' | head -n 1)
if [ -n "$OLD_PID" ]; then kill "$OLD_PID"; fi
nohup node src/server.js > /www/wwwlogs/mstc-production-backend.log 2>&1 &

cd /www/wwwroot/mstc-production/Frontend
npm install
rm -rf dist-release
VITE_API_BASE_URL=https://api.stc-subang.tech npm run build -- --outDir dist-release
find dist -mindepth 1 ! -name '.user.ini' -exec rm -rf {} +
if command -v rsync >/dev/null 2>&1; then
  rsync -a --delete --exclude='.user.ini' dist-release/ dist/
else
  cp -a dist-release/. dist/
fi

nginx -t
/etc/init.d/nginx reload
curl -I https://stc-subang.tech
curl -I https://api.stc-subang.tech/health
```

### 15.4 Verifikasi Pasca Deploy

1. `curl -I https://stc-subang.tech` harus memberi respons sukses.
2. `curl -I https://api.stc-subang.tech/health` harus memberi respons sukses.
3. `ss -ltnp | grep 4302` harus menunjukkan backend aktif.
4. Login web production harus berhasil.
5. Minimal satu alur kritis diuji: login, buka modul, dan load data.

## 16. SOP Backup dan Pemulihan

### 16.1 Backup yang Disarankan

1. backup database PostgreSQL harian
2. backup file env dan konfigurasi server yang relevan
3. backup log penting bila dipakai untuk audit atau investigasi

### 16.2 Uji Restore

1. restore harus diuji berkala di lingkungan non-production
2. hasil restore harus diverifikasi dengan login aplikasi dan pemeriksaan data sampel

## 17. SOP Penanganan Insiden

### 17.1 Gejala Insiden Umum

1. frontend tidak bisa diakses
2. API `/health` gagal
3. login gagal untuk banyak user sekaligus
4. sync log gagal berulang
5. rujukan atau alert tidak bergerak

### 17.2 Langkah Tanggap Cepat

1. cek domain frontend dan API
2. cek proses backend di port `4302`
3. cek log backend
4. cek konfigurasi nginx dan reload bila perlu
5. cek status database dan migrasi terakhir
6. informasikan gangguan ke PIC operasional

### 17.3 Eskalasi

1. gangguan klinis prioritas tinggi harus segera diteruskan ke penanggung jawab layanan
2. gangguan teknis production diteruskan ke admin server atau developer PIC
3. setiap insiden penting wajib dicatat beserta waktu, dampak, dan tindakan pemulihan

## 18. SOP Validasi Perubahan Aplikasi

Setelah perubahan fitur atau bugfix:

1. build frontend harus lulus
2. migrasi backend harus lulus bila ada perubahan database
3. uji login per role yang terdampak
4. uji satu alur bisnis utama yang terdampak
5. dokumentasi harus diperbarui bila perilaku kerja berubah

## 19. SOP Larangan Operasional

1. Jangan deploy langsung ke production tanpa verifikasi branch atau commit.
2. Jangan mengubah data klinis tanpa sumber yang sah.
3. Jangan menonaktifkan akun aktif tanpa koordinasi yang jelas.
4. Jangan membagikan secret, password, atau file env melalui kanal terbuka.
5. Jangan menghapus `.user.ini` production saat update frontend.

## 20. Penutup

SOP ini harus dipakai bersama Buku Manual STC. Bila ada perubahan alur kerja, fitur, domain, atau metode deploy, dokumen ini harus diperbarui pada siklus perubahan yang sama.