# Git Init dan Push Pertama yang Aman

Gunakan urutan ini agar file sensitif tidak ikut masuk ke repository pertama.

## 1. Verifikasi file sensitif masih ter-ignore

Jalankan dari root project:

```powershell
cd F:\mstc
git init
git status --ignored
```

Pastikan file/folder berikut muncul sebagai `ignored`, bukan `untracked`:

- `backend/.env`
- `Frontend/.env.local`
- `Frontend/android/google-services.json` bila nanti ada
- `Frontend/android/keystore.properties`
- `Frontend/android/*.jks`
- `Frontend/android/*.keystore`
- `Frontend/android/app/build/`
- `Frontend/android/app/src/main/assets/public/`
- `node_modules/`

## 2. Buat branch utama

```powershell
git checkout -b main
```

## 3. Tambahkan file secara eksplisit

Untuk push pertama, lebih aman memakai add eksplisit daripada `git add .`.

```powershell
git add README.md docker-compose.yml .gitignore .github docs ops backend Frontend
```

## 4. Review hasil staging

```powershell
git status
git diff --cached --stat
```

Kalau ada file sensitif yang ikut staged, keluarkan sebelum commit:

```powershell
git restore --staged <path>
```

## 5. Commit pertama

```powershell
git commit -m "Initial public-safe project import"
```

## 6. Buat repository GitHub

Saran urutan:

1. Buat repo `private` dulu.
2. Push dan review isi repo dari GitHub web.
3. Kalau sudah yakin bersih, baru ubah visibility ke `public`.

## 7. Tambahkan remote dan push

```powershell
git remote add origin <URL_REPO_GITHUB>
git push -u origin main
```

## 8. Aktifkan pengaman dasar GitHub

Minimal aktifkan:

1. Branch protection untuk `main`
2. Require PR sebelum merge
3. Require status checks dari CI
4. Secret scanning dan Dependabot alerts

## 9. Setelah push pertama

Jalankan pemeriksaan cepat:

```powershell
git ls-files
```

Pastikan file sensitif lokal memang tidak ada di daftar tracked files.