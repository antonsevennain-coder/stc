# Checklist Final Sebelum Production dan Play Store

Dokumen ini dipakai sebagai gate terakhir setelah staging dinyatakan stabil.

Checklist ini disusun khusus untuk repository ini, dengan asumsi:

- Backend Express + PostgreSQL
- Frontend Vite + Capacitor Android
- Dua flavor Android: `pasien` dan `kader`
- Staging sudah berjalan dan lolos smoke test dasar

## 1. Go/No-Go dari staging

- [ ] Login `stc-admin` di staging berhasil tanpa `Failed to fetch`
- [ ] Dashboard termuat tanpa banner error `Backend belum sinkron`
- [ ] Endpoint `GET /health` staging frontend dan API sama-sama sehat
- [ ] Flow discharge pasien berhasil dari awal sampai data tampil di dashboard
- [ ] Flow Puskesmas berhasil memuat pasien, alert, dan sync log
- [ ] Flow Kader berhasil memuat pasien yang ditugaskan dan update kunjungan
- [ ] Flow Pasien berhasil memuat medication tracker atau self check tanpa error
- [ ] Logout dan login ulang tetap normal setelah refresh halaman
- [ ] Tidak ada error startup baru di PM2 setelah restart backend
- [ ] Tidak ada secret, token, atau password yang masih tampil di log aktif

Jika satu saja item di atas gagal, tahan production release.

## 2. Kesiapan backend production

- [ ] Server production sudah dipisahkan dari staging
- [ ] Domain production final sudah ditentukan untuk frontend dan API
- [ ] HTTPS aktif untuk frontend dan API production
- [ ] `NODE_ENV=production` dipakai di backend production
- [ ] `DATABASE_URL` production memakai kredensial final, bukan kredensial staging
- [ ] `JWT_SECRET` production sudah acak, panjang, dan tidak memakai placeholder
- [ ] `BOOTSTRAP_ADMIN_PASSWORD` dikosongkan
- [ ] `BOOTSTRAP_ADMIN_PASSWORD_HASH` terisi hash valid untuk akun admin awal
- [ ] `BOOTSTRAP_STC_ADMIN_PASSWORD` dikosongkan
- [ ] `BOOTSTRAP_STC_ADMIN_PASSWORD_HASH` hanya diisi jika akun `admin-stc` memang dibutuhkan otomatis
- [ ] Backup database production sudah diuji minimal satu kali restore ke environment terpisah
- [ ] PM2 startup, autorestart, dan persistence sudah aktif
- [ ] Rotasi log PM2/Nginx/PostgreSQL tersedia atau minimal ada prosedur pembersihan log
- [ ] Firewall dan port server production hanya membuka layanan yang memang diperlukan
- [ ] Password database, password admin, dan keystore tidak lagi dibagikan lewat chat

## 3. Kesiapan frontend web production

- [ ] Build production frontend memakai `VITE_API_BASE_URL` production final
- [ ] Bundle live tidak lagi menunjuk ke domain staging
- [ ] Privacy policy publik production aktif dan bisa diakses tanpa login
- [ ] Semua tautan publik memakai domain production, bukan domain staging
- [ ] Browser modern dapat login, refresh halaman, lalu tetap mempertahankan sesi normal
- [ ] Tidak ada mixed content HTTP pada frontend production
- [ ] Hard refresh tidak memunculkan asset 404

## 4. Kesiapan Android release

- [ ] Keystore release final tersedia dan disimpan di lokasi aman
- [ ] File `keystore.properties` lokal sudah benar dan tidak ikut git
- [ ] Backup keystore release tersimpan di lokasi kedua yang aman
- [ ] `MSTC_VERSION_CODE` di [Frontend/android/gradle.properties](Frontend/android/gradle.properties#L18) dinaikkan dari rilis sebelumnya
- [ ] `MSTC_VERSION_NAME` di [Frontend/android/gradle.properties](Frontend/android/gradle.properties#L19) sudah sesuai versi rilis
- [ ] Flavor `pasien` memakai application ID `id.subangtransisicare.mystc`
- [ ] Flavor `kader` memakai application ID `id.subangtransisicare.stckader`
- [ ] Build AAB release berhasil untuk flavor yang akan dirilis
- [ ] Build diuji di perangkat Android fisik, bukan hanya emulator
- [ ] Login, refresh, dan logout diuji di perangkat Android pada jaringan internet normal
- [ ] Aplikasi Android terhubung ke API HTTPS production, bukan staging atau localhost
- [ ] Nama aplikasi, ikon, splash, dan label flavor sudah benar untuk distribusi

Perintah build yang umum:

```powershell
cd Frontend
npm run android:aab:pasien:release
npm run android:aab:kader:release
```

Output bundle umumnya ada di:

```text
Frontend/android/app/build/outputs/bundle/
```

## 5. Kesiapan Play Store Console

- [ ] Akun Play Console sudah aktif dan siap publish
- [ ] Penentuan strategi rilis sudah jelas: internal testing, closed testing, atau production langsung
- [ ] Nama aplikasi final sudah dipastikan untuk flavor `pasien` dan `kader`
- [ ] Deskripsi singkat dan deskripsi lengkap store listing sudah final
- [ ] Ikon 512x512 final sudah siap
- [ ] Feature graphic final sudah siap
- [ ] Screenshot ponsel untuk tiap aplikasi sudah siap dan sesuai tampilan aktual
- [ ] Kategori aplikasi dan kontak developer sudah diisi benar
- [ ] URL privacy policy publik sudah diisi dan dapat diakses tanpa login
- [ ] Form Data Safety di Play Console sudah diisi sesuai perilaku aplikasi yang sebenarnya
- [ ] Jika aplikasi meminta login, peninjau Play Store diberi akun uji dan langkah login yang jelas
- [ ] Jika ada fitur yang hanya aktif untuk role tertentu, catatan reviewer sudah disiapkan
- [ ] App content, ads, target audience, dan policy declarations sudah ditinjau ulang
- [ ] Versi AAB yang di-upload cocok dengan flavor dan application ID yang benar

## 6. Uji final sebelum tombol publish

- [ ] Install build final dari AAB/APK hasil release pada perangkat uji bersih
- [ ] Login dengan akun aktif berhasil pada jaringan seluler dan Wi-Fi
- [ ] Tidak ada crash saat aplikasi dibuka pertama kali
- [ ] Tidak ada layar kosong setelah login
- [ ] Error banner API tidak muncul pada alur normal
- [ ] Token refresh dan reload setelah aplikasi dibuka ulang bekerja normal
- [ ] Semua role yang akan dipakai saat go-live sudah punya akun aktif
- [ ] Waktu server, zona waktu, dan timestamp log sudah konsisten
- [ ] Monitoring minimum sudah siap: health endpoint, PM2 status, dan akses log
- [ ] Tim internal tahu siapa PIC jika terjadi insiden pada hari rilis

## 7. Checklist hari rilis production

- [ ] Buat backup database tepat sebelum deploy production
- [ ] Catat commit Git yang akan dirilis
- [ ] Deploy backend production
- [ ] Verifikasi `GET /health` production
- [ ] Deploy frontend production dengan `VITE_API_BASE_URL` production final
- [ ] Verifikasi login web production
- [ ] Verifikasi login Android ke API production
- [ ] Upload AAB final ke track Play Console yang dipilih
- [ ] Simpan changelog rilis internal
- [ ] Siapkan rollback plan jika health check atau login gagal setelah deploy

## 8. Rollback minimum yang wajib siap

- [ ] Commit stabil terakhir production diketahui
- [ ] Prosedur `git checkout` atau `git pull` ke versi stabil terdokumentasi untuk server
- [ ] Backup database sebelum deploy tersedia
- [ ] Tim tahu kapan rollback harus dipilih dibanding lanjut troubleshooting live

## 9. Rekomendasi urutan rilis

1. Selesaikan checklist staging dan smoke test.
2. Kunci env production dan backup database.
3. Deploy backend production.
4. Deploy frontend production.
5. Verifikasi login web production.
6. Build dan uji AAB final per flavor.
7. Upload ke internal testing atau closed testing Play Store.
8. Setelah lolos review internal, baru promote ke production.

## 10. Gate final

Production dan submit Play Store hanya dilakukan jika seluruh kondisi berikut terpenuhi:

- [ ] Staging stabil
- [ ] Production env final siap
- [ ] Backup dan rollback siap
- [ ] Build Android release final lolos uji perangkat nyata
- [ ] Store listing dan privacy policy final siap
- [ ] Tidak ada secret bocor yang belum dirotasi
