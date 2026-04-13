# Deploy Staging di VPS aaPanel + PostgreSQL 18

Dokumen ini diasumsikan untuk VPS yang memakai aaPanel dengan stack berikut:

- aaPanel + Nginx
- PostgreSQL 18
- PM2
- Node.js dan npm

Default domain staging yang dipakai di template ini:

- Frontend: `staging.stc-subang.tech`
- API: `staging-api.stc-subang.tech`

Jika domain Anda berbeda, cukup ganti dua hostname itu di file config dan saat build frontend.

## Arsitektur staging yang disarankan

1. Backend Express berjalan via PM2
2. Frontend Vite dibuild menjadi static files
3. Nginx melayani frontend static files
4. Nginx mem-proxy request API ke backend PM2
5. PostgreSQL berjalan lokal di VPS atau host terpisah

## 1. Struktur direktori server

Untuk aaPanel, lebih aman pakai root standar panel:

```text
/www/wwwroot/mstc-staging
```

Saya sarankan clone source tetap di satu folder ini, lalu aaPanel site frontend diarahkan ke:

```text
/www/wwwroot/mstc-staging/Frontend/dist
```

## 2. Clone repository

```bash
cd /www/wwwroot
git clone <URL_REPO_GITHUB> mstc-staging
cd mstc-staging
```

## 3. Install atau verifikasi PostgreSQL 18

Kalau PostgreSQL 18 belum ada di VPS Ubuntu/Debian, gunakan paket resmi PGDG:

```bash
sudo apt update
sudo apt install -y curl ca-certificates gnupg
curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc | sudo gpg --dearmor -o /usr/share/keyrings/postgresql.gpg
echo "deb [signed-by=/usr/share/keyrings/postgresql.gpg] http://apt.postgresql.org/pub/repos/apt $(. /etc/os-release && echo $VERSION_CODENAME)-pgdg main" | sudo tee /etc/apt/sources.list.d/pgdg.list
sudo apt update
sudo apt install -y postgresql-18 postgresql-client-18
```

Verifikasi:

```bash
psql --version
sudo systemctl status postgresql
```

## 4. Siapkan database PostgreSQL 18

Contoh SQL:

```sql
CREATE DATABASE mstc_staging;
CREATE USER mstc_staging_user WITH ENCRYPTED PASSWORD 'ganti-password-db';
GRANT ALL PRIVILEGES ON DATABASE mstc_staging TO mstc_staging_user;
```

Jika memakai schema terpisah, backend akan membuat schema sesuai `DB_SCHEMA` saat start.

## 5. Install dependency

```bash
cd /www/wwwroot/mstc-staging/backend
npm install

cd /www/wwwroot/mstc-staging/Frontend
npm install
```

## 6. Siapkan environment backend

Buat file runtime lokal di server:

```text
/www/wwwroot/mstc-staging/backend/.env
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

Template siap pakai ada di [ops/staging/backend.env.staging.example](ops/staging/backend.env.staging.example).

Untuk menghasilkan hash password admin:

```bash
cd /www/wwwroot/mstc-staging/backend
npm run password:hash -- "PasswordAdminYangKuat"
```

## 7. Jalankan backend dengan PM2

Gunakan template di [ops/staging/ecosystem.config.cjs](ops/staging/ecosystem.config.cjs).

```bash
cd /www/wwwroot/mstc-staging
pm2 start ops/staging/ecosystem.config.cjs
pm2 save
pm2 startup
```

## 8. Build frontend untuk staging

```bash
cd /www/wwwroot/mstc-staging/Frontend
VITE_API_BASE_URL=https://staging-api.stc-subang.tech npm run build
```

Hasil build akan ada di:

```text
/www/wwwroot/mstc-staging/Frontend/dist
```

## 9. Konfigurasi site di aaPanel

Buat dua site di aaPanel:

1. `staging.stc-subang.tech`
2. `staging-api.stc-subang.tech`

Setelah site dibuat:

1. Site frontend diarahkan ke root `/www/wwwroot/mstc-staging/Frontend/dist`
2. Site API tidak perlu static root khusus; nanti dipakai hanya untuk reverse proxy ke backend PM2
3. Aktifkan SSL Let's Encrypt untuk kedua domain lewat aaPanel

## 10. Pasang Nginx config

Gunakan template berikut:

- [ops/staging/nginx.api.staging.conf](ops/staging/nginx.api.staging.conf)
- [ops/staging/nginx.frontend.staging.conf](ops/staging/nginx.frontend.staging.conf)

Di aaPanel, buka masing-masing site lalu tempel isinya ke bagian `Config` atau `Reverse Proxy` sesuai kebutuhan.

Jika Anda edit file langsung, lokasi umumnya ada di bawah folder konfigurasi Nginx milik aaPanel. Setelah itu reload:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 11. Mapping config untuk aaPanel

Frontend site `staging.stc-subang.tech`:

1. Root: `/www/wwwroot/mstc-staging/Frontend/dist`
2. Gunakan config dari [ops/staging/nginx.frontend.staging.conf](ops/staging/nginx.frontend.staging.conf)

API site `staging-api.stc-subang.tech`:

1. Reverse proxy ke `http://127.0.0.1:4301`
2. Gunakan config dari [ops/staging/nginx.api.staging.conf](ops/staging/nginx.api.staging.conf)

## 12. Checklist verifikasi staging

1. `GET /health` backend merespons normal
2. Login `stc-admin` berhasil
3. Dashboard muncul tanpa error
4. Flow discharge pasien berhasil
5. Frontend memanggil `https://staging-api.stc-subang.tech`, bukan localhost
6. PM2 auto-restart aktif
7. HTTPS aktif untuk frontend dan API
8. Login `admin-stc` berhasil jika Anda memang mengisi `BOOTSTRAP_STC_ADMIN_PASSWORD_HASH`

## 13. Sebelum naik ke production

1. Jalankan QA menyeluruh di staging
2. Pastikan backup PostgreSQL berjalan
3. Pastikan rotasi log PM2/Nginx tersedia
4. Pastikan domain privacy policy publik sudah aktif