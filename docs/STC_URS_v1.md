# Spesifikasi Kebutuhan Pengguna (URS) Sistem STC

| | |
|---|---|
| **Dokumen** | User Requirement Specification — Subang Transisi Care |
| **Versi** | 1.0 (draf) |
| **Tanggal** | 25 Agustus 2026 |
| **Sifat dokumen** | **As-built** — disusun dari sistem yang sudah berjalan, belum divalidasi ke pengguna |
| **Objek** | STC v1.0.1: aplikasi web, MySTC (pasien), STC Kader |
| **Penyusun** | Minanton, S.Kep., Ns., M.Kep. |

> **Peringatan penting tentang sifat dokumen ini.** URS pada umumnya disusun **sebelum**
> sistem dibangun, dari hasil penggalian kebutuhan bersama calon pengguna. Dokumen ini
> disusun dengan arah sebaliknya: kebutuhan dirumuskan dari perilaku sistem yang sudah
> berjalan, kode sumber, dan dokumen operasional yang ada. Karena itu dokumen ini sah
> dipakai sebagai **rekaman kebutuhan yang telah dipenuhi sistem**, tetapi **belum boleh
> diklaim mewakili suara pengguna** sampai Bab 9 ditandatangani oleh perwakilan RS,
> Puskesmas, kader, dan pasien/keluarga.

---

## 1. Pendahuluan

### 1.1 Tujuan

Menetapkan kebutuhan pengguna terhadap sistem STC sebagai dasar verifikasi, serah terima
kepada institusi pengguna, dan acuan pengembangan versi berikutnya.

### 1.2 Ruang Lingkup

Mencakup enam peran pengguna (RS, Puskesmas, kader, pasien, keluarga/pendamping, dan
admin/superadmin) pada proses transisi perawatan pasien pasca rawat inap dengan penyakit
kronis di wilayah Kabupaten Subang.

Tidak mencakup: layanan gawat darurat primer, rekam medis intra rawat inap, klaim
pembiayaan, dan pertukaran data dengan SIMRS atau SATUSEHAT.

### 1.3 Definisi dan Singkatan

| Istilah | Arti |
|---|---|
| **URS** | User Requirement Specification, spesifikasi kebutuhan pengguna |
| **CDSS** | Clinical Decision Support System, mesin aturan yang menerbitkan alert |
| **LACE** | Skor risiko rawat ulang: lama rawat, sifat masuk, komorbiditas, kunjungan IGD |
| **E-discharge** | Rencana pulang digital |
| **Alert** | Peringatan otomatis atas nilai atau gejala yang melewati ambang |
| **TK-n** | Titik kontrol klinis pada blueprint operasional |
| **BB-n** | Kode kasus uji pada laporan pengujian black box |

### 1.4 Dokumen Rujukan

| Dokumen | Peran |
|---|---|
| STC_BLUEPRINT_MODEL_OPERASIONAL.md | Alur, peran, dan titik kontrol klinis |
| STC_ALGORITMA_KLINIS_ALERT_v1.md | Ambang klinis dan aturan alert |
| STC_SOP_TRANSISI_PERAWATAN_v1.md | Prosedur kerja per aktor |
| STC_PENGUJIAN_BLACKBOX_v1.md | Bukti pemenuhan kebutuhan |
| Buku Manual STC | Panduan penggunaan |

### 1.5 Prioritas dan Status

| Kode | Arti |
|---|---|
| **W** | Wajib — sistem tidak layak pakai tanpa kebutuhan ini |
| **P** | Penting — sangat dibutuhkan, masih ada cara kerja pengganti |
| **O** | Opsional — peningkatan mutu |
| **Terpenuhi** | Sudah berjalan dan terbukti pada pengujian atau pemeriksaan langsung |
| **Sebagian** | Sudah ada tetapi belum lengkap atau belum terverifikasi |
| **Belum** | Belum tersedia |

## 2. Deskripsi Umum

### 2.1 Perspektif Produk

STC adalah sistem koordinasi transisi perawatan berbasis web dengan dua aplikasi Android
turunan: **MySTC** untuk pasien dan keluarga, serta **STC Kader** untuk kader. Ketiganya
berbagi satu basis data dan satu API.

### 2.2 Karakteristik Pengguna

| Aktor | Latar kompetensi | Perangkat | Pertimbangan khusus |
|---|---|---|---|
| Petugas RS | Tenaga kesehatan terlatih | Komputer ruang rawat | Bekerja di bawah tekanan waktu pemulangan |
| Petugas Puskesmas | Tenaga kesehatan, koordinator PTM/Perkesmas | Komputer dan ponsel | Menangani banyak pasien sekaligus |
| Kader | Awam terlatih, bukan tenaga kesehatan | Ponsel Android pribadi | Bekerja di lapangan, jaringan tidak selalu stabil |
| Pasien | Umumnya lansia, sebagian dengan gangguan penglihatan atau motorik pasca stroke | Ponsel Android | Perlu huruf besar, bahasa awam, langkah sedikit |
| Keluarga/pendamping | Awam | Ponsel Android | Menjadi operator sesungguhnya bagi pasien lansia |
| Admin/Superadmin | Pengelola sistem | Komputer | Tidak berwenang mengambil keputusan klinis |

### 2.3 Lingkungan Operasi

| Aspek | Ketentuan |
|---|---|
| Aplikasi web | Peramban modern, dilayani melalui HTTPS di `stc-subang.tech` |
| Aplikasi Android | Minimum Android 7.0 (API 24), target API 36 |
| API | `api.stc-subang.tech`, autentikasi token |
| Jaringan | Internet seluler di wilayah kerja Puskesmas |

### 2.4 Asumsi dan Ketergantungan

1. Pasien atau pendamping memiliki ponsel Android dan mampu memasang aplikasi.
2. Kader memperoleh tensimeter yang berfungsi dari Puskesmas.
3. RS bersedia mengisi rencana pulang secara digital sebelum pasien meninggalkan rumah sakit.
4. Setiap pasien memiliki satu pendamping keluarga yang dapat dihubungi.
5. Nomor kontak darurat Puskesmas ditetapkan dan diketahui kader serta keluarga.

## 3. Kebutuhan Pengguna — Rumah Sakit

| Kode | Kebutuhan | Prioritas | Status |
|---|---|---|---|
| URS-RS-01 | Menyusun rencana pulang digital berisi identitas, diagnosis, obat, edukasi, dan jadwal kontrol dalam satu formulir | W | Terpenuhi |
| URS-RS-02 | Menghitung skor risiko rawat ulang LACE dari empat komponen dan memperoleh label risiko otomatis | W | Terpenuhi |
| URS-RS-03 | Menetapkan fasilitas tindak lanjut serta tanggal dan jam kontrol | W | Terpenuhi |
| URS-RS-04 | Mencatat tanda bahaya khusus pasien agar ikut dipantau sistem | P | Terpenuhi |
| URS-RS-05 | Menerbitkan akun akses untuk pasien atau keluarga saat pemulangan | W | Terpenuhi |
| URS-RS-06 | Menelusuri kembali daftar dan resume pasien yang pernah dipulangkan | P | Terpenuhi |
| URS-RS-07 | Menerima dan merespons rujukan balik dari Puskesmas | P | Terpenuhi |
| URS-RS-08 | Merekap discharge dan tindak lanjut untuk pelaporan unit | P | Terpenuhi |
| URS-RS-09 | Mengelola profil unit dan preferensi kerja | O | Terpenuhi |
| URS-RS-10 | Tidak dapat mengambil tindakan pada modul di luar kewenangan RS | W | Terpenuhi |

## 4. Kebutuhan Pengguna — Puskesmas

| Kode | Kebutuhan | Prioritas | Status |
|---|---|---|---|
| URS-PKM-01 | Menerima pasien baru dari RS dan menandai verifikasi penerimaan | W | Terpenuhi |
| URS-PKM-02 | Melihat dasbor prioritas harian berisi pasien aktif, kasus mendesak, dan alert terbuka | W | Terpenuhi |
| URS-PKM-03 | Melakukan triage alert dan menutupnya disertai catatan tindakan | W | Terpenuhi |
| URS-PKM-04 | Menugaskan kader sesuai wilayah dan memantau status kunjungan | W | Terpenuhi |
| URS-PKM-05 | Merespons permintaan kontrol dipercepat dengan tiga pilihan: terima, jadwalkan ulang, atau rujuk | W | Terpenuhi |
| URS-PKM-06 | Mengelola daftar obat pasien dan mencatat perubahan terapi | P | Terpenuhi |
| URS-PKM-07 | Membuat rujukan ke RS dan memantau status responsnya | P | Terpenuhi |
| URS-PKM-08 | Menyusun laporan rekap tindak lanjut dan monitoring | P | Terpenuhi |
| URS-PKM-09 | Menutup kasus setelah masa transisi dan membukanya kembali bila muncul alert baru | W | Terpenuhi |
| URS-PKM-10 | Tidak dapat membuka audit log sistem | P | Terpenuhi |

## 5. Kebutuhan Pengguna — Kader

| Kode | Kebutuhan | Prioritas | Status |
|---|---|---|---|
| URS-KDR-01 | Melihat daftar pasien yang ditugaskan beserta fokus kunjungannya | W | Terpenuhi |
| URS-KDR-02 | Mengisi hasil kunjungan rumah: tekanan darah, gula darah, kepatuhan obat, dan gejala | W | Terpenuhi |
| URS-KDR-03 | Menandai status kunjungan: belum dikunjungi, sudah dikunjungi, atau perlu eskalasi | W | Terpenuhi |
| URS-KDR-04 | Mengajukan permintaan kontrol dipercepat saat menemukan perburukan | W | Terpenuhi |
| URS-KDR-05 | Menelusuri riwayat kunjungan dan hasil pemeriksaan sebelumnya | P | Terpenuhi |
| URS-KDR-06 | Menerima formulir dengan bahasa sederhana dan tanpa istilah teknis | W | Terpenuhi |
| URS-KDR-07 | Tidak dapat mengubah terapi maupun membuat rencana pulang | W | Terpenuhi |

## 6. Kebutuhan Pengguna — Pasien dan Keluarga

| Kode | Kebutuhan | Prioritas | Status |
|---|---|---|---|
| URS-PSN-01 | Melihat jadwal kontrol berikutnya beserta fasilitas tujuannya sejak layar pertama | W | Terpenuhi |
| URS-PSN-02 | Mengonfirmasi obat yang sudah diminum setiap hari | W | Terpenuhi |
| URS-PSN-03 | Mengirim hasil periksa mandiri: tensi, gula darah, dan keluhan | W | Terpenuhi |
| URS-PSN-04 | Menerima pengingat minum obat sesuai jam serta pengingat kontrol H-1 dan hari-H | W | Sebagian |
| URS-PSN-05 | Mengajukan kontrol dipercepat bila kondisi memburuk sebelum jadwal | W | Terpenuhi |
| URS-PSN-06 | Melihat riwayat pemeriksaan dan panduan edukasi sesuai kondisinya | P | Terpenuhi |
| URS-PSN-07 | Membaca antarmuka dengan nyaman pada kondisi lansia atau penglihatan menurun | W | Terpenuhi |
| URS-PSN-08 | Memakai aplikasi dengan bahasa sehari-hari, bukan istilah sistem | W | Terpenuhi |
| URS-KEL-01 | Keluarga memperoleh akun pendamping tersendiri untuk mendampingi pasien | W | Terpenuhi |
| URS-KEL-02 | Keluarga dapat mengisi dan mengonfirmasi atas nama pasien yang tidak mampu mengoperasikan ponsel | W | Terpenuhi |
| URS-KEL-03 | Keluarga memperoleh panduan tanda bahaya dan jalur kontak yang jelas | W | Sebagian |
| URS-PSN-09 | Pasien tidak dapat mengubah status klinis atau data medis | W | Terpenuhi |

Catatan status:

- **URS-PSN-04 Sebagian** — penjadwalan pengingat sudah berjalan dan lulus uji logika, tetapi belum diverifikasi berbunyi pada perangkat Android 13 ke atas yang memerlukan izin notifikasi runtime.
- **URS-KEL-03 Sebagian** — panduan sudah tertulis pada SOP transisi perawatan, namun nomor kontak darurat tiap Puskesmas belum ditetapkan sehingga belum dapat ditampilkan di aplikasi.

## 7. Kebutuhan Pengguna — Admin dan Superadmin

| Kode | Kebutuhan | Prioritas | Status |
|---|---|---|---|
| URS-ADM-01 | Membuat, mengubah, menonaktifkan akun, dan menetapkan peran per modul | W | Terpenuhi |
| URS-ADM-02 | Mengimpor akun secara massal melalui berkas CSV bertemplat | P | Terpenuhi |
| URS-ADM-03 | Menelusuri audit log dengan penyaringan aksi, status, dan rentang tanggal | W | Terpenuhi |
| URS-ADM-04 | Memantau alur kerja lintas aktor dan status sinkronisasi data | P | Terpenuhi |
| URS-ADM-05 | Memaksa penggantian kata sandi pada login pertama setelah akun dibuat atau direset | W | Terpenuhi |
| URS-ADM-06 | Tidak dapat melakukan tindakan klinis seperti membuat rencana pulang | W | Terpenuhi |

## 8. Kebutuhan Non-Fungsional

| Kode | Kebutuhan | Prioritas | Status |
|---|---|---|---|
| URS-NF-01 | Setiap akses memerlukan autentikasi, dan sesi kedaluwarsa ditolak | W | Terpenuhi |
| URS-NF-02 | Kewenangan dibatasi per peran pada tingkat server, bukan hanya disembunyikan di antarmuka | W | Terpenuhi |
| URS-NF-03 | Seluruh tindakan penting terekam pada audit log yang tidak dapat diubah pengguna | W | Terpenuhi |
| URS-NF-04 | Masukan tidak valid ditolak disertai pesan yang dapat dimengerti | W | Terpenuhi |
| URS-NF-05 | Aplikasi Android berjalan pada Android 7.0 ke atas | W | Terpenuhi |
| URS-NF-06 | Seluruh antarmuka dan pesan menggunakan bahasa Indonesia | W | Terpenuhi |
| URS-NF-07 | Ukuran huruf pada aplikasi pasien dan kader tidak lebih kecil dari 12 piksel untuk label dan 13–14 piksel untuk isi | W | Terpenuhi |
| URS-NF-08 | Tersedia prosedur kerja manual saat sistem tidak dapat diakses | W | Terpenuhi |
| URS-NF-09 | Lalu lintas data berjalan melalui HTTPS pada domain resmi program | W | Terpenuhi |
| URS-NF-10 | Pengingat pada perangkat pasien tetap muncul tanpa koneksi internet | P | Sebagian |
| URS-NF-11 | Sistem tersedia pada jam kerja layanan dengan prosedur pemulihan terdokumentasi | P | Sebagian |
| URS-NF-12 | Waktu muat halaman utama wajar pada jaringan seluler wilayah kerja | P | Belum diukur |

## 9. Matriks Keterlacakan

Menghubungkan kebutuhan dengan titik kontrol klinis dan bukti pengujian. Kode BB merujuk
pada [laporan pengujian black box](STC_PENGUJIAN_BLACKBOX_v1.md).

| Kebutuhan | Titik kontrol | Bukti pengujian |
|---|---|---|
| URS-RS-01, URS-RS-03 | TK-2 | BB-E3 |
| URS-RS-02 | TK-1 | Pemeriksaan formulir LACE |
| URS-RS-10, URS-ADM-06 | — | BB-B4, BB-B5 |
| URS-PKM-01, URS-PKM-09 | TK-3, TK-7 | BB-D6 |
| URS-PKM-02 | TK-3 | BB-B6 |
| URS-PKM-03 | TK-6 | BB-E4 |
| URS-PKM-05 | TK-6 | BB-D1, BB-D2, BB-D3 |
| URS-PKM-10 | — | BB-B3 |
| URS-KDR-02 | TK-4, TK-5 | BB-C1 s.d. BB-C17 |
| URS-KDR-03 | TK-4 | BB-D4, BB-D5 |
| URS-KDR-07 | — | BB-B1 |
| URS-PSN-03 | TK-5 | BB-C6, BB-D7 |
| URS-PSN-05 | TK-6 | BB-D1, BB-E5 |
| URS-PSN-09 | — | BB-B2 |
| URS-NF-01 | — | BB-A1 s.d. BB-A7 |
| URS-NF-02 | — | BB-B1 s.d. BB-B6 |
| URS-NF-04 | — | BB-E1 s.d. BB-E5 |

## 10. Kebutuhan yang Belum Terpenuhi

| Kode | Kebutuhan | Kondisi saat ini | Tindakan |
|---|---|---|---|
| GAP-01 | Pengingat terbukti berbunyi pada Android 13 ke atas | Baru diuji pada Android 10 yang tidak meminta izin notifikasi | Uji pada perangkat Android 13/14/15 |
| GAP-02 | Nomor kontak darurat Puskesmas tampil di aplikasi | Belum ditetapkan tiap Puskesmas | Kumpulkan dan tampilkan pada modul pasien dan kader |
| GAP-03 | Antarmuka teruji secara black box | Baru API yang diuji otomatis | Susun pengujian tingkat antarmuka |
| GAP-04 | Ambang klinis disahkan penanggung jawab medis | Masih draf, delapan isu terbuka | Rapat pembahasan algoritma alert |
| GAP-05 | Pertukaran data dengan SIMRS dan SATUSEHAT | Belum ada | Kajian interoperabilitas |
| GAP-06 | Waktu tanggap dan ketersediaan terukur | Belum ada data dasar | Pasang pemantauan dan tetapkan target |
| GAP-07 | Aturan alert berbasis tren, bukan hanya nilai tunggal | Belum ada | Rencana versi 2 algoritma |

## 11. Kriteria Penerimaan

Sistem dinyatakan diterima oleh institusi pengguna bila:

1. Seluruh kebutuhan berprioritas **W** berstatus Terpenuhi dan dibuktikan pengujian.
2. Algoritma alert telah disahkan penanggung jawab medis.
3. SOP transisi perawatan telah dibahas dan ditandatangani RS, Puskesmas, dan Dinas Kesehatan.
4. Uji coba terbatas pada sekurangnya satu Puskesmas dan satu RS berjalan tanpa kegagalan alur.
5. Pengguna tiap peran telah menerima pelatihan dan buku manual.

## 12. Lembar Validasi Pengguna

Dokumen ini baru sah mewakili kebutuhan pengguna setelah ditandatangani perwakilan berikut.

| Peran | Nama | Institusi | Tanda tangan | Tanggal |
|---|---|---|---|---|
| Perwakilan RS | | | | |
| Perwakilan Puskesmas | | | | |
| Perwakilan kader | | | | |
| Perwakilan pasien atau keluarga | | | | |
| Penanggung jawab medis | | | | |
| Pengelola sistem | | | | |
