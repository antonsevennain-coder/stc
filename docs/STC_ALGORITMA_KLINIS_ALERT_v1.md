# Algoritma Klinis Sistem Alert STC — Versi 1 (Awal)

| | |
|---|---|
| **Dokumen** | Algoritma Klinis Sistem Alert (CDSS) STC |
| **Versi** | 1.0 (draf awal) |
| **Tanggal** | 16 Agustus 2026 |
| **Status** | Draf — **wajib divalidasi dan disahkan oleh dokter penanggung jawab** sebelum dipakai sebagai acuan layanan |
| **Acuan implementasi** | `backend/src/services/cdss.js`, `Frontend/src/app/helpers.js`, `Frontend/src/app/constants.js` |

> **Peringatan penggunaan.** Alert STC adalah **alat bantu triage**, bukan diagnosis dan
> bukan pengganti penilaian klinis. Tidak adanya alert **tidak berarti** pasien aman.
> Setiap tindakan tetap ditentukan oleh tenaga kesehatan setelah verifikasi langsung.

---

## 1. Kedudukan dalam Alur

Algoritma ini dijalankan pada **TK-5** dalam
[Blueprint Model Operasional](STC_BLUEPRINT_MODEL_OPERASIONAL.md), yaitu setiap kali
data klinis baru masuk ke sistem.

Terdapat dua lapis penilaian yang berbeda tujuan:

| Lapis | Kapan dihitung | Fungsi |
|---|---|---|
| **Stratifikasi risiko LACE** | Satu kali saat discharge (dapat diperbarui) | Menentukan intensitas pemantauan |
| **Alert CDSS** | Setiap input data klinis baru | Menentukan tindakan segera |

## 2. Sumber Data dan Titik Masuk

| Sumber | Pengirim | Variabel yang dinilai |
|---|---|---|
| Kunjungan kader | Kader | Sistolik, diastolik, GDS, GDP, kolesterol, kepatuhan obat, gejala bahaya |
| Periksa mandiri | Pasien / keluarga | Sistolik, diastolik, GDS, GDP, kolesterol, kepatuhan obat, keluhan |
| Tindak lanjut Puskesmas | Tenaga kesehatan | Seluruh variabel di atas |

## 3. Stratifikasi Risiko — Skor LACE

Empat komponen dijumlahkan menjadi skor total.

**L — Lama rawat inap (Length of stay)**

| Lama rawat | Poin |
|---|---|
| <1 hari | 0 |
| 1 hari | 1 |
| 2 hari | 2 |
| 3 hari | 3 |
| 4–6 hari | 4 |
| 7–13 hari | 5 |
| ≥14 hari | 6 |

**A — Sifat masuk rawat (Acuity)**

| Kondisi | Poin |
|---|---|
| Rawat inap akut/darurat | 3 |
| Observasi atau terencana/elektif | 0 |

**C — Komorbiditas**

| Kondisi | Poin |
|---|---|
| Tidak ada komorbid bermakna | 0 |
| DM tanpa komplikasi, stroke, riwayat MI, PVD, atau tukak lambung | 1 |
| Penyakit hati ringan, DM dengan kerusakan organ, CHF, PPOK, kanker, atau CKD sedang–berat | 2 |
| Demensia, penyakit jaringan ikat, atau autoimun | 3 |
| Penyakit hati sedang–berat atau HIV | 4 |
| Kanker metastatik | 6 |

**E — Kunjungan IGD 6 bulan terakhir**

| Jumlah kunjungan | Poin |
|---|---|
| 0 / 1 / 2 / 3 / ≥4 | 0 / 1 / 2 / 3 / 4 |

**Interpretasi skor total**

| Skor | Label risiko | Konsekuensi pemantauan (usulan) |
|---|---|---|
| ≥10 | **TINGGI** | Kunjungan kader ≤3 hari; kontrol lebih awal; fasilitas rujukan diarahkan ke layanan rawat inap |
| 5–9 | **SEDANG** | Kunjungan kader ≤7 hari; kontrol sesuai jadwal |
| <5 | **RENDAH** | Monitoring rutin Posbindu |

## 4. Aturan Alert CDSS

Setiap aturan menghasilkan alert dengan **level**, **jenis tindakan**, **target eskalasi**,
dan **penerima notifikasi**. Beberapa alert dapat muncul bersamaan dari satu input.

### 4.1 Tekanan darah

Dievaluasi berurutan; aturan pertama yang terpenuhi yang dipakai.

| No | Kondisi | Level | Tindakan | Eskalasi | Penerima |
|---|---|---|---|---|---|
| TD-1 | Sistolik ≥180 **atau** diastolik ≥120 | **MERAH** | Rujuk IGD segera, aktifkan respons emergensi keluarga | IGD/RS | Koordinator Puskesmas, kader, keluarga |
| TD-2 | Sistolik ≥160 **atau** diastolik ≥100 | KUNING | Telepon pasien, pastikan obat diminum teratur, evaluasi kepatuhan | Monitoring Puskesmas | Kader |
| TD-3 | Sistolik <90 **dan** ada gejala pusing berputar/pingsan atau lemas berlebihan | KUNING | Monitor ketat, evaluasi dosis obat, nilai ulang gejala | Monitoring Puskesmas | Kader |

### 4.2 Gula darah

| No | Kondisi | Level | Tindakan | Eskalasi | Penerima |
|---|---|---|---|---|---|
| GD-1 | GDS ≥300 **atau** GDP >200 | **MERAH** | Rujuk segera ke RS untuk stabilisasi | RS | Koordinator Puskesmas, kader, keluarga |
| GD-2 | GDS ≥250 **atau** GDP >160 | KUNING | Telepon pasien, evaluasi kepatuhan diet, obat, dan kontrol | Monitoring Puskesmas | Kader |
| GD-3 | GDS <70 (dan >0) | **MERAH** | Instruksikan asupan manis segera; siapkan rujukan bila gejala menetap | Kader/keluarga | Kader, keluarga |

### 4.3 Kolesterol total

| No | Kondisi | Level | Tindakan | Eskalasi | Penerima |
|---|---|---|---|---|---|
| KO-1 | Kolesterol ≥240 mg/dL | **MERAH** \* | Jadwalkan evaluasi klinis prioritas, review diet dan terapi lipid | Monitoring Puskesmas/Poli | Koordinator Puskesmas, kader |
| KO-2 | Kolesterol 200–239 mg/dL | KUNING | Perkuat edukasi diet dan aktivitas, rencanakan evaluasi ulang | Monitoring Puskesmas | Kader |

\* Lihat Bab 8 — penetapan level MERAH untuk kolesterol perlu ditinjau ulang.

### 4.4 Gejala bahaya

| No | Kondisi | Level | Tindakan | Eskalasi | Penerima |
|---|---|---|---|---|---|
| GJ-1 | Dilaporkan ≥1 gejala bahaya | **MERAH** | Pertimbangkan rujukan RS bila gejala terkonfirmasi saat asesmen | RS/IGD | Koordinator Puskesmas, kader, keluarga |

Daftar gejala bahaya yang memicu MERAH ada **enam**: nyeri dada; sesak napas; pusing
berputar/pingsan; luka tidak sembuh; penglihatan kabur mendadak; kesemutan parah/lumpuh.
Ditambah **warning sign personal** yang ditetapkan RS pada e-discharge untuk pasien tersebut.

**"Lemas/lelah berlebihan" tidak termasuk daftar ini.** Gejala tersebut hanya bermakna
bersama tensi rendah melalui aturan TD-3; dilaporkan sendirian pada tensi normal, ia tidak
memicu alert apa pun. Lihat isu I-8.

### 4.5 Kepatuhan obat

| No | Kondisi | Level | Tindakan | Eskalasi | Penerima |
|---|---|---|---|---|---|
| KP-1 | Pasien menyatakan tidak minum obat | KUNING | Konseling kepatuhan; pastikan ketersediaan obat di rumah | Monitoring Puskesmas | Kader |

Alasan ketidakpatuhan dicatat dan ikut ditampilkan pada alert.

## 5. Diagram Keputusan

Diagram dipecah per jalur agar terbaca pada halaman A5. Versi utuh dalam satu gambar —
ketiga jalur penilaian sampai penentuan prioritas respons — tersedia di
`docs/gambar/alur-klinis-alert-STC.png`.

**5.1 Jalur tekanan darah**

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 480}} }%%
flowchart TD
    A[Data tekanan darah masuk] --> B{Sistolik ≥180<br/>atau diastolik ≥120}
    B -->|Ya| B1[MERAH TD-1<br/>rujuk IGD segera]
    B -->|Tidak| C{Sistolik ≥160<br/>atau diastolik ≥100}
    C -->|Ya| C1[KUNING TD-2<br/>telepon pasien, cek kepatuhan]
    C -->|Tidak| D{Sistolik kurang dari 90<br/>disertai pusing atau lemas}
    D -->|Ya| D1[KUNING TD-3<br/>evaluasi dosis obat]
    D -->|Tidak| E[Tanpa alert tekanan darah]
    classDef merah fill:#fee2e2,stroke:#dc2626,stroke-width:2px,color:#7f1d1d
    classDef kuning fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef aman fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef tk fill:#f0fdfa,stroke:#0d9488,stroke-width:2px,color:#134e4a
    class B1 merah
    class C1,D1 kuning
    class E aman
```

**5.2 Jalur gula darah**

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 480}} }%%
flowchart TD
    A[Data gula darah masuk] --> B{GDS ≥300<br/>atau GDP di atas 200}
    B -->|Ya| B1[MERAH GD-1<br/>rujuk RS untuk stabilisasi]
    B -->|Tidak| C{GDS ≥250<br/>atau GDP di atas 160}
    C -->|Ya| C1[KUNING GD-2<br/>evaluasi diet dan obat]
    C -->|Tidak| D{GDS kurang dari 70}
    D -->|Ya| D1[MERAH GD-3<br/>asupan manis segera]
    D -->|Tidak| E[Tanpa alert gula darah]
    classDef merah fill:#fee2e2,stroke:#dc2626,stroke-width:2px,color:#7f1d1d
    classDef kuning fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef aman fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef tk fill:#f0fdfa,stroke:#0d9488,stroke-width:2px,color:#134e4a
    class B1,D1 merah
    class C1 kuning
    class E aman
```

**5.3 Jalur kolesterol, gejala, dan kepatuhan**

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 480}} }%%
flowchart TD
    A[Kolesterol, gejala, kepatuhan] --> B{Kolesterol ≥240}
    B -->|Ya| B1[MERAH KO-1<br/>evaluasi klinis prioritas]
    B -->|Tidak| C{Kolesterol 200 sampai 239}
    C -->|Ya| C1[KUNING KO-2<br/>perkuat edukasi]
    A --> D{Ada gejala bahaya}
    D -->|Ya| D1[MERAH GJ-1<br/>pertimbangkan rujukan]
    A --> E{Obat tidak diminum}
    E -->|Ya| E1[KUNING KP-1<br/>konseling kepatuhan]
    classDef merah fill:#fee2e2,stroke:#dc2626,stroke-width:2px,color:#7f1d1d
    classDef kuning fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef aman fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef tk fill:#f0fdfa,stroke:#0d9488,stroke-width:2px,color:#134e4a
    class B1,D1 merah
    class C1,E1 kuning
```

**5.4 Penentuan prioritas respons**

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 480}} }%%
flowchart TD
    A[Kumpulan alert satu pasien] --> B{Ada alert MERAH}
    B -->|Ya| C[Respons maksimal 1 jam kerja<br/>oleh tenaga kesehatan Puskesmas]
    B -->|Tidak| D{Ada alert KUNING}
    D -->|Ya| E[Respons maksimal 1x24 jam kerja]
    D -->|Tidak| F[Lanjut monitoring rutin]
    C --> G{Alert ≥3 dalam 24 jam}
    E --> G
    G -->|Ya| H[Tangani sebagai satu episode perburukan]
    classDef merah fill:#fee2e2,stroke:#dc2626,stroke-width:2px,color:#7f1d1d
    classDef kuning fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef aman fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef tk fill:#f0fdfa,stroke:#0d9488,stroke-width:2px,color:#134e4a
    class F aman
```


## 6. Prioritas Bila Banyak Alert Muncul Bersamaan

1. Alert **MERAH** dengan tindakan rujukan (TD-1, GD-1, GJ-1) ditangani lebih dahulu.
2. Alert **MERAH** hipoglikemia (GD-3) ditangani serentak — tindakan dapat dimulai oleh
   kader/keluarga sambil menunggu tenaga kesehatan.
3. Alert **KUNING** klinis (TD-2, TD-3, GD-2) mendahului alert kepatuhan dan kolesterol.
4. Bila satu pasien memunculkan ≥3 alert dalam 24 jam, tangani sebagai **satu episode
   perburukan** — jangan ditutup satu per satu tanpa asesmen menyeluruh.

## 7. Siklus Hidup Alert dan SLA

| Tahap | Ketentuan |
|---|---|
| Terbit | Sistem membuat alert berstatus `OPEN` disertai tindakan yang disarankan |
| Notifikasi | Diteruskan ke penerima sesuai aturan; pasien melihat versi ringkas |
| Respons | MERAH ≤1 jam kerja; KUNING ≤1×24 jam kerja |
| Verifikasi | Tenaga kesehatan menghubungi pasien/keluarga atau menugaskan kunjungan kader |
| Penutupan | Status `RESOLVED` disertai catatan tindakan; menutup tanpa catatan dilarang |
| Eskalasi | Bila hasil verifikasi memburuk → rujukan RS (`PENDING_CONFIRMATION` → `SENT` → `ACCEPTED_BY_HOSPITAL`) |

## 8. Isu yang Memerlukan Keputusan Klinis

Temuan berikut berasal dari penelaahan langsung terhadap implementasi dan **harus
diputuskan sebelum versi ini disahkan**.

| No | Temuan | Dampak | Usulan |
|---|---|---|---|
| I-1 | Kolesterol ≥240 mg/dL diberi level **MERAH**, setara hipertensi emergensi dan hipoglikemia, padahal tindakannya hanya evaluasi terjadwal | Kelelahan alert; prioritas triage kabur | Turunkan menjadi KUNING, atau buat level ketiga (mis. "prioritas terjadwal") |
| I-2 | ~~Aturan hipotensi simptomatik (TD-3) mencari **"Lemas/lelah berlebihan"**, sedangkan formulir pasien menyediakan **"Lemas berlebih"**~~ | ~~Laporan lemas dari pasien tidak pernah memicu TD-3~~ | **Sudah diperbaiki 25 Agustus 2026.** Kosakata gejala dipusatkan pada satu berkas dan dikunci test regresi |
| I-3 | Formulir pasien memuat "Mual atau muntah" dan "Bengkak kaki" yang tidak ada dalam daftar gejala bahaya | Gejala tersebut tidak memicu alert apa pun | Tetapkan apakah keduanya bermakna klinis; bila ya, masukkan ke aturan GJ-1 |
| I-4 | Hipoglikemia hanya dinilai dari GDS; GDP rendah tidak dievaluasi | Hipoglikemia puasa dapat terlewat | Tambahkan ambang GDP rendah bila relevan secara klinis |
| I-5 | Tidak ada penilaian nadi, suhu, saturasi, dan berat badan | Perburukan gagal jantung/infeksi dapat terlewat | Tetapkan variabel tambahan yang wajib untuk kohort tertentu |
| I-6 | Ambang berlaku seragam untuk semua pasien | Pasien lansia atau dengan target tekanan darah individual dapat over/under-triage | Pertimbangkan ambang personal pada e-discharge |
| I-7 | Tidak ada aturan berbasis tren (mis. kenaikan TD tiga kali berturut-turut) | Perburukan bertahap tidak terdeteksi | Rencanakan aturan berbasis rangkaian data untuk versi 2 |
| I-8 | Formulir kader menampilkan "Lemas/lelah berlebihan" berjajar dengan gejala bahaya lain, padahal gejala ini tidak pernah memicu MERAH secara mandiri | Kader dapat mengira laporannya sudah cukup untuk memanggil respons cepat | Tetapkan: masukkan ke daftar gejala bahaya, atau pisahkan tampilannya sebagai "gejala penyerta" |

## 9. Batasan Versi 1

1. Seluruh ambang bersifat **statis dan tunggal**, tanpa penyesuaian usia, kehamilan, atau komorbiditas.
2. Sistem tidak memverifikasi kebenaran alat ukur di lapangan; kesalahan tensimeter atau glukometer akan diteruskan apa adanya.
3. Alert tidak dikirim melalui SMS atau panggilan; penerima harus membuka aplikasi. Pengingat otomatis di perangkat pasien hanya untuk obat dan jadwal kontrol.
4. Belum ada uji sensitivitas dan spesifisitas terhadap luaran klinis nyata.
