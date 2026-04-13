# Deploy Staging di VPS

Dokumen ini mengasumsikan VPS sudah memiliki:

- Nginx
- PostgreSQL
- PM2
- Node.js dan npm

## Arsitektur staging yang disarankan

1. Backend Express berjalan via PM2
2. Frontend Vite dibuild menjadi static files
3. Nginx melayani frontend static files
4. Nginx mem-proxy request API ke backend PM2
5. PostgreSQL berjalan lokal di VPS atau host terpisah

## 1. Struktur direktori server

Contoh:

```text
/var/www/mstc-staging
```

## 2. Clone repository

```bash
cd /var/www
git clone <URL_REPO_GITHUB> mstc-staging
cd mstc-staging
```

## 3. Siapkan PostgreSQL

Contoh SQL:

```sql
CREATE DATABASE mstc_staging;
CREATE USER mstc_staging_user WITH ENCRYPTED PASSWORD 'ganti-password-db';
GRANT ALL PRIVILEGES ON DATABASE mstc_staging TO mstc_staging_user;
```

Jika memakai schema terpisah, backend akan membuat schema sesuai `DB_SCHEMA` saat start.

## 4. Install dependency

```bash
cd /var/www/mstc-staging/backend
npm install

cd /var/www/mstc-staging/Frontend
npm install
```

## 5. Siapkan environment backend

Buat file runtime lokal di server:

```text
/var/www/mstc-staging/backend/.env
```

Nilai minimal yang perlu diisi:

```dotenv
NODE_ENV=staging
PORT=4301
DATABASE_URL=postgresql://mstc_staging_user:ganti-password-db@127.0.0.1:5432/mstc_staging
DB_SSL=false
DB_SCHEMA=mstc
JWT_SECRET=ganti-dengan-secret-panjang-dan-acak
BOOTSTRAP_ADMIN_USERNAME=stc-admin
BOOTSTRAP_ADMIN_DISPLAY_NAME=STC Administrator
BOOTSTRAP_ADMIN_PASSWORD=
BOOTSTRAP_ADMIN_PASSWORD_HASH=<hash-password-admin>
BOOTSTRAP_STC_ADMIN_USERNAME=admin-stc
BOOTSTRAP_STC_ADMIN_DISPLAY_NAME=Admin Sistem STC
BOOTSTRAP_STC_ADMIN_PASSWORD=
BOOTSTRAP_STC_ADMIN_PASSWORD_HASH=<opsional-hash-admin-stc>
AUTH_TOKEN_TTL=8h
REFRESH_TOKEN_TTL=7d
```

Untuk menghasilkan hash password admin:

```bash
cd /var/www/mstc-staging/backend
npm run password:hash -- "PasswordAdminYangKuat"
```

## 6. Jalankan backend dengan PM2

Gunakan template di [ops/staging/ecosystem.config.cjs](ops/staging/ecosystem.config.cjs).

```bash
cd /var/www/mstc-staging
pm2 start ops/staging/ecosystem.config.cjs
pm2 save
```

## 7. Build frontend untuk staging

```bash
cd /var/www/mstc-staging/Frontend
VITE_API_BASE_URL=https://staging-api.example.com npm run build
```

Hasil build akan ada di:

```text
/var/www/mstc-staging/Frontend/dist
```

## 8. Pasang Nginx config

Gunakan template berikut:

- [ops/staging/nginx.api.staging.conf](ops/staging/nginx.api.staging.conf)
- [ops/staging/nginx.frontend.staging.conf](ops/staging/nginx.frontend.staging.conf)

Setelah menyalin ke `/etc/nginx/sites-available/`, aktifkan dan reload:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 9. Checklist verifikasi staging

1. `GET /health` backend merespons normal
2. Login `stc-admin` berhasil
3. Dashboard muncul tanpa error
4. Flow discharge pasien berhasil
5. Frontend memanggil API staging, bukan localhost
6. PM2 auto-restart aktif
7. HTTPS aktif untuk frontend dan API

## 10. Sebelum naik ke production

1. Jalankan QA menyeluruh di staging
2. Pastikan backup PostgreSQL berjalan
3. Pastikan rotasi log PM2/Nginx tersedia
4. Pastikan domain privacy policy publik sudah aktif