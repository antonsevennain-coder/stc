// Waktu tunggu alert dan penanda episode perburukan.
// Batas respons mengikuti Algoritma Klinis Alert v1 (TK-6): MERAH ≤1 jam, KUNING ≤1×24 jam.
// Dokumen menulis "jam kerja"; di sini dihitung jam kalender supaya alert yang masuk
// di luar jam kerja tetap tampak menunggu, bukan seolah-olah baru masuk.

export const BATAS_TUNGGU_JAM = { MERAH: 1, KUNING: 24 };
export const AMBANG_EPISODE = 3;
const JENDELA_EPISODE_MS = 24 * 60 * 60 * 1000;

// Alert lama (sebelum migrasi 029) hanya punya cap waktu tampilan dari server,
// mis. "04/12/26, 20.58". Dibaca sebagai waktu lokal perangkat.
const POLA_CAP_WAKTU = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4}),?\s+(\d{1,2})[.:](\d{2})/;

export function waktuAlert(alert) {
  if (!alert) {
    return null;
  }

  if (alert.createdAt) {
    const waktu = new Date(alert.createdAt);
    if (!Number.isNaN(waktu.getTime())) {
      return waktu;
    }
  }

  const cocok = POLA_CAP_WAKTU.exec(String(alert.timestamp || '').trim());
  if (!cocok) {
    return null;
  }

  const [, hari, bulan, tahun, jam, menit] = cocok.map(Number);
  const tahunPenuh = tahun < 100 ? 2000 + tahun : tahun;
  const waktu = new Date(tahunPenuh, bulan - 1, hari, jam, menit);
  return Number.isNaN(waktu.getTime()) ? null : waktu;
}

export function formatLamaMenunggu(ms) {
  const totalMenit = Math.max(0, Math.floor(ms / 60000));
  if (totalMenit < 1) {
    return 'kurang dari 1 menit';
  }

  const hari = Math.floor(totalMenit / 1440);
  const jam = Math.floor((totalMenit % 1440) / 60);
  const menit = totalMenit % 60;

  if (hari > 0) {
    return jam > 0 ? `${hari} hari ${jam} jam` : `${hari} hari`;
  }
  if (jam > 0) {
    return menit > 0 ? `${jam} jam ${menit} menit` : `${jam} jam`;
  }
  return `${menit} menit`;
}

/**
 * Status tunggu sekumpulan alert terbuka (satu kartu). Diukur dari alert tertua,
 * karena itulah yang paling lama belum ditangani.
 */
export function statusTunggu(alerts, sekarang = new Date()) {
  const daftar = (Array.isArray(alerts) ? alerts : [alerts]).filter((alert) => alert && alert.status !== 'RESOLVED');
  const waktuTerbaca = daftar.map(waktuAlert).filter(Boolean);
  if (waktuTerbaca.length === 0) {
    return null;
  }

  const tertua = new Date(Math.min(...waktuTerbaca.map((waktu) => waktu.getTime())));
  const level = daftar.some((alert) => alert.level === 'MERAH') ? 'MERAH' : 'KUNING';
  const batasJam = BATAS_TUNGGU_JAM[level];
  const lamaMs = Math.max(0, sekarang.getTime() - tertua.getTime());

  return {
    sejak: tertua,
    lamaMs,
    label: formatLamaMenunggu(lamaMs),
    batasJam,
    lewatBatas: lamaMs > batasJam * 60 * 60 * 1000,
  };
}

/**
 * Pasien dengan ≥3 alert (status apa pun) dalam satu rentang 24 jam yang memuat
 * setidaknya satu alert yang masih terbuka. Hasil: Map patientId → { jumlah, mulai, akhir }.
 */
export function hitungEpisode(alerts = []) {
  const perPasien = new Map();
  for (const alert of alerts) {
    const waktu = waktuAlert(alert);
    if (!waktu || alert.patientId === undefined || alert.patientId === null) {
      continue;
    }
    const kunci = String(alert.patientId);
    if (!perPasien.has(kunci)) {
      perPasien.set(kunci, []);
    }
    perPasien.get(kunci).push({ ms: waktu.getTime(), terbuka: alert.status !== 'RESOLVED' });
  }

  const hasil = new Map();
  for (const [kunci, daftar] of perPasien) {
    if (daftar.length < AMBANG_EPISODE || !daftar.some((item) => item.terbuka)) {
      continue;
    }
    daftar.sort((kiri, kanan) => kiri.ms - kanan.ms);

    let terbaik = null;
    let akhir = 0;
    for (let awal = 0; awal < daftar.length; awal += 1) {
      akhir = Math.max(akhir, awal);
      while (akhir + 1 < daftar.length && daftar[akhir + 1].ms - daftar[awal].ms <= JENDELA_EPISODE_MS) {
        akhir += 1;
      }
      const jendela = daftar.slice(awal, akhir + 1);
      if (jendela.length >= AMBANG_EPISODE && jendela.some((item) => item.terbuka)
        && (!terbaik || jendela.length > terbaik.jumlah)) {
        terbaik = { jumlah: jendela.length, mulai: new Date(jendela[0].ms), akhir: new Date(jendela[jendela.length - 1].ms) };
      }
    }

    if (terbaik) {
      hasil.set(kunci, terbaik);
    }
  }

  return hasil;
}
