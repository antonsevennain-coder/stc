#!/usr/bin/env python3
"""Bangun Buku Manual STC ukuran A5 dari public/manual-book.html.

Keluaran ditujukan untuk lampiran pendaftaran HKI: sampul, halaman identitas
ciptaan, daftar isi bernomor halaman, lalu isi manual.
"""
import html
import os
import re
from bs4 import BeautifulSoup, NavigableString, Tag
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A5
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, CondPageBreak, Frame, Image, ListFlowable, ListItem,
    NextPageTemplate, PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents

SRC = '/Users/minanton/Documents/Project/stc/Frontend/public/manual-book.html'
LOGO = '/Users/minanton/Documents/Project/stc/Frontend/public/logo_pasien.png'
OUT = '/Users/minanton/Documents/Project/stc/docs/Buku-Manual-STC-A5.pdf'

JUDUL = 'Buku Manual Subang Transisi Care (STC)'
SUBJUDUL = 'Panduan Penggunaan Sistem Koordinasi Transisi Pasien Pasca Rawat Inap'
VERSI = 'Versi 1.0.1'
PENCIPTA = 'Minanton, S.Kep., Ns., M.Kep.'
SUREL = 'Minanton@polsub.ac.id'
TELEPON = '085256365693'
KONTRAK = '208/C3/DT.05.00/PL-BARU/2026'
PENDANAAN = (
    'Sistem STC didanai oleh Kementerian Pendidikan Tinggi, Sains, dan Teknologi '
    'melalui Hibah Penelitian Fundamental Tahun 2026, nomor kontrak ' + KONTRAK + '.'
)
TAHUN = '2026'

# Istilah antarmuka yang berubah pada rilis 1.0.1.
ISTILAH_BARU = [
    (re.compile(r'\bSelf-?Check\b'), 'Periksa Mandiri'),
    (re.compile(r'\bself-?check\b'), 'periksa mandiri'),
]


def daftar_font():
    """Times dipakai untuk isi: angka lining lebih jelas untuk dosis dan penomoran."""
    return 'Times-Roman', 'Times-Bold', 'Times-Italic'


BODY, BOLD, ITALIC = daftar_font()
SANS, SANS_BOLD = 'Helvetica', 'Helvetica-Bold'
BIRU = colors.HexColor('#0f766e')
GELAP = colors.HexColor('#0f172a')
ABU = colors.HexColor('#475569')

styles = getSampleStyleSheet()
S = {
    'judul_sampul': ParagraphStyle('judul_sampul', fontName=SANS_BOLD, fontSize=20, leading=25,
                                   alignment=TA_CENTER, textColor=GELAP),
    'sub_sampul': ParagraphStyle('sub_sampul', fontName=BODY, fontSize=11, leading=16,
                                 alignment=TA_CENTER, textColor=ABU),
    'sampul_kecil': ParagraphStyle('sampul_kecil', fontName=BODY, fontSize=9.5, leading=14,
                                   alignment=TA_CENTER, textColor=ABU),
    'h1': ParagraphStyle('h1', fontName=SANS_BOLD, fontSize=14, leading=18, spaceBefore=14,
                         spaceAfter=8, textColor=BIRU),
    'h2': ParagraphStyle('h2', fontName=SANS_BOLD, fontSize=11, leading=15, spaceBefore=10,
                         spaceAfter=5, textColor=GELAP),
    'h3': ParagraphStyle('h3', fontName=BOLD, fontSize=9.8, leading=14, spaceBefore=8,
                         spaceAfter=3, textColor=GELAP),
    'body': ParagraphStyle('body', fontName=BODY, fontSize=9.3, leading=14.2, spaceAfter=6,
                           alignment=TA_JUSTIFY, textColor=colors.HexColor('#1e293b')),
    'bullet': ParagraphStyle('bullet', fontName=BODY, fontSize=9.3, leading=14, spaceAfter=2.5,
                             textColor=colors.HexColor('#1e293b')),
    'h1_depan': ParagraphStyle('h1_depan', fontName=SANS_BOLD, fontSize=14, leading=18,
                               spaceAfter=10, textColor=BIRU),
    'toc1': ParagraphStyle('toc1', fontName=SANS_BOLD, fontSize=9.5, leading=13, spaceBefore=3),
    'toc2': ParagraphStyle('toc2', fontName=BODY, fontSize=9, leading=12, leftIndent=12),
    'label': ParagraphStyle('label', fontName=SANS_BOLD, fontSize=8.5, leading=12, textColor=ABU),
    'nilai': ParagraphStyle('nilai', fontName=BODY, fontSize=9, leading=13, textColor=GELAP),
}


def rapikan_nomor(teks):
    """Samakan penomoran bab/subbab: '7 Judul' dan '7. Judul' menjadi '7. Judul'."""
    return re.sub(r'^(\d+(?:\.\d+)*)\.?\s+', lambda m: m.group(1).rstrip('.') + '. ', teks)


def bersihkan(node):
    """Ubah inline HTML jadi markup mini yang dipahami reportlab."""
    keluar = []
    for anak in node.children:
        if isinstance(anak, NavigableString):
            keluar.append(html.escape(str(anak)))
        elif isinstance(anak, Tag):
            if anak.name == 'svg':
                continue
            isi = bersihkan(anak)
            if anak.name in ('strong', 'b'):
                keluar.append(f'<b>{isi}</b>')
            elif anak.name in ('em', 'i'):
                keluar.append(f'<i>{isi}</i>')
            elif anak.name == 'code':
                keluar.append(f'<font face="Courier">{isi}</font>')
            elif anak.name == 'br':
                keluar.append('<br/>')
            else:
                keluar.append(isi)
    teks = ''.join(keluar)
    teks = re.sub(r'\s+', ' ', teks).strip()
    for pola, ganti in ISTILAH_BARU:
        teks = pola.sub(ganti, teks)
    return teks


def ambil_konten():
    """Telusuri DOM secara rekursif.

    Isi manual banyak dibungkus kartu <div>, bukan hanya <p>/<ul>, sehingga
    penyaringan berdasarkan nama tag saja akan menghilangkan banyak materi.
    """
    soup = BeautifulSoup(open(SRC, encoding='utf-8').read(), 'html.parser')
    for buang in soup.find_all(['nav', 'header', 'footer', 'script', 'style', 'svg', 'input', 'button']):
        buang.decompose()

    for h in soup.find_all(['h2', 'h3']):
        if h.get_text(strip=True).lower() == 'daftar isi':
            induk = h.find_parent(['div', 'aside', 'section'])
            (induk or h).decompose()

    LEWATI = ('Subang Transisi Care · Panduan Penggunaan', 'Buku Manual STC')
    blok = []

    def anak_tag(el):
        return [a for a in el.children if isinstance(a, Tag)]

    def pasangan_label(el):
        """Kartu 'label + keterangan' digabung jadi satu baris definisi."""
        anak = anak_tag(el)
        if len(anak) != 2 or any(anak_tag(a) for a in anak):
            return None
        label, isi = bersihkan(anak[0]), bersihkan(anak[1])
        if not label or not isi or len(label) > 45:
            return None
        return f'<b>{label}</b> — {isi}'

    def telusuri(el):
        """Kembalikan True bila subtree ini sudah menghasilkan keluaran."""
        if el.name in ('h1', 'h2', 'h3', 'h4'):
            teks = bersihkan(el)
            if teks and teks not in LEWATI:
                blok.append((el.name if el.name != 'h1' else 'h2', teks, None))
            return bool(teks)

        if el.name == 'p':
            teks = bersihkan(el)
            if teks and teks not in LEWATI:
                blok.append(('p', teks, None))
            return bool(teks)

        if el.name in ('ul', 'ol'):
            butir = [bersihkan(li) for li in el.find_all('li', recursive=False)]
            butir = [b for b in butir if b]
            if butir:
                blok.append(('list', butir, el.name))
            return bool(butir)

        if el.name == 'table':
            baris = []
            for tr in el.find_all('tr'):
                sel = [bersihkan(td) for td in tr.find_all(['td', 'th'])]
                if any(sel):
                    baris.append(sel)
            if baris:
                blok.append(('tabel', baris, None))
            return bool(baris)

        gabung = pasangan_label(el)
        if gabung:
            blok.append(('p', gabung, None))
            return True

        keluar = False
        for anak in anak_tag(el):
            keluar = telusuri(anak) or keluar

        if not keluar:
            teks = bersihkan(el)
            if teks and teks not in LEWATI:
                blok.append(('p', teks, None))
                return True
        return keluar

    telusuri(soup.body or soup)
    return blok


class Dokumen(BaseDocTemplate):
    def __init__(self, *a, **kw):
        super().__init__(*a, **kw)
        self.halaman_isi_pertama = None

    def beforeDocument(self):
        # multiBuild menjalankan beberapa tahap; hitung ulang tiap tahap agar
        # nilainya berasal dari tahap terakhir, saat daftar isi sudah final.
        self.halaman_isi_pertama = None

    def afterFlowable(self, flowable):
        if not isinstance(flowable, Paragraph):
            return
        if flowable.style.name == 'h1' and self.halaman_isi_pertama is None:
            self.halaman_isi_pertama = self.page
        gaya = flowable.style.name
        # Nomor di daftar isi harus sama dengan yang tercetak di kaki halaman.
        halaman = self.page - self.offset_halaman
        if gaya == 'h1':
            self.notify('TOCEntry', (0, flowable.getPlainText(), halaman))
        elif gaya == 'h2':
            self.notify('TOCEntry', (1, flowable.getPlainText(), halaman))


def hias_halaman(canvas, doc, bernomor=True):
    canvas.saveState()
    lebar, tinggi = A5
    if bernomor:
        canvas.setFont(SANS, 7.5)
        canvas.setFillColor(ABU)
        canvas.drawString(18 * mm, tinggi - 12 * mm, JUDUL)
        canvas.setStrokeColor(colors.HexColor('#e2e8f0'))
        canvas.setLineWidth(0.4)
        canvas.line(18 * mm, tinggi - 14 * mm, lebar - 18 * mm, tinggi - 14 * mm)
        canvas.line(18 * mm, 14 * mm, lebar - 18 * mm, 14 * mm)
        canvas.drawString(18 * mm, 10 * mm, VERSI)
        canvas.drawRightString(lebar - 18 * mm, 10 * mm, str(canvas.getPageNumber() - doc.offset_halaman))
    canvas.restoreState()


def bangun(offset=0, keluaran=OUT):
    blok = ambil_konten()
    doc = Dokumen(keluaran, pagesize=A5, leftMargin=18 * mm, rightMargin=18 * mm,
                  topMargin=18 * mm, bottomMargin=18 * mm, title=JUDUL, author=PENCIPTA,
                  subject='Buku manual penggunaan sistem STC', creator='STC System')
    doc.offset_halaman = offset

    bingkai_polos = Frame(18 * mm, 18 * mm, A5[0] - 36 * mm, A5[1] - 36 * mm, id='polos')
    bingkai_isi = Frame(18 * mm, 18 * mm, A5[0] - 36 * mm, A5[1] - 40 * mm, id='isi')
    doc.addPageTemplates([
        PageTemplate(id='depan', frames=[bingkai_polos],
                     onPage=lambda c, d: hias_halaman(c, d, bernomor=False)),
        PageTemplate(id='isi', frames=[bingkai_isi],
                     onPage=lambda c, d: hias_halaman(c, d, bernomor=True)),
    ])

    cerita = []

    # --- Sampul ---
    cerita.append(Spacer(1, 14 * mm))
    if os.path.exists(LOGO):
        cerita.append(Image(LOGO, width=26 * mm, height=26 * mm, hAlign='CENTER'))
        cerita.append(Spacer(1, 8 * mm))
    cerita.append(Paragraph(JUDUL, S['judul_sampul']))
    cerita.append(Spacer(1, 4 * mm))
    cerita.append(Paragraph(SUBJUDUL, S['sub_sampul']))
    cerita.append(Spacer(1, 3 * mm))
    cerita.append(Paragraph(VERSI, S['sampul_kecil']))
    cerita.append(Spacer(1, 26 * mm))
    cerita.append(Paragraph('Pencipta', ParagraphStyle('label_tengah', parent=S['label'], alignment=TA_CENTER)))
    cerita.append(Paragraph(PENCIPTA, S['sub_sampul']))
    cerita.append(Spacer(1, 12 * mm))
    cerita.append(Paragraph(PENDANAAN, S['sampul_kecil']))
    cerita.append(Spacer(1, 8 * mm))
    cerita.append(Paragraph(TAHUN, S['sampul_kecil']))
    cerita.append(PageBreak())

    # --- Identitas ciptaan ---
    cerita.append(Paragraph('Identitas Ciptaan', S['h1_depan']))
    baris = [
        ('Judul Ciptaan', JUDUL),
        ('Jenis Ciptaan', 'Program Komputer beserta buku manual penggunaannya'),
        ('Nama Sistem', 'Subang Transisi Care (STC)'),
        ('Versi', VERSI),
        ('Pencipta', PENCIPTA),
        ('Surel', SUREL),
        ('Telepon', TELEPON),
        ('Kewarganegaraan', 'Indonesia'),
        ('Sumber Pendanaan', 'Hibah Penelitian Fundamental 2026, kontrak ' + KONTRAK),
        ('Platform', 'Aplikasi web dan aplikasi Android (MySTC untuk pasien, STC Kader untuk kader)'),
        ('Alamat Publikasi', 'https://stc-subang.tech'),
        ('Tahun', TAHUN),
    ]
    tabel = Table(
        [[Paragraph(k, S['label']), Paragraph(v, S['nilai'])] for k, v in baris],
        colWidths=[32 * mm, 80 * mm],
    )
    tabel.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LINEBELOW', (0, 0), (-1, -2), 0.3, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('LEFTPADDING', (0, 0), (0, -1), 0),
    ]))
    cerita.append(tabel)
    cerita.append(PageBreak())

    # --- Daftar isi ---
    cerita.append(Paragraph('Daftar Isi', S['h1_depan']))
    toc = TableOfContents()
    toc.levelStyles = [S['toc1'], S['toc2']]
    toc.dotsMinLevel = 0
    cerita.append(toc)
    cerita.append(NextPageTemplate('isi'))
    cerita.append(PageBreak())

    # --- Isi ---
    peta = {'h2': 'h1', 'h3': 'h2', 'h4': 'h3'}
    def jadikan_flowable(jenis, isi, extra):
        if jenis in peta:
            return Paragraph(rapikan_nomor(isi), S[peta[jenis]])
        if jenis == 'p':
            return Paragraph(isi, S['body'])
        if jenis == 'tabel':
            lebar = (A5[0] - 36 * mm) / max(len(isi[0]), 1)
            tabel = Table([[Paragraph(sel, S['bullet']) for sel in baris] for baris in isi],
                          colWidths=[lebar] * len(isi[0]))
            tabel.setStyle(TableStyle([
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('GRID', (0, 0), (-1, -1), 0.3, colors.HexColor('#e2e8f0')),
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
                ('TOPPADDING', (0, 0), (-1, -1), 3),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
            ]))
            return tabel
        butir = [ListItem(Paragraph(b, S['bullet']), leftIndent=10) for b in isi]
        return ListFlowable(
            butir, bulletType='1' if extra == 'ol' else 'bullet',
            bulletFontName=BODY, bulletFontSize=8, leftIndent=12, bulletDedent=8,
            spaceAfter=6,
        )

    for jenis, isi, extra in blok:
        if jenis == 'h2':
            cerita.append(CondPageBreak(32 * mm))
        elif jenis in ('h3', 'h4'):
            cerita.append(CondPageBreak(24 * mm))
        cerita.append(jadikan_flowable(jenis, isi, extra))

    doc.multiBuild(cerita)
    return doc.halaman_isi_pertama


if __name__ == '__main__':
    import tempfile
    # Tahap 1: cari tahu berapa halaman front matter, tanpa mengubah berkas final.
    sementara = tempfile.NamedTemporaryFile(suffix='.pdf', delete=False).name
    awal_isi = bangun(offset=0, keluaran=sementara)
    os.unlink(sementara)
    # Tahap 2: nomor halaman isi dimulai dari 1.
    bangun(offset=(awal_isi or 1) - 1, keluaran=OUT)
    print('tersimpan:', OUT, '| front matter:', (awal_isi or 1) - 1, 'halaman')
