# Laporan Pengujian Black Box Sistem STC

| | |
|---|---|
| **Dokumen** | Laporan Pengujian Black Box API STC |
| **Versi** | 1.0 |
| **Waktu eksekusi** | 4 Desember 2026, pukul 21:01 |
| **Objek uji** | REST API STC (backend) melalui antarmuka HTTP |
| **Metode** | Black box: partisi ekuivalensi, nilai batas, tabel keputusan, transisi status |
| **Hasil** | 54 dari 54 kasus uji valid |

> Seluruh kasus uji dijalankan otomatis dan hasil pada tabel di bawah dibangkitkan
> langsung dari keluaran eksekusi. Pengujian menyentuh sistem hanya lewat request
> HTTP, tanpa memanggil fungsi internal dan tanpa memeriksa basis data.

---

## 1. Ringkasan Hasil

| Kelompok | Aspek yang diuji | Teknik | Jumlah | Valid | Tidak valid |
|---|---|---|---|---|---|
| A | Autentikasi | Partisi ekuivalensi | 7 | 7 | 0 |
| B | Otorisasi peran | Tabel keputusan | 6 | 6 | 0 |
| C | Ambang klinis CDSS | Analisis nilai batas | 19 | 19 | 0 |
| D | Transisi status | Pengujian transisi status | 11 | 11 | 0 |
| E | Validasi masukan | Partisi tidak valid | 11 | 11 | 0 |
| | **Total** | | **54** | **54** | **0** |

## 2. Rincian Kasus Uji

### A. Autentikasi

Teknik: Partisi ekuivalensi.

| Kode | Skenario | Hasil yang diharapkan | Kesimpulan |
|---|---|---|---|
| BB-A1 | Login dengan username dan password benar | 200 dan token akses diterbitkan | Valid |
| BB-A2 | Login dengan password salah | 401 dan tidak ada token | Valid |
| BB-A3 | Login dengan username tidak terdaftar | 401 | Valid |
| BB-A4 | Login dengan body kosong | 400 karena gagal validasi | Valid |
| BB-A5 | Akses endpoint terlindungi tanpa token | 401 | Valid |
| BB-A6 | Akses endpoint dengan token palsu | 401 | Valid |
| BB-A7 | Ambil identitas dengan token sah | 200 dan identitas sesuai akun | Valid |

### B. Otorisasi peran

Teknik: Tabel keputusan.

| Kode | Skenario | Hasil yang diharapkan | Kesimpulan |
|---|---|---|---|
| BB-B1 | Kader membuat discharge planning | 403 ditolak | Valid |
| BB-B2 | Pasien mengubah status workflow | 403 ditolak | Valid |
| BB-B3 | Petugas Puskesmas membuka audit log | 403 ditolak | Valid |
| BB-B4 | Petugas RS menutup alert | 403 ditolak | Valid |
| BB-B5 | Admin STC membuat discharge planning | 403 ditolak | Valid |
| BB-B6 | Petugas Puskesmas membuka dasbor | 200 diizinkan | Valid |

### C. Ambang klinis CDSS

Teknik: Analisis nilai batas.

| Kode | Skenario | Hasil yang diharapkan | Kesimpulan |
|---|---|---|---|
| BB-C1 | Sistolik 179 (satu di bawah ambang) | tidak terbit alert hipertensi emergensi | Valid |
| BB-C2 | Sistolik 180 (tepat di ambang) | terbit alert MERAH hipertensi emergensi | Valid |
| BB-C3 | Diastolik 120 (tepat di ambang) | terbit alert MERAH hipertensi emergensi | Valid |
| BB-C4 | Sistolik 159 (satu di bawah ambang) | tidak terbit alert tekanan darah tinggi | Valid |
| BB-C5 | Sistolik 160 (tepat di ambang) | terbit alert KUNING tekanan darah tinggi | Valid |
| BB-C6 | Sistolik 89 disertai keluhan lemas | terbit alert KUNING hipotensi simptomatik | Valid |
| BB-C7 | Sistolik 89 tanpa keluhan penyerta | tidak terbit alert hipotensi | Valid |
| BB-C8 | GDS 299 | terbit alert KUNING gula darah tinggi, bukan MERAH | Valid |
| BB-C9 | GDS 300 (tepat di ambang) | terbit alert MERAH hiperglikemia berat | Valid |
| BB-C10 | GDS 70 (tepat di ambang bawah) | tidak terbit alert hipoglikemia | Valid |
| BB-C11 | GDS 69 | terbit alert MERAH hipoglikemia | Valid |
| BB-C12 | Kolesterol 199 | tidak terbit alert kolesterol | Valid |
| BB-C13 | Kolesterol 239 | terbit alert KUNING kolesterol borderline | Valid |
| BB-C14 | Kolesterol 240 | terbit alert kolesterol tinggi | Valid |
| BB-C15 | Gejala bahaya nyeri dada pada tanda vital normal | terbit alert MERAH komplikasi | Valid |
| BB-C16 | Pasien menyatakan tidak minum obat | terbit alert KUNING kepatuhan | Valid |
| BB-C17 | Seluruh nilai dalam rentang aman | tidak terbit alert apa pun | Valid |
| BB-C18 | GDS tidak diukur setelah sebelumnya 320 | tidak terbit ulang alert gula darah | Valid |
| BB-C19 | Kolesterol tidak diukur setelah sebelumnya 250 | tidak terbit ulang alert kolesterol | Valid |

### D. Transisi status

Teknik: Pengujian transisi status.

| Kode | Skenario | Hasil yang diharapkan | Kesimpulan |
|---|---|---|---|
| BB-D1 | Pasien mengajukan kontrol dipercepat | status permintaan menjadi REQUESTED | Valid |
| BB-D2 | Puskesmas menerima permintaan | status berubah menjadi ACCEPTED | Valid |
| BB-D3 | Puskesmas merespons permintaan yang sudah selesai | ditolak dengan galat | Valid |
| BB-D4 | Kader menandai kunjungan selesai | status kunjungan menjadi SUDAH_DIKUNJUNGI | Valid |
| BB-D5 | Kader menandai kunjungan perlu eskalasi | status menjadi PERLU_ESKALASI | Valid |
| BB-D6 | Puskesmas menutup kasus | status workflow menjadi closed | Valid |
| BB-D7 | Pasien tetap dapat mengirim periksa mandiri setelah kasus ditutup | 200 dan data tersimpan | Valid |
| BB-D8 | Puskesmas menutup alert disertai catatan tindakan | status RESOLVED, catatan dan penutup tercatat | Valid |
| BB-D9 | Menutup alert yang sudah ditutup | 409 ditolak | Valid |
| BB-D10 | Riwayat vital saat GDS tidak diukur | GDS tercatat kosong, bukan disalin dari nilai lama | Valid |
| BB-D11 | Alert baru diterbitkan | membawa waktu terbit yang dapat dibaca | Valid |

### E. Validasi masukan

Teknik: Partisi tidak valid.

| Kode | Skenario | Hasil yang diharapkan | Kesimpulan |
|---|---|---|---|
| BB-E1 | Kirim evaluasi dengan sistolik berupa teks | 400 gagal validasi | Valid |
| BB-E2 | Kirim evaluasi untuk pasien yang tidak ada | 404 | Valid |
| BB-E3 | Buat discharge tanpa field wajib | 400 gagal validasi | Valid |
| BB-E4 | Tutup alert dengan id tidak dikenal | 404 | Valid |
| BB-E5 | Ajukan kontrol dipercepat tanpa alasan | 400 gagal validasi | Valid |
| BB-E6 | Tutup alert tanpa catatan tindakan | 400 ditolak | Valid |
| BB-E7 | Tutup alert dengan catatan kurang dari 10 karakter | 400 ditolak | Valid |
| BB-E8 | Sistolik 1800 akibat salah ketik | 400 ditolak dengan pesan batas wajar | Valid |
| BB-E9 | Sistolik lebih kecil dari diastolik (angka tertukar) | 400 ditolak | Valid |
| BB-E10 | GDS dikirim kosong atau 0 | 200 diterima sebagai tidak diukur | Valid |
| BB-E11 | GDS 5 di bawah batas wajar alat ukur | 400 ditolak | Valid |

## 3. Cakupan dan Batasan

Sudah tercakup:

- Autentikasi dan penolakan akses tanpa token yang sah.
- Matriks kewenangan peran terhadap endpoint klinis dan administratif.
- Seluruh ambang klinis CDSS diuji pada titik batas dan satu langkah di sekitarnya.
- Transisi status kontrol dipercepat, kunjungan kader, dan penutupan kasus.
- Penolakan masukan tidak valid pada endpoint utama.

Belum tercakup dan memerlukan pengujian terpisah:

- Antarmuka pengguna aplikasi web dan Android (pengujian black box tingkat UI).
- Notifikasi lokal pengingat obat dan kontrol pada perangkat Android.
- Uji beban, keamanan penetrasi, dan pemulihan setelah gangguan.
- Perilaku pada basis data produksi; pengujian ini memakai basis data uji dalam memori.
