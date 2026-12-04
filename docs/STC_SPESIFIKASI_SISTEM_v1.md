# Spesifikasi Sistem STC

| | |
|---|---|
| **Dokumen** | Spesifikasi Sistem dan Infrastruktur Subang Transisi Care |
| **Versi** | 1.0 |
| **Tanggal** | 27 Agustus 2026 |
| **Sifat** | As-built — seluruh angka diambil langsung dari sistem yang berjalan |
| **Objek** | STC v1.0.1: aplikasi web, MySTC, STC Kader, API, dan server produksi |
| **Penyusun** | Minanton, S.Kep., Ns., M.Kep. |

> Data server pada Bab 5 dikumpulkan langsung dari mesin produksi pada 27 Agustus 2026.
> Nilai rahasia seperti kata sandi basis data dan kunci token tidak dicantumkan.
> Bab 11 memuat temuan operasional yang perlu ditindaklanjuti, dua di antaranya mendesak.

---

## 1. Pendahuluan

Dokumen ini menetapkan spesifikasi teknis sistem STC: arsitektur, perangkat lunak
penyusun, infrastruktur server, basis data, antarmuka, keamanan, serta prosedur
pengoperasian. Dipakai sebagai acuan pemeliharaan, serah terima kepada pengelola,
dan dasar perencanaan kapasitas.

Dokumen pelengkap: [URS](STC_URS_v1.md) untuk kebutuhan pengguna,
[blueprint operasional](STC_BLUEPRINT_MODEL_OPERASIONAL.md) untuk alur layanan, dan
[laporan pengujian black box](STC_PENGUJIAN_BLACKBOX_v1.md) untuk bukti fungsional.

## 2. Arsitektur Sistem

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 300, "nodeSpacing": 45, "rankSpacing": 55}} }%%
flowchart TB
    subgraph KLIEN["PENGGUNA"]
        direction LR
        W["Peramban web: RS, Puskesmas, Admin"]
        A1["MySTC - aplikasi pasien dan keluarga"]
        A2["STC Kader - aplikasi kader"]
    end

    subgraph TEPI["LAPIS TEPI - nginx aaPanel 1.24, TLS Let's Encrypt"]
        direction LR
        N1["stc-subang.tech - berkas statis hasil build"]
        N2["api.stc-subang.tech - proxy ke 127.0.0.1:4302"]
    end

    subgraph APL["LAPIS APLIKASI - PM2 v6.0.14"]
        direction LR
        B1["mstc-backend-production - Node.js 24, Express 4, port 4302"]
        B2["mstc-backend-staging - port 4301"]
    end

    subgraph DATA["LAPIS DATA"]
        D1["PostgreSQL 16.13 - basis data mstc_production, skema mstc, 15 tabel"]
    end

    W --> N1
    W --> N2
    A1 --> N2
    A2 --> N2
    N1 --> W
    N2 --> B1
    B1 --> D1
    B2 --> D1

    classDef klien fill:#eff6ff,stroke:#2563eb,color:#1e3a8a
    classDef tepi fill:#f0fdfa,stroke:#0d9488,color:#134e4a
    classDef apl fill:#fff7ed,stroke:#ea580c,color:#7c2d12
    classDef data fill:#f5f3ff,stroke:#7c3aed,color:#4c1d95
    classDef lane fill:#ffffff,stroke:#94a3b8,color:#334155
    class W,A1,A2 klien
    class N1,N2 tepi
    class B1,B2 apl
    class D1 data
    class KLIEN,TEPI,APL,DATA lane
```

Seluruh lalu lintas pengguna masuk melalui nginx pada porta 80 dan 443. Backend tidak
pernah diakses langsung dari internet: porta 4301 dan 4302 hanya mendengar di dalam
server dan ditutup oleh firewall.

## 3. Spesifikasi Perangkat Lunak

### 3.1 Aplikasi Web dan Android

| Komponen | Versi | Keterangan |
|---|---|---|
| React | 19.0 | Kerangka antarmuka |
| Vite | 6.0 | Perkakas build |
| Tailwind CSS | 3.4 | Sistem gaya, token warna di `tailwind.config.js` |
| lucide-react | 0.468 | Pustaka ikon |
| Capacitor | 8.3 | Pembungkus aplikasi Android |
| @capacitor/local-notifications | 8.3 | Pengingat obat dan kontrol |
| Vitest | 3.1 | Kerangka pengujian |

### 3.2 Backend

| Komponen | Versi | Keterangan |
|---|---|---|
| Node.js | 24.14.1 | Runtime di server produksi |
| Express | 4.21 | Kerangka HTTP |
| pg | 8.14 | Klien PostgreSQL |
| jsonwebtoken | 9.0 | Token akses dan penyegaran |
| zod | 3.24 | Validasi skema masukan |
| Vitest + supertest + pg-mem | 3.1 / 7.1 / 3.0 | Pengujian API tanpa basis data nyata |

### 3.3 Aplikasi Android

| Aspek | Nilai |
|---|---|
| Application ID pasien | `id.subangtransisicare.mystc` (nama tampilan MySTC) |
| Application ID kader | `id.subangtransisicare.stckader` (nama tampilan STC Kader) |
| Versi | 1.0.1, version code 2 |
| Minimum Android | 7.0 (API 24) |
| Target Android | API 36 |
| Izin | Internet, notifikasi, alarm presisi, muat ulang setelah boot |

## 4. Spesifikasi Server Produksi

### 4.1 Perangkat Keras dan Sistem Operasi

| Aspek | Nilai |
|---|---|
| Alamat | 76.13.193.100 |
| Sistem operasi | Ubuntu 24.04.4 LTS, kernel 6.8.0-107 |
| Prosesor | AMD EPYC 9355P, 2 vCPU, arsitektur x86_64 |
| Memori | 7,8 GiB total, terpakai 1,5 GiB, tersedia 6,3 GiB |
| Swap | Tidak ada |
| Penyimpanan | 96 GB, terpakai 11 GB (12%) |
| Waktu nyala | 19 minggu tanpa boot ulang |
| Panel pengelolaan | aaPanel |

### 4.2 Layanan yang Berjalan

| Layanan | Versi | Porta | Keterangan |
|---|---|---|---|
| nginx (aaPanel) | 1.24.0 | 80, 443 | Satu-satunya layanan yang terbuka ke internet |
| Node.js backend produksi | 24.14.1 | 4302 | PM2 `mstc-backend-production`, memori ±163 MB |
| Node.js backend staging | 24.14.1 | 4301 | PM2 `mstc-backend-staging`, memori ±85 MB |
| PostgreSQL | 16.13 | 5432 | Hanya mendengar di 127.0.0.1 dan ::1 |
| PM2 | 6.0.14 | — | Pengawas proses, tiga aplikasi terdaftar |

Server ini juga menjalankan aplikasi lain di luar STC, yaitu CBTShield dan THE ENC.
Sumber daya dipakai bersama.

### 4.3 Pemetaan Domain

| Domain | Tujuan |
|---|---|
| `stc-subang.tech` dan `www` | Berkas statis di `/www/wwwroot/mstc-production/Frontend/dist/` |
| `api.stc-subang.tech` | Proksi ke `127.0.0.1:4302` |
| `staging.stc-subang.tech` | Frontend staging |
| `staging-api.stc-subang.tech` | Proksi ke `127.0.0.1:4301` |

### 4.4 Sertifikat dan Firewall

| Aspek | Nilai |
|---|---|
| Penerbit sertifikat | Let's Encrypt |
| Masa berlaku | 15 Agustus 2026 sampai 13 November 2026 |
| Perpanjangan | certbot metode webroot (`/var/www/html`) |
| Firewall | ufw aktif, kebijakan bawaan DROP |
| Porta terbuka publik | 20, 21, 22, 80, 443 |
| Porta aplikasi 4301/4302 | Diverifikasi **tidak** dapat dijangkau dari internet |

## 5. Basis Data

| Aspek | Nilai |
|---|---|
| Sistem | PostgreSQL 16.13 |
| Basis data produksi | `mstc_production`, ukuran 9,2 MB |
| Basis data staging | `mstc_staging`, ukuran 8,7 MB |
| Skema | `mstc` (bukan `public`) |
| Jumlah tabel | 15 |
| Berkas migrasi | 28, dijalankan berurutan lewat `npm run migrate` |
| Enkripsi koneksi | `DB_SSL=false`, dapat diterima karena koneksi hanya melalui localhost |

Tabel: `alerts`, `audit_logs`, `medications`, `patient_notification_state`,
`patient_therapy_changes`, `patients`, `refresh_tokens`, `schema_migrations`,
`self_check_entries`, `sync_logs`, `users`, `vital_history`, `warning_signs`,
`workflow_notification_state`, `workflow_steps`.

### 5.1 Volume Data Saat Ini

| Entitas | Jumlah |
|---|---|
| Pengguna | 12 (RS 4, Puskesmas 2, kader 2, pasien 3, superadmin 1) |
| Pasien | 3 |
| Alert | 1 |
| Catatan audit | 308 |

Volume ini menunjukkan sistem masih pada tahap uji coba terbatas, belum beban layanan nyata.

## 6. Antarmuka API

| Kelompok | Contoh endpoint | Kewenangan |
|---|---|---|
| Autentikasi | `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me` | Publik dan pengguna terautentikasi |
| Pasien dan discharge | `POST /api/patients/discharge`, `GET /api/patients` | RS, Puskesmas sesuai peran |
| Evaluasi klinis | `POST /api/patients/:id/evaluate` | Kader, pasien, Puskesmas |
| Kontrol dipercepat | `POST` dan `PATCH /api/patients/:id/expedited-control` | Pasien dan kader mengajukan, Puskesmas merespons |
| Alert | `GET /api/alerts`, `PATCH /api/alerts/:id/resolve` | Puskesmas menutup |
| Alur kerja | `GET /api/workflow`, `GET /api/sync-logs` | Admin, RS, Puskesmas |
| Pengguna dan audit | `POST /api/users`, `GET /api/audit-logs` | Admin dan superadmin |
| Kesehatan sistem | `GET /health` | Publik |

## 7. Keamanan

| Lapis | Kendali |
|---|---|
| Transport | HTTPS wajib, sertifikat Let's Encrypt |
| Jaringan | ufw kebijakan DROP; basis data dan backend tidak terekspos |
| Autentikasi | Token akses berumur pendek dan token penyegaran tersimpan di basis data |
| Otorisasi | Pembatasan peran di tingkat server pada setiap rute |
| Kata sandi | Wajib diganti pada login pertama setelah dibuat atau direset |
| Jejak audit | Seluruh tindakan penting tercatat pada `audit_logs` |
| Validasi | Skema zod pada setiap masukan |

Bukti pengujian kendali di atas: BB-A1 s.d. BB-A7, BB-B1 s.d. BB-B6, dan BB-E1 s.d. BB-E5
pada [laporan pengujian black box](STC_PENGUJIAN_BLACKBOX_v1.md).

## 8. Prosedur Pengoperasian

### 8.1 Penerapan Versi Baru

1. `git pull --ff-only` pada `/www/wwwroot/mstc-production`.
2. `npm ci` di direktori `Frontend` (tanpa `--omit=dev`, karena Vite ada di devDependencies).
3. Build ke direktori sementara: `VITE_API_BASE_URL=https://api.stc-subang.tech ./node_modules/.bin/vite build --outDir dist-new --emptyOutDir`.
4. Salin `dist/.well-known` ke `dist-new`, tukar direktori, lalu `chown -R www:www dist`.
5. Bila backend berubah: `npm ci` di `backend`, jalankan migrasi, lalu muat ulang proses PM2.

Membangun langsung ke `dist` dilarang karena `--emptyOutDir` mengosongkan direktori di
awal sehingga situs sempat kosong.

### 8.2 Pengembalian Versi

Direktori `dist-old` menyimpan versi sebelumnya. Pengembalian dilakukan dengan menukar
kembali kedua direktori.

### 8.3 Catatan Lingkungan

`npx` tidak tersedia pada shell SSH non-interaktif walaupun `node` dan `npm` ada.
Panggil binari langsung dari `node_modules/.bin/`.

## 9. Lingkungan Pengembangan

| Aspek | Nilai |
|---|---|
| Sistem pengembang | macOS, Apple Silicon |
| JDK | OpenJDK 21 (Homebrew, keg-only) |
| Android SDK | Command line tools di `/opt/homebrew/share/android-commandlinetools`, platform API 34/35/36 |
| Build APK | `./gradlew assemblePasienDebug assembleKaderDebug` dengan `-Dorg.gradle.java.home` |
| Repositori | `github.com/antonsevennain-coder/stc` (privat), deploy key terpasang di server |

## 10. Kapasitas dan Batasan

1. Server berbagi sumber daya dengan dua aplikasi lain; 2 vCPU tanpa swap.
2. Belum ada pengukuran waktu tanggap maupun uji beban.
3. Arsitektur satu server tanpa redundansi: gangguan pada mesin ini menghentikan seluruh layanan.
4. Tidak ada pemantauan otomatis; gangguan diketahui saat dilaporkan pengguna.

## 11. Temuan Operasional dan Rekomendasi

| Kode | Temuan | Tingkat | Rekomendasi |
|---|---|---|---|
| OPS-01 | **Tidak ada cadangan basis data sama sekali.** Direktori `/www/backup/database/pgsql` kosong dan tidak ada tugas terjadwal `pg_dump` | **Mendesak** | Jadwalkan `pg_dump` harian, simpan salinan di luar server, dan uji pemulihannya |
| OPS-02 | **Tidak ada swap** pada server dengan 2 vCPU dan 7,8 GiB memori yang dipakai bersama tiga aplikasi | **Mendesak** | Tambahkan swap 2–4 GiB sebagai penyangga saat lonjakan memori |
| OPS-03 | PM2 mencatat 45.255 kali start ulang pada backend produksi; log galat berisi pesan porta 4302 sudah dipakai. Kejadian terakhir 18 Juni 2026 dan proses kini stabil 70 hari | Sedang | Telusuri penyebab entri ganda di PM2, bersihkan daftar aplikasi, dan pastikan hanya satu entri produksi |
| OPS-04 | Berkas log PM2 mencapai 6,4 MB tanpa rotasi | Sedang | Pasang `pm2-logrotate` |
| OPS-05 | Tidak ada pemantauan ketersediaan dan notifikasi gangguan | Sedang | Aktifkan pemeriksaan berkala terhadap `/health` dengan peringatan otomatis |
| OPS-06 | Sertifikat berlaku sampai 13 November 2026 | Rendah | Pastikan perpanjangan otomatis certbot berjalan dan verifikasi satu bulan sebelumnya |
| OPS-07 | Nginx apt masih terpasang meski dinonaktifkan | Rendah | Jangan pernah dijalankan; pertimbangkan menghapus paketnya agar tidak tertukar |
