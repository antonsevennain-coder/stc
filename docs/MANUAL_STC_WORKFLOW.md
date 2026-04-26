# MANUAL PENGGUNA STC

## MODUL WORKFLOW

---

**PEMERINTAH KABUPATEN SUBANG**  
**SUBANG TRANSISI CARE (STC)**

**Judul Dokumen**: Manual Pengguna STC Modul Workflow  
**Kode Dokumen**: STC-MAN-WFL-001  
**Nomor Revisi**: 00  
**Tanggal Berlaku**: 25 April 2026  
**Status Dokumen**: Terkendali  
**Klasifikasi**: Internal Operasional

---

## Halaman Pengesahan

| Peran | Nama / Jabatan | Tanggal | Tanda Tangan |
| --- | --- | --- | --- |
| Disusun oleh | Tim Implementasi STC | 25-04-2026 | ................ |
| Diperiksa oleh | Koordinator Monitoring Sistem | 25-04-2026 | ................ |
| Disetujui oleh | Penanggung Jawab Program STC | 25-04-2026 | ................ |

## Identitas Dokumen

| Elemen | Keterangan |
| --- | --- |
| Nama dokumen | Manual Pengguna STC Modul Workflow |
| Kode dokumen | STC-MAN-WFL-001 |
| Versi | 1.0 |
| Revisi | 00 |
| Pemilik dokumen | Tim STC / Penanggung Jawab Workflow |
| Penanggung jawab isi | Admin STC / Superadmin |
| Media distribusi | Softcopy PDF, repository internal |

## Riwayat Revisi

| Revisi | Tanggal | Uraian Perubahan | Penyusun |
| --- | --- | --- | --- |
| 00 | 25-04-2026 | Penerbitan awal manual modul Workflow | Tim Implementasi STC |

## Distribusi Dokumen

| No | Unit / Penerima | Media | Keterangan |
| --- | --- | --- | --- |
| 1 | Superadmin | Softcopy | Master dokumen |
| 2 | Admin STC | Softcopy | Dokumen kerja |
| 3 | Tim monitoring | Softcopy | Dokumen operasional |

## Daftar Isi

1. Tujuan
2. Ruang Lingkup
3. Profil Pengguna
4. Struktur Menu Workflow
5. Langkah Login
6. Prosedur Membaca Overview
7. Prosedur Memantau Feed
8. Prosedur Meninjau Daftar Pasien
9. Prosedur Membaca Notifikasi Workflow
10. Checklist Monitoring Harian
11. Troubleshooting Ringan

---

## 1. Tujuan

Dokumen ini memandu admin dalam memakai modul Workflow untuk memantau sinkronisasi lintas peran, alert merah, rujukan pending, dan status pasien pada STC.

## 2. Ruang Lingkup

Manual ini berlaku untuk pengguna dengan akses `workflow`, terutama `admin` dan `superadmin`.

## 3. Profil Pengguna

1. superadmin
2. admin STC
3. petugas monitoring operasional yang diberi akses

## 4. Struktur Menu Workflow

### 4.1 Overview

Menampilkan metrik inti:

1. total sinkronisasi
2. aktor unik
3. total alert
4. alert merah
5. pasien aktif
6. rujukan pending

### 4.2 Feed

Dipakai untuk melihat log workflow dan filter aktivitas dari RS, Puskesmas, Kader, atau sistem.

### 4.3 Pasien

Dipakai untuk melihat status workflow dan ringkasan alert per pasien.

## 5. Langkah Login

1. Login ke STC web dengan akun yang punya akses workflow.
2. Buka tab `Workflow`.
3. Pastikan stream live aktif bila tersedia.

## 6. Prosedur Membaca Overview

1. Tinjau metrik alert merah.
2. Tinjau rujukan pending.
3. Tinjau perubahan metrik penting.
4. Gunakan insight overview untuk menentukan prioritas investigasi.

## 7. Prosedur Memantau Feed

1. Buka `Feed`.
2. Gunakan filter `semua`, `rs`, `puskesmas`, `kader`, atau `sistem`.
3. Tinjau log yang statusnya gagal atau prioritas tinggi.
4. Catat pola masalah berulang bila ada.

## 8. Prosedur Meninjau Daftar Pasien

1. Buka tab `Pasien`.
2. Tinjau pasien dengan alert merah atau status workflow yang tertunda.
3. Gunakan informasi ini untuk koordinasi lanjutan dengan unit terkait.

## 9. Prosedur Membaca Notifikasi Workflow

1. Buka pusat notifikasi workflow.
2. Prioritaskan notifikasi alert kritis dan rujukan pending.
3. Gunakan tombol buka konteks untuk pindah ke area yang relevan.

## 10. Checklist Monitoring Harian

1. cek alert merah aktif
2. cek rujukan pending
3. cek failed sync
4. cek lonjakan notifikasi workflow
5. cek pasien yang butuh koordinasi lintas aktor

## 11. Troubleshooting Ringan

Jika stream live belum aktif:

1. buka ulang tab workflow
2. cek koneksi aplikasi

Jika feed tidak menampilkan data yang diharapkan:

1. ubah filter ke `semua`
2. cek apakah data memang belum tersinkron

---

**Catatan siap cetak**: dokumen ini disarankan dipakai bersama SOP formal untuk monitoring operasional harian.