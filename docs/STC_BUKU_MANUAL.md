# Buku Manual STC

Dokumen ini adalah panduan penggunaan harian aplikasi STC (Subang Transisi Care) untuk seluruh peran pengguna.

## 1. Tujuan Sistem

STC dipakai untuk mengelola transisi layanan pasien dari rumah sakit ke layanan lanjutan, memantau tindak lanjut klinis, mengoordinasikan kader, mendukung monitoring mandiri pasien, dan memberi visibilitas workflow lintas aktor.

Fungsi utama sistem:

1. Mencatat discharge planning pasien dari RS.
2. Mengirim serah terima data klinis ke Puskesmas.
3. Memantau alert klinis dan tindak lanjut pasca-pulang.
4. Mengatur koordinasi kunjungan kader.
5. Mendukung self-check dan kepatuhan obat pasien.
6. Menyediakan audit trail dan monitoring workflow untuk admin.

## 2. Peran Pengguna

Hak akses utama di STC:

1. `superadmin`: akses penuh ke modul RS, Puskesmas, Kader, Pasien, Workflow, dan Admin.
2. `admin`: akses ke modul Workflow dan Admin.
3. `rs`: akses ke modul RS.
4. `puskesmas`: akses ke modul Puskesmas.
5. `kader`: akses ke modul Kader.
6. `pasien`: akses ke modul Pasien.

## 3. Aturan Umum Penggunaan

1. Gunakan akun sesuai peran. Akun pasien hanya untuk aplikasi pasien, dan akun kader hanya untuk aplikasi kader.
2. Setelah reset atau pembuatan akun baru, pengguna wajib mengganti password saat login pertama.
3. Dilarang berbagi akun antar petugas.
4. Semua input klinis harus diisi berdasarkan sumber data yang valid: resume medis, pemeriksaan langsung, atau hasil monitoring yang dapat dipertanggungjawabkan.
5. Jika data belum pasti, jangan mengarang. Tunda simpan final atau beri tindak lanjut manual sesuai SOP.

## 4. Data Klinis yang Digunakan

Data klinis yang saat ini dipakai di STC meliputi:

1. Identitas pasien: NIK, nama, jenis kelamin, umur, nomor telepon, alamat, pendamping.
2. Data discharge: diagnosis utama, diagnosis sekunder, ringkasan edukasi, follow-up facility, jadwal kontrol.
3. Tanda vital dan parameter klinis: sistolik, diastolik, GDS, GDP, HbA1c, kolesterol, nadi, berat badan.
4. Risiko klinis: skor LACE, level risiko, warning signs, status workflow.
5. Obat dan kepatuhan: daftar obat pulang, tracker konsumsi obat, perubahan terapi, status aktif/nonaktif.
6. Koordinasi: assignment kader, outreach Puskesmas, rujukan RS, sync log, audit log.

Catatan operasional:

1. `GDS` dan `GDP` adalah kolom terpisah dan tidak boleh dipertukarkan.
2. `HbA1c` tersedia untuk konteks klinis yang membutuhkan kontrol glikemik longitudinal.
3. `Kolesterol` dapat diisi sebagai pemeriksaan opsional dan dapat berkontribusi pada warning klinis.
4. `Jenis kelamin` wajib diisi bila tersedia pada sumber identitas pasien.

## 5. Alur Umum Penggunaan STC

Urutan kerja umum sistem:

1. RS membuat discharge planning dan resume pulang.
2. Sistem menyimpan episode discharge pasien.
3. Puskesmas menerima pasien pada antrean monitoring dan tindak lanjut.
4. Puskesmas menilai risiko, alert, kebutuhan outreach, assignment kader, atau rujukan lanjut.
5. Kader menjalankan kunjungan lapangan atau follow-up sesuai assignment.
6. Pasien melakukan self-check, memantau obat, dan mengajukan kontrol dipercepat bila perlu.
7. Admin memantau workflow, user management, dan audit log.

## 6. Login dan Akses Awal

Langkah login:

1. Buka aplikasi web atau APK sesuai peran.
2. Masukkan username dan password.
3. Klik tombol masuk.
4. Jika diminta ganti password, isi password lama, password baru, dan konfirmasi password baru.
5. Setelah berhasil, modul yang tampil mengikuti hak akses akun.

Bila login gagal:

1. Periksa huruf besar atau kecil pada password.
2. Pastikan akun masih aktif.
3. Pastikan akun membuka aplikasi yang sesuai peran.
4. Hubungi admin unit atau admin STC bila akun terkunci atau lupa password.

## 7. Manual Modul RS

Modul RS dipakai untuk discharge planning, resume pulang, pemantauan antrean rujukan, dan rekap discharge.

Menu utama Modul RS:

1. `Dasbor`
2. `Form E-Discharge Planning`
3. `Daftar Pasien/Discharge`
4. `Antrean Rujukan`
5. `Laporan`
6. `Pengaturan Profil`

### 7.1 Mengisi Discharge Planning Baru

Langkah kerja:

1. Buka menu `Form E-Discharge Planning`.
2. Isi identitas pasien: NIK, nama, jenis kelamin, umur, telepon, dan alamat.
3. Isi diagnosis utama dan detail klinis.
4. Isi tanda vital dan data klinis: sistolik, diastolik, GDS, GDP, HbA1c, kolesterol bila ada.
5. Isi komponen risiko dan LACE sesuai kondisi pasien.
6. Isi pendamping atau caregiver.
7. Pilih fasilitas tindak lanjut dan jadwal kontrol.
8. Lengkapi checklist discharge dan checklist edukasi.
9. Isi daftar obat pulang dan warning signs.
10. Simpan discharge.
11. Tinjau ringkasan dan cetak resume bila diperlukan.

Hal yang wajib dicek sebelum simpan:

1. Alamat domisili cukup lengkap.
2. Fasilitas follow-up sudah dipilih.
3. Pendamping atau keluarga tercatat.
4. Jadwal kontrol tersedia.
5. Warning signs relevan dengan kondisi pasien.
6. Obat pulang cocok dengan resume klinis.

### 7.2 Menggunakan Data Arsip untuk Discharge Baru

Fitur ini dipakai bila pasien yang sama menjalani discharge baru.

Langkah:

1. Buka menu `Daftar Pasien/Discharge`.
2. Cari pasien pada arsip resume.
3. Klik `Buat Discharge Baru`.
4. Sistem akan memprefill identitas dan data penting dari resume arsip.
5. Koreksi data yang berubah pada episode baru.
6. Simpan discharge baru.

Catatan:

1. Setiap discharge baru membuat episode baru pasien pada sistem.
2. Jangan menimpa episode lama bila yang dimaksud adalah perawatan baru.

### 7.3 Melihat Resume Pasien Lama

1. Buka `Daftar Pasien/Discharge`.
2. Cari pasien berdasarkan nama, NIK, atau data terkait.
3. Klik `Lihat Resume`.
4. Tinjau identitas, ringkasan discharge, obat, warning signs, dan follow-up.

### 7.4 Mengelola Antrean Rujukan

Menu `Antrean Rujukan` dipakai oleh RS tujuan untuk merespons rujukan masuk.

Langkah:

1. Buka `Antrean Rujukan`.
2. Prioritaskan entri yang statusnya `PENDING_CONFIRMATION`.
3. Perhatikan badge SLA yang mendekati habis atau overdue.
4. Tinjau detail rujukan dan respons yang sesuai.
5. Simpan status respons sesuai hasil koordinasi.

### 7.5 Melihat Laporan RS

1. Buka `Laporan`.
2. Gunakan filter bila diperlukan.
3. Tinjau rekap discharge, follow-up, dan status workflow.
4. Cetak atau gunakan untuk rapat monitoring unit.

### 7.6 Mengatur Profil Unit RS

Di menu `Pengaturan Profil`, petugas dapat memperbarui identitas profil kerja seperti nama tampilan, jabatan, unit, dan preferensi kerja tertentu.

## 8. Manual Modul Puskesmas

Modul Puskesmas dipakai untuk menerima transisi pasien, menilai alert, menjalankan outreach, mengatur kader, mengelola terapi, dan mengendalikan rujukan lanjut.

Menu utama Modul Puskesmas:

1. `Dasbor`
2. `Pasien & Tindak Lanjut`
3. `Alert & Rujukan`
4. `Rujukan RS`
5. `Laporan`
6. `Pengaturan Profil`

Fungsi tambahan yang juga digunakan di modul ini:

1. sinkronisasi log workflow
2. koordinasi pasien
3. assignment kader
4. detail pasien dengan riwayat resume discharge

### 8.1 Membaca Dasbor Puskesmas

Dasbor menampilkan ringkasan:

1. pasien aktif
2. pasien mendesak
3. alert aktif
4. antrean kontrol dipercepat beserta SLA respons
5. sync gagal
6. akses cepat ke pasien, alert, dan rujukan

Gunakan dasbor untuk menentukan prioritas kerja harian.

### 8.2 Mengelola Pasien dan Tindak Lanjut

Menu `Pasien & Tindak Lanjut` adalah area kerja inti Puskesmas.

Langkah kerja:

1. Buka menu `Pasien & Tindak Lanjut`.
2. Gunakan filter risiko, fokus, LACE, alert, status koordinasi, dan tanggal bila perlu.
3. Pilih pasien untuk membuka detail.
4. Tinjau data klinis terakhir, alert aktif, riwayat sinkronisasi, dan riwayat discharge.
5. Isi formulir outreach atau telemonitoring.
6. Perbarui status workflow sesuai progres pasien.
7. Jika perlu, assign pasien ke kader.
8. Jika perlu, buat perubahan terapi atau perbarui obat.

Catatan penting:

1. Tampilan pasien dikelompokkan per identitas pasien.
2. Semua episode discharge tetap disimpan.
3. Riwayat resume lama tampil dalam satu detail pasien agar longitudinal review lebih mudah.

### 8.3 Menangani Alert

Menu `Alert & Rujukan` dipakai untuk triage alert.

Langkah:

1. Buka `Alert & Rujukan`.
2. Prioritaskan alert merah lebih dulu.
3. Tinjau recommended action dan escalation target.
4. Lakukan asesmen klinis, outreach, atau rujukan sesuai hasil evaluasi.
5. Resolve alert jika tindakan sudah selesai dan alasan penutupan jelas.

Prinsip triage:

1. `MERAH`: tangani segera, pertimbangkan IGD atau RS.
2. `KUNING`: evaluasi cepat dan follow-up terarah.
3. `OPEN`: berarti masih butuh tindakan.
4. Jangan menutup alert hanya untuk merapikan tampilan.

### 8.4 Merespons Permintaan Kontrol Dipercepat

Pasien atau kader dapat mengirim permintaan kontrol dipercepat.

Langkah:

1. Tinjau antrean kontrol dipercepat dari dashboard atau detail pasien.
2. Periksa alasan permintaan, tanggal yang diusulkan, dan kondisi klinis.
3. Tentukan respons:
   a. diterima
   b. dijadwalkan ulang
   c. diarahkan sebagai rujukan RS
4. Simpan keputusan dan pastikan pasien memperoleh instruksi lanjutan.

### 8.5 Assignment Kader

1. Buka detail pasien.
2. Pilih kader yang sesuai unit atau wilayah.
3. Simpan assignment.
4. Pastikan tindak lanjut muncul pada modul kader.
5. Lakukan reassign bila wilayah atau kapasitas berubah.

### 8.6 Mengelola Obat dan Terapi

Puskesmas dapat:

1. menambah perubahan terapi
2. memperbarui data obat aktif
3. menghentikan obat tertentu
4. mengaktifkan kembali obat yang sebelumnya dihentikan

Gunakan fitur ini hanya berdasarkan keputusan klinis yang valid dan terdokumentasi.

### 8.7 Mengelola Rujukan RS

Menu `Rujukan RS` dipakai untuk memantau rujukan aktif dan respons rumah sakit tujuan.

Langkah:

1. Buka `Rujukan RS`.
2. Tinjau status tiap rujukan.
3. Pantau respons rumah sakit.
4. Gunakan riwayat respons untuk evaluasi koordinasi.

### 8.8 Menutup atau Membuka Ulang Kasus

Kasus dapat ditutup bila tindak lanjut selesai dan pasien stabil.

Namun, setelah closed:

1. self-check baru dapat memicu review manual
2. self-check tertentu dapat memicu reopen otomatis
3. aktivitas baru setelah closed tetap tercatat pada monitoring

## 9. Manual Modul Kader

Modul kader dipakai pada perangkat mobile atau web untuk menjalankan kunjungan lapangan dan melaporkan hasil follow-up.

Menu utama kader:

1. `Beranda`
2. `Kunjungan`
3. `Riwayat`

### 9.1 Beranda Kader

Beranda menampilkan:

1. pasien prioritas
2. assignment baru
3. kontrol hari ini
4. kunjungan terlewat
5. pasien yang perlu eskalasi

Gunakan filter antrean agar prioritas lapangan jelas.

### 9.2 Mengisi Kunjungan

Langkah:

1. Buka menu `Kunjungan`.
2. Pilih pasien.
3. Isi hasil pemantauan: sistolik, diastolik, GDS, GDP, kolesterol bila ada, nadi, berat badan, gejala, dan catatan.
4. Isi kepatuhan obat. Bila ada obat tidak diminum, isi alasan.
5. Tentukan hasil kunjungan:
   a. belum dikunjungi
   b. sudah dikunjungi
   c. perlu eskalasi
6. Simpan hasil.

Gunakan status `perlu eskalasi` bila ada gejala bahaya atau kondisi di luar kapasitas tindak lanjut kader.

### 9.3 Melihat Riwayat Kader

1. Buka `Riwayat`.
2. Pilih pasien atau entri kunjungan.
3. Tinjau detail gejala, tindakan, dan warning signs.

### 9.4 Mengajukan Kontrol Dipercepat dari Kader

1. Buka pasien yang membutuhkan percepatan kontrol.
2. Isi alasan dan tanggal preferensi bila ada.
3. Kirim permintaan.
4. Pantau hasil respons dari Puskesmas.

## 10. Manual Modul Pasien

Modul pasien dipakai untuk self-monitoring dan kepatuhan pengobatan.

Menu utama pasien:

1. `Beranda`
2. `Periksa`
3. `Riwayat`

### 10.1 Beranda Pasien

Beranda menampilkan:

1. ringkasan jadwal kontrol
2. ringkasan obat hari ini
3. edukasi dinamis
4. status alert atau notifikasi backend
5. ringkasan pemeriksaan terakhir

### 10.2 Mengisi Self-Check

Langkah:

1. Buka menu `Periksa`.
2. Isi tekanan darah, GDS, GDP bila ada, kolesterol bila ada, kepatuhan, gejala, dan catatan.
3. Simpan atau submit self-check.
4. Tunggu notifikasi tindak lanjut bila sistem atau Puskesmas mendeteksi perhatian klinis.

Catatan:

1. Draft self-check dapat tersimpan.
2. Data yang dikirim dapat memicu alert atau reopen workflow bila kasus sudah pernah closed.

### 10.3 Menandai Obat Sudah Diminum

1. Buka obat pada beranda pasien.
2. Tandai obat yang sudah diminum hari ini.
3. Gunakan fitur ini setiap hari agar Puskesmas dapat melihat kepatuhan.

### 10.4 Mengajukan Kontrol Dipercepat

1. Gunakan menu atau dialog permintaan kontrol dipercepat.
2. Isi alasan permintaan dan tanggal preferensi.
3. Kirim permintaan.
4. Pantau status: diproses, diterima, dijadwalkan ulang, atau dirujuk.

### 10.5 Melihat Riwayat

Menu `Riwayat` menampilkan:

1. riwayat self-check
2. instruksi tindak lanjut
3. sinyal alert backend
4. histori pengobatan atau monitoring

## 11. Manual Modul Workflow

Modul Workflow dipakai admin untuk melihat integrasi lintas aktor.

Menu utama workflow:

1. `Overview`
2. `Feed`
3. `Pasien`

### 11.1 Overview

Menampilkan metrik inti:

1. total sinkronisasi
2. aktor unik
3. total alert
4. alert merah
5. pasien aktif
6. rujukan pending

### 11.2 Feed

Feed dipakai untuk melihat sync log dan memfilter sumber aktivitas, misalnya RS, Puskesmas, Kader, atau sistem.

### 11.3 Pasien

Tab pasien dipakai untuk melihat status workflow tiap pasien dan posisi prosesnya.

## 12. Manual Modul Admin

Modul Admin dipakai oleh `superadmin`, `admin`, dan unit admin tertentu sesuai hak akses.

Fungsi utama:

1. kelola user
2. import user via CSV
3. perbarui profil institusi admin
4. hapus atau nonaktifkan user sesuai kewenangan
5. lihat audit log

### 12.1 Membuat User Baru

1. Buka modul Admin.
2. Isi username, nama tampilan, password, role, jabatan, unit, dan parameter lain yang relevan.
3. Aktifkan `must change password` untuk akun baru.
4. Simpan.

### 12.2 Import CSV User

1. Unduh template CSV.
2. Isi data sesuai kolom template.
3. Upload file CSV.
4. Tinjau jumlah baris yang terdeteksi.
5. Jalankan import.

### 12.3 Audit Log

Gunakan filter tanggal, status, dan prefix aksi untuk menelusuri aktivitas `auth.*`, `user.*`, `patient.*`, atau `workflow.*`.

## 13. Notifikasi dan Status Sistem

Notifikasi pada setiap modul membantu memprioritaskan kerja. Prinsip pembacaan notifikasi:

1. `danger`: butuh respons cepat.
2. `warning`: perlu cek dalam waktu dekat.
3. `info`: informasi operasional atau pengingat.
4. notifikasi yang dibuka akan dianggap sudah dibaca sesuai mekanisme modul.

## 14. Kesalahan Umum yang Harus Dihindari

1. Mengisi GDS pada kolom GDP atau sebaliknya.
2. Menutup alert tanpa tindakan yang jelas.
3. Membuat discharge baru untuk episode lama tanpa verifikasi identitas.
4. Menggunakan akun bersama.
5. Menghapus konteks klinis penting hanya untuk merapikan tampilan.
6. Menetapkan kader tanpa memastikan unit atau wilayah yang sesuai.
7. Melakukan perubahan terapi tanpa dasar klinis yang terdokumentasi.

## 15. Checklist Harian Pengguna

Checklist RS:

1. Tinjau dasbor.
2. Pastikan discharge hari ini lengkap.
3. Tinjau antrean rujukan.

Checklist Puskesmas:

1. Tinjau alert merah dan kuning.
2. Tinjau pasien baru dari RS.
3. Respons antrean kontrol dipercepat.
4. Pantau sync gagal.

Checklist Kader:

1. Cek assignment baru.
2. Tinjau kunjungan overdue.
3. Laporkan kunjungan selesai hari ini.

Checklist Pasien:

1. Tandai obat diminum.
2. Isi self-check bila diminta atau bila ada gejala.
3. Cek jadwal kontrol.

Checklist Admin:

1. Pantau workflow.
2. Tinjau audit log penting.
3. Kelola user yang baru, reset, atau nonaktif.

## 16. Penutup

STC harus dipakai sebagai sistem koordinasi klinis, bukan sekadar arsip data. Ketepatan input, disiplin follow-up, dan penggunaan peran yang benar akan menentukan kualitas transisi layanan pasien.