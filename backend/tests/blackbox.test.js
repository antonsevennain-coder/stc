/**
 * Pengujian black box API STC.
 *
 * Seluruh kasus uji hanya berinteraksi lewat antarmuka HTTP publik: kirim request,
 * periksa response. Tidak ada pemanggilan fungsi internal, tidak ada stub, dan tidak
 * ada pemeriksaan struktur basis data. Teknik yang dipakai:
 *
 *   A. Partisi ekuivalensi        - autentikasi
 *   B. Tabel keputusan            - otorisasi peran terhadap endpoint
 *   C. Analisis nilai batas       - ambang klinis CDSS
 *   D. Pengujian transisi status  - kontrol dipercepat, kunjungan, workflow
 *   E. Partisi tidak valid        - validasi masukan
 *
 * Nama kasus uji memakai format "BB-xx | kondisi | hasil yang diharapkan" agar dapat
 * ditarik langsung menjadi tabel laporan pengujian.
 */
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { setupStandardTestFixtures } from './testFixtureSetup.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'blackbox-secret-123456';
process.env.BOOTSTRAP_ADMIN_USERNAME = 'tester';
process.env.BOOTSTRAP_ADMIN_DISPLAY_NAME = 'Tester Admin';
process.env.BOOTSTRAP_ADMIN_PASSWORD = 'tester-password';
process.env.BOOTSTRAP_ADMIN_PASSWORD_HASH = '';
process.env.BOOTSTRAP_STC_ADMIN_USERNAME = 'admin-stc';
process.env.BOOTSTRAP_STC_ADMIN_DISPLAY_NAME = 'Admin STC Test';
process.env.BOOTSTRAP_STC_ADMIN_PASSWORD = 'FixtureAdminStc123!';
process.env.BOOTSTRAP_STC_ADMIN_PASSWORD_HASH = '';
process.env.AUTH_TOKEN_TTL = '1h';

let app;
let closeDb;
let fixtures;
const token = {};

async function masuk(akun) {
  const res = await request(app).post('/auth/login').send(akun);
  if (res.status !== 200) {
    throw new Error(`Login fixture gagal untuk ${akun.username}: ${res.status}`);
  }
  return res.body.accessToken;
}

async function evaluasi(payload, sebagai = token.puskesmas) {
  return request(app)
    .post(`/api/patients/${fixtures.patients.direct.id}/evaluate`)
    .set('Authorization', `Bearer ${sebagai}`)
    .send({ adherence: 'Ya', symptoms: [], source: 'Kunjungan Kader', ...payload });
}

/** Ambil satu alert berstatus OPEN yang terlihat oleh petugas Puskesmas. */
async function alertTerbuka() {
  const res = await request(app).get('/api/alerts?status=OPEN').set('Authorization', `Bearer ${token.puskesmas}`);
  if (res.status !== 200 || !res.body.length) {
    throw new Error('Tidak ada alert OPEN untuk diuji');
  }
  return res.body[0];
}

/** Ambil level alert yang pesannya mengandung potongan teks tertentu. */
function levelAlert(res, potongan) {
  const cocok = (res.body.alerts || []).filter((a) => a.message.includes(potongan));
  return cocok.length ? cocok[0].level : null;
}

beforeAll(async () => {
  const [{ runMigrations }, { seedDatabaseIfNeeded }, clientModule, appModule] = await Promise.all([
    import('../src/db/migrate.js'),
    import('../src/db/seed.js'),
    import('../src/db/client.js'),
    import('../src/app.js'),
  ]);

  closeDb = clientModule.closeDb;
  app = appModule.default;

  await runMigrations();
  await seedDatabaseIfNeeded();
  fixtures = await setupStandardTestFixtures(app, {
    bootstrapUsername: process.env.BOOTSTRAP_ADMIN_USERNAME,
    bootstrapPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  });

  token.puskesmas = await masuk(fixtures.accounts.puskesmasDoctor);
  token.kader = await masuk(fixtures.accounts.kader);
  token.pasien = await masuk(fixtures.accounts.patient);
  token.rs = await masuk(fixtures.accounts.rsDoctor);
  token.adminStc = await masuk(fixtures.accounts.adminStc);
}, 60000);

afterAll(async () => {
  if (closeDb) await closeDb();
});

describe('A. Autentikasi', () => {
  it('BB-A1 | Login dengan username dan password benar | 200 dan token akses diterbitkan', async () => {
    const res = await request(app).post('/auth/login').send(fixtures.accounts.puskesmasDoctor);
    expect(res.status).toBe(200);
    expect(typeof res.body.accessToken).toBe('string');
    expect(res.body.user.role).toBe('puskesmas');
  });

  it('BB-A2 | Login dengan password salah | 401 dan tidak ada token', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ username: fixtures.accounts.puskesmasDoctor.username, password: 'SalahTotal123!' });
    expect(res.status).toBe(401);
    expect(res.body.accessToken).toBeUndefined();
  });

  it('BB-A3 | Login dengan username tidak terdaftar | 401', async () => {
    const res = await request(app).post('/auth/login').send({ username: 'tidak-ada', password: 'apa-saja' });
    expect(res.status).toBe(401);
  });

  it('BB-A4 | Login dengan body kosong | 400 karena gagal validasi', async () => {
    const res = await request(app).post('/auth/login').send({});
    expect(res.status).toBe(400);
  });

  it('BB-A5 | Akses endpoint terlindungi tanpa token | 401', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(401);
  });

  it('BB-A6 | Akses endpoint dengan token palsu | 401', async () => {
    const res = await request(app).get('/api/dashboard').set('Authorization', 'Bearer token-palsu');
    expect(res.status).toBe(401);
  });

  it('BB-A7 | Ambil identitas dengan token sah | 200 dan identitas sesuai akun', async () => {
    const res = await request(app).get('/auth/me').set('Authorization', `Bearer ${token.puskesmas}`);
    expect(res.status).toBe(200);
    expect(res.body.username).toBe(fixtures.accounts.puskesmasDoctor.username);
    expect(res.body.role).toBe('puskesmas');
  });
});

describe('B. Otorisasi peran', () => {
  it('BB-B1 | Kader membuat discharge planning | 403 ditolak', async () => {
    const res = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${token.kader}`)
      .send({ name: 'Uji' });
    expect(res.status).toBe(403);
  });

  it('BB-B2 | Pasien mengubah status workflow | 403 ditolak', async () => {
    const res = await request(app)
      .patch(`/api/patients/${fixtures.patients.direct.id}/workflow-status`)
      .set('Authorization', `Bearer ${token.pasien}`)
      .send({ workflowStatus: 'closed' });
    expect(res.status).toBe(403);
  });

  it('BB-B3 | Petugas Puskesmas membuka audit log | 403 ditolak', async () => {
    const res = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${token.puskesmas}`);
    expect(res.status).toBe(403);
  });

  it('BB-B4 | Petugas RS menutup alert | 403 ditolak', async () => {
    const res = await request(app)
      .patch('/api/alerts/1/resolve')
      .set('Authorization', `Bearer ${token.rs}`)
      .send({});
    expect(res.status).toBe(403);
  });

  it('BB-B5 | Admin STC membuat discharge planning | 403 ditolak', async () => {
    const res = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${token.adminStc}`)
      .send({ name: 'Uji' });
    expect(res.status).toBe(403);
  });

  it('BB-B6 | Petugas Puskesmas membuka dasbor | 200 diizinkan', async () => {
    const res = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${token.puskesmas}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.patients)).toBe(true);
  });
});

describe('C. Nilai batas ambang klinis CDSS', () => {
  it('BB-C1 | Sistolik 179 (satu di bawah ambang) | tidak terbit alert hipertensi emergensi', async () => {
    const res = await evaluasi({ sys: 179, dia: 100, gds: 120 });
    expect(res.status).toBe(200);
    expect(levelAlert(res, 'Hipertensi Emergensi')).toBeNull();
  });

  it('BB-C2 | Sistolik 180 (tepat di ambang) | terbit alert MERAH hipertensi emergensi', async () => {
    const res = await evaluasi({ sys: 180, dia: 100, gds: 120 });
    expect(levelAlert(res, 'Hipertensi Emergensi')).toBe('MERAH');
  });

  it('BB-C3 | Diastolik 120 (tepat di ambang) | terbit alert MERAH hipertensi emergensi', async () => {
    const res = await evaluasi({ sys: 150, dia: 120, gds: 120 });
    expect(levelAlert(res, 'Hipertensi Emergensi')).toBe('MERAH');
  });

  it('BB-C4 | Sistolik 159 (satu di bawah ambang) | tidak terbit alert tekanan darah tinggi', async () => {
    const res = await evaluasi({ sys: 159, dia: 95, gds: 120 });
    expect(levelAlert(res, 'Tekanan Darah Tinggi')).toBeNull();
  });

  it('BB-C5 | Sistolik 160 (tepat di ambang) | terbit alert KUNING tekanan darah tinggi', async () => {
    const res = await evaluasi({ sys: 160, dia: 95, gds: 120 });
    expect(levelAlert(res, 'Tekanan Darah Tinggi')).toBe('KUNING');
  });

  it('BB-C6 | Sistolik 89 disertai keluhan lemas | terbit alert KUNING hipotensi simptomatik', async () => {
    const res = await evaluasi({ sys: 89, dia: 55, gds: 120, symptoms: ['Lemas/lelah berlebihan'] });
    expect(levelAlert(res, 'Hipotensi Simptomatik')).toBe('KUNING');
  });

  it('BB-C7 | Sistolik 89 tanpa keluhan penyerta | tidak terbit alert hipotensi', async () => {
    const res = await evaluasi({ sys: 89, dia: 55, gds: 120, symptoms: [] });
    expect(levelAlert(res, 'Hipotensi Simptomatik')).toBeNull();
  });

  it('BB-C8 | GDS 299 | terbit alert KUNING gula darah tinggi, bukan MERAH', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 299 });
    expect(levelAlert(res, 'Hiperglikemia Berat')).toBeNull();
    expect(levelAlert(res, 'Gula Darah Tinggi')).toBe('KUNING');
  });

  it('BB-C9 | GDS 300 (tepat di ambang) | terbit alert MERAH hiperglikemia berat', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 300 });
    expect(levelAlert(res, 'Hiperglikemia Berat')).toBe('MERAH');
  });

  it('BB-C10 | GDS 70 (tepat di ambang bawah) | tidak terbit alert hipoglikemia', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 70 });
    expect(levelAlert(res, 'Hipoglikemia')).toBeNull();
  });

  it('BB-C11 | GDS 69 | terbit alert MERAH hipoglikemia', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 69 });
    expect(levelAlert(res, 'Hipoglikemia')).toBe('MERAH');
  });

  it('BB-C12 | Kolesterol 199 | tidak terbit alert kolesterol', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 120, cholesterol: 199 });
    expect(levelAlert(res, 'Kolesterol')).toBeNull();
  });

  it('BB-C13 | Kolesterol 239 | terbit alert KUNING kolesterol borderline', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 120, cholesterol: 239 });
    expect(levelAlert(res, 'Kolesterol Borderline')).toBe('KUNING');
  });

  it('BB-C14 | Kolesterol 240 | terbit alert kolesterol tinggi', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 120, cholesterol: 240 });
    expect(levelAlert(res, 'Kolesterol Tinggi')).toBe('MERAH');
  });

  it('BB-C15 | Gejala bahaya nyeri dada pada tanda vital normal | terbit alert MERAH komplikasi', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 120, symptoms: ['Nyeri dada'] });
    expect(levelAlert(res, 'Nyeri dada')).toBe('MERAH');
  });

  it('BB-C16 | Pasien menyatakan tidak minum obat | terbit alert KUNING kepatuhan', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 120, adherence: 'Tidak', nonAdherenceReason: 'Obat habis' });
    expect(levelAlert(res, 'KEPATUHAN')).toBe('KUNING');
  });

  it('BB-C17 | Seluruh nilai dalam rentang aman | tidak terbit alert apa pun', async () => {
    const res = await evaluasi({ sys: 120, dia: 80, gds: 110, cholesterol: 180 });
    expect(res.body.alerts).toHaveLength(0);
  });

  it('BB-C18 | GDS tidak diukur setelah sebelumnya 320 | tidak terbit ulang alert gula darah', async () => {
    const awal = await evaluasi({ sys: 120, dia: 80, gds: 320 });
    expect(levelAlert(awal, 'Hiperglikemia Berat')).toBe('MERAH');

    const lanjut = await evaluasi({ sys: 120, dia: 80 });
    expect(lanjut.status).toBe(200);
    expect(levelAlert(lanjut, 'Gula Darah')).toBeNull();
    expect(levelAlert(lanjut, 'Hiperglikemia')).toBeNull();
  });

  it('BB-C19 | Kolesterol tidak diukur setelah sebelumnya 250 | tidak terbit ulang alert kolesterol', async () => {
    const awal = await evaluasi({ sys: 120, dia: 80, gds: 110, cholesterol: 250 });
    expect(levelAlert(awal, 'Kolesterol Tinggi')).toBe('MERAH');

    const lanjut = await evaluasi({ sys: 120, dia: 80, gds: 110 });
    expect(levelAlert(lanjut, 'Kolesterol')).toBeNull();
  });
});

describe('D. Transisi status', () => {
  it('BB-D1 | Pasien mengajukan kontrol dipercepat | status permintaan menjadi REQUESTED', async () => {
    const res = await request(app)
      .post(`/api/patients/${fixtures.patients.direct.id}/expedited-control`)
      .set('Authorization', `Bearer ${token.pasien}`)
      .send({ reason: 'Tensi naik terus tiga hari', preferredDate: '2026-09-01' });
    expect(res.status).toBe(200);
    expect(res.body.expeditedControlRequest?.status).toBe('REQUESTED');
  });

  it('BB-D2 | Puskesmas menerima permintaan | status berubah menjadi ACCEPTED', async () => {
    const res = await request(app)
      .patch(`/api/patients/${fixtures.patients.direct.id}/expedited-control`)
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({ action: 'ACCEPT', responseNote: 'Dijadwalkan besok pagi' });
    expect(res.status).toBe(200);
    expect(res.body.expeditedControlRequest?.status).toBe('ACCEPTED');
  });

  it('BB-D3 | Puskesmas merespons permintaan yang sudah selesai | ditolak dengan galat', async () => {
    const res = await request(app)
      .patch(`/api/patients/${fixtures.patients.direct.id}/expedited-control`)
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({ action: 'ACCEPT' });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('BB-D4 | Kader menandai kunjungan selesai | status kunjungan menjadi SUDAH_DIKUNJUNGI', async () => {
    const res = await request(app)
      .patch(`/api/patients/${fixtures.patients.direct.id}/kader-visit-status`)
      .set('Authorization', `Bearer ${token.kader}`)
      .send({ kaderVisitStatus: 'SUDAH_DIKUNJUNGI' });
    expect(res.status).toBe(200);
    expect(res.body.kaderVisitStatus).toBe('SUDAH_DIKUNJUNGI');
  });

  it('BB-D5 | Kader menandai kunjungan perlu eskalasi | status menjadi PERLU_ESKALASI', async () => {
    const res = await request(app)
      .patch(`/api/patients/${fixtures.patients.direct.id}/kader-visit-status`)
      .set('Authorization', `Bearer ${token.kader}`)
      .send({ kaderVisitStatus: 'PERLU_ESKALASI' });
    expect(res.status).toBe(200);
    expect(res.body.kaderVisitStatus).toBe('PERLU_ESKALASI');
  });

  it('BB-D6 | Puskesmas menutup kasus | status workflow menjadi closed', async () => {
    const res = await request(app)
      .patch(`/api/patients/${fixtures.patients.direct.id}/workflow-status`)
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({ workflowStatus: 'closed', workflowNote: 'Masa transisi selesai' });
    expect(res.status).toBe(200);
    expect(res.body.workflowStatus).toBe('closed');
  });

  it('BB-D7 | Pasien tetap dapat mengirim periksa mandiri setelah kasus ditutup | 200 dan data tersimpan', async () => {
    const res = await request(app)
      .post(`/api/patients/${fixtures.patients.direct.id}/evaluate`)
      .set('Authorization', `Bearer ${token.pasien}`)
      .send({ sys: 130, dia: 84, gds: 120, adherence: 'Ya', symptoms: [], source: 'Input Mandiri Pasien' });
    expect(res.status).toBe(200);
    expect(res.body.patient.workflowStatus).toBe('closed');
  });

  it('BB-D8 | Puskesmas menutup alert disertai catatan tindakan | status RESOLVED, catatan dan penutup tercatat', async () => {
    const alert = await alertTerbuka();
    const catatan = 'Pasien ditelepon, tensi ulang 150/90, obat diminum teratur, dijadwalkan kunjungan kader besok';
    const res = await request(app)
      .patch(`/api/alerts/${alert.id}/resolve`)
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({ resolutionNote: catatan });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('RESOLVED');
    expect(res.body.resolutionNote).toBe(catatan);
    expect(res.body.resolvedBy).toBeTruthy();
    expect(res.body.resolvedAt).toBeTruthy();

    const daftar = await request(app).get('/api/alerts?status=RESOLVED').set('Authorization', `Bearer ${token.puskesmas}`);
    const tersimpan = daftar.body.find((a) => a.id === alert.id);
    expect(tersimpan?.resolutionNote).toBe(catatan);
  });

  it('BB-D10 | Riwayat vital saat GDS tidak diukur | GDS tercatat kosong, bukan disalin dari nilai lama', async () => {
    const res = await evaluasi({ sys: 132, dia: 84 });
    expect(res.status).toBe(200);
    const riwayat = res.body.patient.vitalHistory || [];
    const terakhir = riwayat[riwayat.length - 1];
    expect(terakhir?.sys).toBe(132);
    expect(terakhir?.gds ?? null).toBeNull();
  });

  it('BB-D11 | Alert baru diterbitkan | membawa waktu terbit yang dapat dibaca', async () => {
    const alert = await alertTerbuka();
    expect(Number.isNaN(Date.parse(alert.createdAt))).toBe(false);
  });

  it('BB-D9 | Menutup alert yang sudah ditutup | 409 ditolak', async () => {
    const daftar = await request(app).get('/api/alerts?status=RESOLVED').set('Authorization', `Bearer ${token.puskesmas}`);
    const res = await request(app)
      .patch(`/api/alerts/${daftar.body[0].id}/resolve`)
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({ resolutionNote: 'Percobaan menutup ulang alert yang sama' });
    expect(res.status).toBe(409);
  });
});

describe('E. Validasi masukan', () => {
  it('BB-E1 | Kirim evaluasi dengan sistolik berupa teks | 400 gagal validasi', async () => {
    const res = await evaluasi({ sys: 'seratus', dia: 80, gds: 120 });
    expect(res.status).toBe(400);
  });

  it('BB-E2 | Kirim evaluasi untuk pasien yang tidak ada | 404', async () => {
    const res = await request(app)
      .post('/api/patients/999999/evaluate')
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({ sys: 120, dia: 80, gds: 120, adherence: 'Ya', symptoms: [] });
    expect(res.status).toBe(404);
  });

  it('BB-E3 | Buat discharge tanpa field wajib | 400 gagal validasi', async () => {
    const res = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${token.rs}`)
      .send({ name: 'Tanpa Data Lain' });
    expect(res.status).toBe(400);
  });

  it('BB-E4 | Tutup alert dengan id tidak dikenal | 404', async () => {
    const res = await request(app)
      .patch('/api/alerts/999999/resolve')
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({ resolutionNote: 'Catatan uji untuk alert yang tidak ada' });
    expect(res.status).toBe(404);
  });

  it('BB-E5 | Ajukan kontrol dipercepat tanpa alasan | 400 gagal validasi', async () => {
    const res = await request(app)
      .post(`/api/patients/${fixtures.patients.direct.id}/expedited-control`)
      .set('Authorization', `Bearer ${token.pasien}`)
      .send({ reason: '' });
    expect(res.status).toBe(400);
  });

  it('BB-E6 | Tutup alert tanpa catatan tindakan | 400 ditolak', async () => {
    const alert = await alertTerbuka();
    const res = await request(app)
      .patch(`/api/alerts/${alert.id}/resolve`)
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({});
    expect(res.status).toBe(400);
  });

  it('BB-E7 | Tutup alert dengan catatan kurang dari 10 karakter | 400 ditolak', async () => {
    const alert = await alertTerbuka();
    const res = await request(app)
      .patch(`/api/alerts/${alert.id}/resolve`)
      .set('Authorization', `Bearer ${token.puskesmas}`)
      .send({ resolutionNote: 'sudah' });
    expect(res.status).toBe(400);
  });

  it('BB-E8 | Sistolik 1800 akibat salah ketik | 400 ditolak dengan pesan batas wajar', async () => {
    const res = await evaluasi({ sys: 1800, dia: 90 });
    expect(res.status).toBe(400);
  });

  it('BB-E9 | Sistolik lebih kecil dari diastolik (angka tertukar) | 400 ditolak', async () => {
    const res = await evaluasi({ sys: 80, dia: 130 });
    expect(res.status).toBe(400);
  });

  it('BB-E10 | GDS dikirim kosong atau 0 | 200 diterima sebagai tidak diukur', async () => {
    const kosong = await evaluasi({ sys: 125, dia: 82, gds: '' });
    const nol = await evaluasi({ sys: 125, dia: 82, gds: 0 });
    expect(kosong.status).toBe(200);
    expect(nol.status).toBe(200);
  });

  it('BB-E11 | GDS 5 di bawah batas wajar alat ukur | 400 ditolak', async () => {
    const res = await evaluasi({ sys: 125, dia: 82, gds: 5 });
    expect(res.status).toBe(400);
  });
});
