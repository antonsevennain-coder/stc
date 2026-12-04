// Backend tetap menyimpan 'RS discharge' sebagai penanda data/obat yang berasal dari RS
// (dipakai untuk membedakan obat RS dan obat Puskesmas). Yang diubah hanya teks yang
// dibaca pengguna, sesuai masukan validasi pakar agar tidak ada istilah Inggris.

export function labelSumberObat(label) {
  const teks = String(label || '').trim();
  if (!teks || teks.toLowerCase() === 'rs discharge') {
    return 'Resep pulang RS';
  }
  return teks;
}

export function labelSumberData(teks) {
  const isi = String(teks || '').trim();
  if (isi.toLowerCase() === 'rs discharge') {
    return 'Data pulang RS';
  }
  return isi.replace(/\(\s*RS discharge\s*\)/gi, '(saat pulang)');
}
