# Paket Kesiapan Simulasi Terbatas Sistem STC

| | |
|---|---|
| **Dokumen** | Catatan perbaikan prototipe, status kesiapan, dan skenario simulasi terbatas |
| **Versi sistem** | STC 1.0.1 dengan perbaikan pra-validasi |
| **Tanggal** | 4 Desember 2026 |
| **Status kesiapan** | **Belum siap** — empat penghalang pada Bab 3 harus diselesaikan lebih dulu |
| **Pembaruan** | 4 Desember 2026: perbaikan kelompok pertama (PV-05 s.d. PV-09) |
| **Penyusun** | Tim Peneliti STC |

> **Urutan yang benar.** Perbaikan pada Bab 2 berasal dari kesepakatan workshop, isu yang
> telah terdokumentasi, dan temuan **simulasi penilaian pakar berbasis AI**, **bukan dari
> penilaian pakar yang sebenarnya**, karena penilaian pakar belum dilakukan. Temuan simulasi
> hanya dipakai untuk perbaikan non-klinis (keamanan masukan data, tampilan, dan istilah);
> perubahan ambang dan aturan klinis menunggu keputusan pakar nyata (lihat Bab 2.2). Perbaikan berdasarkan rekomendasi pakar menyusul setelah lembar validasi
> dikembalikan dan laporan validasi dibangkitkan dari nilai yang sebenarnya.

---

## 1. Alur Menuju Simulasi Terbatas

| Tahap | Kegiatan | Keluaran | Status |
|---|---|---|---|
| 1 | Perbaikan pra-validasi | Prototipe yang menegakkan kesepakatan workshop | Selesai |
| 2 | Validasi isi oleh delapan pakar | Lembar instrumen terisi | Menunggu pakar |
| 3 | Pengolahan nilai | Laporan validasi pakar: I-CVI, S-CVI, k*, V Aiken, saran | Otomatis setelah tahap 2 |
| 4 | Perbaikan sesuai rekomendasi pakar | Prototipe revisi dan catatan perubahan | Setelah tahap 3 |
| 5 | Penyiapan lingkungan simulasi | Staging dapat diakses, cadangan data aktif | Belum |
| 6 | Simulasi terbatas | Lembar observasi skenario | Setelah tahap 4 dan 5 |

## 2. Perbaikan Pra-Validasi

### 2.1 Perbaikan yang Sudah Diterapkan

| Kode | Perubahan | Dasar | Bukti |
|---|---|---|---|
| PV-01 | Alert hanya dapat ditutup dengan catatan tindakan minimal 10 karakter; sistem merekam siapa yang menutup dan kapan; alert yang sudah ditutup tidak dapat ditutup ulang | Kesepakatan workshop Pekan 5 dan SOP transisi perawatan | Kasus uji BB-D8, BB-D9, BB-E6, BB-E7; migrasi `028_alert_resolution_note.sql` |
| PV-02 | Dialog penutupan alert dengan pilihan tindakan cepat. Tombol "Tandai Semua Selesai" tidak lagi menutup seluruh alert pasien sekali klik tanpa catatan | Sama dengan PV-01 | Gambar C5 pada instrumen validasi |
| PV-03 | Formulir kader memisahkan "Lemas/lelah berlebihan" sebagai gejala penyerta; daftar gejala bahaya kini sama persis dengan enam pemicu alert merah | Isu I-8 pada dokumen algoritma klinis | Gambar C3 pada instrumen validasi |
| PV-04 | Kosakata gejala terpusat sehingga formulir pasien, formulir kader, dan mesin aturan tidak dapat menyimpang | Isu I-2 | 16 kasus uji `cdss.test.js` |
| PV-05 | **Batas nilai wajar dan cek ulang nilai ekstrem.** Isian di luar rentang alat ukur (mis. sistolik 1800, GDS 5) dan sistolik yang tidak lebih besar dari diastolik ditolak dengan pesan yang menyebut rentangnya. Nilai sah tetapi ekstrem (sistolik ≥180 atau <90, diastolik ≥120 atau <50, GDS ≥300 atau <70, GDP >200 atau <70) memunculkan permintaan periksa ulang pada dialog konfirmasi pasien dan kader. Batas yang sama ditegakkan di server | Simulasi AI butir C12 (P8, P1) | BB-E8, BB-E9, BB-E10, BB-E11; `clinicalRanges.test.js` (5 kasus); gambar `pasien-cekulang.png` |
| PV-06 | **Nilai yang tidak diukur tidak lagi diisi nilai lama.** Sebelumnya GDS kosong pada periksa mandiri dan kunjungan kader diisi otomatis dengan GDS terakhir pasien, sehingga riwayat tampak seperti hasil ukur baru dan alert gula darah dapat terbit ulang tanpa pengukuran. Kini kolom kosong dicatat sebagai tidak diukur; riwayat dan grafik menampilkan "-" | Bug yang ditemukan saat mengerjakan PV-05 | BB-C18, BB-C19, BB-D10; migrasi `029_measured_values_and_alert_time.sql` |
| PV-07 | **Lama menunggu alert terbuka.** Setiap kartu alert menampilkan sudah berapa lama alert menunggu dan menandai merah bila melewati batas respons (MERAH 1 jam, KUNING 24 jam). Dasbor menampilkan jumlah alert yang lewat batas. Waktu dihitung dalam **jam kalender** agar alert yang masuk di luar jam kerja tetap tampak menunggu | Simulasi AI butir C8 (P8); TK-6 pada blueprint | BB-D11 (waktu terbit tersimpan); `alertTiming.test.js`; gambar `puskesmas-alert.png` |
| PV-08 | **Penanda episode perburukan.** Pasien dengan ≥3 alert dalam rentang 24 jam yang masih memiliki alert terbuka diberi penanda pada kartu alert, dan dialog penutupan mengingatkan agar alert tidak ditutup satu per satu tanpa asesmen menyeluruh | Simulasi AI butir B15 (P8); aturan respons nomor 4 pada algoritma klinis | `alertTiming.test.js`; gambar `puskesmas-tutup.png` |
| PV-09 | **Istilah Inggris diganti** pada aplikasi pasien, kader, dan Puskesmas: "follow-up" → tindak lanjut/kontrol lanjutan, "RS discharge" → resep pulang RS/saat pulang, "visit" → kunjungan, "assignment" → penugasan, "screening" → penapisan, "dashboard kader" → ringkasan kader. Nilai data di basis data tidak diubah; hanya teks yang dibaca pengguna | Simulasi AI butir C3 (P5) | `labelTampilan.test.js`; gambar `pasien-beranda.png` |

Hasil pengujian setelah perbaikan: 111 kasus uji backend dan 41 kasus uji frontend lolos;
laporan pengujian black box memuat 54 kasus, seluruhnya valid.

**APK perlu dibangun ulang.** PV-05, PV-06, dan PV-09 berada di aplikasi MySTC dan STC Kader.
Selama HP peserta masih memakai APK lama, aplikasi tetap mengirim nilai lama untuk kolom yang
kosong (server kini menolak nilai di luar batas wajar, tetapi tidak dapat membedakan nilai
lama yang dikirim ulang dari hasil ukur baru). Pasang APK baru pada semua HP simulasi.

### 2.2 Temuan Simulasi yang Menunggu Keputusan Pakar

Temuan berikut menyangkut ambang atau alur klinis sehingga **sengaja tidak diubah** sebelum
ada keputusan pakar yang sebenarnya.

| Butir | Temuan | Mengapa ditunda |
|---|---|---|
| B8 | Kolesterol ≥240 memicu alert MERAH, padahal tidak memerlukan respons dalam 1 jam | Perubahan tingkat alert adalah keputusan klinis |
| B13 | Bengkak dan muntah berulang belum memicu alert | Penambahan pemicu harus disepakati klinisi |
| B10 | Tanda stroke (wajah mencong, lengan lemah, bicara pelo) belum menjadi gejala bahaya | Sama dengan B13 |
| B2 | Hipertensi emergensi dan urgensi belum dibedakan | Membutuhkan kriteria kerusakan organ target dari klinisi |
| A9 | Alert MERAH di luar jam kerja tidak memiliki penanggap | Membutuhkan keputusan organisasi (petugas piket, PSC 119) |

## 3. Penghalang Kesiapan

| Kode | Penghalang | Dampak bila diabaikan | Penyelesaian |
|---|---|---|---|
| H-1 | **Belum ada cadangan basis data** | Data simulasi dan data pasien hilang tanpa jalan pulih bila disk rusak | Jalankan `tools/ops/pasang-cadangan-db.sh` di server; skrip sekaligus menguji pemulihan |
| H-2 | **Domain staging belum memiliki catatan DNS** | HP peserta tidak dapat membuka staging; simulasi terpaksa memakai data produksi | Tambahkan catatan A `staging` dan `staging-api` ke 76.13.193.100, aktifkan vhost dan sertifikat, lalu jalankan `tools/ops/deploy-staging.sh` |
| H-3 | **Validasi pakar belum dilakukan** | Simulasi menguji prototipe yang belum disahkan isinya | Bagikan instrumen kepada delapan pakar |
| H-4 | **Persetujuan etik dan persetujuan setelah penjelasan** | Pelibatan pasien nyata tanpa izin etik melanggar ketentuan penelitian kesehatan | Ajukan atau pastikan izin etik mencakup tahap simulasi; bila belum, simulasi memakai pasien fiktif |

Disarankan, bukan penghalang: penambahan swap 2 GiB melalui `tools/ops/tambah-swap.sh`
serta pengujian notifikasi pada HP Android 13 ke atas.

## 4. Peserta Simulasi yang Diusulkan

| Peran | Jumlah | Catatan |
|---|---|---|
| Dokter dan perawat RS | 2 | Mengisi rencana pulang |
| Perawat Puskesmas | 2 | Verifikasi, triage, penutupan kasus |
| Kader | 3 | Kunjungan dengan aplikasi STC Kader |
| Pasien atau pendamping | 3 | Aplikasi MySTC pada HP masing-masing, termasuk minimal satu HP Android 13 ke atas |
| Pengamat dari tim peneliti | 2 | Mengisi lembar observasi |

Seluruh data pasien pada simulasi memakai **identitas fiktif** kecuali izin etik secara
tegas mencakup pasien nyata.

## 5. Skenario Simulasi

| Kode | Skenario | Pelaku | Hasil yang diharapkan sistem |
|---|---|---|---|
| S1 | Pasien risiko tinggi dipulangkan dengan rencana pulang lengkap | RS | Skor LACE terhitung, pasien muncul di dasbor Puskesmas berstatus menunggu asesmen |
| S2 | Puskesmas memverifikasi penerimaan dan menugaskan kader | Puskesmas | Status menjadi tindak lanjut berjalan; pasien muncul di daftar kader |
| S3 | Kader mengukur tensi 186/104 saat kunjungan | Kader | Alert MERAH terbit; Puskesmas melihatnya di urutan teratas |
| S4 | Puskesmas menindaklanjuti S3 dan menutup alert | Puskesmas | Kartu alert menampilkan lama menunggu; penutupan ditolak tanpa catatan; berhasil dengan catatan; nama penutup dan waktu tercatat |
| S5 | Pasien mengirim periksa mandiri: sistolik 85 dengan keluhan lemas | Pasien | Alert KUNING hipotensi simptomatik terbit |
| S6 | Pasien mengirim GDS 65 | Pasien | Dialog meminta periksa ulang; setelah dikonfirmasi, alert MERAH hipoglikemia terbit dan keluarga menerima arahan asupan manis |
| S7 | Pasien mengajukan kontrol dipercepat, Puskesmas menjadwalkan ulang | Pasien, Puskesmas | Permintaan tercatat; jadwal baru tampil di aplikasi pasien |
| S8 | Pengingat obat dan kontrol H-1 berbunyi pada HP pasien | Pasien | Notifikasi muncul pada jam yang dijadwalkan, termasuk di Android 13 ke atas |
| S9 | Uji batas kewenangan: kader dan pasien mencoba tindakan di luar perannya | Kader, pasien | Tindakan tidak tersedia atau ditolak sistem |
| S10 | Puskesmas menutup kasus setelah syarat terpenuhi | Puskesmas | Status kasus ditutup; periksa mandiri berikutnya tetap tersimpan |
| S11 | Kader salah ketik sistolik 1860, lalu mengirim tanpa mengisi GDS | Kader | Isian 1860 ditolak dengan pesan rentang; setelah diperbaiki, riwayat mencatat GDS kosong, bukan GDS lama |
| S12 | Satu pasien memicu tiga alert dalam sehari | Pasien, Puskesmas | Kartu alert menampilkan penanda episode perburukan; dialog penutupan meminta asesmen menyeluruh |

## 6. Lembar Observasi

Satu lembar untuk setiap skenario.

| Butir | Isian |
|---|---|
| Kode skenario | |
| Pelaku dan perangkat | |
| Waktu mulai dan selesai | |
| Berhasil tanpa bantuan / berhasil dengan bantuan / gagal | |
| Langkah yang membingungkan | |
| Galat atau pesan sistem yang muncul | |
| Kesesuaian hasil dengan yang diharapkan | |
| Catatan pengamat | |

## 7. Kriteria Keberhasilan Simulasi

1. Seluruh dua belas skenario dapat diselesaikan tanpa galat yang menghentikan alur.
2. Sekurang-kurangnya sepuluh skenario diselesaikan peserta tanpa bantuan pengamat.
3. Setiap alert MERAH pada skenario dicatat waktu responsnya, sebagai data awal indikator waktu respons.
4. Pengingat obat terbukti berbunyi pada sekurang-kurangnya satu HP Android 13 ke atas.
5. Tidak ada data peserta simulasi yang tercampur dengan data layanan produksi.
