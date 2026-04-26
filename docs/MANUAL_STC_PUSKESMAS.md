# MANUAL PENGGUNA STC

## MODUL PUSKESMAS

---

**PEMERINTAH KABUPATEN SUBANG**  
**SUBANG TRANSISI CARE (STC)**

**Judul Dokumen**: Manual Pengguna STC Modul Puskesmas  
**Kode Dokumen**: STC-MAN-PKM-001  
**Nomor Revisi**: 00  
**Tanggal Berlaku**: 25 April 2026  
**Status Dokumen**: Terkendali  
**Klasifikasi**: Internal Operasional

---

## Halaman Pengesahan

| Peran | Nama / Jabatan | Tanggal | Tanda Tangan |
| --- | --- | --- | --- |
| Disusun oleh | Tim Implementasi STC | 25-04-2026 | ................ |
| Diperiksa oleh | Koordinator Puskesmas | 25-04-2026 | ................ |
| Disetujui oleh | Penanggung Jawab Program STC | 25-04-2026 | ................ |

## Identitas Dokumen

| Elemen | Keterangan |
| --- | --- |
| Nama dokumen | Manual Pengguna STC Modul Puskesmas |
| Kode dokumen | STC-MAN-PKM-001 |
| Versi | 1.0 |
| Revisi | 00 |
| Pemilik dokumen | Tim STC / Penanggung Jawab Modul Puskesmas |
| Penanggung jawab isi | Koordinator Puskesmas / Admin STC |
| Media distribusi | Softcopy PDF, repository internal, cetak terkendali |

## Riwayat Revisi

| Revisi | Tanggal | Uraian Perubahan | Penyusun |
| --- | --- | --- | --- |
| 00 | 25-04-2026 | Penerbitan awal manual modul Puskesmas | Tim Implementasi STC |

## Distribusi Dokumen

| No | Unit / Penerima | Media | Keterangan |
| --- | --- | --- | --- |
| 1 | Admin STC | Softcopy | Master dokumen |
| 2 | Koordinator Puskesmas | Softcopy / Cetak | Dokumen operasional |
| 3 | Petugas Puskesmas | Softcopy | Dokumen penggunaan harian |

## Daftar Isi

1. Tujuan
2. Ruang Lingkup
3. Profil Pengguna
4. Struktur Menu Modul Puskesmas
5. Alur Kerja Harian
6. Prosedur Meninjau Dasbor
7. Prosedur Mengelola Pasien dan Tindak Lanjut
8. Prosedur Menangani Alert
9. Prosedur Menangani Kontrol Dipercepat
10. Prosedur Assignment Kader
11. Prosedur Rujukan RS
12. Prosedur Penutupan dan Reopen Kasus
13. Checklist Harian
14. Troubleshooting Ringan

---

## 1. Tujuan

Dokumen ini memandu petugas Puskesmas dalam memakai modul STC untuk tindak lanjut pasien pasca-discharge, triage alert, koordinasi kader, perubahan terapi, dan pengawasan rujukan.

## 2. Ruang Lingkup

Manual ini berlaku untuk role `puskesmas` yang menggunakan menu:

1. `Dasbor`
2. `Pasien & Tindak Lanjut`
3. `Alert & Rujukan`
4. `Rujukan RS`
5. `Laporan`
6. `Pengaturan Profil`

## 3. Profil Pengguna

Dokumen ini dipakai oleh:

1. dokter Puskesmas
2. perawat Puskesmas
3. petugas monitoring penyakit kronis
4. koordinator tindak lanjut pasien

## 4. Struktur Menu Modul Puskesmas

### 4.1 Dasbor

Menampilkan ringkasan pasien aktif, pasien mendesak, alert aktif, antrean kontrol dipercepat, dan sync gagal.

### 4.2 Pasien & Tindak Lanjut

Area kerja inti untuk filter pasien, melihat detail, menjalankan outreach, mengubah status workflow, assignment kader, dan pengelolaan terapi.

### 4.3 Alert & Rujukan

Dipakai untuk triage alert dan memantau rujukan aktif yang membutuhkan tindakan cepat.

### 4.4 Rujukan RS

Dipakai untuk memantau rujukan rumah sakit dan histori respons.

### 4.5 Laporan

Dipakai untuk rekap tindak lanjut, monitoring, dan evaluasi unit.

### 4.6 Pengaturan Profil

Dipakai untuk pembaruan profil pengguna atau unit.

## 5. Alur Kerja Harian

1. Buka `Dasbor`.
2. Tinjau alert merah dan antrean mendesak.
3. Buka `Pasien & Tindak Lanjut`.
4. Fokus pada pasien baru dari RS dan pasien risiko tinggi.
5. Respons permintaan kontrol dipercepat.
6. Tinjau `Rujukan RS`.
7. Akhiri hari dengan meninjau sync gagal dan laporan perlu perhatian.

## 6. Prosedur Meninjau Dasbor

1. Periksa jumlah pasien aktif.
2. Periksa jumlah pasien mendesak.
3. Periksa jumlah alert aktif.
4. Periksa antrean kontrol dipercepat dan SLA-nya.
5. Periksa sync gagal.
6. Gunakan shortcut untuk masuk ke area kerja terkait.

## 7. Prosedur Mengelola Pasien dan Tindak Lanjut

1. Buka `Pasien & Tindak Lanjut`.
2. Gunakan filter risiko, alert, status koordinasi, atau tanggal.
3. Pilih pasien untuk melihat detail.
4. Tinjau resume discharge terbaru.
5. Tinjau `dischargeHistory` pasien bila ada episode sebelumnya.
6. Isi outreach atau telemonitoring.
7. Perbarui status workflow.
8. Kelola obat atau perubahan terapi bila perlu.

Catatan penting:

1. daftar pasien dikelompokkan per pasien, bukan sekadar per episode discharge
2. riwayat discharge lama tetap tersedia pada detail pasien
3. semua perubahan harus berdasarkan keputusan klinis yang sah

## 8. Prosedur Menangani Alert

1. Buka `Alert & Rujukan`.
2. Prioritaskan alert `MERAH`.
3. Tinjau recommended action.
4. Tentukan apakah perlu telepon, kunjungan, kontrol dipercepat, atau rujukan.
5. Resolve alert setelah tindakan jelas selesai.

## 9. Prosedur Menangani Kontrol Dipercepat

1. Buka antrean kontrol dipercepat.
2. Tinjau alasan pengajuan.
3. Periksa kondisi klinis terakhir.
4. Putuskan status:
   a. diterima
   b. dijadwalkan ulang
   c. dirujuk ke RS
5. Simpan keputusan dan tindak lanjut.

## 10. Prosedur Assignment Kader

1. Buka detail pasien.
2. Pilih kader yang sesuai unit atau wilayah.
3. Simpan assignment.
4. Pastikan pasien masuk ke antrean kader.
5. Reassign jika ada perubahan kebutuhan lapangan.

## 11. Prosedur Rujukan RS

1. Buka `Rujukan RS`.
2. Tinjau status rujukan aktif.
3. Pantau respons rumah sakit tujuan.
4. Gunakan histori respons untuk follow-up koordinasi.

## 12. Prosedur Penutupan dan Reopen Kasus

Kasus dapat ditutup bila:

1. tindak lanjut utama selesai
2. pasien stabil
3. tidak ada alert aktif signifikan

Kasus dapat dibuka ulang bila:

1. self-check baru menunjukkan masalah
2. muncul alert baru
3. ada review manual lanjutan dari tim Puskesmas

## 13. Checklist Harian

1. cek alert merah
2. cek pasien baru dari RS
3. cek antrean kontrol dipercepat
4. cek pasien yang perlu outreach
5. cek assignment kader tertunda
6. cek sync gagal

## 14. Troubleshooting Ringan

Jika pasien tampak berulang di laporan lama:

1. buka detail pasien
2. periksa riwayat resume discharge pada detail

Jika alert belum bisa ditutup:

1. pastikan tindakan sudah dilakukan
2. pastikan tidak ada informasi klinis yang masih perlu ditinjau

---

**Catatan siap cetak**: gunakan cover sebagai halaman pertama dan aktifkan header atau footer nomor halaman saat ekspor PDF.