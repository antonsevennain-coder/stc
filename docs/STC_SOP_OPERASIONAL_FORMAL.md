# SOP OPERASIONAL STC

## VERSI FORMAL SIAP CETAK

---

**PEMERINTAH KABUPATEN SUBANG**  
**SUBANG TRANSISI CARE (STC)**

**Judul Dokumen**: SOP Operasional STC  
**Kode Dokumen**: STC-SOP-OPS-001  
**Nomor Revisi**: 00  
**Versi**: 1.0  
**Tanggal Berlaku**: 25 April 2026  
**Status Dokumen**: Terkendali  
**Klasifikasi**: Internal Resmi

---

## Cover

Dokumen ini mengatur standar operasional STC untuk penggunaan lintas unit dan pengelolaan teknis dasar sistem.

## Halaman Pengesahan

| Peran | Nama / Jabatan | Tanggal | Tanda Tangan |
| --- | --- | --- | --- |
| Disusun oleh | Tim Implementasi STC | 25-04-2026 | ................ |
| Diperiksa oleh | Tim Tata Kelola / Koordinator Program | 25-04-2026 | ................ |
| Disetujui oleh | Penanggung Jawab Program STC | 25-04-2026 | ................ |

## Lembar Kendali Dokumen

| Elemen | Keterangan |
| --- | --- |
| Nama dokumen | SOP Operasional STC |
| Kode dokumen | STC-SOP-OPS-001 |
| Versi | 1.0 |
| Revisi | 00 |
| Tanggal berlaku | 25 April 2026 |
| Pemilik dokumen | Program STC |
| Penanggung jawab | Admin STC / Penanggung Jawab Operasional |
| Lokasi master | Repository internal dan dokumen resmi institusi |

## Riwayat Revisi

| Revisi | Tanggal | Ringkasan Perubahan | Otorisasi |
| --- | --- | --- | --- |
| 00 | 25-04-2026 | Penerbitan awal SOP operasional formal | Penanggung Jawab Program STC |

## Tabel Distribusi Dokumen

| No | Unit Penerima | Bentuk | Status |
| --- | --- | --- | --- |
| 1 | Penanggung Jawab Program STC | Softcopy / Cetak | Master |
| 2 | Admin STC | Softcopy | Salinan terkendali |
| 3 | Koordinator RS | Softcopy / Cetak | Salinan kerja |
| 4 | Koordinator Puskesmas | Softcopy / Cetak | Salinan kerja |
| 5 | Koordinator Kader | Softcopy / Cetak | Salinan kerja |

## Tata Letak Cetak

Standar layout cetak resmi untuk versi formal ini:

1. ukuran kertas: A4
2. orientasi: portrait
3. margin dokumen: atas 18 mm, kanan 16 mm, bawah 20 mm, kiri 16 mm
4. header: kode dokumen, judul singkat, revisi, tanggal berlaku
5. footer: status dokumen, klasifikasi, nomor halaman
6. halaman cover, pengesahan, daftar isi, isi pokok, dan lampiran dipisahkan sebagai halaman tersendiri
7. jenis huruf utama untuk cetak formal disarankan serif, misalnya Times New Roman

## Daftar Isi

1. Tujuan
2. Ruang Lingkup
3. Referensi
4. Definisi
5. Tanggung Jawab
6. SOP Akses dan Keamanan Akun
7. SOP Operasional RS
8. SOP Operasional Puskesmas
9. SOP Operasional Kader
10. SOP Operasional Pasien
11. SOP Alert dan Rujukan
12. SOP Penutupan dan Reopen Kasus
13. SOP Audit dan Koreksi Data
14. SOP Monitoring Rutin
15. SOP Deploy dan Verifikasi Production
16. SOP Backup dan Penanganan Insiden
17. Ketentuan Larangan
18. Lampiran Resmi
19. Penutup

---

## 1. Tujuan

SOP ini menjadi standar operasional resmi untuk memastikan penggunaan STC konsisten, aman, dapat diaudit, dan mendukung keselamatan pasien.

## 2. Ruang Lingkup

Dokumen ini berlaku untuk seluruh peran STC dan meliputi aspek bisnis, operasional, serta teknis dasar pengelolaan aplikasi.

## 3. Referensi

1. kebijakan internal program STC
2. kebutuhan operasional layanan transisi pasien
3. dokumen manual pengguna STC per role
4. konfigurasi deploy production STC yang berlaku saat ini

## 4. Definisi

1. `STC`: Subang Transisi Care.
2. `discharge`: proses pasien pulang beserta resume dan rencana tindak lanjut.
3. `workflow`: jejak koordinasi antaraktor pada STC.
4. `alert`: sinyal klinis atau operasional yang membutuhkan perhatian.
5. `closed`: status kasus yang selesai dipantau.
6. `reopen`: pembukaan ulang kasus yang sebelumnya ditutup.

## 5. Tanggung Jawab

1. `superadmin`: pengawasan penuh dan pengendalian sistem.
2. `admin`: pengelolaan workflow, audit, dan administrasi sistem.
3. `rs`: penyusunan discharge planning dan tindak lanjut rujukan yang masuk ke unit RS.
4. `puskesmas`: tindak lanjut klinis lanjutan, alert management, assignment kader, dan monitoring pasien.
5. `kader`: kunjungan lapangan dan pelaporan kondisi pasien.
6. `pasien`: self-check, kepatuhan obat, dan pengajuan kontrol dipercepat.

## 6. SOP Akses dan Keamanan Akun

1. Setiap pengguna wajib memakai akun pribadi.
2. Akun baru harus memakai `must change password`.
3. Reset password hanya dilakukan oleh pihak berwenang.
4. Akun nonaktif harus segera ditonaktifkan bila tidak lagi digunakan.
5. Password dan secret tidak boleh disebarkan melalui kanal terbuka.

## 7. SOP Operasional RS

1. Petugas membuka `Form E-Discharge Planning`.
2. Petugas memverifikasi identitas pasien.
3. Petugas melengkapi diagnosis, risiko, vital sign, obat, edukasi, dan tindak lanjut.
4. Discharge disimpan hanya bila data inti lengkap.
5. Bila pasien punya episode baru, buat discharge baru dari arsip, bukan mengubah episode lama.

## 8. SOP Operasional Puskesmas

1. Tinjau pasien baru dari RS dan pasien risiko tinggi setiap hari.
2. Prioritaskan alert merah dan permintaan kontrol dipercepat.
3. Lakukan outreach, telemonitoring, assignment kader, atau perubahan terapi sesuai evaluasi.
4. Tutup kasus hanya bila pasien stabil dan tindak lanjut selesai.

## 9. SOP Operasional Kader

1. Tinjau assignment setiap hari.
2. Lakukan kunjungan sesuai prioritas.
3. Catat hasil kunjungan di hari yang sama.
4. Gunakan status eskalasi untuk kondisi yang membutuhkan penanganan lanjutan.

## 10. SOP Operasional Pasien

1. Pasien mengisi self-check sesuai kebutuhan.
2. Pasien menandai kepatuhan obat harian.
3. Pasien dapat mengajukan kontrol dipercepat bila diperlukan.

## 11. SOP Alert dan Rujukan

1. Alert merah harus diprioritaskan.
2. Alert kuning ditindaklanjuti cepat pada hari kerja yang sama.
3. Rujukan dipantau hingga ada respons.
4. Alert ditutup hanya setelah tindakan jelas dilakukan.

## 12. SOP Penutupan dan Reopen Kasus

1. Kasus ditutup bila monitoring utama selesai dan pasien stabil.
2. Kasus dibuka ulang bila ada self-check atau alert baru yang bermakna.

## 13. SOP Audit dan Koreksi Data

1. Koreksi data hanya berdasarkan sumber yang valid.
2. Audit log digunakan untuk menelusuri aktivitas penting.
3. Histori tidak boleh dihapus untuk menyamarkan kesalahan.

## 14. SOP Monitoring Rutin

1. monitoring harian dilakukan per unit
2. review mingguan dilakukan untuk discharge, alert merah, follow-up aktif, rujukan pending, dan sync gagal

## 15. SOP Deploy dan Verifikasi Production

Parameter production aktif:

1. frontend: `https://stc-subang.tech`
2. API: `https://api.stc-subang.tech`
3. root source: `/www/wwwroot/mstc-production`
4. backend port: `4302`
5. Node path shell: `/www/server/nvm/versions/node/v24.14.1/bin`
6. reload nginx: `/etc/init.d/nginx reload`

Prinsip deploy:

1. build frontend ke `dist-release`
2. sinkronkan ke `dist` tanpa menghapus `.user.ini`
3. verifikasi `/health` dan frontend setelah deploy

## 16. SOP Backup dan Penanganan Insiden

1. backup database dilakukan rutin
2. restore diuji berkala
3. insiden dicatat dengan waktu, dampak, dan tindakan
4. gangguan production diekalasikan ke PIC teknis

## 17. Ketentuan Larangan

1. dilarang deploy tanpa verifikasi branch atau commit
2. dilarang mengubah data klinis tanpa sumber sah
3. dilarang membagikan akun atau secret
4. dilarang menghapus file production penting seperti `.user.ini` saat update frontend

## 18. Lampiran Resmi

### 18.1 Lampiran A - Matriks Distribusi Dokumen

| No | Unit | Jenis Salinan | Fungsi |
| --- | --- | --- | --- |
| 1 | Penanggung Jawab Program STC | Master | Arsip resmi |
| 2 | Admin STC | Terkendali | Operasional utama |
| 3 | Koordinator RS | Kerja | Pelaksanaan unit RS |
| 4 | Koordinator Puskesmas | Kerja | Pelaksanaan unit Puskesmas |
| 5 | Koordinator Kader | Kerja | Pelaksanaan lapangan |

### 18.2 Lampiran B - Standar Header dan Footer Cetak

Header yang dipakai saat ekspor PDF atau cetak resmi:

1. kode dokumen
2. judul singkat dokumen
3. nomor revisi
4. tanggal berlaku

Footer yang dipakai saat ekspor PDF atau cetak resmi:

1. status dokumen: terkendali
2. klasifikasi dokumen
3. nomor halaman

### 18.3 Lampiran C - Format Penamaan File PDF

Format penamaan file yang disarankan:

1. `STC-SOP-OPS-001_v1.0_2026-04-25.pdf`
2. `STC-MAN-RS-001_v1.0_2026-04-25.pdf`

## 19. Penutup

SOP formal ini digunakan sebagai dokumen resmi acuan operasional. Setiap perubahan alur kerja atau teknis wajib diikuti pembaruan revisi dokumen.

---

**Catatan PDF-ready**:

1. gunakan cover sebagai halaman 1
2. gunakan halaman pengesahan sebagai halaman 2
3. gunakan header dan footer sesuai lampiran B
4. tambahkan nomor halaman pada footer saat ekspor
5. aktifkan page break sebelum heading level 1 untuk hasil PDF yang rapi