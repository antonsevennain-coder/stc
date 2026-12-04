#!/usr/bin/env python3
"""Jalankan suite black box lalu susun laporan pengujian dari hasil eksekusi nyata.

Laporan tidak boleh diketik manual: seluruh baris tabel dibangkitkan dari keluaran
vitest, sehingga status Valid/Tidak Valid selalu mencerminkan hasil uji terakhir.

Pemakaian:
    python3 tools/buat-laporan-blackbox.py
"""
import json
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
BACKEND = AKAR / 'backend'
HASIL = AKAR / 'docs' / 'STC_PENGUJIAN_BLACKBOX_v1.md'

TEKNIK = {
    'A': ('Autentikasi', 'Partisi ekuivalensi'),
    'B': ('Otorisasi peran', 'Tabel keputusan'),
    'C': ('Ambang klinis CDSS', 'Analisis nilai batas'),
    'D': ('Transisi status', 'Pengujian transisi status'),
    'E': ('Validasi masukan', 'Partisi tidak valid'),
}


def jalankan():
    keluaran = BACKEND / 'blackbox-result.json'
    proses = subprocess.run(
        ['npx', 'vitest', 'run', 'tests/blackbox.test.js', '--reporter=json',
         f'--outputFile={keluaran}'],
        cwd=BACKEND, capture_output=True, text=True,
    )
    if not keluaran.exists():
        print(proses.stdout[-2000:], proses.stderr[-2000:])
        raise SystemExit('vitest tidak menghasilkan berkas hasil')
    data = json.loads(keluaran.read_text())
    keluaran.unlink()
    return data


def bagi_nama(nama):
    """Pisahkan 'BB-A1 | kondisi | harapan' menjadi tiga kolom."""
    bagian = [b.strip() for b in nama.split('|')]
    if len(bagian) >= 3:
        return bagian[0], bagian[1], ' | '.join(bagian[2:])
    return bagian[0], nama, '-'


def susun(data):
    kasus = []
    for berkas in data.get('testResults', []):
        for uji in berkas.get('assertionResults', []):
            nama = uji.get('fullName') or uji.get('title', '')
            nama = re.sub(r'^[A-E]\.\s[^>]*>\s*', '', nama).strip()
            if not nama.startswith('BB-'):
                nama = uji.get('title', nama)
            kode, kondisi, harapan = bagi_nama(nama)
            lolos = uji.get('status') == 'passed'
            kasus.append({
                'kode': kode,
                'kelompok': kode.split('-')[1][0] if '-' in kode else '?',
                'kondisi': kondisi,
                'harapan': harapan,
                'lolos': lolos,
                'pesan': ' '.join(uji.get('failureMessages', []))[:300],
                'durasi': uji.get('duration') or 0,
            })
    kasus.sort(key=lambda k: (k['kelompok'], int(re.sub(r'\D', '', k['kode']) or 0)))
    return kasus


def tulis(kasus, data):
    total = len(kasus)
    lolos = sum(1 for k in kasus if k['lolos'])
    gagal = total - lolos
    BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
             'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
    saat = datetime.fromtimestamp(data.get('startTime', 0) / 1000)
    tanggal = f'{saat.day} {BULAN[saat.month - 1]} {saat.year}, pukul {saat:%H:%M}'

    baris = [
        '# Laporan Pengujian Black Box Sistem STC',
        '',
        '| | |',
        '|---|---|',
        '| **Dokumen** | Laporan Pengujian Black Box API STC |',
        '| **Versi** | 1.0 |',
        f'| **Waktu eksekusi** | {tanggal} |',
        '| **Objek uji** | REST API STC (backend) melalui antarmuka HTTP |',
        '| **Metode** | Black box: partisi ekuivalensi, nilai batas, tabel keputusan, transisi status |',
        f'| **Hasil** | {lolos} dari {total} kasus uji valid |',
        '',
        '> Seluruh kasus uji dijalankan otomatis dan hasil pada tabel di bawah dibangkitkan',
        '> langsung dari keluaran eksekusi. Pengujian menyentuh sistem hanya lewat request',
        '> HTTP, tanpa memanggil fungsi internal dan tanpa memeriksa basis data.',
        '',
        '---',
        '',
        '## 1. Ringkasan Hasil',
        '',
        '| Kelompok | Aspek yang diuji | Teknik | Jumlah | Valid | Tidak valid |',
        '|---|---|---|---|---|---|',
    ]

    for huruf, (aspek, teknik) in TEKNIK.items():
        grup = [k for k in kasus if k['kelompok'] == huruf]
        if not grup:
            continue
        v = sum(1 for k in grup if k['lolos'])
        baris.append(f'| {huruf} | {aspek} | {teknik} | {len(grup)} | {v} | {len(grup) - v} |')
    baris.append(f'| | **Total** | | **{total}** | **{lolos}** | **{gagal}** |')
    baris += ['', '## 2. Rincian Kasus Uji', '']

    for huruf, (aspek, teknik) in TEKNIK.items():
        grup = [k for k in kasus if k['kelompok'] == huruf]
        if not grup:
            continue
        baris += [f'### {huruf}. {aspek}', '', f'Teknik: {teknik}.', '',
                  '| Kode | Skenario | Hasil yang diharapkan | Kesimpulan |',
                  '|---|---|---|---|']
        for k in grup:
            simpul = 'Valid' if k['lolos'] else 'Tidak valid'
            baris.append(f"| {k['kode']} | {k['kondisi']} | {k['harapan']} | {simpul} |")
        baris.append('')

    if gagal:
        baris += ['## 3. Kasus Uji yang Tidak Valid', '',
                  '| Kode | Skenario | Pesan galat |', '|---|---|---|']
        for k in kasus:
            if not k['lolos']:
                pesan = k['pesan'].replace('|', '/').replace('\n', ' ')
                baris.append(f"| {k['kode']} | {k['kondisi']} | {pesan} |")
        baris.append('')

    baris += [
        '## 3. Cakupan dan Batasan' if not gagal else '## 4. Cakupan dan Batasan',
        '',
        'Sudah tercakup:',
        '',
        '- Autentikasi dan penolakan akses tanpa token yang sah.',
        '- Matriks kewenangan peran terhadap endpoint klinis dan administratif.',
        '- Seluruh ambang klinis CDSS diuji pada titik batas dan satu langkah di sekitarnya.',
        '- Transisi status kontrol dipercepat, kunjungan kader, dan penutupan kasus.',
        '- Penolakan masukan tidak valid pada endpoint utama.',
        '',
        'Belum tercakup dan memerlukan pengujian terpisah:',
        '',
        '- Antarmuka pengguna aplikasi web dan Android (pengujian black box tingkat UI).',
        '- Notifikasi lokal pengingat obat dan kontrol pada perangkat Android.',
        '- Uji beban, keamanan penetrasi, dan pemulihan setelah gangguan.',
        '- Perilaku pada basis data produksi; pengujian ini memakai basis data uji dalam memori.',
        '',
    ]

    HASIL.write_text('\n'.join(baris), encoding='utf-8')
    return total, lolos, gagal


def main():
    data = jalankan()
    kasus = susun(data)
    if not kasus:
        raise SystemExit('tidak ada kasus uji terbaca')
    total, lolos, gagal = tulis(kasus, data)
    print(f'{HASIL.name}: {total} kasus, {lolos} valid, {gagal} tidak valid')
    return 0


if __name__ == '__main__':
    sys.exit(main())
