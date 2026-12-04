// Kosakata gejala klinis tunggal untuk seluruh modul STC.
//
// Teks gejala dipakai sebagai nilai yang dikirim ke backend dan dicocokkan apa adanya
// oleh mesin CDSS (backend/src/services/cdss.js). Sebelumnya modul pasien dan modul
// kader menuliskan daftarnya masing-masing, sehingga "Lemas berlebih" (pasien) tidak
// pernah cocok dengan "Lemas/lelah berlebihan" yang dicari CDSS dan laporan lemas dari
// pasien tidak pernah memicu aturan hipotensi simptomatik.
//
// PENTING: bila menambah atau mengubah teks di sini, ubah juga daftar padanannya di
// backend/src/services/cdss.js. Test regresi menjaga keduanya tetap sinkron.

export const GEJALA = {
  NYERI_DADA: 'Nyeri dada',
  SESAK_NAPAS: 'Sesak napas',
  PUSING_PINGSAN: 'Pusing berputar/Pingsan',
  LEMAS: 'Lemas/lelah berlebihan',
  LUKA_TIDAK_SEMBUH: 'Luka tidak sembuh',
  PENGLIHATAN_KABUR: 'Penglihatan kabur mendadak',
  KESEMUTAN_LUMPUH: 'Kesemutan parah/lumpuh',
  MUAL_MUNTAH: 'Mual atau muntah',
  BENGKAK_KAKI: 'Bengkak kaki',
};

// Pilihan gejala pada formulir kunjungan kader.
// CATATAN: daftar ini TIDAK identik dengan daftar gejala yang memicu MERAH di CDSS.
// 'Lemas/lelah berlebihan' ada di sini, tetapi di CDSS hanya dipakai aturan hipotensi
// simptomatik (sistolik di bawah 90) dan tidak memicu MERAH secara mandiri.
export const DANGER_SYMPTOMS = [
  GEJALA.NYERI_DADA,
  GEJALA.SESAK_NAPAS,
  GEJALA.PUSING_PINGSAN,
  GEJALA.LEMAS,
  GEJALA.LUKA_TIDAK_SEMBUH,
  GEJALA.PENGLIHATAN_KABUR,
  GEJALA.KESEMUTAN_LUMPUH,
];

// Gejala penyerta: tidak memicu alert merah sendirian, hanya bermakna pada aturan hipotensi.
// Ditampilkan terpisah di formulir kader agar tidak dikira gejala bahaya (isu I-8).
export const ACCOMPANYING_SYMPTOMS = [GEJALA.LEMAS];

// Gejala yang menyertai penilaian hipotensi simptomatik (tensi sistolik di bawah 90).
export const HYPOTENSION_SYMPTOMS = [GEJALA.PUSING_PINGSAN, GEJALA.LEMAS];

// Pilihan pada formulir periksa mandiri pasien.
export const PATIENT_SELF_SYMPTOMS = [
  GEJALA.PUSING_PINGSAN,
  GEJALA.SESAK_NAPAS,
  GEJALA.NYERI_DADA,
  GEJALA.MUAL_MUNTAH,
  GEJALA.LEMAS,
  GEJALA.BENGKAK_KAKI,
];

// Gejala yang dapat dipilih pasien tetapi belum masuk aturan alert mana pun.
// Statusnya menunggu keputusan klinis (isu I-3 pada dokumen algoritma alert).
export const PATIENT_SYMPTOMS_WITHOUT_RULE = [GEJALA.MUAL_MUNTAH, GEJALA.BENGKAK_KAKI];
