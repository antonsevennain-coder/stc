# Dokumen Teknis dan Deskripsi Ciptaan — Sistem STC

| | |
|---|---|
| **Judul ciptaan** | Subang Transisi Care (STC): Sistem Koordinasi Transisi Perawatan Pasien Pasca Rawat Inap Berbasis Web dan Android |
| **Jenis ciptaan** | Program Komputer |
| **Versi** | 1.0.1 |
| **Pencipta** | Minanton, S.Kep., Ns., M.Kep. |
| **Surel** | Minanton@polsub.ac.id |
| **Kewarganegaraan** | Indonesia |
| **Tahun penyelesaian** | 2026 |
| **Alamat publikasi** | https://stc-subang.tech |
| **Sumber pendanaan** | Hibah Penelitian Fundamental Kementerian Pendidikan Tinggi, Sains, dan Teknologi Tahun 2026, kontrak 208/C3/DT.05.00/PL-BARU/2026 |

> Dokumen ini menjelaskan isi, cara kerja, dan struktur ciptaan sebagai lampiran
> permohonan pencatatan ciptaan. Lampiran kode sumber disajikan pada berkas terpisah
> `STC_LISTING_KODE_SUMBER.pdf` beserta daftar berkasnya.

---

## 1. Ringkasan Ciptaan

STC adalah program komputer yang mengoordinasikan perpindahan perawatan pasien penyakit
kronis dari rumah sakit ke layanan primer dan rumah pasien. Program menghubungkan lima
pihak dalam satu alur kerja tunggal: rumah sakit, Puskesmas, kader kesehatan, pasien, dan
keluarga pendamping.

Ciptaan terdiri atas tiga wujud perangkat lunak yang berbagi satu basis data dan satu
antarmuka pemrograman:

1. **Aplikasi web** untuk rumah sakit, Puskesmas, dan pengelola sistem.
2. **MySTC**, aplikasi Android untuk pasien dan keluarga.
3. **STC Kader**, aplikasi Android untuk kader kesehatan di lapangan.

## 2. Permasalahan yang Dipecahkan

Masa 30 hari pertama setelah pasien pulang dari rawat inap adalah periode dengan risiko
rawat ulang tertinggi. Pada praktik sehari-hari, serah terima dari rumah sakit ke
Puskesmas berlangsung lisan atau berbasis kertas, kunjungan kader tidak terekam secara
terstruktur, dan perburukan kondisi pasien di rumah baru diketahui saat pasien kembali ke
instalasi gawat darurat.

STC menutup jarak tersebut dengan memindahkan seluruh rantai koordinasi ke satu catatan
digital, menambahkan penilaian otomatis atas setiap data klinis baru, serta memberi jalur
eskalasi yang jelas bagi kader, pasien, dan keluarga.

## 3. Tujuan dan Manfaat

1. Menjamin tidak ada pasien pasca rawat inap yang lepas dari pemantauan pada masa transisi.
2. Menstandarkan isi dan waktu serah terima antar fasilitas kesehatan.
3. Mendeteksi tanda perburukan lebih awal melalui penilaian otomatis.
4. Memberi pasien dan keluarga alat bantu kepatuhan obat serta jalur meminta kontrol lebih cepat.
5. Menyediakan jejak audit yang dapat ditelusuri untuk keperluan evaluasi mutu layanan.

## 4. Pengguna dan Kewenangan

| Peran | Kewenangan utama |
|---|---|
| Rumah sakit | Menyusun rencana pulang digital, menghitung skor risiko, mengirim serah terima |
| Puskesmas | Memverifikasi penerimaan, menugaskan kader, melakukan triage peringatan, merujuk, menutup kasus |
| Kader | Mencatat hasil kunjungan rumah dan mengajukan eskalasi |
| Pasien | Mengonfirmasi obat, mengirim hasil periksa mandiri, meminta kontrol dipercepat |
| Keluarga | Mendampingi pasien melalui akun pendamping tersendiri |
| Admin dan superadmin | Mengelola akun, memantau alur kerja, menelusuri audit log |

Pembatasan kewenangan dijalankan di sisi peladen pada setiap rute, bukan sekadar
disembunyikan pada tampilan.

## 5. Fungsi Utama Program

### 5.1 Modul Rumah Sakit

Formulir rencana pulang elektronik yang memuat identitas, diagnosis, daftar obat beserta
jam minum, edukasi, tanda bahaya khusus pasien, fasilitas tindak lanjut, serta jadwal
kontrol. Modul ini juga menerbitkan akun akses bagi pasien atau keluarganya dan
menghitung skor risiko rawat ulang.

### 5.2 Modul Puskesmas

Dasbor prioritas harian, penerimaan pasien dari rumah sakit, penugasan kader, triage
peringatan klinis, pengelolaan obat dan perubahan terapi, respons permintaan kontrol
dipercepat, pembuatan rujukan ke rumah sakit, pelaporan, serta penutupan dan pembukaan
kembali kasus.

### 5.3 Modul Kader

Daftar pasien binaan, formulir kunjungan rumah berisi pengukuran tekanan darah, gula
darah, kepatuhan obat, dan penapisan tanda bahaya, penandaan status kunjungan, serta
pengajuan eskalasi.

### 5.4 Modul Pasien dan Keluarga

Ringkasan jadwal kontrol, konfirmasi minum obat harian, formulir periksa mandiri,
riwayat pemeriksaan, materi edukasi yang menyesuaikan kondisi, permintaan kontrol
dipercepat, dan pengingat otomatis pada perangkat.

### 5.5 Modul Alur Kerja dan Administrasi

Pemantauan perpindahan kasus antar aktor, log sinkronisasi, pengelolaan akun beserta
peran, impor akun massal, dan audit log yang dapat disaring.

## 6. Algoritma Inti

Bagian ini merupakan muatan substantif ciptaan.

### 6.1 Stratifikasi Risiko Rawat Ulang

Program menghitung skor dari empat komponen: lama rawat inap, sifat masuk rawat,
komorbiditas, dan jumlah kunjungan gawat darurat dalam enam bulan terakhir. Skor total
diterjemahkan menjadi tiga tingkat risiko yang menentukan intensitas pemantauan: tinggi
untuk skor sepuluh ke atas, sedang untuk lima sampai sembilan, dan rendah untuk di bawah lima.

### 6.2 Mesin Penilaian Klinis Otomatis

Setiap kali data klinis baru masuk — dari kader, pasien, maupun petugas Puskesmas —
program menjalankan serangkaian aturan dan menerbitkan peringatan berjenjang dua tingkat,
merah dan kuning. Aturan mencakup tekanan darah, gula darah sewaktu dan puasa, kolesterol,
gejala bahaya yang dilaporkan, serta kepatuhan minum obat. Setiap peringatan membawa
tindakan yang disarankan, sasaran eskalasi, dan daftar penerima pemberitahuan.

Rincian ambang beserta pembahasan keterbatasannya disajikan pada dokumen
[Algoritma Klinis Alert](STC_ALGORITMA_KLINIS_ALERT_v1.md).

### 6.3 Penjadwalan Pengingat pada Perangkat

Program menyusun pengingat lokal di ponsel pasien: pengingat minum obat harian yang
dibangkitkan dari jam pada setiap obat, pengingat kontrol satu hari sebelumnya, dan
pengingat pada hari kontrol. Penjadwalan dilakukan ulang setiap regimen atau jadwal
berubah, dan bekerja tanpa memerlukan koneksi internet.

### 6.4 Kosakata Gejala Terpusat

Teks gejala dipakai sebagai nilai yang dicocokkan mesin penilaian. Program menyimpannya
pada satu berkas rujukan tunggal sehingga formulir pasien, formulir kader, dan mesin
aturan tidak dapat menyimpang satu sama lain.

## 7. Arsitektur dan Teknologi

| Lapis | Teknologi |
|---|---|
| Antarmuka | React 19, Vite 6, Tailwind CSS 3.4 |
| Aplikasi Android | Capacitor 8, minimum Android 7.0, target API 36 |
| Peladen aplikasi | Node.js 24, Express 4, validasi skema dengan zod |
| Basis data | PostgreSQL 16 dengan skema terpisah dan berkas migrasi berurutan |
| Keamanan | Token akses dan penyegaran, pembatasan peran per rute, jejak audit |
| Pengujian | Vitest dan supertest, termasuk 42 kasus uji black box |

Diagram arsitektur dan spesifikasi peladen disajikan pada dokumen
[Spesifikasi Sistem](STC_SPESIFIKASI_SISTEM_v1.md).

## 8. Struktur Kode Sumber

Lampiran kode sumber memuat **136 berkas** dengan total **28.196 baris**, disusun mengikuti
urutan pembacaan berikut.

| Kelompok | Berkas | Baris |
|---|---|---|
| Konfigurasi proyek | 5 | 185 |
| Backend — titik masuk | 2 | 84 |
| Backend — basis data dan migrasi | 31 | 658 |
| Backend — rute | 9 | 165 |
| Backend — kontroler | 8 | 804 |
| Backend — layanan | 14 | 4.157 |
| Backend — validator dan middleware | 11 | 587 |
| Frontend — inti aplikasi | 4 | 2.309 |
| Frontend — pustaka bersama | 7 | 1.588 |
| Frontend — modul antarmuka | 42 | 17.485 |
| Android | 3 | 174 |
| **Jumlah** | **136** | **28.196** |

Tidak diikutkan: pustaka pihak ketiga, hasil build, berkas konfigurasi rahasia, dan
berkas pengujian.

## 9. Cara Kerja Program Secara Ringkas

1. Rumah sakit mengisi rencana pulang dan mengirim serah terima digital.
2. Puskesmas memverifikasi penerimaan, menetapkan intensitas pemantauan menurut skor risiko, dan menugaskan kader.
3. Kader melakukan kunjungan rumah dan mengirim hasil pengukuran.
4. Pasien dan keluarga mengonfirmasi obat serta mengirim hasil periksa mandiri.
5. Setiap data baru dinilai otomatis; peringatan diterbitkan bila melewati ambang.
6. Puskesmas menindaklanjuti peringatan, mempercepat kontrol, atau merujuk ke rumah sakit.
7. Kasus ditutup setelah masa transisi, dan dibuka kembali bila muncul peringatan baru.

## 10. Lingkungan Operasi

| Aspek | Ketentuan |
|---|---|
| Aplikasi web | Peramban modern melalui HTTPS |
| Aplikasi Android | Android 7.0 ke atas |
| Peladen | Ubuntu 24.04, Node.js 24, PostgreSQL 16, nginx 1.24 |
| Jaringan | Internet seluler pada wilayah kerja Puskesmas |

## 11. Daftar Lampiran

| Berkas | Isi |
|---|---|
| STC_LISTING_KODE_SUMBER.pdf | Listing kode sumber lengkap, 477 halaman |
| STC_DAFTAR_BERKAS_KODE.pdf | Daftar berkas beserta jumlah baris dan nomor halaman |
| Buku-Manual-STC-A5.pdf | Buku manual penggunaan |
| STC_SPESIFIKASI_SISTEM_v1.pdf | Spesifikasi sistem dan infrastruktur |
| STC_ALGORITMA_KLINIS_ALERT_v1.pdf | Algoritma klinis peringatan |
| STC_PENGUJIAN_BLACKBOX_v1.pdf | Laporan pengujian fungsional |

## 12. Pernyataan Orisinalitas

Yang bertanda tangan di bawah ini menyatakan bahwa ciptaan berjudul **Subang Transisi Care
(STC)** merupakan hasil karya sendiri, tidak meniru ciptaan pihak lain, dan tidak melanggar
hak kekayaan intelektual siapa pun. Pustaka pihak ketiga yang digunakan merupakan
perangkat lunak sumber terbuka dengan lisensi yang mengizinkan pemanfaatan sebagaimana
tercantum pada berkas konfigurasi proyek.

| | |
|---|---|
| Nama | |
| Tanggal | |
| Tanda tangan | |
