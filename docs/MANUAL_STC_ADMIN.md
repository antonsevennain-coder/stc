# MANUAL PENGGUNA STC

## MODUL ADMIN

---

**PEMERINTAH KABUPATEN SUBANG**  
**SUBANG TRANSISI CARE (STC)**

**Judul Dokumen**: Manual Pengguna STC Modul Admin  
**Kode Dokumen**: STC-MAN-ADM-001  
**Nomor Revisi**: 00  
**Tanggal Berlaku**: 25 April 2026  
**Status Dokumen**: Terkendali  
**Klasifikasi**: Internal Operasional

---

## Halaman Pengesahan

| Peran | Nama / Jabatan | Tanggal | Tanda Tangan |
| --- | --- | --- | --- |
| Disusun oleh | Tim Implementasi STC | 25-04-2026 | ................ |
| Diperiksa oleh | Koordinator Administrasi Sistem | 25-04-2026 | ................ |
| Disetujui oleh | Penanggung Jawab Program STC | 25-04-2026 | ................ |

## Identitas Dokumen

| Elemen | Keterangan |
| --- | --- |
| Nama dokumen | Manual Pengguna STC Modul Admin |
| Kode dokumen | STC-MAN-ADM-001 |
| Versi | 1.0 |
| Revisi | 00 |
| Pemilik dokumen | Tim STC / Penanggung Jawab Modul Admin |
| Penanggung jawab isi | Admin STC / Superadmin |
| Media distribusi | Softcopy PDF, repository internal |

## Riwayat Revisi

| Revisi | Tanggal | Uraian Perubahan | Penyusun |
| --- | --- | --- | --- |
| 00 | 25-04-2026 | Penerbitan awal manual modul Admin | Tim Implementasi STC |

## Distribusi Dokumen

| No | Unit / Penerima | Media | Keterangan |
| --- | --- | --- | --- |
| 1 | Superadmin | Softcopy | Master dokumen |
| 2 | Admin STC | Softcopy | Dokumen kerja |
| 3 | Unit admin berwenang | Softcopy | Sesuai hak akses |

## Daftar Isi

1. Tujuan
2. Ruang Lingkup
3. Profil Pengguna
4. Fitur Utama Modul Admin
5. Langkah Login
6. Prosedur Membuat User
7. Prosedur Edit User
8. Prosedur Nonaktifkan atau Hapus User
9. Prosedur Import CSV
10. Prosedur Update Profil Sendiri
11. Prosedur Audit Log
12. Checklist Admin Harian
13. Troubleshooting Ringan

---

## 1. Tujuan

Dokumen ini memandu admin STC dalam mengelola akun, import user, profil institusi, dan audit log sesuai hak akses yang berlaku.

## 2. Ruang Lingkup

Manual ini berlaku untuk role `admin`, `superadmin`, serta admin unit yang mendapat akses pengelolaan user sesuai peran.

## 3. Profil Pengguna

1. superadmin STC
2. admin sistem STC
3. unit admin RS atau Puskesmas sesuai cakupan akses

## 4. Fitur Utama Modul Admin

1. membuat user
2. mengedit user
3. menonaktifkan atau menghapus user
4. import user melalui CSV
5. update profil institusi sendiri
6. melihat audit log

## 5. Langkah Login

1. Buka aplikasi STC web.
2. Login dengan akun admin atau superadmin.
3. Buka modul `Admin`.

## 6. Prosedur Membuat User

1. Buka form pembuatan user.
2. Isi username dan nama tampilan.
3. Isi password awal.
4. Pilih role.
5. Isi role label bila role klinis.
6. Isi unit name bila role institusional.
7. Aktifkan `must change password`.
8. Simpan user.

## 7. Prosedur Edit User

1. Cari user yang akan diperbarui.
2. Klik edit.
3. Perbarui field yang diizinkan.
4. Simpan perubahan.

## 8. Prosedur Nonaktifkan atau Hapus User

1. Tinjau kebutuhan operasional.
2. Bila histori audit masih diperlukan, lebih aman nonaktifkan daripada menghapus.
3. Konfirmasi tindakan.
4. Simpan perubahan.

## 9. Prosedur Import CSV

1. Unduh template CSV.
2. Isi data sesuai kolom template.
3. Upload CSV ke modul Admin.
4. Periksa jumlah baris yang terdeteksi.
5. Jalankan import.
6. Tinjau hasil import.

## 10. Prosedur Update Profil Sendiri

1. Buka profil institusi admin.
2. Perbarui nama tampilan, role label, unit, atau extension bila digunakan.
3. Simpan perubahan.

## 11. Prosedur Audit Log

1. Buka area audit log.
2. Filter berdasarkan tanggal, status, atau prefix aksi.
3. Tinjau aktivitas `auth.*`, `user.*`, `patient.*`, atau `workflow.*`.
4. Gunakan hasil audit untuk penelusuran masalah atau verifikasi tindakan.

## 12. Checklist Admin Harian

1. cek user baru atau perlu reset
2. cek akun nonaktif yang perlu ditinjau
3. cek audit log penting
4. cek laporan error operasional bila ada

## 13. Troubleshooting Ringan

Jika user gagal dibuat:

1. cek role dan unit name
2. cek apakah username sudah dipakai

Jika CSV gagal diproses:

1. cek format kolom
2. cek delimiter dan isi template

---

**Catatan siap cetak**: dokumen ini dapat dipakai sebagai panduan admin harian atau lampiran pelatihan admin baru.