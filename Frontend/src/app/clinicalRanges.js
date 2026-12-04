// Batas nilai wajar isian klinis dan rentang yang perlu dicek ulang sebelum dikirim.
//
// BATAS_WAJAR menangkap salah ketik (misalnya sistolik 1800) dan harus SAMA dengan
// backend/src/validators/patientSchemas.js; test clinicalRanges.test.js menjaganya.
// RENTANG_UMUM hanya memicu permintaan cek ulang, bukan menolak isian. Nilai di luar
// rentang ini umumnya memicu alert, sehingga salah ketik akan berujung alert palsu.
export const BATAS_WAJAR = {
  sys: [40, 300],
  dia: [20, 200],
  gds: [10, 1500],
  gdp: [10, 1500],
  cholesterol: [50, 1000],
  pulse: [20, 250],
  weight: [2, 400],
};

export const RENTANG_UMUM = {
  sys: [90, 179],
  dia: [50, 119],
  gds: [70, 299],
  gdp: [70, 200],
};

const LABEL = {
  sys: 'Sistolik',
  dia: 'Diastolik',
  gds: 'GDS',
  gdp: 'GDP',
  cholesterol: 'Kolesterol',
  pulse: 'Nadi',
  weight: 'Berat badan',
};

const WAJIB = ['sys', 'dia'];

function angka(nilai) {
  if (nilai === undefined || nilai === null || String(nilai).trim() === '') {
    return null;
  }
  const hasil = Number(nilai);
  return Number.isFinite(hasil) ? hasil : Number.NaN;
}

/**
 * Periksa isian klinis sebelum dikirim.
 * @returns {{ galat: string[], perluCekUlang: string[] }}
 *   galat: isian tidak boleh dikirim; perluCekUlang: boleh dikirim setelah dipastikan.
 */
export function periksaNilaiKlinis(isian = {}) {
  const galat = [];
  const perluCekUlang = [];

  Object.entries(BATAS_WAJAR).forEach(([kunci, [min, maks]]) => {
    const nilai = angka(isian[kunci]);
    if (nilai === null || (!WAJIB.includes(kunci) && nilai === 0)) {
      if (WAJIB.includes(kunci)) galat.push(`${LABEL[kunci]} wajib diisi.`);
      return;
    }
    if (Number.isNaN(nilai)) {
      galat.push(`${LABEL[kunci]} harus berupa angka.`);
    } else if (nilai < min || nilai > maks) {
      galat.push(`${LABEL[kunci]} ${nilai} di luar batas wajar (${min}–${maks}). Periksa kembali hasil pengukuran.`);
    }
  });

  const sys = angka(isian.sys);
  const dia = angka(isian.dia);
  if (Number.isFinite(sys) && Number.isFinite(dia) && sys <= dia) {
    galat.push('Sistolik harus lebih besar dari diastolik. Mungkin angka atas dan bawah tertukar.');
  }

  if (galat.length === 0) {
    Object.entries(RENTANG_UMUM).forEach(([kunci, [min, maks]]) => {
      const nilai = angka(isian[kunci]);
      if (Number.isFinite(nilai) && nilai !== 0 && (nilai < min || nilai > maks)) {
        perluCekUlang.push(`${LABEL[kunci]} ${nilai}`);
      }
    });
  }

  return { galat, perluCekUlang };
}

/** Ubah isian kosong menjadi undefined: tidak diukur, bukan nilai lama pasien. */
export function nilaiAtauKosong(nilai, pengurai = (v) => Number.parseInt(v, 10)) {
  const hasil = angka(nilai);
  return hasil === null || Number.isNaN(hasil) || hasil === 0 ? undefined : pengurai(nilai);
}
