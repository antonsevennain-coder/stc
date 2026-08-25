#!/usr/bin/env python3
"""Render dokumen Markdown STC menjadi PDF A5 dan DOCX A5.

Diagram mermaid tidak ditulis sebagai kode, melainkan disisipkan sebagai gambar
hasil render mermaid-cli (lihat docs/gambar/). Nama berkas gambar mengikuti pola
<nama-dokumen>-<nomor diagram>.png sesuai urutan kemunculan di Markdown.

Pemakaian:
    python3 tools/render-dokumen.py docs/NAMA.md [docs/LAIN.md ...]
"""
import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor
from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A5
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm as MM
from reportlab.platypus import (
    BaseDocTemplate, CondPageBreak, Frame, Image, ListFlowable, ListItem,
    NextPageTemplate, PageBreak, PageTemplate, Paragraph, Spacer, Table, TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents

AKAR = Path(__file__).resolve().parent.parent
GAMBAR = AKAR / 'docs' / 'gambar'

BODY, BOLD, ITALIC = 'Times-Roman', 'Times-Bold', 'Times-Italic'
SANS, SANS_BOLD = 'Helvetica', 'Helvetica-Bold'
BIRU = colors.HexColor('#0f766e')
GELAP = colors.HexColor('#0f172a')
ABU = colors.HexColor('#475569')
GARIS = colors.HexColor('#e2e8f0')

S = {
    'judul_sampul': ParagraphStyle('judul_sampul', fontName=SANS_BOLD, fontSize=18, leading=23,
                                   alignment=TA_CENTER, textColor=GELAP),
    'sub_sampul': ParagraphStyle('sub_sampul', fontName=BODY, fontSize=10.5, leading=15,
                                 alignment=TA_CENTER, textColor=ABU),
    'h1': ParagraphStyle('h1', fontName=SANS_BOLD, fontSize=13, leading=17, spaceBefore=13,
                         spaceAfter=7, textColor=BIRU),
    'h2': ParagraphStyle('h2', fontName=SANS_BOLD, fontSize=10.5, leading=14, spaceBefore=9,
                         spaceAfter=4, textColor=GELAP),
    'h3': ParagraphStyle('h3', fontName=BOLD, fontSize=9.6, leading=13, spaceBefore=7,
                         spaceAfter=3, textColor=GELAP),
    'body': ParagraphStyle('body', fontName=BODY, fontSize=9.2, leading=14, spaceAfter=5,
                           alignment=TA_JUSTIFY, textColor=colors.HexColor('#1e293b')),
    'bullet': ParagraphStyle('bullet', fontName=BODY, fontSize=9.2, leading=13.5, spaceAfter=2,
                             textColor=colors.HexColor('#1e293b')),
    'sel': ParagraphStyle('sel', fontName=BODY, fontSize=8.2, leading=11.5,
                          textColor=colors.HexColor('#1e293b')),
    'sel_kepala': ParagraphStyle('sel_kepala', fontName=SANS_BOLD, fontSize=8.2, leading=11.5,
                                 textColor=GELAP),
    'kutipan': ParagraphStyle('kutipan', fontName=ITALIC, fontSize=8.8, leading=13,
                              leftIndent=8, spaceAfter=6, textColor=ABU),
    'gambar_ket': ParagraphStyle('gambar_ket', fontName=BODY, fontSize=8, leading=11,
                                 alignment=TA_CENTER, textColor=ABU, spaceAfter=8),
    'h1_depan': ParagraphStyle('h1_depan', fontName=SANS_BOLD, fontSize=13, leading=17,
                               spaceAfter=8, textColor=BIRU),
    'toc1': ParagraphStyle('toc1', fontName=SANS_BOLD, fontSize=9, leading=13, spaceBefore=3),
    'toc2': ParagraphStyle('toc2', fontName=BODY, fontSize=8.6, leading=12, leftIndent=12),
    'label': ParagraphStyle('label', fontName=SANS_BOLD, fontSize=8.2, leading=11.5, textColor=ABU),
}


# --------------------------------------------------------------------------- parser

def potong_inline(teks):
    """Pecah teks menjadi segmen (isi, gaya) untuk **tebal**, `kode`, dan ~~coret~~."""
    teks = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', teks)          # tautan -> teksnya saja
    pola = re.compile(r'(\*\*.+?\*\*|`[^`]+`|~~.+?~~)')
    segmen = []
    for bagian in pola.split(teks):
        if not bagian:
            continue
        if bagian.startswith('**') and bagian.endswith('**'):
            segmen.append((bagian[2:-2], {'bold': True}))
        elif bagian.startswith('`') and bagian.endswith('`'):
            segmen.append((bagian[1:-1], {'code': True}))
        elif bagian.startswith('~~') and bagian.endswith('~~'):
            segmen.append((bagian[2:-2], {'strike': True}))
        else:
            segmen.append((bagian, {}))
    return segmen


def ke_markup(teks):
    """Ubah inline markdown menjadi markup mini reportlab."""
    hasil = []
    for isi, gaya in potong_inline(teks):
        isi = isi.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
        if gaya.get('bold'):
            isi = f'<b>{isi}</b>'
        elif gaya.get('code'):
            isi = f'<font face="Courier" size="8">{isi}</font>'
        elif gaya.get('strike'):
            isi = f'<strike>{isi}</strike>'
        hasil.append(isi)
    return ''.join(hasil)


def baca_blok(md_path):
    """Ubah Markdown menjadi daftar blok sederhana."""
    baris = md_path.read_text(encoding='utf-8').split('\n')
    blok, i, nomor_diagram = [], 0, 0

    while i < len(baris):
        b = baris[i]

        if b.startswith('```'):
            adalah_mermaid = b.strip().startswith('```mermaid')
            i += 1
            isi = []
            while i < len(baris) and not baris[i].startswith('```'):
                isi.append(baris[i])
                i += 1
            i += 1
            if adalah_mermaid:
                nomor_diagram += 1
                gambar = GAMBAR / f'{md_path.stem}-{nomor_diagram}.png'
                if gambar.exists():
                    blok.append(('img', str(gambar)))
                else:
                    print(f'  ! gambar diagram tidak ditemukan: {gambar.name}')
            continue

        if b.startswith('|') and i + 1 < len(baris) and re.match(r'^\|[\s:|-]+\|$', baris[i + 1]):
            tabel = []
            while i < len(baris) and baris[i].startswith('|'):
                if not re.match(r'^\|[\s:|-]+\|$', baris[i]):
                    sel = [s.strip() for s in baris[i].strip().strip('|').split('|')]
                    tabel.append(sel)
                i += 1
            blok.append(('table', tabel))
            continue

        if re.match(r'^#{1,4} ', b):
            tingkat = len(b) - len(b.lstrip('#'))
            blok.append((f'h{min(tingkat, 3)}', b.lstrip('#').strip()))
            i += 1
            continue

        if b.startswith('> '):
            kutipan = []
            while i < len(baris) and baris[i].startswith('>'):
                kutipan.append(baris[i].lstrip('>').strip())
                i += 1
            blok.append(('quote', ' '.join(k for k in kutipan if k)))
            continue

        if re.match(r'^[-*] ', b) or re.match(r'^\d+\. ', b):
            urut = bool(re.match(r'^\d+\. ', b))
            butir = []
            while i < len(baris) and (re.match(r'^[-*] ', baris[i]) or re.match(r'^\d+\. ', baris[i])
                                      or (baris[i].startswith('  ') and baris[i].strip() and butir)):
                if baris[i].startswith('  ') and butir and not re.match(r'^\s*[-*\d]', baris[i]):
                    butir[-1] += ' ' + baris[i].strip()
                else:
                    butir.append(re.sub(r'^([-*]|\d+\.)\s+', '', baris[i]))
                i += 1
            blok.append(('ol' if urut else 'ul', butir))
            continue

        if b.strip() == '---':
            blok.append(('hr', ''))
            i += 1
            continue

        if b.strip():
            paragraf = [b.strip()]
            i += 1
            while i < len(baris) and baris[i].strip() and not re.match(
                    r'^(#{1,4} |[-*] |\d+\. |\||```|> |---$)', baris[i]):
                paragraf.append(baris[i].strip())
                i += 1
            blok.append(('p', ' '.join(paragraf)))
            continue

        i += 1

    return blok


def pisah_sampul(blok):
    """Ambil judul dan tabel metadata pertama untuk halaman sampul."""
    judul, meta, sisa = '', [], []
    for jenis, isi in blok:
        if not judul and jenis == 'h1':
            judul = isi
            continue
        if judul and not meta and jenis == 'table':
            meta = [b for b in isi if len(b) >= 2 and b[0]]
            continue
        sisa.append((jenis, isi))
    if judul:
        # Judul dokumen sudah pindah ke sampul, jadi bab '##' naik menjadi tingkat teratas.
        naik = {'h2': 'h1', 'h3': 'h2'}
        sisa = [(naik.get(j, j), i) for j, i in sisa]
    return judul, meta, sisa


# ------------------------------------------------------------------------------ PDF

class DokumenPDF(BaseDocTemplate):
    def __init__(self, *a, **kw):
        super().__init__(*a, **kw)
        self.halaman_isi_pertama = None
        self.offset_halaman = 0
        self.judul_berjalan = ''

    def beforeDocument(self):
        self.halaman_isi_pertama = None

    def afterFlowable(self, f):
        if not isinstance(f, Paragraph):
            return
        if f.style.name == 'h1' and self.halaman_isi_pertama is None:
            self.halaman_isi_pertama = self.page
        halaman = self.page - self.offset_halaman
        if f.style.name == 'h1':
            self.notify('TOCEntry', (0, f.getPlainText(), halaman))
        elif f.style.name == 'h2':
            self.notify('TOCEntry', (1, f.getPlainText(), halaman))


def hias(canvas, doc, bernomor=True):
    if not bernomor:
        return
    canvas.saveState()
    lebar, tinggi = A5
    canvas.setFont(SANS, 7)
    canvas.setFillColor(ABU)
    canvas.drawString(16 * MM, tinggi - 11 * MM, doc.judul_berjalan[:70])
    canvas.setStrokeColor(GARIS)
    canvas.setLineWidth(0.4)
    canvas.line(16 * MM, tinggi - 13 * MM, lebar - 16 * MM, tinggi - 13 * MM)
    canvas.line(16 * MM, 13 * MM, lebar - 16 * MM, 13 * MM)
    canvas.drawRightString(lebar - 16 * MM, 9 * MM, str(canvas.getPageNumber() - doc.offset_halaman))
    canvas.restoreState()


def flowable_tabel(tabel, lebar_isi):
    kepala, *isi = tabel
    kolom = max(len(kepala), max((len(b) for b in isi), default=0))
    data = []
    for idx, brs in enumerate([kepala] + isi):
        brs = list(brs) + [''] * (kolom - len(brs))
        gaya = S['sel_kepala'] if idx == 0 else S['sel']
        data.append([Paragraph(ke_markup(s), gaya) for s in brs])
    # Lebar kolom mengikuti panjang isi, bukan dibagi rata: kolom angka tidak perlu
    # selebar kolom uraian.
    bobot = []
    for k in range(kolom):
        panjang = [len(re.sub(r'[*`~]', '', (b[k] if k < len(b) else ''))) for b in [kepala] + isi]
        bobot.append(max(4, sum(panjang) / len(panjang), min(len(str(kepala[k])) if k < len(kepala) else 4, 18)))
    total = sum(bobot)
    minimum, maksimum = 0.10, 0.62
    proporsi = [min(maksimum, max(minimum, b / total)) for b in bobot]
    skala = sum(proporsi)
    lebar_kolom = [lebar_isi * p / skala for p in proporsi]
    t = Table(data, colWidths=lebar_kolom, repeatRows=1)
    t.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('GRID', (0, 0), (-1, -1), 0.3, GARIS),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ('LEFTPADDING', (0, 0), (-1, -1), 4),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
    ]))
    return t


def flowable_gambar(path, lebar_isi, tinggi_isi):
    with PILImage.open(path) as im:
        w, h = im.size
    lebar = lebar_isi
    tinggi = lebar * h / w
    if tinggi > tinggi_isi:
        tinggi = tinggi_isi
        lebar = tinggi * w / h
    return Image(path, width=lebar, height=tinggi, hAlign='CENTER')


def bangun_pdf(md_path, keluaran, judul, meta, blok, offset=0):
    doc = DokumenPDF(str(keluaran), pagesize=A5, leftMargin=16 * MM, rightMargin=16 * MM,
                     topMargin=16 * MM, bottomMargin=16 * MM, title=judul,
                     author='Minanton, S.Kep., Ns., M.Kep.')
    doc.offset_halaman = offset
    doc.judul_berjalan = judul
    lebar_isi = A5[0] - 32 * MM
    tinggi_isi = A5[1] - 36 * MM

    doc.addPageTemplates([
        PageTemplate(id='depan', frames=[Frame(16 * MM, 16 * MM, lebar_isi, A5[1] - 32 * MM)],
                     onPage=lambda c, d: hias(c, d, False)),
        PageTemplate(id='isi', frames=[Frame(16 * MM, 16 * MM, lebar_isi, tinggi_isi)],
                     onPage=lambda c, d: hias(c, d, True)),
    ])

    cerita = [Spacer(1, 26 * MM), Paragraph(judul, S['judul_sampul']), Spacer(1, 10 * MM)]
    if meta:
        cerita.append(Table(
            [[Paragraph(ke_markup(k), S['label']), Paragraph(ke_markup(v), S['sel'])] for k, v in
             [(b[0], b[1]) for b in meta]],
            colWidths=[lebar_isi * 0.33, lebar_isi * 0.67],
            style=TableStyle([
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('LINEBELOW', (0, 0), (-1, -2), 0.3, GARIS),
                ('TOPPADDING', (0, 0), (-1, -1), 4),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                ('LEFTPADDING', (0, 0), (0, -1), 0),
            ])))
    cerita += [PageBreak(), Paragraph('Daftar Isi', S['h1_depan'])]
    toc = TableOfContents()
    toc.levelStyles = [S['toc1'], S['toc2']]
    toc.dotsMinLevel = 0
    cerita += [toc, NextPageTemplate('isi'), PageBreak()]

    for jenis, isi in blok:
        if jenis == 'h1':
            cerita.append(CondPageBreak(30 * MM))
            cerita.append(Paragraph(ke_markup(isi), S['h1']))
        elif jenis in ('h2', 'h3'):
            cerita.append(CondPageBreak(22 * MM))
            cerita.append(Paragraph(ke_markup(isi), S[jenis]))
        elif jenis == 'p':
            cerita.append(Paragraph(ke_markup(isi), S['body']))
        elif jenis == 'quote':
            cerita.append(Paragraph(ke_markup(isi), S['kutipan']))
        elif jenis in ('ul', 'ol'):
            butir = [ListItem(Paragraph(ke_markup(b), S['bullet']), leftIndent=10) for b in isi]
            urut = jenis == 'ol'
            cerita.append(ListFlowable(butir, bulletType='1' if urut else 'bullet',
                                       bulletFontName=BODY, bulletFontSize=9.2 if urut else 7,
                                       bulletFormat='%s.' if urut else None,
                                       leftIndent=14, bulletDedent=10, spaceAfter=5))
        elif jenis == 'table':
            cerita.append(Spacer(1, 2 * MM))
            cerita.append(flowable_tabel(isi, lebar_isi))
            cerita.append(Spacer(1, 3 * MM))
        elif jenis == 'img':
            cerita.append(CondPageBreak(60 * MM))
            cerita.append(flowable_gambar(isi, lebar_isi, tinggi_isi - 12 * MM))
            cerita.append(Spacer(1, 4 * MM))
        elif jenis == 'hr':
            cerita.append(Spacer(1, 3 * MM))

    doc.multiBuild(cerita)
    return doc.halaman_isi_pertama


# ----------------------------------------------------------------------------- DOCX

def docx_nomor_halaman(paragraf):
    """Sisipkan field PAGE agar nomor halaman ikut diperbarui Word."""
    run = paragraf.add_run()
    for tipe, teks in (('begin', None), (None, 'PAGE'), ('end', None)):
        if tipe:
            el = OxmlElement('w:fldChar')
            el.set(qn('w:fldCharType'), tipe)
        else:
            el = OxmlElement('w:instrText')
            el.set(qn('xml:space'), 'preserve')
            el.text = teks
        run._r.append(el)


def tulis_inline(paragraf, teks):
    for isi, gaya in potong_inline(teks):
        run = paragraf.add_run(isi)
        run.bold = bool(gaya.get('bold'))
        run.font.strike = bool(gaya.get('strike'))
        if gaya.get('code'):
            run.font.name = 'Consolas'
            run.font.size = Pt(8.5)


def bangun_docx(keluaran, judul, meta, blok):
    doc = Document()
    bagian = doc.sections[0]
    bagian.page_width, bagian.page_height = Mm(148), Mm(210)
    for sisi in ('left_margin', 'right_margin', 'top_margin', 'bottom_margin'):
        setattr(bagian, sisi, Mm(16))

    normal = doc.styles['Normal']
    normal.font.name = 'Times New Roman'
    normal.font.size = Pt(10)
    normal.paragraph_format.space_after = Pt(5)

    kaki = bagian.footer.paragraphs[0]
    kaki.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    docx_nomor_halaman(kaki)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(judul)
    r.bold = True
    r.font.size = Pt(18)
    r.font.name = 'Arial'
    doc.add_paragraph()

    if meta:
        t = doc.add_table(rows=0, cols=2)
        t.style = 'Light List Accent 1'
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        for kunci, nilai, *_ in meta:
            sel = t.add_row().cells
            tulis_inline(sel[0].paragraphs[0], f'**{kunci}**')
            tulis_inline(sel[1].paragraphs[0], nilai)
    doc.add_page_break()

    lebar_isi = Mm(148 - 32)
    for jenis, isi in blok:
        if jenis in ('h1', 'h2', 'h3'):
            tingkat = {'h1': 1, 'h2': 2, 'h3': 3}[jenis]
            h = doc.add_heading(level=tingkat)
            tulis_inline(h, isi)
            for run in h.runs:
                run.font.color.rgb = RGBColor(0x0F, 0x76, 0x6E) if tingkat == 1 else RGBColor(0x0F, 0x17, 0x2A)
        elif jenis == 'p':
            tulis_inline(doc.add_paragraph(), isi)
        elif jenis == 'quote':
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Mm(5)
            tulis_inline(p, isi)
            for run in p.runs:
                run.italic = True
        elif jenis in ('ul', 'ol'):
            gaya = 'List Number' if jenis == 'ol' else 'List Bullet'
            for b in isi:
                tulis_inline(doc.add_paragraph(style=gaya), b)
        elif jenis == 'table':
            kepala, *baris = isi
            kolom = max(len(kepala), max((len(b) for b in baris), default=0))
            t = doc.add_table(rows=1, cols=kolom)
            t.style = 'Table Grid'
            for idx, teks in enumerate(list(kepala) + [''] * (kolom - len(kepala))):
                tulis_inline(t.rows[0].cells[idx].paragraphs[0], f'**{teks}**')
            for b in baris:
                sel = t.add_row().cells
                for idx, teks in enumerate(list(b) + [''] * (kolom - len(b))):
                    tulis_inline(sel[idx].paragraphs[0], teks)
            for row in t.rows:
                for c in row.cells:
                    for par in c.paragraphs:
                        for run in par.runs:
                            run.font.size = Pt(8)
            doc.add_paragraph()
        elif jenis == 'img':
            with PILImage.open(isi) as im:
                w, h = im.size
            lebar = lebar_isi
            tinggi = Mm(lebar.mm * h / w)
            batas = Mm(150)
            if tinggi > batas:
                lebar = Mm(batas.mm * w / h)
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.add_run().add_picture(isi, width=lebar)

    doc.save(str(keluaran))


# ----------------------------------------------------------------------------- main

def main(argv):
    if not argv:
        print(__doc__)
        return 1
    for arg in argv:
        md = Path(arg).resolve()
        blok = baca_blok(md)
        judul, meta, sisa = pisah_sampul(blok)
        pdf = md.with_suffix('.pdf')
        docx = md.with_suffix('.docx')
        awal = bangun_pdf(md, pdf.with_name(pdf.stem + '.tmp.pdf'), judul, meta, sisa, offset=0)
        bangun_pdf(md, pdf, judul, meta, sisa, offset=(awal or 1) - 1)
        pdf.with_name(pdf.stem + '.tmp.pdf').unlink(missing_ok=True)
        bangun_docx(docx, judul, meta, sisa)
        print(f'{md.name}: {pdf.name} + {docx.name} (front matter {(awal or 1) - 1} halaman)')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
