# Blueprint Model STC — Alur, Peran, dan Titik Kontrol Klinis

| | |
|---|---|
| **Dokumen** | Blueprint Model Operasional STC |
| **Versi** | 1.0 (draf) |
| **Tanggal** | 16 Agustus 2026 |
| **Status** | Draf — memerlukan validasi klinis dan pengesahan institusi |
| **Penyusun** | Minanton, S.Kep., Ns., M.Kep. |
| **Acuan sistem** | STC v1.0.1 (`stc-subang.tech`, MySTC & STC Kader) |

> **Hubungan dengan dokumen lain.** Dokumen ini **melengkapi**, bukan menggantikan,
> [STC_MODEL_BLUEPRINT.md](STC_MODEL_BLUEPRINT.md) yang bersifat konseptual-akademik
> (paradigma, landasan teori, proposisi model). Blueprint operasional ini menerjemahkan
> model tersebut menjadi alur kerja, pembagian peran, dan **titik kontrol klinis yang
> dapat diaudit**, seluruhnya diselaraskan dengan perilaku sistem yang benar-benar
> berjalan. Algoritma ambang batas alert dirinci terpisah di
> [STC_ALGORITMA_KLINIS_ALERT_v1.md](STC_ALGORITMA_KLINIS_ALERT_v1.md).

---

## 1. Tujuan

1. Menetapkan alur baku transisi pasien dari rawat inap RS sampai kasus ditutup di Puskesmas.
2. Menegaskan siapa bertanggung jawab atas keputusan klinis pada setiap tahap.
3. Menetapkan **titik kontrol klinis** — momen wajib verifikasi sebelum proses boleh berlanjut.
4. Menjadi dasar penyusunan SOP per aktor dan indikator evaluasi model.

## 2. Ruang Lingkup

Berlaku untuk pasien pasca rawat inap dengan penyakit kronis (fokus awal: stroke,
hipertensi, diabetes melitus) yang dipulangkan dari RS mitra dan ditindaklanjuti oleh
Puskesmas wilayah, kader, serta keluarga pendamping di Kabupaten Subang.

Tidak mencakup: perawatan intra-rawat inap, layanan gawat darurat primer, dan
penatalaksanaan penyakit menular akut.

## 3. Aktor dan Hak Akses

| Aktor | Peran dalam transisi | Modul yang dapat diakses |
|---|---|---|
| **Rumah Sakit** | Menyusun rencana pulang, menetapkan risiko awal, mengirim serah terima | RS |
| **Puskesmas** | Menerima serah terima, triage alert, menjadwalkan kontrol, menutup kasus | Puskesmas |
| **Kader** | Kunjungan rumah, verifikasi lapangan, eskalasi temuan | Kader |
| **Pasien** | Periksa mandiri, konfirmasi obat, permintaan kontrol dipercepat | Pasien |
| **Keluarga/pendamping** | Pendampingan obat, pengenalan tanda bahaya, akses akun keluarga | Pasien (akun keluarga) |
| **Admin** | Tata kelola akun, audit log, pemantauan workflow | Workflow, Admin |
| **Superadmin** | Akses penuh lintas modul | Seluruh modul |

Sumber: `Frontend/src/app/constants.js` (`roleTabAccess`).

**Prinsip kewenangan klinis:** kader dan pasien **melaporkan**, tidak mendiagnosis dan
tidak mengubah terapi. Keputusan klinis — perubahan obat, rujukan, penjadwalan ulang —
hanya oleh tenaga kesehatan Puskesmas atau RS.

## 4. Alur Model STC

Alur dipecah menjadi tiga fase agar terbaca pada halaman A5. Versi utuh dalam satu
gambar — seluruh aktor dan titik kontrol sekaligus, cocok untuk slide atau cetak A3 —
tersedia di `docs/gambar/rantai-alur-layanan-aktor-STC.png`.

**Fase 1 — Rumah sakit dan serah terima**

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 480}} }%%
flowchart TD
    A[Pasien dirawat inap di RS] --> B[TK-1 Asesmen kelayakan pulang dan skor LACE]
    B --> C[TK-2 E-Discharge lengkap: obat, edukasi, jadwal kontrol]
    C --> D[Serah terima digital ke Puskesmas - status awaiting_puskesmas]
    D --> E[TK-3 Verifikasi penerimaan Puskesmas - status followup_active]
    classDef merah fill:#fee2e2,stroke:#dc2626,stroke-width:2px,color:#7f1d1d
    classDef kuning fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef aman fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef tk fill:#f0fdfa,stroke:#0d9488,stroke-width:2px,color:#134e4a
    class C,E tk
```

**Fase 2 — Pemantauan di komunitas**

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 480}} }%%
flowchart TD
    E[TK-3 Verifikasi Puskesmas selesai] --> F{Stratifikasi risiko LACE}
    F -->|TINGGI| G[Penugasan kader prioritas<br/>kunjungan maksimal 3 hari]
    F -->|SEDANG atau RENDAH| H[Monitoring rutin terjadwal]
    G --> I[TK-4 Kunjungan rumah kader]
    H --> I
    I -->|Input kader, pasien,<br/>atau Puskesmas| K[TK-5 Evaluasi CDSS otomatis]
    classDef merah fill:#fee2e2,stroke:#dc2626,stroke-width:2px,color:#7f1d1d
    classDef kuning fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef aman fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef tk fill:#f0fdfa,stroke:#0d9488,stroke-width:2px,color:#134e4a
    class H aman
    class E,I,K tk
```

**Fase 3 — Respons dan penutupan**

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 480}} }%%
flowchart TD
    K[TK-5 Hasil evaluasi CDSS] --> L{Level alert}
    L -->|MERAH| M[TK-6 Triage dan keputusan rujukan<br/>maksimal 1 jam kerja]
    L -->|KUNING| N[Tindak lanjut terjadwal<br/>maksimal 1x24 jam kerja]
    L -->|Tanpa alert| O[Lanjut monitoring rutin]
    M --> P[Rujukan RS<br/>PENDING_CONFIRMATION ke SENT ke ACCEPTED_BY_HOSPITAL]
    N --> O
    P --> Q[TK-7 Evaluasi penutupan kasus<br/>status: closed]
    O --> Q
    classDef merah fill:#fee2e2,stroke:#dc2626,stroke-width:2px,color:#7f1d1d
    classDef kuning fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f
    classDef aman fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef tk fill:#f0fdfa,stroke:#0d9488,stroke-width:2px,color:#134e4a
    class O aman
    class K,M,Q tk
```


## 5. Titik Kontrol Klinis

Tujuh titik kontrol wajib. Proses **tidak boleh dilanjutkan** bila kriteria lulus belum
terpenuhi; setiap titik meninggalkan jejak yang dapat diaudit di sistem.

### TK-1 — Asesmen Kelayakan Pulang dan Stratifikasi Risiko

| Aspek | Ketentuan |
|---|---|
| **Kapan** | H-1 sampai hari kepulangan |
| **Penanggung jawab** | DPJP / perawat penanggung jawab RS |
| **Kriteria lulus** | Kondisi klinis stabil; skor LACE lengkap (4 komponen); diagnosis utama terisi |
| **Bukti di sistem** | Komponen LACE tersimpan, label risiko RENDAH/SEDANG/TINGGI terbentuk |
| **Bila gagal** | Tunda pemulangan atau tandai risiko TINGGI dengan catatan alasan |

### TK-2 — Kelengkapan E-Discharge

| Aspek | Ketentuan |
|---|---|
| **Kapan** | Sebelum pasien meninggalkan RS |
| **Penanggung jawab** | Perawat/case manager RS |
| **Kriteria lulus** | Identitas pasien, diagnosis, daftar obat pulang beserta **jam minum**, fasilitas follow-up, tanggal dan jam kontrol, edukasi pasien, kontak pendamping |
| **Bukti di sistem** | Form e-discharge tersimpan; progres kesiapan discharge dan edukasi terisi |
| **Catatan penting** | Jam minum obat wajib diisi — tanpa jam, pengingat otomatis di aplikasi pasien tidak terbentuk |

### TK-3 — Verifikasi Penerimaan Puskesmas

| Aspek | Ketentuan |
|---|---|
| **Kapan** | Maksimal 1×24 jam kerja setelah serah terima |
| **Penanggung jawab** | Koordinator PTM/Perkesmas Puskesmas |
| **Kriteria lulus** | Data pasien terbaca lengkap; wilayah domisili sesuai; jadwal kontrol dikonfirmasi atau disesuaikan |
| **Bukti di sistem** | Status berubah `awaiting_puskesmas` → `followup_active` |
| **Bila gagal** | Kembalikan ke RS melalui catatan koordinasi; status `sync_pending` |

### TK-4 — Kunjungan Rumah Kader

| Aspek | Ketentuan |
|---|---|
| **Kapan** | Risiko TINGGI: ≤3 hari pasca pulang. SEDANG: ≤7 hari. RENDAH: sesuai jadwal Posbindu |
| **Penanggung jawab** | Kader terlatih yang ditugaskan Puskesmas |
| **Kriteria lulus** | Tensi terukur; kepatuhan obat ditanyakan; gejala bahaya ditapis; hasil terkirim |
| **Bukti di sistem** | Status kunjungan `BELUM_DIKUNJUNGI` → `SUDAH_DIKUNJUNGI` atau `PERLU_ESKALASI` |
| **Batas kewenangan** | Kader tidak menilai kelayakan obat dan tidak memberi terapi |

### TK-5 — Evaluasi CDSS Otomatis

| Aspek | Ketentuan |
|---|---|
| **Kapan** | Setiap kali data klinis baru masuk (kader, pasien, atau Puskesmas) |
| **Penanggung jawab** | Sistem (otomatis), diverifikasi tenaga kesehatan Puskesmas |
| **Kriteria lulus** | Seluruh nilai wajib terisi sehingga aturan dapat dijalankan |
| **Bukti di sistem** | Alert terbentuk dengan level, tindakan yang disarankan, dan target eskalasi |
| **Rincian** | Lihat [algoritma klinis alert](STC_ALGORITMA_KLINIS_ALERT_v1.md) |

### TK-6 — Triage Alert dan Keputusan Rujukan

| Aspek | Ketentuan |
|---|---|
| **Kapan** | MERAH: segera pada jam kerja, maksimal 1 jam. KUNING: maksimal 1×24 jam kerja |
| **Penanggung jawab** | Tenaga kesehatan Puskesmas (bukan kader, bukan admin) |
| **Kriteria lulus** | Alert dikonfirmasi ke pasien/keluarga; tindakan dicatat; alert ditutup dengan alasan |
| **Bukti di sistem** | Status alert `OPEN` → `RESOLVED`; bila dirujuk, rujukan RS terbentuk |
| **Larangan** | Menutup alert tanpa kontak dan tanpa catatan tindakan |

### TK-7 — Evaluasi Penutupan Kasus

| Aspek | Ketentuan |
|---|---|
| **Kapan** | Setelah masa transisi (acuan awal 30 hari pasca pulang) |
| **Penanggung jawab** | Koordinator Puskesmas |
| **Kriteria lulus** | Tidak ada alert terbuka; kontrol terjadwal telah dihadiri; obat tersedia dan dipahami; pendamping teridentifikasi |
| **Bukti di sistem** | Status `resume_completed` → `closed` beserta catatan penutupan |
| **Reopen** | Kasus dibuka kembali bila muncul alert baru atau permintaan kontrol dipercepat |

## 6. Matriks Peran (RACI)

R = pelaksana, A = penanggung jawab akhir, C = dikonsultasikan, I = diinformasikan.

| Kegiatan | RS | Puskesmas | Kader | Keluarga | Pasien |
|---|---|---|---|---|---|
| Asesmen kelayakan pulang & LACE | **A/R** | I | – | I | I |
| Penyusunan e-discharge | **A/R** | I | – | C | C |
| Verifikasi penerimaan | I | **A/R** | I | – | I |
| Penjadwalan kontrol | C | **A/R** | I | I | I |
| Penugasan kader | – | **A/R** | I | – | – |
| Kunjungan rumah | – | A | **R** | C | C |
| Pelaporan gejala & kepatuhan | – | I | R | **R** | **R** |
| Triage alert | C | **A/R** | I | I | I |
| Keputusan rujukan | C | **A/R** | I | I | I |
| Penerimaan rujukan balik | **A/R** | C | – | I | I |
| Penutupan kasus | I | **A/R** | I | I | I |

## 7. Kosakata Status Sistem

| Domain | Nilai | Makna |
|---|---|---|
| **Status workflow pasien** | `awaiting_puskesmas` | Menunggu asesmen Puskesmas |
| | `followup_active` | Tindak lanjut berjalan |
| | `sync_pending` | Menunggu sinkronisasi/klarifikasi data |
| | `resume_completed` | Siap monitoring rutin |
| | `closed` | Kasus ditutup |
| **Status kunjungan kader** | `BELUM_DIKUNJUNGI` / `SUDAH_DIKUNJUNGI` / `PERLU_ESKALASI` | Progres kunjungan lapangan |
| **Kontrol dipercepat** | `REQUESTED` → `ACCEPTED` \| `RESCHEDULED` \| `REFERRED` | Permintaan percepatan dari pasien/kader dan responsnya |
| **Rujukan RS** | `PENDING_CONFIRMATION` → `SENT` → `ACCEPTED_BY_HOSPITAL` | Perjalanan rujukan ke RS |
| **Alert** | `OPEN` → `RESOLVED`; level `MERAH` / `KUNING` | Siklus hidup peringatan klinis |

## 8. Dukungan Otomatis untuk Kepatuhan

Sejak versi 1.0.1, aplikasi pasien menjadwalkan pengingat lokal di perangkat:

| Pengingat | Waktu | Sumber data |
|---|---|---|
| Minum obat | Setiap hari sesuai jam pada tiap obat | Jam obat dari e-discharge/Puskesmas |
| Kontrol H-1 | Pukul 18.00 sehari sebelum jadwal | Tanggal kontrol |
| Kontrol hari-H | 60 menit sebelum jam kontrol | Tanggal dan jam kontrol |

Konsekuensi operasional: **kualitas pengingat bergantung pada kelengkapan TK-2.**
Obat tanpa jam minum tidak menghasilkan pengingat.

## 9. Indikator Pemantauan Model

| Indikator | Definisi | Target awal |
|---|---|---|
| Ketepatan serah terima | Pasien diverifikasi Puskesmas ≤1×24 jam kerja | ≥90% |
| Cakupan kunjungan risiko tinggi | Pasien risiko TINGGI dikunjungi kader ≤3 hari | ≥80% |
| Waktu respons alert MERAH | Median waktu `OPEN` → tindakan tercatat | ≤1 jam kerja |
| Kepatuhan kontrol | Pasien hadir pada kontrol terjadwal | ≥85% |
| Alert menggantung | Alert `OPEN` >72 jam | 0 kasus |
| Kelengkapan e-discharge | Seluruh kriteria TK-2 terpenuhi | ≥95% |

Target di atas adalah **usulan awal** dan harus disepakati bersama RS dan Dinas Kesehatan
sebelum dipakai sebagai penilaian kinerja.

## 10. Batasan Dokumen

1. Ambang klinis dan SLA dalam dokumen ini adalah usulan berbasis implementasi berjalan,
   **belum divalidasi secara klinis maupun disahkan** oleh komite medis.
2. Model belum diuji pada kohort pasien nyata; indikator pada Bab 9 belum memiliki data dasar.
3. Interoperabilitas dengan SIMRS dan SATUSEHAT belum termasuk ruang lingkup versi ini.
