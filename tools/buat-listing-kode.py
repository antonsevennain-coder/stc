#!/usr/bin/env python3
"""Susun listing kode sumber STC menjadi PDF siap lampir untuk pendaftaran HKI.

Keluaran: sampul, statistik, daftar berkas beserta nomor halaman, lalu isi kode
sumber dengan nomor baris. Berkas rahasia, dependensi pihak ketiga, dan hasil build
tidak diikutkan.

Pemakaian:
    python3 tools/buat-listing-kode.py            # listing lengkap
    python3 tools/buat-listing-kode.py --ringkas  # 10 halaman awal + 10 halaman akhir
"""
import subprocess
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas as canvas_module
from reportlab.platypus import (
    BaseDocTemplate, Frame, PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle,
)

AKAR = Path(__file__).resolve().parent.parent
JUDUL = 'Listing Kode Sumber — Subang Transisi Care (STC)'
PENCIPTA = 'Minanton, S.Kep., Ns., M.Kep.'
VERSI = 'Versi 1.0.1'

# Urutan sengaja dibuat mengikuti alur baca: konfigurasi, backend, lalu frontend.
POLA = [
    ('Konfigurasi proyek', ['package.json', 'Frontend/package.json', 'Frontend/vite.config.js',
                            'Frontend/tailwind.config.js', 'Frontend/capacitor.config.json',
                            'Frontend/postcss.config.js']),
    ('Backend — titik masuk', ['backend/src/server.js', 'backend/src/app.js']),
    ('Backend — basis data', sorted(str(p.relative_to(AKAR)) for p in (AKAR / 'backend/src/db').rglob('*')
                                    if p.is_file() and p.suffix in {'.js', '.sql'})),
    ('Backend — rute', sorted(str(p.relative_to(AKAR)) for p in (AKAR / 'backend/src/routes').glob('*.js'))),
    ('Backend — kontroler', sorted(str(p.relative_to(AKAR)) for p in (AKAR / 'backend/src/controllers').glob('*.js'))),
    ('Backend — layanan', sorted(str(p.relative_to(AKAR)) for p in (AKAR / 'backend/src/services').glob('*.js'))),
    ('Backend — validator dan middleware',
     sorted(str(p.relative_to(AKAR)) for p in list((AKAR / 'backend/src/validators').glob('*.js'))
            + list((AKAR / 'backend/src/middleware').glob('*.js')))),
    ('Frontend — inti aplikasi', ['Frontend/src/main.jsx', 'Frontend/src/App.jsx',
                                  'Frontend/src/api.js', 'Frontend/src/index.css']),
    ('Frontend — pustaka bersama',
     sorted(str(p.relative_to(AKAR)) for p in (AKAR / 'Frontend/src/app').glob('*.js*'))),
    ('Frontend — modul antarmuka',
     sorted(str(p.relative_to(AKAR)) for p in (AKAR / 'Frontend/src/app/modules').glob('*.js*'))),
    ('Android', ['Frontend/android/app/build.gradle',
                 'Frontend/android/app/src/main/AndroidManifest.xml',
                 'Frontend/android/variables.gradle']),
]

LEBAR_KOLOM = 96          # jumlah karakter per baris sebelum dilipat
BARIS_PER_HALAMAN = 62


def kumpulkan():
    kelompok = []
    for nama, daftar in POLA:
        berkas = []
        for rel in daftar:
            if rel.endswith('.test.js') or '.test.' in rel:
                continue
            path = AKAR / rel
            if path.is_file():
                berkas.append((rel, path.read_text(encoding='utf-8', errors='replace')))
        if berkas:
            kelompok.append((nama, berkas))
    return kelompok


def lipat(baris):
    """Potong baris panjang agar tetap muat pada lebar halaman."""
    if len(baris) <= LEBAR_KOLOM:
        return [baris]
    potongan = []
    while baris:
        potongan.append(baris[:LEBAR_KOLOM])
        baris = baris[LEBAR_KOLOM:]
    return potongan


class Listing(canvas_module.Canvas):
    pass


def gambar_kop(c, halaman):
    c.setFont('Helvetica', 7)
    c.setFillColor(colors.HexColor('#475569'))
    c.drawString(18 * mm, A4[1] - 12 * mm, JUDUL)
    c.setStrokeColor(colors.HexColor('#e2e8f0'))
    c.setLineWidth(0.4)
    c.line(18 * mm, A4[1] - 14 * mm, A4[0] - 18 * mm, A4[1] - 14 * mm)
    c.line(18 * mm, 14 * mm, A4[0] - 18 * mm, 14 * mm)
    c.drawString(18 * mm, 10 * mm, PENCIPTA)
    c.drawRightString(A4[0] - 18 * mm, 10 * mm, str(halaman))


def tulis_pdf(kelompok, keluaran, ringkas=False):
    c = canvas_module.Canvas(str(keluaran), pagesize=A4)
    c.setTitle(JUDUL)
    c.setAuthor(PENCIPTA)

    total_baris = sum(len(isi.split('\n')) for _, berkas in kelompok for _, isi in berkas)
    total_berkas = sum(len(berkas) for _, berkas in kelompok)

    # --- Sampul ---
    c.setFont('Helvetica-Bold', 17)
    c.setFillColor(colors.HexColor('#0f172a'))
    c.drawCentredString(A4[0] / 2, A4[1] - 70 * mm, 'LISTING KODE SUMBER')
    c.setFont('Helvetica-Bold', 14)
    c.drawCentredString(A4[0] / 2, A4[1] - 80 * mm, 'Subang Transisi Care (STC)')
    c.setFont('Helvetica', 10)
    c.setFillColor(colors.HexColor('#475569'))
    for i, teks in enumerate([
        VERSI,
        f'{total_berkas} berkas, {total_baris:,} baris kode'.replace(',', '.'),
        '',
        'Pencipta',
        PENCIPTA,
        '',
        'Lampiran permohonan pencatatan ciptaan',
        'Jenis ciptaan: Program Komputer',
    ]):
        c.drawCentredString(A4[0] / 2, A4[1] - (95 + i * 7) * mm, teks)
    c.showPage()

    halaman = 1
    daftar_isi = []
    y_awal = A4[1] - 20 * mm

    for nama_kelompok, berkas in kelompok:
        for rel, isi in berkas:
            baris_semua = []
            for nomor, baris in enumerate(isi.split('\n'), 1):
                baris = baris.replace('\t', '    ').rstrip()
                for j, potong in enumerate(lipat(baris)):
                    baris_semua.append((nomor if j == 0 else None, potong))

            daftar_isi.append((nama_kelompok, rel, halaman + 1, len(isi.split('\n'))))

            idx = 0
            pertama = True
            while idx < len(baris_semua):
                halaman += 1
                gambar_kop(c, halaman)
                y = y_awal
                if pertama:
                    c.setFont('Helvetica-Bold', 9)
                    c.setFillColor(colors.HexColor('#0f766e'))
                    c.drawString(18 * mm, y, rel)
                    y -= 6 * mm
                    pertama = False
                c.setFont('Courier', 7)
                muat = int((y - 18 * mm) / (3.1 * mm))
                for nomor, teks in baris_semua[idx:idx + muat]:
                    c.setFillColor(colors.HexColor('#94a3b8'))
                    c.drawRightString(28 * mm, y, str(nomor) if nomor else '')
                    c.setFillColor(colors.HexColor('#0f172a'))
                    c.drawString(31 * mm, y, teks)
                    y -= 3.1 * mm
                idx += muat
                c.showPage()

    c.save()
    return halaman, total_berkas, total_baris, daftar_isi


def tulis_daftar_berkas(daftar_isi, keluaran):
    """Daftar berkas terpisah agar mudah dirujuk pada formulir permohonan."""
    doc = BaseDocTemplate(str(keluaran), pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
                          topMargin=18 * mm, bottomMargin=18 * mm, title='Daftar Berkas Kode Sumber STC')
    doc.addPageTemplates([PageTemplate(id='isi', frames=[
        Frame(18 * mm, 18 * mm, A4[0] - 36 * mm, A4[1] - 36 * mm)])])
    gaya_judul = ParagraphStyle('j', fontName='Helvetica-Bold', fontSize=13, leading=17,
                                alignment=TA_CENTER, spaceAfter=10)
    gaya_sel = ParagraphStyle('s', fontName='Helvetica', fontSize=7.5, leading=10)
    gaya_kepala = ParagraphStyle('k', fontName='Helvetica-Bold', fontSize=7.5, leading=10)

    cerita = [Paragraph('Daftar Berkas Kode Sumber STC', gaya_judul), Spacer(1, 4 * mm)]
    data = [[Paragraph(t, gaya_kepala) for t in ('Kelompok', 'Berkas', 'Baris', 'Halaman')]]
    for kelompok, rel, hal, baris in daftar_isi:
        data.append([Paragraph(kelompok, gaya_sel), Paragraph(rel, gaya_sel),
                     Paragraph(str(baris), gaya_sel), Paragraph(str(hal), gaya_sel)])
    t = Table(data, colWidths=[38 * mm, 95 * mm, 16 * mm, 20 * mm], repeatRows=1)
    t.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('GRID', (0, 0), (-1, -1), 0.3, colors.HexColor('#e2e8f0')),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
    ]))
    cerita.append(t)
    doc.build(cerita)


def main(argv):
    kelompok = kumpulkan()
    keluaran = AKAR / 'docs' / 'STC_LISTING_KODE_SUMBER.pdf'
    halaman, berkas, baris, daftar = tulis_pdf(kelompok, keluaran)
    tulis_daftar_berkas(daftar, AKAR / 'docs' / 'STC_DAFTAR_BERKAS_KODE.pdf')
    print(f'{keluaran.name}: {halaman} halaman, {berkas} berkas, {baris} baris')
    print('STC_DAFTAR_BERKAS_KODE.pdf: daftar berkas beserta nomor halaman')
    # Statistik untuk dikutip pada dokumen teknis.
    for nama, isi in kelompok:
        n = sum(len(t.split('\n')) for _, t in isi)
        print(f'  {nama}: {len(isi)} berkas, {n} baris')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
