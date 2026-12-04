#!/usr/bin/env python3
"""Simulasi penilaian delapan persona pakar oleh AI untuk UJI COBA instrumen validasi STC.

BUKAN data pakar. Dipakai untuk menguji kejelasan butir, mengantisipasi butir yang berisiko
tidak lolos, dan menjaring perbaikan sebelum penilaian pakar sungguhan. Setiap nilai ditulis
eksplisit di bawah beserta alasannya, berpijak pada dokumen dan kode sistem STC 1.0.1, sehingga
dapat diaudit dan tidak berasal dari angka acak.

Pemakaian:
    .venv-docs/bin/python tools/simulasi-pakar-ai.py
Keluaran:
    docs/validasi-simulasi/isian-SIMULASI-AI.xlsx
    docs/STC_SIMULASI_PENILAIAN_PAKAR_AI.md (+ .pdf, .docx) bertanda air di setiap halaman
"""
import importlib.util
import subprocess
import sys
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('vp', AKAR / 'tools' / 'validasi-pakar.py')
vp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(vp)

KELUARAN_XLSX = AKAR / 'docs' / 'validasi-simulasi' / 'isian-SIMULASI-AI.xlsx'
KELUARAN_MD = AKAR / 'docs' / 'STC_SIMULASI_PENILAIAN_PAKAR_AI.md'

# Urutan nilai mengikuti panel: P1 SpPD, P2 dokter layanan primer, P3 perawat RS,
# P4 perawat Puskesmas, P5 perawat komunitas, P6 manajemen RS, P7 manajemen Puskesmas
# dan pembiayaan, P8 informatika kesehatan.
NILAI = {
    'A1':  [4, 4, 4, 4, 4, 4, 3, 4],
    'A2':  [4, 4, 4, 4, 3, 4, 4, 4],
    'A3':  [4, 4, 4, 4, 4, 4, 4, 4],
    'A4':  [3, 3, 4, 4, 4, 4, 4, 4],
    'A5':  [4, 4, 4, 4, 4, 4, 4, 4],
    'A6':  [4, 4, 4, 3, 4, 4, 3, 4],
    'A7':  [4, 4, 4, 3, 2, 3, 2, 4],
    'A8':  [4, 4, 4, 4, 4, 4, 4, 4],
    'A9':  [2, 2, 3, 2, 3, 3, 3, 3],
    'A10': [4, 3, 4, 4, 4, 4, 4, 4],
    'A11': [4, 4, 4, 4, 4, 4, 4, 3],
    'A12': [3, 3, 4, 4, 4, 2, 2, 4],
    'A13': [4, 4, 4, 4, 4, 3, 3, 2],
    'B1':  [3, 3, 4, 4, 4, 4, 4, 4],
    'B2':  [3, 3, 4, 4, 4, 4, 4, 4],
    'B3':  [3, 3, 4, 3, 4, 4, 4, 4],
    'B4':  [4, 4, 4, 4, 4, 4, 4, 4],
    'B5':  [4, 3, 4, 4, 4, 4, 4, 4],
    'B6':  [3, 3, 4, 4, 4, 4, 4, 4],
    'B7':  [4, 4, 4, 4, 4, 4, 4, 4],
    'B8':  [1, 2, 2, 2, 2, 2, 3, 3],
    'B9':  [3, 3, 3, 4, 4, 4, 4, 4],
    'B10': [3, 3, 3, 3, 4, 4, 4, 4],
    'B11': [3, 4, 4, 3, 3, 4, 4, 4],
    'B12': [4, 4, 4, 3, 4, 4, 4, 4],
    'B13': [2, 2, 3, 2, 2, 3, 3, 3],
    'B14': [3, 3, 3, 3, 3, 3, 3, 2],
    'B15': [4, 4, 4, 4, 4, 3, 4, 2],
    'B16': [4, 4, 4, 4, 4, 4, 4, 4],
    'C1':  [4, 4, 4, 4, 4, 4, 4, 4],
    'C2':  [4, 4, 3, 4, 3, 4, 4, 4],
    'C3':  [3, 3, 3, 3, 2, 4, 3, 4],
    'C4':  [4, 4, 3, 4, 3, 4, 4, 4],
    'C5':  [4, 4, 4, 4, 4, 4, 4, 4],
    'C6':  [3, 4, 3, 3, 3, 4, 4, 4],
    'C7':  [4, 4, 4, 4, 4, 4, 4, 4],
    'C8':  [4, 4, 4, 4, 4, 4, 4, 3],
    'C9':  [4, 4, 4, 4, 4, 4, 4, 4],
    'C10': [4, 4, 3, 4, 4, 3, 4, 4],
    'C11': [4, 4, 4, 4, 3, 4, 4, 3],
    'C12': [3, 3, 3, 3, 3, 4, 4, 2],
}

# (butir, persona, saran). Setiap saran berpijak pada kondisi sistem atau dokumen yang dapat diperiksa.
SARAN = [
    ('A1', 'P7', 'Posbindu PTM tercantum pada rantai layanan hasil workshop, tetapi tidak muncul sebagai simpul dalam alur blueprint.'),
    ('A2', 'P5', 'Peran keluarga baru berupa akun pendamping; tugasnya dalam alur (misalnya siapa yang mengisi periksa mandiri) belum digambarkan.'),
    ('A4', 'P1', 'Skor LACE dikembangkan dan divalidasi di luar Indonesia. Perlu rencana kalibrasi pada data pasien RSUD Subang sebelum titik potongnya dipakai untuk keputusan.'),
    ('A6', 'P4', 'Pasien yang pulang Jumat sore baru terverifikasi Senin. Tetapkan petugas piket atau batas waktu dalam jam kalender untuk risiko tinggi.'),
    ('A7', 'P5', 'Kader bekerja sukarela dan membina banyak warga. Batas 3 hari untuk risiko tinggi sulit dipenuhi tanpa pembagian beban dan dukungan transport.'),
    ('A7', 'P7', 'Belum ada mekanisme ketika kader tidak dapat berkunjung tepat waktu: siapa yang mengambil alih dan bagaimana sistem mengingatkan.'),
    ('A9', 'P1', 'Alert MERAH adalah kegawatan, tetapi batas responsnya dihitung dalam jam kerja. Alert yang terbit pukul 20.00 atau pada hari libur tidak memiliki penanggap hingga hari kerja berikutnya.'),
    ('A9', 'P2', 'Untuk alert MERAH di luar jam kerja, sistem perlu langsung memberi arahan kepada pasien dan keluarga untuk ke IGD atau menghubungi PSC 119, tanpa menunggu petugas.'),
    ('A9', 'P4', 'Perlu jadwal piket penanggap alert MERAH yang tercatat di sistem, termasuk akhir pekan.'),
    ('A10', 'P2', 'Untuk pasien risiko tinggi, masa transisi 30 hari mungkin terlalu pendek; pertimbangkan 60 sampai 90 hari dengan evaluasi berjenjang.'),
    ('A11', 'P8', 'Peran admin sistem tidak tercantum pada matriks RACI, padahal admin mengelola akun dan audit.'),
    ('A12', 'P6', 'Indikator utama yang menjadi alasan program — angka rawat inap ulang 30 hari (data awal 14,8%) — tidak tercantum pada indikator model.'),
    ('A12', 'P7', 'Tambahkan indikator pembiayaan dan kepatuhan pengambilan obat PRB agar manfaat bagi JKN dapat diukur.'),
    ('A12', 'P1', 'Tambahkan indikator kunjungan IGD dalam 30 hari sebagai luaran klinis.'),
    ('A13', 'P8', 'Belum ada cadangan basis data dan belum ada batas nilai wajar pada isian klinis. Keduanya memengaruhi keamanan dan integritas data.'),
    ('A13', 'P6', 'Perlu kebijakan persetujuan pasien atas pemanfaatan datanya dan prosedur bila terjadi kebocoran data.'),
    ('B1', 'P1', 'Titik potong LACE ≥10 berasal dari studi luar negeri; tandai sebagai sementara sampai ada kalibrasi lokal.'),
    ('B2', 'P1', 'Bedakan hipertensi emergensi (disertai gejala kerusakan organ) dari hipertensi urgensi (tanpa gejala). Tidak semua tensi ≥180/120 tanpa gejala memerlukan IGD; aturan saat ini berisiko membebani IGD.'),
    ('B2', 'P2', 'Tambahkan pertanyaan gejala (nyeri kepala hebat, nyeri dada, sesak, gangguan penglihatan, kelemahan satu sisi) untuk menentukan rujuk IGD atau penanganan cepat di Puskesmas.'),
    ('B3', 'P2', 'Tensi 140–159 yang menetap pada dua pengukuran berturut-turut tidak memicu apa pun. Pertimbangkan alert KUNING berbasis pengukuran berulang.'),
    ('B3', 'P4', 'Pada draf workshop, ambang KUNING dimulai dari sistolik 140. Bila 160 dipertahankan, alasan klinisnya perlu dicatat.'),
    ('B5', 'P2', 'Sertakan gejala krisis hiperglikemia — napas cepat dan dalam, haus berlebihan, penurunan kesadaran — sebagai pemicu tambahan.'),
    ('B6', 'P1', 'GDS 181–249 yang berulang juga perlu perhatian; pertimbangkan aturan berbasis tren.'),
    ('B7', 'P1', 'Tambahkan tingkat lebih berat: GDS di bawah 54 mg/dL atau penurunan kesadaran harus diperlakukan sebagai kegawatan dengan arahan ke IGD.'),
    ('B8', 'P1', 'Kolesterol tinggi bukan kegawatan. Menyamakannya dengan hipertensi emergensi dan hipoglikemia mengaburkan prioritas dan menimbulkan kelelahan alert. Jadikan KUNING atau evaluasi terjadwal pada kontrol.'),
    ('B8', 'P2', 'Cukup dijadwalkan untuk evaluasi terapi lipid pada kontrol berikutnya, tidak perlu respons dalam 1 jam.'),
    ('B8', 'P4', 'Bila tetap MERAH, perawat akan menerima banyak alert MERAH yang tidak mendesak dan berisiko terlambat menanggapi yang benar-benar gawat.'),
    ('B8', 'P6', 'Alert MERAH yang tidak mendesak menurunkan kepercayaan petugas terhadap sistem.'),
    ('B9', 'P1', 'Kolesterol 200–239 cukup menjadi catatan untuk kontrol, tidak perlu alert waktu nyata.'),
    ('B10', 'P1', 'Tambahkan tanda stroke yang jelas: wajah perot, bicara pelo, dan kelemahan mendadak satu sisi tubuh. SOP keluarga sudah memuatnya, tetapi daftar gejala sistem belum.'),
    ('B10', 'P3', 'Nyeri dada sebaiknya dirinci (nyeri khas lebih dari 20 menit) agar kader dan pasien tidak ragu mencentang.'),
    ('B11', 'P1', 'Satu kali tidak minum obat belum tentu ketidakpatuhan. Draf workshop menyebut lebih dari 2 hari; pertimbangkan perhitungan durasi.'),
    ('B11', 'P5', 'Bila alasannya "obat habis", alert perlu diarahkan ke jalur pengambilan obat PRB, bukan hanya konseling kepatuhan.'),
    ('B12', 'P4', 'Pemisahan sudah tepat, tetapi kader tetap perlu pelatihan agar memahami arti gejala penyerta.'),
    ('B13', 'P1', 'Bengkak kaki pada pasien gagal jantung atau penyakit ginjal kronis dapat menandakan kelebihan cairan dan perlu ditindaklanjuti.'),
    ('B13', 'P2', 'Muntah berulang pada pasien pengguna insulin atau sulfonilurea meningkatkan risiko hipoglikemia; sebaiknya memicu alert KUNING.'),
    ('B13', 'P4', 'Kedua keluhan ini sering dilaporkan pasien; bila tidak memicu apa pun, pasien merasa laporannya diabaikan.'),
    ('B14', 'P8', 'Pemberitahuan hanya tampil di dalam aplikasi. Penerima yang tidak sedang membuka aplikasi tidak mengetahui adanya alert; perlu kanal luar seperti SMS atau WhatsApp.'),
    ('B14', 'P3', 'Perlu kejelasan siapa yang menerima pemberitahuan di luar jam kerja.'),
    ('B15', 'P8', 'Aturan episode perburukan baru tertulis di dokumen; sistem belum menandai pasien dengan tiga alert dalam 24 jam.'),
    ('B15', 'P6', 'Tentukan siapa yang berwenang menetapkan sebuah episode perburukan dan tindak lanjutnya.'),
    ('C2', 'P3', 'Sediakan pilihan ukuran huruf lebih besar untuk pasien pasca stroke dengan gangguan penglihatan atau motorik.'),
    ('C2', 'P5', 'Tombol konfirmasi obat sebaiknya lebih besar untuk pasien dengan tremor.'),
    ('C3', 'P5', 'Masih ada istilah Inggris pada beranda pasien, misalnya "Fasilitas follow-up" dan "RS discharge".'),
    ('C3', 'P2', 'Singkatan GDS dan GDP perlu penjelasan awam, misalnya "gula darah sewaktu".'),
    ('C4', 'P3', 'Bagian kelengkapan isian dengan persentase dan daftar isian wajib cukup berlapis bagi lansia; sederhanakan.'),
    ('C4', 'P5', 'Sediakan contoh pengisian tensi agar pasien tidak tertukar antara angka atas dan bawah.'),
    ('C6', 'P1', 'Untuk pasien DM, inspeksi kaki (kapalan, luka lecet, ulkus) yang diusulkan pada workshop perlu masuk formulir kader.'),
    ('C6', 'P4', 'Tambahkan isian stok obat di rumah agar risiko putus obat terlihat lebih awal.'),
    ('C8', 'P8', 'Alert terbuka belum menampilkan berapa lama sudah menunggu, sehingga pelanggaran batas waktu respons tidak terlihat.'),
    ('C10', 'P3', 'Formulir rencana pulang panjang; sediakan simpan draf agar tidak hilang saat pengisian terputus.'),
    ('C10', 'P6', 'Waktu pengisian pada jam pemulangan yang sibuk perlu diukur saat simulasi.'),
    ('C11', 'P5', 'Modul Puskesmas memiliki banyak submenu; sediakan pencarian pasien yang dapat diakses dari mana saja.'),
    ('C12', 'P8', 'Tidak ada batas nilai wajar pada isian klinis: sistolik 1800 atau GDS 0 akan diterima. Tambahkan rentang wajar dan konfirmasi untuk nilai ekstrem.'),
    ('C12', 'P1', 'Nilai yang salah ketik dapat memicu alert MERAH palsu; minta konfirmasi sebelum mengirim nilai yang memicu MERAH.'),
    ('UMUM', 'P1', 'Secara klinis model sudah layak diuji terbatas setelah ambang kolesterol, penanganan alert MERAH di luar jam kerja, dan tanda stroke diperbaiki.'),
    ('UMUM', 'P6', 'Ukur beban kerja petugas selama simulasi, terutama jumlah alert per perawat per hari.'),
    ('UMUM', 'P8', 'Sebelum simulasi dengan data apa pun, aktifkan cadangan basis data dan uji pemulihannya.'),
]

KESIMPULAN = [2, 2, 2, 2, 2, 2, 2, 2]


def periksa():
    kode_butir = [k for k, _ in vp.BUTIR]
    assert sorted(NILAI) == sorted(kode_butir), 'butir simulasi tidak sama dengan butir instrumen'
    for kode, nilai in NILAI.items():
        assert len(nilai) == len(vp.PANEL), f'{kode}: harus {len(vp.PANEL)} nilai'
        assert all(v in (1, 2, 3, 4) for v in nilai), f'{kode}: nilai di luar 1–4'
    kode_pakar = {k for k, _, _ in vp.PANEL}
    for butir, pakar, _ in SARAN:
        assert butir in NILAI or butir == 'UMUM', butir
        assert pakar in kode_pakar, pakar


def tulis_xlsx():
    from openpyxl import load_workbook

    # Templat dibangun langsung di jalur simulasi agar lembar isian pakar asli tidak tertimpa.
    KELUARAN_XLSX.parent.mkdir(parents=True, exist_ok=True)
    vp.tulis_templat(tujuan=KELUARAN_XLSX, paksa=True)
    wb = load_workbook(KELUARAN_XLSX)
    wb['Petunjuk']['A1'] = 'SIMULASI AI — BUKAN DATA PAKAR. Nilai pada berkas ini dihasilkan AI untuk uji coba instrumen.'

    for baris, (kode, bidang, _) in enumerate(vp.PANEL, start=2):
        ws = wb['Pakar']
        ws.cell(row=baris, column=4, value=f'Persona AI {kode} ({bidang})')
        ws.cell(row=baris, column=5, value='Simulasi')
        ws.cell(row=baris, column=6, value='simulasi')
        ws.cell(row=baris, column=7, value='SIMULASI AI — bukan pakar')
        ws.cell(row=baris, column=9, value=KESIMPULAN[baris - 2])

    ws = wb['Penilaian']
    for row in range(2, ws.max_row + 1):
        kode = ws.cell(row=row, column=1).value
        for i, nilai in enumerate(NILAI[kode]):
            ws.cell(row=row, column=4 + i, value=nilai)

    for butir, pakar, teks in SARAN:
        wb['Saran'].append([butir, pakar, teks])
    wb.save(KELUARAN_XLSX)


def main():
    periksa()
    tulis_xlsx()
    hasil = vp.tulis_laporan(KELUARAN_XLSX, KELUARAN_MD, simulasi=True)
    if hasil is None:
        return 1
    print('simulasi:', KELUARAN_XLSX.relative_to(AKAR), '->', hasil.relative_to(AKAR))
    return 0


if __name__ == '__main__':
    sys.exit(main())
