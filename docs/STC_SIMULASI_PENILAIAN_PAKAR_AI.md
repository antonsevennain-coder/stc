# Simulasi Penilaian Pakar oleh AI — Uji Coba Instrumen Validasi STC

| | |
|---|---|
| **Objek validasi** | Blueprint model STC, algoritma klinis sistem alert, tampilan prototipe |
| **Jumlah pakar** | 8 |
| **Jumlah butir** | 41 |
| **Tanggal laporan** | 04-12-2026 |
| **Sumber data** | `isian-SIMULASI-AI.xlsx` |

> **INI BUKAN HASIL VALIDASI PAKAR.** Seluruh nilai dan saran pada dokumen ini
> dihasilkan oleh AI yang memerankan delapan persona pakar. Dokumen ini dipakai untuk
> menguji coba instrumen dan menjaring perbaikan sebelum penilaian pakar sungguhan.
> **Tidak boleh dilaporkan sebagai validasi isi** maupun dikutip sebagai pendapat pakar.

---

## 1. Tujuan

Menilai kesesuaian isi blueprint model STC, algoritma klinis sistem alert, dan tampilan
prototipe menurut panel pakar, serta menghimpun saran perbaikan sebelum simulasi terbatas.

## 2. Metode

### 2.1 Panel Pakar

| Kode | Bidang | Kriteria |
|---|---|---|
| P1 | Klinisi — dokter spesialis penyakit dalam | Menangani pasien DM dan hipertensi, pengalaman sekurang-kurangnya 5 tahun |
| P2 | Klinisi — dokter layanan primer | Dokter Puskesmas yang menangani program rujuk balik dan PTM |
| P3 | Klinisi — perawat rumah sakit | Perawat ruang rawat yang terlibat perencanaan pulang |
| P4 | Klinisi — perawat Puskesmas | Perawat Perkesmas yang menindaklanjuti pasien pasca rawat inap |
| P5 | Klinisi — perawat komunitas | Perawat pembina Posbindu PTM dan kader |
| P6 | Manajemen pelayanan rumah sakit | Manajer pelayanan medis atau kepala unit yang mengatur alur rujukan |
| P7 | Manajemen Puskesmas dan pembiayaan | Pengelola program, mutu layanan, JKN, atau program rujuk balik |
| P8 | Informatika kesehatan | Praktisi atau akademisi sistem informasi kesehatan |

Kriteria umum: pengalaman sekurang-kurangnya lima tahun di bidangnya dan tidak terlibat
sebagai pengembang sistem STC.

### 2.2 Instrumen

Instrumen memuat 41 butir dalam tiga aspek. Setiap butir dinilai pada skala
kesesuaian empat tingkat: 1 tidak sesuai, 2 kurang sesuai, 3 sesuai, dan 4 sangat sesuai.
Pakar menilai secara mandiri tanpa diskusi antarpakar.

### 2.3 Analisis

| Ukuran | Rumus | Kriteria |
|---|---|---|
| I-CVI | Proporsi pakar yang memberi nilai 3 atau 4 | 0,83 untuk 8 pakar (Lynn 1986; Yusoff 2019) |
| Kappa termodifikasi (k*) | (I-CVI − pc) / (1 − pc), pc = C(N,A) × 0,5^N | Di atas 0,74 sangat baik; 0,60–0,74 baik; 0,40–0,59 cukup (Polit, Beck & Owen 2007) |
| S-CVI/Ave | Rerata I-CVI seluruh butir | Sekurang-kurangnya 0,90 (Polit & Beck 2006) |
| S-CVI/UA | Proporsi butir yang disetujui seluruh pakar | Sekurang-kurangnya 0,80 (Yusoff 2019) |
| V Aiken | Σ(r − 1) / [N × (4 − 1)] | Bermakna bila p di bawah 0,05; untuk 8 pakar setara V ≥ 0,750 (Aiken 1985) |

Peluang V Aiken dihitung eksak dari sebaran jumlah skor bila setiap pakar memberi nilai
acak, bukan dibaca dari tabel.

Keputusan per butir: **dipertahankan** bila sekurang-kurangnya 7 dari 8 pakar
memberi nilai 3 atau 4; **revisi kecil** bila kurang satu pakar dari jumlah itu; **revisi besar** bila
separuh pakar atau lebih memberi nilai 3 atau 4; selebihnya **ditinjau ulang**. Setiap revisi
mengacu pada saran tertulis pakar.

## 3. Profil Pakar

| Kode | Bidang | Pendidikan | Pengalaman | Institusi |
|---|---|---|---|---|
| P1 | Klinisi — dokter spesialis penyakit dalam | Simulasi | simulasi | SIMULASI AI — bukan pakar |
| P2 | Klinisi — dokter layanan primer | Simulasi | simulasi | SIMULASI AI — bukan pakar |
| P3 | Klinisi — perawat rumah sakit | Simulasi | simulasi | SIMULASI AI — bukan pakar |
| P4 | Klinisi — perawat Puskesmas | Simulasi | simulasi | SIMULASI AI — bukan pakar |
| P5 | Klinisi — perawat komunitas | Simulasi | simulasi | SIMULASI AI — bukan pakar |
| P6 | Manajemen pelayanan rumah sakit | Simulasi | simulasi | SIMULASI AI — bukan pakar |
| P7 | Manajemen Puskesmas dan pembiayaan | Simulasi | simulasi | SIMULASI AI — bukan pakar |
| P8 | Informatika kesehatan | Simulasi | simulasi | SIMULASI AI — bukan pakar |

## 4. Hasil per Butir

### Aspek A — Blueprint model STC: alur, peran, dan titik kontrol klinis

<!-- lebar-kolom: 7,8,8,9,13,8,10,13 -->
| Kode | Sesuai | I-CVI | k* | Tafsir k* | V Aiken | p | Keputusan |
|---|---|---|---|---|---|---|---|
| A1 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,958 | 0,000 | Dipertahankan |
| A2 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,958 | 0,000 | Dipertahankan |
| A3 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| A4 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| A5 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| A6 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| A7 | 6/8 | 0,75 | 0,72 | Baik | 0,750 | 0,040 | Revisi kecil |
| A8 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| A9 | 5/8 | 0,62 | 0,52 | Cukup | 0,542 | 0,438 | Revisi besar |
| A10 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,958 | 0,000 | Dipertahankan |
| A11 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,958 | 0,000 | Dipertahankan |
| A12 | 6/8 | 0,75 | 0,72 | Baik | 0,750 | 0,040 | Revisi kecil |
| A13 | 7/8 | 0,88 | 0,87 | Sangat baik | 0,833 | 0,007 | Dipertahankan |

### Aspek B — Algoritma klinis sistem alert

<!-- lebar-kolom: 7,8,8,9,13,8,10,13 -->
| Kode | Sesuai | I-CVI | k* | Tafsir k* | V Aiken | p | Keputusan |
|---|---|---|---|---|---|---|---|
| B1 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| B2 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| B3 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,875 | 0,003 | Dipertahankan |
| B4 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| B5 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,958 | 0,000 | Dipertahankan |
| B6 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| B7 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| B8 | 2/8 | 0,25 | 0,16 | Buruk | 0,375 | 0,864 | Tinjau ulang |
| B9 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,875 | 0,003 | Dipertahankan |
| B10 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,833 | 0,007 | Dipertahankan |
| B11 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,875 | 0,003 | Dipertahankan |
| B12 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,958 | 0,000 | Dipertahankan |
| B13 | 4/8 | 0,50 | 0,31 | Buruk | 0,500 | 0,562 | Revisi besar |
| B14 | 7/8 | 0,88 | 0,87 | Sangat baik | 0,625 | 0,218 | Dipertahankan |
| B15 | 7/8 | 0,88 | 0,87 | Sangat baik | 0,875 | 0,003 | Dipertahankan |
| B16 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |

### Aspek C — Tampilan prototipe

<!-- lebar-kolom: 7,8,8,9,13,8,10,13 -->
| Kode | Sesuai | I-CVI | k* | Tafsir k* | V Aiken | p | Keputusan |
|---|---|---|---|---|---|---|---|
| C1 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| C2 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| C3 | 7/8 | 0,88 | 0,87 | Sangat baik | 0,708 | 0,078 | Dipertahankan |
| C4 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| C5 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| C6 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,833 | 0,007 | Dipertahankan |
| C7 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| C8 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,958 | 0,000 | Dipertahankan |
| C9 | 8/8 | 1,00 | 1,00 | Sangat baik | 1,000 | 0,000 | Dipertahankan |
| C10 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| C11 | 8/8 | 1,00 | 1,00 | Sangat baik | 0,917 | 0,001 | Dipertahankan |
| C12 | 7/8 | 0,88 | 0,87 | Sangat baik | 0,708 | 0,078 | Dipertahankan |

## 5. Ringkasan Skala

| Aspek | Butir | S-CVI/Ave | S-CVI/UA | Rerata V Aiken | Memenuhi |
|---|---|---|---|---|---|
| Aspek A | 13 | 0,92 | 0,69 | 0,888 | Belum |
| Aspek B | 16 | 0,91 | 0,75 | 0,844 | Belum |
| Aspek C | 12 | 0,98 | 0,83 | 0,906 | Ya |
| Seluruh instrumen | 41 | 0,93 | 0,76 | 0,876 | Belum |

## 6. Butir yang Perlu Direvisi dan Saran Pakar

### A7 — I-CVI 0,75

TK-4: kunjungan kader paling lama 3 hari untuk risiko tinggi dan 7 hari untuk risiko sedang.

- **P5:** Kader bekerja sukarela dan membina banyak warga. Batas 3 hari untuk risiko tinggi sulit dipenuhi tanpa pembagian beban dan dukungan transport.
- **P7:** Belum ada mekanisme ketika kader tidak dapat berkunjung tepat waktu: siapa yang mengambil alih dan bagaimana sistem mengingatkan.

### A9 — I-CVI 0,62

TK-6: alert MERAH ditanggapi paling lama 1 jam kerja dan KUNING paling lama 1×24 jam kerja oleh tenaga kesehatan Puskesmas.

- **P1:** Alert MERAH adalah kegawatan, tetapi batas responsnya dihitung dalam jam kerja. Alert yang terbit pukul 20.00 atau pada hari libur tidak memiliki penanggap hingga hari kerja berikutnya.
- **P2:** Untuk alert MERAH di luar jam kerja, sistem perlu langsung memberi arahan kepada pasien dan keluarga untuk ke IGD atau menghubungi PSC 119, tanpa menunggu petugas.
- **P4:** Perlu jadwal piket penanggap alert MERAH yang tercatat di sistem, termasuk akhir pekan.

### A12 — I-CVI 0,75

Indikator pemantauan (ketepatan serah terima, cakupan kunjungan, waktu respons alert, kepatuhan kontrol) mengukur keberhasilan model.

- **P6:** Indikator utama yang menjadi alasan program — angka rawat inap ulang 30 hari (data awal 14,8%) — tidak tercantum pada indikator model.
- **P7:** Tambahkan indikator pembiayaan dan kepatuhan pengambilan obat PRB agar manfaat bagi JKN dapat diukur.
- **P1:** Tambahkan indikator kunjungan IGD dalam 30 hari sebagai luaran klinis.

### B8 — I-CVI 0,25

KO-1 MERAH: kolesterol total ≥240 mg/dL, tindakan evaluasi klinis prioritas.

- **P1:** Kolesterol tinggi bukan kegawatan. Menyamakannya dengan hipertensi emergensi dan hipoglikemia mengaburkan prioritas dan menimbulkan kelelahan alert. Jadikan KUNING atau evaluasi terjadwal pada kontrol.
- **P2:** Cukup dijadwalkan untuk evaluasi terapi lipid pada kontrol berikutnya, tidak perlu respons dalam 1 jam.
- **P4:** Bila tetap MERAH, perawat akan menerima banyak alert MERAH yang tidak mendesak dan berisiko terlambat menanggapi yang benar-benar gawat.
- **P6:** Alert MERAH yang tidak mendesak menurunkan kepercayaan petugas terhadap sistem.

### B13 — I-CVI 0,50

Keluhan mual atau muntah dan bengkak kaki cukup dicatat tanpa memicu alert.

- **P1:** Bengkak kaki pada pasien gagal jantung atau penyakit ginjal kronis dapat menandakan kelebihan cairan dan perlu ditindaklanjuti.
- **P2:** Muntah berulang pada pasien pengguna insulin atau sulfonilurea meningkatkan risiko hipoglikemia; sebaiknya memicu alert KUNING.
- **P4:** Kedua keluhan ini sering dilaporkan pasien; bila tidak memicu apa pun, pasien merasa laporannya diabaikan.

### Saran pada butir lain dan saran umum

| Butir | Pakar | Saran |
|---|---|---|
| A1 | P7 | Posbindu PTM tercantum pada rantai layanan hasil workshop, tetapi tidak muncul sebagai simpul dalam alur blueprint. |
| A2 | P5 | Peran keluarga baru berupa akun pendamping; tugasnya dalam alur (misalnya siapa yang mengisi periksa mandiri) belum digambarkan. |
| A4 | P1 | Skor LACE dikembangkan dan divalidasi di luar Indonesia. Perlu rencana kalibrasi pada data pasien RSUD Subang sebelum titik potongnya dipakai untuk keputusan. |
| A6 | P4 | Pasien yang pulang Jumat sore baru terverifikasi Senin. Tetapkan petugas piket atau batas waktu dalam jam kalender untuk risiko tinggi. |
| A10 | P2 | Untuk pasien risiko tinggi, masa transisi 30 hari mungkin terlalu pendek; pertimbangkan 60 sampai 90 hari dengan evaluasi berjenjang. |
| A11 | P8 | Peran admin sistem tidak tercantum pada matriks RACI, padahal admin mengelola akun dan audit. |
| A13 | P8 | Belum ada cadangan basis data dan belum ada batas nilai wajar pada isian klinis. Keduanya memengaruhi keamanan dan integritas data. |
| A13 | P6 | Perlu kebijakan persetujuan pasien atas pemanfaatan datanya dan prosedur bila terjadi kebocoran data. |
| B1 | P1 | Titik potong LACE ≥10 berasal dari studi luar negeri; tandai sebagai sementara sampai ada kalibrasi lokal. |
| B2 | P1 | Bedakan hipertensi emergensi (disertai gejala kerusakan organ) dari hipertensi urgensi (tanpa gejala). Tidak semua tensi ≥180/120 tanpa gejala memerlukan IGD; aturan saat ini berisiko membebani IGD. |
| B2 | P2 | Tambahkan pertanyaan gejala (nyeri kepala hebat, nyeri dada, sesak, gangguan penglihatan, kelemahan satu sisi) untuk menentukan rujuk IGD atau penanganan cepat di Puskesmas. |
| B3 | P2 | Tensi 140–159 yang menetap pada dua pengukuran berturut-turut tidak memicu apa pun. Pertimbangkan alert KUNING berbasis pengukuran berulang. |
| B3 | P4 | Pada draf workshop, ambang KUNING dimulai dari sistolik 140. Bila 160 dipertahankan, alasan klinisnya perlu dicatat. |
| B5 | P2 | Sertakan gejala krisis hiperglikemia — napas cepat dan dalam, haus berlebihan, penurunan kesadaran — sebagai pemicu tambahan. |
| B6 | P1 | GDS 181–249 yang berulang juga perlu perhatian; pertimbangkan aturan berbasis tren. |
| B7 | P1 | Tambahkan tingkat lebih berat: GDS di bawah 54 mg/dL atau penurunan kesadaran harus diperlakukan sebagai kegawatan dengan arahan ke IGD. |
| B9 | P1 | Kolesterol 200–239 cukup menjadi catatan untuk kontrol, tidak perlu alert waktu nyata. |
| B10 | P1 | Tambahkan tanda stroke yang jelas: wajah perot, bicara pelo, dan kelemahan mendadak satu sisi tubuh. SOP keluarga sudah memuatnya, tetapi daftar gejala sistem belum. |
| B10 | P3 | Nyeri dada sebaiknya dirinci (nyeri khas lebih dari 20 menit) agar kader dan pasien tidak ragu mencentang. |
| B11 | P1 | Satu kali tidak minum obat belum tentu ketidakpatuhan. Draf workshop menyebut lebih dari 2 hari; pertimbangkan perhitungan durasi. |
| B11 | P5 | Bila alasannya "obat habis", alert perlu diarahkan ke jalur pengambilan obat PRB, bukan hanya konseling kepatuhan. |
| B12 | P4 | Pemisahan sudah tepat, tetapi kader tetap perlu pelatihan agar memahami arti gejala penyerta. |
| B14 | P8 | Pemberitahuan hanya tampil di dalam aplikasi. Penerima yang tidak sedang membuka aplikasi tidak mengetahui adanya alert; perlu kanal luar seperti SMS atau WhatsApp. |
| B14 | P3 | Perlu kejelasan siapa yang menerima pemberitahuan di luar jam kerja. |
| B15 | P8 | Aturan episode perburukan baru tertulis di dokumen; sistem belum menandai pasien dengan tiga alert dalam 24 jam. |
| B15 | P6 | Tentukan siapa yang berwenang menetapkan sebuah episode perburukan dan tindak lanjutnya. |
| C2 | P3 | Sediakan pilihan ukuran huruf lebih besar untuk pasien pasca stroke dengan gangguan penglihatan atau motorik. |
| C2 | P5 | Tombol konfirmasi obat sebaiknya lebih besar untuk pasien dengan tremor. |
| C3 | P5 | Masih ada istilah Inggris pada beranda pasien, misalnya "Fasilitas follow-up" dan "RS discharge". |
| C3 | P2 | Singkatan GDS dan GDP perlu penjelasan awam, misalnya "gula darah sewaktu". |
| C4 | P3 | Bagian kelengkapan isian dengan persentase dan daftar isian wajib cukup berlapis bagi lansia; sederhanakan. |
| C4 | P5 | Sediakan contoh pengisian tensi agar pasien tidak tertukar antara angka atas dan bawah. |
| C6 | P1 | Untuk pasien DM, inspeksi kaki (kapalan, luka lecet, ulkus) yang diusulkan pada workshop perlu masuk formulir kader. |
| C6 | P4 | Tambahkan isian stok obat di rumah agar risiko putus obat terlihat lebih awal. |
| C8 | P8 | Alert terbuka belum menampilkan berapa lama sudah menunggu, sehingga pelanggaran batas waktu respons tidak terlihat. |
| C10 | P3 | Formulir rencana pulang panjang; sediakan simpan draf agar tidak hilang saat pengisian terputus. |
| C10 | P6 | Waktu pengisian pada jam pemulangan yang sibuk perlu diukur saat simulasi. |
| C11 | P5 | Modul Puskesmas memiliki banyak submenu; sediakan pencarian pasien yang dapat diakses dari mana saja. |
| C12 | P8 | Tidak ada batas nilai wajar pada isian klinis: sistolik 1800 atau GDS 0 akan diterima. Tambahkan rentang wajar dan konfirmasi untuk nilai ekstrem. |
| C12 | P1 | Nilai yang salah ketik dapat memicu alert MERAH palsu; minta konfirmasi sebelum mengirim nilai yang memicu MERAH. |
| UMUM | P1 | Secara klinis model sudah layak diuji terbatas setelah ambang kolesterol, penanganan alert MERAH di luar jam kerja, dan tanda stroke diperbaiki. |
| UMUM | P6 | Ukur beban kerja petugas selama simulasi, terutama jumlah alert per perawat per hari. |
| UMUM | P8 | Sebelum simulasi dengan data apa pun, aktifkan cadangan basis data dan uji pemulihannya. |

## 7. Kesimpulan Pakar

| Pakar | Bidang | Kesimpulan |
|---|---|---|
| P1 | Klinisi — dokter spesialis penyakit dalam | Layak dengan revisi |
| P2 | Klinisi — dokter layanan primer | Layak dengan revisi |
| P3 | Klinisi — perawat rumah sakit | Layak dengan revisi |
| P4 | Klinisi — perawat Puskesmas | Layak dengan revisi |
| P5 | Klinisi — perawat komunitas | Layak dengan revisi |
| P6 | Manajemen pelayanan rumah sakit | Layak dengan revisi |
| P7 | Manajemen Puskesmas dan pembiayaan | Layak dengan revisi |
| P8 | Informatika kesehatan | Layak dengan revisi |

## 8. Keterbatasan Simulasi

1. Kedelapan persona dihasilkan oleh satu model AI, sehingga penilaiannya **tidak independen**. Kesepakatan antarpersona tidak bermakna secara statistik, dan I-CVI, k*, maupun V Aiken pada dokumen ini hanya menguji jalannya perhitungan.
2. Persona tidak memiliki pengalaman praktik nyata di RSUD Subang, Puskesmas Sukarahayu, maupun Posbindu setempat.
3. Penilaian didasarkan pada dokumen dan kode sistem, bukan pada pengamatan penggunaan langsung.
4. Pemakaian yang sah: menguji kejelasan butir instrumen, mengantisipasi butir yang berisiko tidak lolos, dan menjaring perbaikan pra-validasi. Bila disebut dalam laporan penelitian, nyatakan sebagai uji coba instrumen dengan bantuan AI, terpisah dari validasi pakar.

## 9. Rujukan

1. Aiken LR. Three coefficients for analyzing the reliability and validity of ratings. Educational and Psychological Measurement. 1985;45(1):131–142.
2. Lynn MR. Determination and quantification of content validity. Nursing Research. 1986;35(6):382–385. PMID 3640358.
3. Polit DF, Beck CT. The content validity index: are you sure you know what's being reported? Critique and recommendations. Research in Nursing & Health. 2006;29(5):489–497. PMID 16977646.
4. Polit DF, Beck CT, Owen SV. Is the CVI an acceptable indicator of content validity? Appraisal and recommendations. Research in Nursing & Health. 2007;30(4):459–467. PMID 17654487.
5. Yusoff MSB. ABC of content validation and content validity index calculation. Education in Medicine Journal. 2019;11(2):49–54.
