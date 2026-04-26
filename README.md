# MSTC

Sistem STC dengan frontend React/Vite dan backend Express yang sekarang memakai PostgreSQL.

## Dokumentasi Operasional

Dokumen penggunaan dan operasional STC tersedia di:

1. [docs/STC_BUKU_MANUAL.md](docs/STC_BUKU_MANUAL.md)
2. [docs/STC_SOP_OPERASIONAL.md](docs/STC_SOP_OPERASIONAL.md)
3. [docs/MANUAL_STC_RS.md](docs/MANUAL_STC_RS.md)
4. [docs/MANUAL_STC_PUSKESMAS.md](docs/MANUAL_STC_PUSKESMAS.md)
5. [docs/MANUAL_STC_KADER.md](docs/MANUAL_STC_KADER.md)
6. [docs/MANUAL_STC_PASIEN.md](docs/MANUAL_STC_PASIEN.md)
7. [docs/MANUAL_STC_ADMIN.md](docs/MANUAL_STC_ADMIN.md)
8. [docs/MANUAL_STC_WORKFLOW.md](docs/MANUAL_STC_WORKFLOW.md)
9. [docs/STC_SOP_OPERASIONAL_FORMAL.md](docs/STC_SOP_OPERASIONAL_FORMAL.md)
10. [docs/STC_SOP_OPERASIONAL_FORMAL_PRINT.html](docs/STC_SOP_OPERASIONAL_FORMAL_PRINT.html)
11. [docs/MANUAL_STC_RS_PRINT.html](docs/MANUAL_STC_RS_PRINT.html)
12. [docs/MANUAL_STC_PUSKESMAS_PRINT.html](docs/MANUAL_STC_PUSKESMAS_PRINT.html)
13. [docs/MANUAL_STC_KADER_PRINT.html](docs/MANUAL_STC_KADER_PRINT.html)
14. [docs/MANUAL_STC_PASIEN_PRINT.html](docs/MANUAL_STC_PASIEN_PRINT.html)
15. [docs/MANUAL_STC_ADMIN_PRINT.html](docs/MANUAL_STC_ADMIN_PRINT.html)
16. [docs/MANUAL_STC_WORKFLOW_PRINT.html](docs/MANUAL_STC_WORKFLOW_PRINT.html)
17. [docs/DOKUMEN_RESMI_STC.md](docs/DOKUMEN_RESMI_STC.md)
18. [docs/DOKUMEN_RESMI_STC.html](docs/DOKUMEN_RESMI_STC.html)
19. [docs/STC_MODEL_BLUEPRINT.md](docs/STC_MODEL_BLUEPRINT.md)
20. [docs/STC_MODEL_BLUEPRINT_PRINT.html](docs/STC_MODEL_BLUEPRINT_PRINT.html)
21. [docs/TEMPLATE_DOKUMEN_RESMI_STC.md](docs/TEMPLATE_DOKUMEN_RESMI_STC.md)
22. [docs/stc-print.css](docs/stc-print.css)

## Menjalankan PostgreSQL lokal

Dari folder `backend`, jalankan:

```powershell
npm run db:up
```

Ini akan menyalakan container PostgreSQL lokal melalui [docker-compose.yml](docker-compose.yml).

Kredensial default lokal:

```dotenv
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/stc
DB_SCHEMA=mstc
```

MSTC memakai schema PostgreSQL terpisah agar tidak bentrok dengan tabel lain yang mungkin sudah ada di database yang sama.

Untuk melihat log database:

```powershell
npm run db:logs
```

Untuk mematikan container:

```powershell
npm run db:down
```

## Menjalankan backend

1. Masuk ke folder `backend`.
2. Gunakan hanya dua file env backend:
	Salin `.env.example` menjadi `.env` bila perlu.
3. Pastikan PostgreSQL sudah aktif.
4. Jalankan:

```powershell
npm install
npm run start
```

Saat startup, backend akan:

1. Menguji koneksi ke PostgreSQL.
2. Menjalankan migrasi.
3. Melakukan seed data demo bila database masih kosong.

Jika startup gagal dengan pesan port sudah dipakai, artinya masih ada proses lain yang listen di port backend saat ini. Solusinya hentikan proses tersebut atau ubah `PORT` di [backend/.env](backend/.env), lalu jalankan ulang backend.

Catatan secret:

1. [backend/.env.example](backend/.env.example) sekarang memakai placeholder untuk `JWT_SECRET` dan bootstrap admin env.
2. Runtime `staging` dan `production` akan menolak secret/password demo bawaan.
3. Bootstrap admin sekarang mendukung `BOOTSTRAP_ADMIN_PASSWORD_HASH` agar akun admin awal bisa dibuat tanpa menyimpan password plaintext di `.env`.
4. Untuk menghasilkan hash, jalankan `npm run password:hash -- <password>` dari folder `backend`.
5. Untuk development lokal, isi `BOOTSTRAP_ADMIN_PASSWORD` dengan password Anda sendiri, bukan password demo yang dibagikan ke semua environment.
6. Backend sekarang hanya memakai variabel `BOOTSTRAP_ADMIN_*` untuk bootstrap admin. Fallback lama `AUTH_USERNAME` dan `AUTH_PASSWORD` tidak dipakai lagi.
7. Seed aplikasi sekarang tidak lagi membuat pasien demo, alert demo, atau akun demo klinis. Source seed hanya memprovisikan akun bootstrap dan workflow steps.
8. Jika ingin akun `admin-stc` ikut diprovisikan otomatis, isi `BOOTSTRAP_STC_ADMIN_PASSWORD` untuk local development atau `BOOTSTRAP_STC_ADMIN_PASSWORD_HASH` untuk staging/production.
9. Saat startup local development, backend akan menampilkan peringatan eksplisit bila `JWT_SECRET` atau `BOOTSTRAP_ADMIN_PASSWORD` masih memakai placeholder `CHANGE-ME`.
10. Untuk deploy, cukup kelola nilai environment di platform/server. Tidak perlu file env production terpisah di repo.
11. File runtime lokal [backend/.env](backend/.env) diabaikan oleh [/.gitignore](.gitignore).

## Menjalankan frontend

Masuk ke folder `Frontend`, lalu jalankan:

```powershell
npm install
npm run dev -- --host --port 5173
```

Pengaturan environment frontend:

1. [Frontend/.env.example](Frontend/.env.example) adalah template variabel publik.
2. [Frontend/.env.local](Frontend/.env.local) adalah file runtime lokal yang aktif di mesin ini.
3. Untuk staging/production, set `VITE_API_BASE_URL` langsung dari pipeline atau platform deploy.
4. File runtime lokal [Frontend/.env.local](Frontend/.env.local) diabaikan oleh [/.gitignore](.gitignore).

## Menyiapkan APK Android dari VS Code

Frontend sekarang sudah disiapkan untuk dibungkus dengan Capacitor agar Modul 3 dan 4 bisa dibuild menjadi APK Android dari terminal VS Code.

Prasyarat minimal:

1. Node.js dan npm sudah terpasang.
2. JDK 17 tersedia di PATH dan `JAVA_HOME` sudah diisi.
3. Android SDK / command-line tools tersedia, dengan `ANDROID_HOME` atau `ANDROID_SDK_ROOT` mengarah ke SDK.
4. Backend STC bisa diakses dari HP atau emulator. Untuk build APK, jangan gunakan `localhost` pada `VITE_API_BASE_URL`.

### Checklist Windows: JDK 17 + Android SDK

Gunakan checklist ini sampai perintah `npm run android:apk:debug` bisa jalan langsung dari VS Code terminal.

1. Install JDK 17.
	Pilihan cepat di Windows:

```powershell
winget install Microsoft.OpenJDK.17
```

2. Set environment variable `JAVA_HOME` ke folder JDK 17.
	Contoh lokasi umum:

```text
C:\Program Files\Microsoft\jdk-17...
```

3. Tambahkan `%JAVA_HOME%\bin` ke PATH.

4. Verifikasi dari terminal baru:

```powershell
java -version
echo $env:JAVA_HOME
```

5. Install Android Studio atau Android command-line tools.
	Walau build bisa dijalankan dari VS Code, Android SDK tetap perlu ada di mesin.

6. Pastikan komponen SDK minimal ini terpasang:
	`platform-tools`
	`build-tools;36.0.0`
	`platforms;android-36`
	`cmdline-tools;latest`

7. Set salah satu environment variable ini:

```powershell
ANDROID_SDK_ROOT=C:\Users\<user>\AppData\Local\Android\Sdk
```

atau

```powershell
ANDROID_HOME=C:\Users\<user>\AppData\Local\Android\Sdk
```

8. Tambahkan folder ini ke PATH:

```text
%ANDROID_SDK_ROOT%\platform-tools
%ANDROID_SDK_ROOT%\cmdline-tools\latest\bin
```

9. Verifikasi dari terminal baru:

```powershell
adb --version
sdkmanager --list
```

10. Pastikan frontend memakai backend yang bisa dijangkau device Android.
	 Untuk local network, ubah `VITE_API_BASE_URL` di `Frontend/.env.local` ke IP LAN backend, contoh:

```dotenv
VITE_API_BASE_URL=http://192.168.1.10:4301
```

11. Jalankan build debug dari VS Code terminal:

```powershell
cd Frontend
npm run android:apk:debug
```

Langkah kerja dari folder [Frontend/package.json](Frontend/package.json):

```powershell
npm install
npm run cap:add:android
```

Setelah project Android dibuat sekali, alur harian yang dipakai dari VS Code adalah:

```powershell
npm run android:sync
npm run android:apk:debug
```

Hasil APK debug akan berada di:

```text
Frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

Karena sekarang Android dikonfigurasi memakai dua flavor, build yang lebih praktis biasanya langsung memilih target aplikasinya:

```powershell
cd Frontend
npm run android:apk:pasien:debug
npm run android:apk:kader:debug
```

Output umumnya akan berada di:

```text
Frontend/android/app/build/outputs/apk/pasien/debug/
Frontend/android/app/build/outputs/apk/kader/debug/
```

Jika ingin membuka project Android untuk inspeksi manual:

```powershell
npm run android:open
```

### Menyiapkan release build dan signing

Project Android sekarang sudah mendukung signing release lokal lewat file [Frontend/android/keystore.properties.example](Frontend/android/keystore.properties.example).

Langkah setup release:

1. Buat keystore release sekali saja.
	Contoh:

```powershell
cd Frontend\android
keytool -genkeypair -v -keystore stc-release-key.jks -alias stc-release -keyalg RSA -keysize 2048 -validity 10000
```

2. Salin `Frontend/android/keystore.properties.example` menjadi `Frontend/android/keystore.properties`.

3. Isi nilainya, contoh:

```properties
storeFile=stc-release-key.jks
storePassword=ISI_PASSWORD_KEYSTORE
keyAlias=stc-release
keyPassword=ISI_PASSWORD_ALIAS
```

4. Build APK release:

```powershell
cd Frontend
npm run android:apk:release
```

Atau build release spesifik aplikasi:

```powershell
cd Frontend
npm run android:apk:pasien:release
npm run android:apk:kader:release
```

5. Jika butuh Android App Bundle untuk distribusi:

```powershell
cd Frontend
npm run android:aab:release
```

Varian spesifik juga tersedia:

```powershell
cd Frontend
npm run android:aab:pasien:release
npm run android:aab:kader:release
```

Output release umum:

```text
Frontend/android/app/build/outputs/apk/release/
Frontend/android/app/build/outputs/bundle/release/
```

Catatan keamanan:

1. `keystore.properties`, file `.jks`, dan `.keystore` sudah di-ignore dari git.
2. Jangan commit keystore release ke repository.
3. Simpan backup keystore di lokasi aman. Kalau hilang, update aplikasi Android berikutnya akan bermasalah.

Catatan penting untuk Modul 3 dan 4 di HP:

1. Aplikasi APK tetap memakai frontend React yang sama. Role pengguna menentukan apakah ia masuk ke Modul 3 (Kader) atau Modul 4 (Pasien).
2. Agar aplikasi di HP bisa terhubung, isi `VITE_API_BASE_URL` dengan alamat backend yang dapat dijangkau perangkat Android, misalnya IP LAN atau domain server.
3. Jika backend masih HTTP biasa saat development lokal, konfigurasi Capacitor di project ini sudah mengizinkan cleartext traffic Android untuk pengujian lokal. Untuk production, tetap lebih aman memakai HTTPS.
4. Android sekarang punya dua flavor distribusi: `pasien` dengan nama aplikasi `MySTC`, dan `kader` dengan nama aplikasi `STC Kader`.
5. Versioning Android dipusatkan di `Frontend/android/gradle.properties` lewat `MSTC_VERSION_CODE` dan `MSTC_VERSION_NAME`.

## Ringkasan Env

Struktur env yang dipakai sekarang sengaja dibatasi menjadi empat file saja:

1. [backend/.env.example](backend/.env.example) untuk template backend.
2. [backend/.env](backend/.env) untuk runtime backend lokal.
3. [Frontend/.env.example](Frontend/.env.example) untuk template frontend.
4. [Frontend/.env.local](Frontend/.env.local) untuk runtime frontend lokal.

Dengan pola ini, struktur tetap rapi, secret backend tidak bercampur dengan frontend, dan file lokal tidak ikut tercampur saat commit.
