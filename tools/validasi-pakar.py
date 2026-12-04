#!/usr/bin/env python3
"""Validasi isi (content validity) model STC oleh panel pakar.

Satu sumber butir untuk tiga keluaran, sehingga kode butir tidak dapat berbeda antar
dokumen:

    instrumen  docs/STC_INSTRUMEN_VALIDASI_PAKAR.md   lembar penilaian untuk pakar
    templat    docs/validasi/lembar-isian-validasi.xlsx   tempat memasukkan nilai pakar
    laporan    docs/STC_LAPORAN_VALIDASI_PAKAR.md     dihitung dari lembar isian yang sudah diisi

Laporan TIDAK PERNAH dibuat dari nilai karangan. Perintah `laporan` menolak berjalan bila
masih ada sel penilaian atau identitas pakar yang kosong. Gunakan `kerangka` untuk melihat
susunan laporan tanpa angka.

Pemakaian:
    .venv-docs/bin/python tools/validasi-pakar.py instrumen
    .venv-docs/bin/python tools/validasi-pakar.py templat
    .venv-docs/bin/python tools/validasi-pakar.py laporan [--data PATH] [--keluaran PATH]
    .venv-docs/bin/python tools/validasi-pakar.py kerangka
    .venv-docs/bin/python tools/validasi-pakar.py uji
"""
import argparse
import subprocess
import sys
from datetime import date
from math import ceil, comb
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
DOCS = AKAR / 'docs'
TEMPLAT = DOCS / 'validasi' / 'lembar-isian-validasi.xlsx'
RENDER = AKAR / 'tools' / 'render-dokumen.py'
PYTHON = AKAR / '.venv-docs' / 'bin' / 'python'

SKALA = {
    1: 'Tidak sesuai',
    2: 'Kurang sesuai, perlu revisi besar',
    3: 'Sesuai, perlu revisi kecil',
    4: 'Sangat sesuai',
}

# Komposisi 8 pakar: 5 klinisi (dokter dan perawat), 2 manajemen, 1 informatika kesehatan.
# Pembagian klinisi 2 dokter + 3 perawat adalah usulan dan dapat diubah di sini.
PANEL = [
    ('P1', 'Klinisi — dokter spesialis penyakit dalam', 'Menangani pasien DM dan hipertensi, pengalaman sekurang-kurangnya 5 tahun'),
    ('P2', 'Klinisi — dokter layanan primer', 'Dokter Puskesmas yang menangani program rujuk balik dan PTM'),
    ('P3', 'Klinisi — perawat rumah sakit', 'Perawat ruang rawat yang terlibat perencanaan pulang'),
    ('P4', 'Klinisi — perawat Puskesmas', 'Perawat Perkesmas yang menindaklanjuti pasien pasca rawat inap'),
    ('P5', 'Klinisi — perawat komunitas', 'Perawat pembina Posbindu PTM dan kader'),
    ('P6', 'Manajemen pelayanan rumah sakit', 'Manajer pelayanan medis atau kepala unit yang mengatur alur rujukan'),
    ('P7', 'Manajemen Puskesmas dan pembiayaan', 'Pengelola program, mutu layanan, JKN, atau program rujuk balik'),
    ('P8', 'Informatika kesehatan', 'Praktisi atau akademisi sistem informasi kesehatan'),
]

ASPEK = {
    'A': 'Blueprint model STC: alur, peran, dan titik kontrol klinis',
    'B': 'Algoritma klinis sistem alert',
    'C': 'Tampilan prototipe',
}

# (kode, teks butir). Kode butir tidak boleh diubah setelah instrumen dibagikan.
BUTIR = [
    ('A1', 'Alur RS → Puskesmas → kader → pasien dan keluarga menggambarkan kebutuhan koordinasi pasca rawat inap pasien DM dan hipertensi.'),
    ('A2', 'Pembagian peran RS, Puskesmas, kader, pasien, keluarga, dan admin sesuai kewenangan masing-masing.'),
    ('A3', 'Prinsip "kader dan pasien melaporkan, keputusan klinis oleh tenaga kesehatan" tepat untuk keselamatan pasien.'),
    ('A4', 'TK-1: asesmen kelayakan pulang dan skor LACE dilakukan sebelum pasien dipulangkan.'),
    ('A5', 'TK-2: rencana pulang wajib memuat obat beserta jam minum, edukasi, jadwal kontrol, dan pendamping.'),
    ('A6', 'TK-3: Puskesmas memverifikasi penerimaan pasien paling lama 1×24 jam kerja.'),
    ('A7', 'TK-4: kunjungan kader paling lama 3 hari untuk risiko tinggi dan 7 hari untuk risiko sedang.'),
    ('A8', 'TK-5: setiap data klinis baru dinilai otomatis oleh sistem.'),
    ('A9', 'TK-6: alert MERAH ditanggapi paling lama 1 jam kerja dan KUNING paling lama 1×24 jam kerja oleh tenaga kesehatan Puskesmas.'),
    ('A10', 'TK-7: kasus ditutup setelah 30 hari bila tidak ada alert terbuka, kontrol dihadiri, obat tersedia, dan pendamping paham tanda bahaya.'),
    ('A11', 'Matriks penanggung jawab (RACI) memperjelas siapa melaksanakan dan siapa bertanggung jawab pada tiap kegiatan.'),
    ('A12', 'Indikator pemantauan (ketepatan serah terima, cakupan kunjungan, waktu respons alert, kepatuhan kontrol) mengukur keberhasilan model.'),
    ('A13', 'Pengamanan akses data pasien per peran dan jejak audit memadai untuk layanan kesehatan.'),
    ('B1', 'Stratifikasi risiko LACE dengan titik potong ≥10 tinggi, 5–9 sedang, dan di bawah 5 rendah.'),
    ('B2', 'TD-1 MERAH: sistolik ≥180 atau diastolik ≥120 mmHg, tindakan rujuk IGD segera.'),
    ('B3', 'TD-2 KUNING: sistolik ≥160 atau diastolik ≥100 mmHg, tindakan telepon pasien dan evaluasi kepatuhan.'),
    ('B4', 'TD-3 KUNING: sistolik di bawah 90 mmHg disertai pusing atau lemas, tindakan evaluasi dosis obat.'),
    ('B5', 'GD-1 MERAH: GDS ≥300 atau GDP di atas 200 mg/dL, tindakan rujuk RS untuk stabilisasi.'),
    ('B6', 'GD-2 KUNING: GDS ≥250 atau GDP di atas 160 mg/dL, tindakan evaluasi diet dan obat.'),
    ('B7', 'GD-3 MERAH: GDS di bawah 70 mg/dL, tindakan asupan manis segera dan siapkan rujukan.'),
    ('B8', 'KO-1 MERAH: kolesterol total ≥240 mg/dL, tindakan evaluasi klinis prioritas.'),
    ('B9', 'KO-2 KUNING: kolesterol total 200–239 mg/dL, tindakan penguatan edukasi diet dan aktivitas.'),
    ('B10', 'GJ-1 MERAH: dilaporkannya nyeri dada, sesak napas, pusing berputar atau pingsan, luka tidak sembuh, penglihatan kabur mendadak, atau kesemutan parah hingga lumpuh.'),
    ('B11', 'KP-1 KUNING: pasien menyatakan tidak minum obat, tindakan konseling kepatuhan.'),
    ('B12', '"Lemas/lelah berlebihan" diperlakukan sebagai gejala penyerta yang bermakna bila tensi rendah, bukan gejala bahaya mandiri.'),
    ('B13', 'Keluhan mual atau muntah dan bengkak kaki cukup dicatat tanpa memicu alert.'),
    ('B14', 'Penerima pemberitahuan dan sasaran eskalasi untuk tiap level alert sudah tepat.'),
    ('B15', 'Tiga alert atau lebih dalam 24 jam ditangani sebagai satu episode perburukan.'),
    ('B16', 'Alert hanya boleh ditutup setelah catatan tindakan diisi.'),
    ('C1', 'Beranda pasien menampilkan jadwal kontrol, obat hari ini, dan tingkat risiko dengan jelas (Gambar C1).'),
    ('C2', 'Ukuran huruf, kontras warna, dan ukuran tombol pada aplikasi pasien sesuai untuk pengguna lansia.'),
    ('C3', 'Bahasa pada aplikasi pasien dan kader mudah dipahami orang awam.'),
    ('C4', 'Formulir periksa mandiri mudah diisi pasien atau keluarga (Gambar C2).'),
    ('C5', 'Fitur permintaan kontrol dipercepat mudah ditemukan dan dipahami.'),
    ('C6', 'Formulir kunjungan kader memuat isian yang dibutuhkan di lapangan (Gambar C3).'),
    ('C7', 'Pemisahan gejala bahaya dan gejala penyerta pada formulir kader jelas (Gambar C3).'),
    ('C8', 'Daftar alert Puskesmas membedakan prioritas MERAH dan KUNING dengan jelas (Gambar C4).'),
    ('C9', 'Dialog penutupan alert dengan catatan tindakan sesuai alur kerja perawat (Gambar C5).'),
    ('C10', 'Formulir rencana pulang RS memuat komponen yang dibutuhkan untuk serah terima (Gambar C6).'),
    ('C11', 'Navigasi antarmenu konsisten dan mudah dipelajari.'),
    ('C12', 'Tampilan membantu mencegah kesalahan isian, misalnya peringatan bila isian wajib kosong atau nilai jauh dari kewajaran (Gambar C7).'),
]

GAMBAR = [
    ('C1', 'Beranda aplikasi pasien', 'gambar/prototipe/pasien-beranda.png'),
    ('C2', 'Formulir periksa mandiri', 'gambar/prototipe/pasien-periksa.png'),
    ('C3', 'Formulir kunjungan kader', 'gambar/prototipe/kader-kunjungan.png'),
    ('C4', 'Daftar alert Puskesmas', 'gambar/prototipe/puskesmas-alert.png'),
    ('C5', 'Dialog penutupan alert', 'gambar/prototipe/puskesmas-tutup.png'),
    ('C6', 'Formulir rencana pulang RS', 'gambar/prototipe/rs-discharge.png'),
    ('C7', 'Permintaan periksa ulang untuk nilai ekstrem', 'gambar/prototipe/pasien-cekulang.png'),
]

RUJUKAN = [
    'Aiken LR. Three coefficients for analyzing the reliability and validity of ratings. Educational and Psychological Measurement. 1985;45(1):131–142.',
    'Lynn MR. Determination and quantification of content validity. Nursing Research. 1986;35(6):382–385. PMID 3640358.',
    'Polit DF, Beck CT. The content validity index: are you sure you know what\'s being reported? Critique and recommendations. Research in Nursing & Health. 2006;29(5):489–497. PMID 16977646.',
    'Polit DF, Beck CT, Owen SV. Is the CVI an acceptable indicator of content validity? Appraisal and recommendations. Research in Nursing & Health. 2007;30(4):459–467. PMID 17654487.',
    'Yusoff MSB. ABC of content validation and content validity index calculation. Education in Medicine Journal. 2019;11(2):49–54.',
]


# ------------------------------------------------------------------ statistik

def i_cvi(nilai):
    """Proporsi pakar yang memberi nilai 3 atau 4."""
    return sum(1 for n in nilai if n >= 3) / len(nilai)


def kappa_termodifikasi(nilai):
    """k* = (I-CVI - pc) / (1 - pc), pc = C(N, A) * 0,5^N (Polit, Beck & Owen 2007)."""
    n_pakar = len(nilai)
    setuju = sum(1 for v in nilai if v >= 3)
    pc = comb(n_pakar, setuju) * 0.5 ** n_pakar
    return (setuju / n_pakar - pc) / (1 - pc)


def keputusan_butir(nilai, n_pakar):
    """Kurang satu pakar dari kriteria = revisi kecil; berlaku untuk jumlah pakar berapa pun."""
    setuju = sum(1 for v in nilai if v >= 3)
    wajib = ceil(round(batas_icvi(n_pakar) * n_pakar, 6))
    if setuju >= wajib:
        return 'Dipertahankan'
    if setuju == wajib - 1:
        return 'Revisi kecil'
    if setuju / n_pakar >= 0.5:
        return 'Revisi besar'
    return 'Tinjau ulang'


def tafsir_kappa(k):
    if k > 0.74:
        return 'Sangat baik'
    if k >= 0.60:
        return 'Baik'
    if k >= 0.40:
        return 'Cukup'
    return 'Buruk'


def aiken_v(nilai, terendah=1, kategori=4):
    return sum(n - terendah for n in nilai) / (len(nilai) * (kategori - 1))


def peluang_aiken(nilai, terendah=1, kategori=4):
    """P(S >= s) bila tiap pakar memberi nilai acak seragam; dihitung eksak, bukan dari tabel."""
    s_amatan = sum(n - terendah for n in nilai)
    sebaran = {0: 1.0}
    for _ in nilai:
        baru = {}
        for jumlah, p in sebaran.items():
            for skor in range(kategori):
                baru[jumlah + skor] = baru.get(jumlah + skor, 0.0) + p / kategori
        sebaran = baru
    return sum(p for jumlah, p in sebaran.items() if jumlah >= s_amatan)


def v_kritis(n_pakar, kategori=4, alpha=0.05):
    """Nilai V terkecil yang bermakna pada taraf alpha untuk jumlah pakar tertentu."""
    for s in range(n_pakar * (kategori - 1) + 1):
        contoh = [1 + kategori - 1] * (s // (kategori - 1))
        if s % (kategori - 1):
            contoh.append(1 + s % (kategori - 1))
        contoh += [1] * (n_pakar - len(contoh))
        if peluang_aiken(contoh, kategori=kategori) < alpha:
            return s / (n_pakar * (kategori - 1))
    return 1.0


def batas_icvi(n_pakar):
    """Kriteria I-CVI menurut jumlah pakar (Lynn 1986; dirangkum Yusoff 2019)."""
    if n_pakar <= 5:
        return 1.0
    if n_pakar <= 8:
        return 0.83
    return 0.78


def uji():
    """Uji perhitungan terhadap contoh yang dipublikasikan."""
    # Polit, Beck & Owen 2007: 5 pakar, 4 setuju -> I-CVI .80, pc .156, k* .76.
    nilai = [4, 4, 3, 3, 2]
    assert abs(i_cvi(nilai) - 0.80) < 1e-9
    assert round(kappa_termodifikasi(nilai), 2) == 0.76
    # 5 pakar sepakat penuh -> I-CVI 1, k* 1.
    assert i_cvi([4] * 5) == 1.0 and abs(kappa_termodifikasi([4] * 5) - 1.0) < 1e-9
    # Aiken V: semua nilai 4 -> V = 1; semua nilai 1 -> V = 0.
    assert aiken_v([4] * 5) == 1.0 and aiken_v([1] * 5) == 0.0
    assert abs(aiken_v([4, 4, 3, 3, 2]) - 11 / 15) < 1e-9
    # Peluang eksak: semua pakar memberi 4 dari 4 kategori = (1/4)^5.
    assert abs(peluang_aiken([4] * 5) - 0.25 ** 5) < 1e-12
    # Sebaran peluang total = 1.
    assert abs(peluang_aiken([1] * 5) - 1.0) < 1e-12
    assert batas_icvi(5) == 1.0 and batas_icvi(10) == 0.78
    assert keputusan_butir([4] * 5, 5) == 'Dipertahankan' and keputusan_butir([4, 4, 4, 4, 2], 5) == 'Revisi kecil'
    assert keputusan_butir([4] * 7 + [2], 8) == 'Dipertahankan'          # 7/8 = 0,875 ≥ 0,83
    assert keputusan_butir([4] * 6 + [2, 2], 8) == 'Revisi kecil'        # kurang satu pakar
    assert keputusan_butir([4] * 4 + [2] * 4, 8) == 'Revisi besar'
    assert keputusan_butir([4] * 2 + [2] * 6, 8) == 'Tinjau ulang'
    print(f'uji perhitungan lolos | V kritis 5 pakar, 4 kategori, α 0,05 = {v_kritis(5):.3f}')


# ------------------------------------------------------------------ instrumen

def tulis_instrumen():
    baris = [
        '# Instrumen Validasi Isi Model STC oleh Pakar',
        '',
        '| | |',
        '|---|---|',
        '| **Objek validasi** | Blueprint model STC, algoritma klinis sistem alert, dan tampilan prototipe |',
        '| **Versi sistem** | STC 1.0.1 dengan perbaikan pra-validasi |',
        f'| **Jumlah butir** | {len(BUTIR)} butir dalam tiga aspek |',
        f'| **Panel pakar** | {len(PANEL)} orang: 5 klinisi (dokter dan perawat), 2 manajemen, 1 informatika kesehatan |',
        '| **Skala** | Kesesuaian empat tingkat (1–4) |',
        '| **Penyusun** | Tim Peneliti STC |',
        '',
        '---',
        '',
        '## 1. Petunjuk Pengisian',
        '',
        '1. Bacalah dokumen pendukung yang disertakan: Blueprint Model Operasional, Algoritma Klinis Alert, dan lampiran gambar prototipe pada Bab 6. Bila memungkinkan, cobalah juga prototipe secara langsung.',
        '2. Berilah tanda centang (✓) pada **satu** kolom nilai untuk setiap butir sesuai penilaian Bapak/Ibu.',
        '3. Untuk setiap butir bernilai 1 atau 2, mohon tuliskan saran perbaikan. Saran untuk butir bernilai 3 dan 4 juga sangat kami hargai.',
        '4. Penilaian bersifat mandiri: mohon tidak berdiskusi dengan pakar lain sebelum lembar ini dikembalikan.',
        '',
        '**Arti nilai**',
        '',
        '| Nilai | Arti |',
        '|---|---|',
    ]
    for nilai, arti in SKALA.items():
        baris.append(f'| {nilai} | {arti} |')

    baris += [
        '',
        '## 2. Identitas Pakar',
        '',
        '| Data | Isian |',
        '|---|---|',
        '| Nama lengkap dan gelar | |',
        '| Bidang kepakaran | Dokter spesialis / Dokter layanan primer / Perawat RS / Perawat Puskesmas / Perawat komunitas / Manajemen RS / Manajemen Puskesmas dan pembiayaan / Informatika kesehatan |',
        '| Pendidikan terakhir | |',
        '| Lama pengalaman di bidang ini | |',
        '| Institusi dan jabatan | |',
        '| Tanggal penilaian | |',
        '',
    ]

    nomor_bab = 3
    for huruf, judul in ASPEK.items():
        baris += [f'## {nomor_bab}. Aspek {huruf} — {judul}', '',
                  '<!-- lebar-kolom: 7,47,5,5,5,5,26 -->',
                  '| Kode | Butir yang dinilai | 1 | 2 | 3 | 4 | Saran perbaikan |',
                  '|---|---|---|---|---|---|---|']
        for kode, teks in BUTIR:
            if kode.startswith(huruf):
                baris.append(f'| {kode} | {teks} | | | | | |')
        baris.append('')
        nomor_bab += 1

    baris += [
        f'## {nomor_bab}. Penilaian Umum',
        '',
        '**Masukan umum untuk perbaikan model, algoritma, atau prototipe:**',
        '',
        '...........................................................................................................................................',
        '',
        '...........................................................................................................................................',
        '',
        '...........................................................................................................................................',
        '',
        '**Kesimpulan pakar** (lingkari salah satu):',
        '',
        '1. Layak digunakan untuk simulasi terbatas tanpa revisi',
        '2. Layak digunakan untuk simulasi terbatas dengan revisi sesuai saran',
        '3. Belum layak digunakan',
        '',
        '| | |',
        '|---|---|',
        '| Tempat, tanggal | |',
        '| Tanda tangan pakar | |',
        '| Nama terang | |',
        '',
    ]
    nomor_bab += 1

    baris += [f'## {nomor_bab}. Lampiran Gambar Prototipe', '',
              'Tangkapan layar diambil dari prototipe STC 1.0.1 dengan data contoh, bukan data pasien.', '']
    for kode, judul, path in GAMBAR:
        baris += [f'![Gambar {kode}. {judul}]({path})', '']

    keluaran = DOCS / 'STC_INSTRUMEN_VALIDASI_PAKAR.md'
    keluaran.write_text('\n'.join(baris), encoding='utf-8')
    render(keluaran)
    return keluaran


# ------------------------------------------------------------------ templat xlsx

def lembar_sudah_terisi(path):
    from openpyxl import load_workbook

    if not Path(path).exists():
        return False
    ws = load_workbook(path, data_only=True)['Penilaian']
    return any(v not in (None, '') for row in ws.iter_rows(min_row=2, min_col=4, values_only=True) for v in row)


def tulis_templat(tujuan=None, paksa=False):
    tujuan = Path(tujuan or TEMPLAT)
    if not paksa and lembar_sudah_terisi(tujuan):
        raise SystemExit(f'{tujuan} sudah berisi nilai pakar; tidak ditimpa. Pindahkan dulu berkasnya bila memang ingin membuat templat baru.')
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.worksheet.datavalidation import DataValidation

    wb = Workbook()
    petunjuk = wb.active
    petunjuk.title = 'Petunjuk'
    for i, teks in enumerate([
        'LEMBAR ISIAN VALIDASI PAKAR — MODEL STC',
        '',
        '1. Sheet "Pakar": isi identitas kelima pakar sesuai lembar yang ditandatangani.',
        '2. Sheet "Penilaian": salin nilai 1–4 dari lembar kertas setiap pakar. Jangan mengubah kolom Kode.',
        '3. Sheet "Saran": salin saran tertulis pakar, satu baris untuk satu saran.',
        '4. Simpan, lalu jalankan: .venv-docs/bin/python tools/validasi-pakar.py laporan',
        '',
        'Nilai: 1 tidak sesuai · 2 kurang sesuai (revisi besar) · 3 sesuai (revisi kecil) · 4 sangat sesuai',
        'Laporan hanya dibuat bila seluruh sel penilaian terisi. Jangan mengisi nilai perkiraan.',
    ], start=1):
        petunjuk.cell(row=i, column=1, value=teks)
    petunjuk['A1'].font = Font(bold=True, size=13)
    petunjuk.column_dimensions['A'].width = 110

    pakar = wb.create_sheet('Pakar')
    kepala = ['Kode', 'Bidang', 'Kriteria', 'Nama dan gelar', 'Pendidikan terakhir', 'Pengalaman (tahun)', 'Institusi dan jabatan', 'Tanggal penilaian', 'Kesimpulan (1/2/3)']
    pakar.append(kepala)
    for kode, bidang, kriteria in PANEL:
        pakar.append([kode, bidang, kriteria, '', '', '', '', '', ''])
    for kolom, lebar in zip('ABCDEFGHI', [7, 26, 60, 30, 20, 16, 34, 16, 16]):
        pakar.column_dimensions[kolom].width = lebar

    nilai = wb.create_sheet('Penilaian')
    nilai.append(['Kode', 'Aspek', 'Butir'] + [f'{k} {b}' for k, b, _ in PANEL])
    for kode, teks in BUTIR:
        nilai.append([kode, kode[0], teks] + [None] * len(PANEL))
    dv = DataValidation(type='whole', operator='between', formula1=1, formula2=4, allow_blank=True,
                        showErrorMessage=True, errorTitle='Nilai tidak sah', error='Isi bilangan bulat 1 sampai 4')
    nilai.add_data_validation(dv)
    dv.add(f'D2:{chr(ord("D") + len(PANEL) - 1)}{len(BUTIR) + 1}')
    nilai.column_dimensions['A'].width = 7
    nilai.column_dimensions['B'].width = 7
    nilai.column_dimensions['C'].width = 90
    for i in range(len(PANEL)):
        nilai.column_dimensions[chr(ord('D') + i)].width = 14
    for row in nilai.iter_rows(min_row=2, min_col=3, max_col=3):
        for sel in row:
            sel.alignment = Alignment(wrap_text=True, vertical='top')
    nilai.freeze_panes = 'D2'

    saran = wb.create_sheet('Saran')
    saran.append(['Kode butir (atau UMUM)', 'Kode pakar', 'Saran tertulis'])
    saran.column_dimensions['A'].width = 22
    saran.column_dimensions['B'].width = 12
    saran.column_dimensions['C'].width = 110

    for ws in (pakar, nilai, saran):
        for sel in ws[1]:
            sel.font = Font(bold=True)
            sel.fill = PatternFill('solid', fgColor='E2E8F0')

    tujuan.parent.mkdir(parents=True, exist_ok=True)
    wb.save(tujuan)
    return tujuan


# ------------------------------------------------------------------ baca data

def baca_data(path):
    from openpyxl import load_workbook

    wb = load_workbook(path, data_only=True)
    galat = []

    pakar = []
    for row in wb['Pakar'].iter_rows(min_row=2, values_only=True):
        if not row or not row[0]:
            continue
        kode, bidang, _, nama, pendidikan, pengalaman, institusi, tanggal, kesimpulan = (list(row) + [None] * 9)[:9]
        if not nama or not str(nama).strip():
            galat.append(f'Pakar {kode}: nama belum diisi')
        pakar.append({'kode': kode, 'bidang': bidang, 'nama': nama, 'pendidikan': pendidikan,
                      'pengalaman': pengalaman, 'institusi': institusi, 'tanggal': tanggal,
                      'kesimpulan': kesimpulan})

    kode_pakar = [p['kode'] for p in pakar]
    nilai = {}
    kode_butir_sah = {k for k, _ in BUTIR}
    for row in wb['Penilaian'].iter_rows(min_row=2, values_only=True):
        if not row or not row[0]:
            continue
        kode = str(row[0]).strip()
        if kode not in kode_butir_sah:
            galat.append(f'Kode butir tidak dikenal: {kode}')
            continue
        isian = list(row[3:3 + len(kode_pakar)])
        for kp, v in zip(kode_pakar, isian):
            if v is None or str(v).strip() == '':
                galat.append(f'Butir {kode}, pakar {kp}: nilai kosong')
            elif not str(v).strip().isdigit() or int(v) not in SKALA:
                galat.append(f'Butir {kode}, pakar {kp}: nilai "{v}" di luar 1–4')
        nilai[kode] = [int(v) for v in isian if v is not None and str(v).strip().isdigit()]

    for kode, _ in BUTIR:
        if kode not in nilai:
            galat.append(f'Butir {kode} tidak ada di sheet Penilaian')

    saran = []
    for row in wb['Saran'].iter_rows(min_row=2, values_only=True):
        if row and row[2]:
            saran.append({'butir': str(row[0] or 'UMUM').strip(), 'pakar': str(row[1] or '').strip(),
                          'teks': str(row[2]).strip()})

    return pakar, nilai, saran, galat


# ------------------------------------------------------------------ laporan

def bab_metode(n_pakar):
    batas = batas_icvi(n_pakar)
    return [
        '## 1. Tujuan',
        '',
        'Menilai kesesuaian isi blueprint model STC, algoritma klinis sistem alert, dan tampilan',
        'prototipe menurut panel pakar, serta menghimpun saran perbaikan sebelum simulasi terbatas.',
        '',
        '## 2. Metode',
        '',
        '### 2.1 Panel Pakar',
        '',
        '| Kode | Bidang | Kriteria |',
        '|---|---|---|',
        *[f'| {k} | {b} | {c} |' for k, b, c in PANEL],
        '',
        'Kriteria umum: pengalaman sekurang-kurangnya lima tahun di bidangnya dan tidak terlibat',
        'sebagai pengembang sistem STC.',
        '',
        '### 2.2 Instrumen',
        '',
        f'Instrumen memuat {len(BUTIR)} butir dalam tiga aspek. Setiap butir dinilai pada skala',
        'kesesuaian empat tingkat: 1 tidak sesuai, 2 kurang sesuai, 3 sesuai, dan 4 sangat sesuai.',
        'Pakar menilai secara mandiri tanpa diskusi antarpakar.',
        '',
        '### 2.3 Analisis',
        '',
        '| Ukuran | Rumus | Kriteria |',
        '|---|---|---|',
        f'| I-CVI | Proporsi pakar yang memberi nilai 3 atau 4 | {batas:.2f} untuk {n_pakar} pakar (Lynn 1986; Yusoff 2019) |'.replace('.', ','),
        '| Kappa termodifikasi (k*) | (I-CVI − pc) / (1 − pc), pc = C(N,A) × 0,5^N | Di atas 0,74 sangat baik; 0,60–0,74 baik; 0,40–0,59 cukup (Polit, Beck & Owen 2007) |',
        '| S-CVI/Ave | Rerata I-CVI seluruh butir | Sekurang-kurangnya 0,90 (Polit & Beck 2006) |',
        '| S-CVI/UA | Proporsi butir yang disetujui seluruh pakar | Sekurang-kurangnya 0,80 (Yusoff 2019) |',
        f'| V Aiken | Σ(r − 1) / [N × (4 − 1)] | Bermakna bila p di bawah 0,05; untuk {n_pakar} pakar setara V ≥ {v_kritis(n_pakar):.3f} (Aiken 1985) |'.replace('.', ',', 1),
        '',
        'Peluang V Aiken dihitung eksak dari sebaran jumlah skor bila setiap pakar memberi nilai',
        'acak, bukan dibaca dari tabel.',
        '',
        f'Keputusan per butir: **dipertahankan** bila sekurang-kurangnya {ceil(round(batas * n_pakar, 6))} dari {n_pakar} pakar',
        'memberi nilai 3 atau 4; **revisi kecil** bila kurang satu pakar dari jumlah itu; **revisi besar** bila',
        'separuh pakar atau lebih memberi nilai 3 atau 4; selebihnya **ditinjau ulang**. Setiap revisi',
        'mengacu pada saran tertulis pakar.',
        '',
    ]


def fmt(x, d=2):
    return f'{x:.{d}f}'.replace('.', ',')


def tulis_laporan(path_data, keluaran, kerangka=False, simulasi=False):
    n_pakar = len(PANEL)
    if kerangka:
        pakar, nilai, saran = [], {}, []
    else:
        pakar, nilai, saran, galat = baca_data(path_data)
        if galat:
            print('Laporan TIDAK dibuat karena lembar isian belum lengkap:')
            for g in galat[:40]:
                print('  -', g)
            if len(galat) > 40:
                print(f'  ... dan {len(galat) - 40} lainnya')
            return None
        n_pakar = len(pakar)

    judul = 'Simulasi Penilaian Pakar oleh AI — Uji Coba Instrumen Validasi STC' if simulasi else 'Laporan Validasi Isi Model STC oleh Pakar'
    baris = [
        f'# {judul}' + (' — Kerangka' if kerangka else ''),
        '',
        '| | |',
        '|---|---|',
        '| **Objek validasi** | Blueprint model STC, algoritma klinis sistem alert, tampilan prototipe |',
        f'| **Jumlah pakar** | {n_pakar} |',
        f'| **Jumlah butir** | {len(BUTIR)} |',
        f'| **Tanggal laporan** | {date.today():%d-%m-%Y} |',
        '| **Sumber data** | ' + ('Belum ada — kerangka tanpa angka' if kerangka else f'`{Path(path_data).name}`') + ' |',
        '',
    ]
    if kerangka:
        baris += ['> **Kerangka laporan.** Belum memuat hasil penilaian. Seluruh angka akan',
                  '> dihitung otomatis dari lembar isian setelah kelima pakar mengembalikan penilaiannya.', '']
    elif simulasi:
        baris += ['> **INI BUKAN HASIL VALIDASI PAKAR.** Seluruh nilai dan saran pada dokumen ini',
                  '> dihasilkan oleh AI yang memerankan delapan persona pakar. Dokumen ini dipakai untuk',
                  '> menguji coba instrumen dan menjaring perbaikan sebelum penilaian pakar sungguhan.',
                  '> **Tidak boleh dilaporkan sebagai validasi isi** maupun dikutip sebagai pendapat pakar.', '']
    else:
        baris += ['> Seluruh angka pada laporan ini dihitung otomatis dari lembar isian pakar oleh',
                  '> `tools/validasi-pakar.py`, tanpa penyuntingan manual.', '']
    baris += ['---', ''] + bab_metode(n_pakar)

    baris += ['## 3. Profil Pakar', '', '| Kode | Bidang | Pendidikan | Pengalaman | Institusi |', '|---|---|---|---|---|']
    if kerangka:
        baris += [f'| {k} | {b} | [menunggu] | [menunggu] | [menunggu] |' for k, b, _ in PANEL]
    else:
        def pengalaman(v):
            return f'{v} tahun' if str(v or '').strip().isdigit() else (v or '-')
        baris += [f"| {p['kode']} | {p['bidang']} | {p['pendidikan'] or '-'} | {pengalaman(p['pengalaman'])} | {p['institusi'] or '-'} |" for p in pakar]
    baris.append('')

    batas = batas_icvi(n_pakar)
    vk = v_kritis(n_pakar)
    hasil = {}
    if not kerangka:
        for kode, _ in BUTIR:
            v = nilai[kode]
            hasil[kode] = {
                'icvi': i_cvi(v), 'k': kappa_termodifikasi(v), 'v': aiken_v(v), 'p': peluang_aiken(v), 'nilai': v,
            }

    baris += ['## 4. Hasil per Butir', '']
    for huruf, judul_aspek in ASPEK.items():
        baris += [f'### Aspek {huruf} — {judul_aspek}', '',
                  '<!-- lebar-kolom: 7,8,8,9,13,8,10,13 -->',
                  '| Kode | Sesuai | I-CVI | k* | Tafsir k* | V Aiken | p | Keputusan |',
                  '|---|---|---|---|---|---|---|---|']
        for kode, _ in BUTIR:
            if not kode.startswith(huruf):
                continue
            if kerangka:
                baris.append(f'| {kode} | – | – | – | – | – | – | – |')
                continue
            h = hasil[kode]
            setuju = sum(1 for x in h['nilai'] if x >= 3)
            keputusan = keputusan_butir(h['nilai'], n_pakar)
            baris.append(f"| {kode} | {setuju}/{n_pakar} | {fmt(h['icvi'])} | {fmt(h['k'])} | {tafsir_kappa(h['k'])} | {fmt(h['v'], 3)} | {fmt(h['p'], 3)} | {keputusan} |")
        baris.append('')

    baris += ['## 5. Ringkasan Skala', '', '| Aspek | Butir | S-CVI/Ave | S-CVI/UA | Rerata V Aiken | Memenuhi |', '|---|---|---|---|---|---|']
    kelompok = list(ASPEK) + ['Semua']
    for huruf in kelompok:
        kode_aspek = [k for k, _ in BUTIR if huruf == 'Semua' or k.startswith(huruf)]
        label = 'Seluruh instrumen' if huruf == 'Semua' else f'Aspek {huruf}'
        if kerangka:
            baris.append(f'| {label} | {len(kode_aspek)} | – | – | – | – |')
            continue
        ave = sum(hasil[k]['icvi'] for k in kode_aspek) / len(kode_aspek)
        ua = sum(1 for k in kode_aspek if hasil[k]['icvi'] == 1.0) / len(kode_aspek)
        rv = sum(hasil[k]['v'] for k in kode_aspek) / len(kode_aspek)
        memenuhi = 'Ya' if ave >= 0.90 and ua >= 0.80 else 'Belum'
        baris.append(f'| {label} | {len(kode_aspek)} | {fmt(ave)} | {fmt(ua)} | {fmt(rv, 3)} | {memenuhi} |')
    baris.append('')

    baris += ['## 6. Butir yang Perlu Direvisi dan Saran Pakar', '']
    if kerangka:
        baris += ['[Terisi otomatis: setiap butir dengan I-CVI di bawah kriteria beserta saran tertulis pakar.]', '']
    else:
        perlu = [k for k, _ in BUTIR if hasil[k]['icvi'] < batas]
        if not perlu:
            baris += ['Seluruh butir memenuhi kriteria I-CVI.', '']
        for kode in perlu:
            teks = dict(BUTIR)[kode]
            baris += [f'### {kode} — I-CVI {fmt(hasil[kode]["icvi"])}', '', teks, '']
            daftar = [s for s in saran if s['butir'] == kode]
            if daftar:
                baris += [f"- **{s['pakar'] or 'Pakar'}:** {s['teks']}" for s in daftar] + ['']
            else:
                baris += ['- Tidak ada saran tertulis untuk butir ini.', '']
        lain = [s for s in saran if s['butir'] not in perlu]
        if lain:
            baris += ['### Saran pada butir lain dan saran umum', '', '| Butir | Pakar | Saran |', '|---|---|---|']
            baris += [f"| {s['butir']} | {s['pakar']} | {s['teks']} |" for s in lain] + ['']

    baris += ['## 7. Kesimpulan Pakar', '']
    if kerangka:
        baris += ['[Terisi otomatis dari kolom kesimpulan pada lembar isian.]', '']
    else:
        arti = {1: 'Layak tanpa revisi', 2: 'Layak dengan revisi', 3: 'Belum layak'}
        baris += ['| Pakar | Bidang | Kesimpulan |', '|---|---|---|']
        for p in pakar:
            k = p['kesimpulan']
            baris.append(f"| {p['kode']} | {p['bidang']} | {arti.get(int(k), '-') if str(k).strip().isdigit() else '-'} |")
        baris.append('')

    if simulasi:
        baris += ['## 8. Keterbatasan Simulasi', '',
                  '1. Kedelapan persona dihasilkan oleh satu model AI, sehingga penilaiannya **tidak independen**. Kesepakatan antarpersona tidak bermakna secara statistik, dan I-CVI, k*, maupun V Aiken pada dokumen ini hanya menguji jalannya perhitungan.',
                  '2. Persona tidak memiliki pengalaman praktik nyata di RSUD Subang, Puskesmas Sukarahayu, maupun Posbindu setempat.',
                  '3. Penilaian didasarkan pada dokumen dan kode sistem, bukan pada pengamatan penggunaan langsung.',
                  '4. Pemakaian yang sah: menguji kejelasan butir instrumen, mengantisipasi butir yang berisiko tidak lolos, dan menjaring perbaikan pra-validasi. Bila disebut dalam laporan penelitian, nyatakan sebagai uji coba instrumen dengan bantuan AI, terpisah dari validasi pakar.', '']
        bab_rujukan = 9
    else:
        bab_rujukan = 8
    baris += [f'## {bab_rujukan}. Rujukan', ''] + [f'{i}. {r}' for i, r in enumerate(RUJUKAN, 1)] + ['']

    Path(keluaran).write_text('\n'.join(baris), encoding='utf-8')
    render(Path(keluaran), tanda_air='SIMULASI AI — BUKAN DATA PAKAR' if simulasi else None)
    return Path(keluaran)


def render(md, tanda_air=None):
    perintah = [str(PYTHON), str(RENDER), '--a4']
    if tanda_air:
        perintah += ['--tanda-air', tanda_air]
    subprocess.run(perintah + [str(md)], check=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('perintah', choices=['instrumen', 'templat', 'laporan', 'kerangka', 'uji'])
    ap.add_argument('--data', default=str(TEMPLAT))
    ap.add_argument('--keluaran', default=str(DOCS / 'STC_LAPORAN_VALIDASI_PAKAR.md'))
    ap.add_argument('--simulasi', action='store_true', help='tandai laporan sebagai simulasi AI di setiap halaman')
    a = ap.parse_args()

    if a.perintah == 'uji':
        uji()
    elif a.perintah == 'instrumen':
        print('instrumen:', tulis_instrumen())
    elif a.perintah == 'templat':
        print('templat:', tulis_templat())
    elif a.perintah == 'kerangka':
        print('kerangka:', tulis_laporan(None, DOCS / 'STC_LAPORAN_VALIDASI_PAKAR_KERANGKA.md', kerangka=True))
    else:
        hasil = tulis_laporan(a.data, a.keluaran, simulasi=a.simulasi)
        if hasil is None:
            return 1
        print('laporan:', hasil)
    return 0


if __name__ == '__main__':
    sys.exit(main())
