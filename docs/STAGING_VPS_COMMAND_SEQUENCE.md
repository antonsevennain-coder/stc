# Urutan Command VPS Staging

Dokumen ini adalah versi eksekusi terminal langkah demi langkah untuk VPS aaPanel dengan PostgreSQL 18.

Asumsi:

- OS: Ubuntu/Debian
- Project path: `/www/wwwroot/mstc-staging`
- Frontend domain: `staging.stc-subang.tech`
- API domain: `staging-api.stc-subang.tech`

## 1. Masuk ke VPS

```bash
ssh root@IP_VPS_ANDA
```

## 2. Install dependensi sistem dasar

```bash
apt update
apt install -y git curl ca-certificates gnupg
```

## 3. Install PostgreSQL 18

```bash
curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc | gpg --dearmor -o /usr/share/keyrings/postgresql.gpg
echo "deb [signed-by=/usr/share/keyrings/postgresql.gpg] http://apt.postgresql.org/pub/repos/apt $(. /etc/os-release && echo $VERSION_CODENAME)-pgdg main" > /etc/apt/sources.list.d/pgdg.list
apt update
apt install -y postgresql-18 postgresql-client-18
systemctl enable postgresql
systemctl start postgresql
psql --version
```

## 4. Buat database dan user staging

```bash
sudo -u postgres psql
```

Lalu jalankan SQL ini di prompt `psql`:

```sql
CREATE DATABASE mstc_staging;
CREATE USER mstc_staging_user WITH ENCRYPTED PASSWORD 'GANTI_PASSWORD_DB';
GRANT ALL PRIVILEGES ON DATABASE mstc_staging TO mstc_staging_user;
\q
```

## 5. Clone repository

```bash
cd /www/wwwroot
git clone https://github.com/antonsevennain-coder/stc.git mstc-staging
cd /www/wwwroot/mstc-staging
```

## 6. Install dependency backend dan frontend

```bash
cd /www/wwwroot/mstc-staging/backend
npm install

cd /www/wwwroot/mstc-staging/Frontend
npm install
```

## 7. Siapkan environment backend

Salin template env:

```bash
cd /www/wwwroot/mstc-staging
cp ops/staging/backend.env.staging.example backend/.env
```

Edit file env:

```bash
nano /www/wwwroot/mstc-staging/backend/.env
```

Nilai yang wajib diganti minimal:

1. `DATABASE_URL`
2. `JWT_SECRET`
3. `BOOTSTRAP_ADMIN_PASSWORD_HASH`
4. `BOOTSTRAP_STC_ADMIN_PASSWORD_HASH` jika ingin `admin-stc` aktif di staging

## 8. Generate hash password admin

Untuk `stc-admin`:

```bash
cd /www/wwwroot/mstc-staging/backend
npm run password:hash -- "PASSWORD_STC_ADMIN_YANG_KUAT"
```

Untuk `admin-stc` bila dipakai:

```bash
cd /www/wwwroot/mstc-staging/backend
npm run password:hash -- "PASSWORD_ADMIN_STC_YANG_KUAT"
```

Salin hasil hash ke file `backend/.env`.

## 9. Start backend dengan PM2

```bash
cd /www/wwwroot/mstc-staging
pm2 start ops/staging/ecosystem.config.cjs
pm2 save
pm2 startup
pm2 status
pm2 logs mstc-backend-staging --lines 100
```

## 10. Verifikasi backend lokal di VPS

```bash
curl http://127.0.0.1:4301/health
```

Jika endpoint health Anda berada di path lain, sesuaikan dengan route backend yang aktif.

## 11. Build frontend staging

```bash
cd /www/wwwroot/mstc-staging/Frontend
VITE_API_BASE_URL=https://staging-api.stc-subang.tech npm run build
```

## 12. Siapkan site di aaPanel

Di aaPanel, lakukan ini:

1. Buat site `staging.stc-subang.tech`
2. Buat site `staging-api.stc-subang.tech`
3. Aktifkan SSL Let's Encrypt untuk keduanya

## 13. Tempel config Nginx frontend

Lihat template:

```bash
cat /www/wwwroot/mstc-staging/ops/staging/nginx.frontend.staging.conf
```

Tempel isinya ke config site `staging.stc-subang.tech` di aaPanel.

## 14. Tempel config Nginx API

Lihat template:

```bash
cat /www/wwwroot/mstc-staging/ops/staging/nginx.api.staging.conf
```

Tempel isinya ke config site `staging-api.stc-subang.tech` di aaPanel.

## 15. Reload Nginx

```bash
nginx -t
systemctl reload nginx
```

## 16. Verifikasi domain staging

```bash
curl -I https://staging.stc-subang.tech
curl -I https://staging-api.stc-subang.tech/health
```

## 17. Update source saat ada perubahan baru

```bash
cd /www/wwwroot/mstc-staging
git pull origin main

cd /www/wwwroot/mstc-staging/backend
npm install

cd /www/wwwroot/mstc-staging/Frontend
npm install
VITE_API_BASE_URL=https://staging-api.stc-subang.tech npm run build

cd /www/wwwroot/mstc-staging
pm2 restart mstc-backend-staging
```

## 18. Checklist cepat setelah deploy

```bash
pm2 status
pm2 logs mstc-backend-staging --lines 50
curl http://127.0.0.1:4301/health
curl -I https://staging.stc-subang.tech
curl -I https://staging-api.stc-subang.tech/health
```