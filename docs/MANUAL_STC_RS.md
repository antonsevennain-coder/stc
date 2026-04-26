# MANUAL PENGGUNA STC

## MODUL RUMAH SAKIT

---

**PEMERINTAH KABUPATEN SUBANG**  
**SUBANG TRANSISI CARE (STC)**

**Judul Dokumen**: Manual Pengguna STC Modul Rumah Sakit  
**Kode Dokumen**: STC-MAN-RS-001  
**Nomor Revisi**: 00  
**Tanggal Berlaku**: 25 April 2026  
**Status Dokumen**: Terkendali  
**Klasifikasi**: Internal Operasional

---

## Halaman Pengesahan

| Peran | Nama / Jabatan | Tanggal | Tanda Tangan |
| --- | --- | --- | --- |
| Disusun oleh | Tim Implementasi STC | 25-04-2026 | ................ |
| Diperiksa oleh | Koordinator Layanan Transisi | 25-04-2026 | ................ |
| Disetujui oleh | Penanggung Jawab Program STC | 25-04-2026 | ................ |

## Identitas Dokumen

| Elemen | Keterangan |
| --- | --- |
| Nama dokumen | Manual Pengguna STC Modul Rumah Sakit |
| Kode dokumen | STC-MAN-RS-001 |
| Versi | 1.0 |
| Revisi | 00 |
| Pemilik dokumen | Tim STC / Penanggung Jawab Modul RS |
| Penanggung jawab isi | Koordinator RS / Admin STC |
| Media distribusi | Softcopy PDF, repository internal, cetak terkendali |

## Riwayat Revisi

| Revisi | Tanggal | Uraian Perubahan | Penyusun |
| --- | --- | --- | --- |
| 00 | 25-04-2026 | Penerbitan awal manual modul RS | Tim Implementasi STC |

## Distribusi Dokumen

| No | Unit / Penerima | Media | Keterangan |
| --- | --- | --- | --- |
| 1 | Admin STC | Softcopy | Master dokumen |
| 2 | Koordinator RS | Softcopy / Cetak | Dokumen operasional |
| 3 | Petugas RS | Softcopy | Dokumen penggunaan harian |

## Daftar Isi

1. Tujuan
2. Ruang Lingkup
3. Profil Pengguna
4. Aturan Umum Penggunaan
5. Struktur Menu Modul RS
6. Langkah Login
7. Alur Kerja Harian
8. Prosedur Pengisian Discharge Baru
9. Prosedur Membuat Discharge Baru dari Arsip
10. Prosedur Menangani Antrean Rujukan
11. Prosedur Laporan dan Cetak Resume
12. Checklist Kualitas Data
13. Troubleshooting Ringan
14. Lampiran Istilah Penting

---

## 1. Tujuan

Dokumen ini menjadi panduan resmi penggunaan Modul RS pada STC untuk memastikan proses discharge planning, handoff klinis, dan pemantauan rujukan dilakukan dengan standar yang seragam.

## 2. Ruang Lingkup

Manual ini berlaku untuk petugas dengan role `rs` yang menggunakan:

1. `Dasbor`
2. `Form E-Discharge Planning`
3. `Daftar Pasien/Discharge`
4. `Antrean Rujukan`
5. `Laporan`
6. `Pengaturan Profil`

## 3. Profil Pengguna

Pengguna dokumen ini meliputi:

1. dokter RS
2. perawat RS
3. case manager RS
4. admin unit RS yang membantu operasional discharge

## 4. Aturan Umum Penggunaan

1. Gunakan akun pribadi, bukan akun bersama.
2. Pastikan pasien yang diinput sesuai sumber resmi.
3. Isian klinis hanya diisi berdasarkan resume medis atau pemeriksaan valid.
4. `GDS` dan `GDP` harus dibedakan.
5. `HbA1c` dan `kolesterol` diisi bila tersedia.
6. Jika pasien discharge ulang, buat episode baru, jangan menimpa yang lama.

## 5. Struktur Menu Modul RS

### 5.1 Dasbor

Dipakai untuk memantau:

1. total discharge
2. pasien risiko tinggi
3. discharge hari ini
4. follow-up belum lengkap
5. rujukan masuk dan SLA respons

### 5.2 Form E-Discharge Planning

Dipakai untuk membuat resume discharge dan handoff klinis.

### 5.3 Daftar Pasien/Discharge

Dipakai untuk melihat arsip resume, membuka resume, dan membuat discharge baru dari data lama.

### 5.4 Antrean Rujukan

Dipakai untuk menindak respons rujukan yang masuk ke RS tujuan.

### 5.5 Laporan

Dipakai untuk rekap discharge, status follow-up, dan kebutuhan monitoring internal.

### 5.6 Pengaturan Profil

Dipakai untuk memperbarui profil pengguna atau profil unit kerja.

## 6. Langkah Login

1. Buka aplikasi STC.
2. Masukkan username dan password.
3. Klik masuk.
4. Jika diminta ganti password, selesaikan proses sebelum memakai modul.
5. Pastikan tab yang muncul adalah modul RS.

## 7. Alur Kerja Harian

1. Buka `Dasbor`.
2. Tinjau discharge hari ini dan pasien risiko tinggi.
3. Lengkapi discharge yang belum final.
4. Tinjau `Antrean Rujukan` bila ada notifikasi atau SLA mendekati habis.
5. Cetak resume bila dibutuhkan untuk operasional pasien pulang.

## 8. Prosedur Pengisian Discharge Baru

1. Buka `Form E-Discharge Planning`.
2. Isi identitas pasien.
3. Isi diagnosis utama dan diagnosis sekunder.
4. Isi tanda vital dan parameter klinis terakhir.
5. Isi komponen LACE dan risiko.
6. Isi caregiver atau pendamping.
7. Pilih fasilitas tindak lanjut.
8. Isi tanggal dan jam kontrol.
9. Lengkapi checklist discharge dan edukasi.
10. Isi daftar obat pulang.
11. Isi warning signs.
12. Simpan data.
13. Tinjau ringkasan discharge.
14. Cetak bila diperlukan.

## 9. Prosedur Membuat Discharge Baru dari Arsip

1. Buka `Daftar Pasien/Discharge`.
2. Cari pasien yang sama.
3. Klik `Buat Discharge Baru`.
4. Tinjau data prefill.
5. Perbarui semua data yang berubah pada episode baru.
6. Simpan sebagai discharge baru.

## 10. Prosedur Menangani Antrean Rujukan

1. Buka `Antrean Rujukan`.
2. Urutkan prioritas pada status `PENDING_CONFIRMATION`.
3. Tinjau SLA respons dan tandai yang overdue.
4. Tinjau detail rujukan.
5. Simpan respons sesuai hasil koordinasi klinis.

## 11. Prosedur Laporan dan Cetak Resume

1. Buka `Laporan` untuk rekap periodik.
2. Gunakan filter yang sesuai kebutuhan unit.
3. Untuk cetak resume, buka ringkasan discharge pasien.
4. Lakukan verifikasi akhir sebelum dicetak atau dibagikan.

## 12. Checklist Kualitas Data

Sebelum menyelesaikan discharge, pastikan:

1. NIK dan nama pasien benar.
2. jenis kelamin terisi bila tersedia
3. alamat domisili cukup lengkap
4. nomor kontak pasien atau caregiver valid
5. diagnosis sudah tepat
6. GDS, GDP, HbA1c, dan kolesterol tidak tertukar
7. follow-up facility sudah dipilih
8. jadwal kontrol sudah terisi
9. warning signs sudah relevan
10. obat pulang sesuai instruksi klinis

## 13. Troubleshooting Ringan

Jika form tidak bisa disimpan:

1. periksa field wajib
2. periksa format tanggal atau jam
3. periksa apakah follow-up facility belum dipilih

Jika data pasien tampak kosong saat membuat discharge baru:

1. buka ulang dari `Daftar Pasien/Discharge`
2. gunakan tombol `Buat Discharge Baru`
3. pastikan memilih pasien dari arsip resume yang benar

## 14. Lampiran Istilah Penting

1. `LACE`: skor risiko readmisi pasca perawatan.
2. `GDS`: gula darah sewaktu.
3. `GDP`: gula darah puasa.
4. `HbA1c`: kontrol glikemik jangka menengah.
5. `warning signs`: tanda bahaya yang harus diperhatikan pasien atau keluarga.

---

**Catatan siap cetak**: gunakan ukuran kertas A4, margin normal, dan aktifkan page break pada setiap heading level 1 saat diekspor ke PDF.