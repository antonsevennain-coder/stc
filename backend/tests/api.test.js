import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { setupStandardTestFixtures } from './testFixtureSetup.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-123456';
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
let getDb;
let fixtures;

beforeAll(async () => {
  const [{ runMigrations }, { seedDatabaseIfNeeded }, clientModule, appModule] = await Promise.all([
    import('../src/db/migrate.js'),
    import('../src/db/seed.js'),
    import('../src/db/client.js'),
    import('../src/app.js'),
  ]);

  closeDb = clientModule.closeDb;
  getDb = clientModule.getDb;
  app = appModule.default;

  await runMigrations();
  await seedDatabaseIfNeeded();
  fixtures = await setupStandardTestFixtures(app, {
    bootstrapUsername: 'tester',
    bootstrapPassword: 'tester-password',
  });
}, 60000);

afterAll(async () => {
  if (closeDb) {
    await closeDb();
  }
});

async function login() {
  return loginAs('tester', 'tester-password');
}

async function loginAs(username, password) {
  const response = await request(app)
    .post('/auth/login')
    .send({ username, password });

  expect(response.status).toBe(200);
  return response.body;
}

describe('STC backend API', () => {
  it('authenticates using a database-backed user account', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({ username: 'tester', password: 'tester-password' });

    expect(response.status).toBe(200);
    expect(response.body.user.username).toBe('tester');
    expect(response.body.user.role).toBe('superadmin');
    expect(response.body.accessToken).toBeTruthy();
  });

  it('rejects protected dashboard access without token', async () => {
    const response = await request(app).get('/api/dashboard');
    expect(response.status).toBe(401);
  });

  it('refreshes an authenticated session using a refresh token', async () => {
    const session = await login();
    const response = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken });

    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBeTruthy();
    expect(response.body.refreshToken).toBeTruthy();
  });

  it('updates own profile settings and returns the persisted preferences', async () => {
    const session = await login();
    const response = await request(app)
      .patch('/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        displayName: 'Tester Admin Updated',
        profileSettings: {
          unitName: 'Ruang Discharge Test',
          extension: '777',
          defaultFollowUpFacility: 'Puskesmas Test',
          autoPrintSummary: false,
          notifyPuskesmas: true,
        },
      });

    expect(response.status).toBe(200);
    expect(response.body.displayName).toBe('Tester Admin Updated');
    expect(response.body.profileSettings.unitName).toBe('Ruang Discharge Test');
    expect(response.body.profileSettings.extension).toBe('777');
    expect(response.body.profileSettings.autoPrintSummary).toBe(false);
  });

  it('forces a new user to change password and clears the flag after password change', async () => {
    const adminSession = await login();
    const createResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        username: 'operator-force-change',
        displayName: 'Operator Force Change',
        password: 'temp-password-123',
        role: 'rs',
        profileSettings: {
          roleLabel: 'Perawat RS',
          unitName: 'RSUD Kabupaten Subang',
        },
        mustChangePassword: true,
        isActive: true,
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.mustChangePassword).toBe(true);

    const loginResponse = await request(app)
      .post('/auth/login')
      .send({ username: 'operator-force-change', password: 'temp-password-123' });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.user.mustChangePassword).toBe(true);

    const changePasswordResponse = await request(app)
      .post('/auth/change-password')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
      .send({ currentPassword: 'temp-password-123', newPassword: 'final-password-123' });

    expect(changePasswordResponse.status).toBe(200);
    expect(changePasswordResponse.body.user.mustChangePassword).toBe(false);

    await request(app)
      .delete(`/api/users/${createResponse.body.id}`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`);
  });

  it('returns dashboard data with authentication', async () => {
    const session = await login();
    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.patients.length).toBeGreaterThan(0);
    expect(response.body.workflowSteps.length).toBe(6);
  });

  it('limits pasien role to its own patient data on dashboard and evaluation', async () => {
    const loginResponse = await request(app)
      .post('/auth/login')
      .send({ username: fixtures.accounts.patient.username, password: fixtures.accounts.patient.password });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.user.patientId).toBeTruthy();

    const dashboardResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`);

    expect(dashboardResponse.status).toBe(200);
    expect(dashboardResponse.body.patients).toHaveLength(1);
    expect(dashboardResponse.body.patients[0].id).toBe(loginResponse.body.user.patientId);

    const forbiddenEvaluation = await request(app)
      .post('/api/patients/999/evaluate')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
      .send({ sys: 120, dia: 80, gds: 100, source: 'Pasien Mobile' });

    expect(forbiddenEvaluation.status).toBe(403);
  });

  it('lets a patient request expedited control and allows clinical staff to reschedule it', async () => {
    const patientSession = await request(app)
      .post('/auth/login')
      .send({ username: fixtures.accounts.patient.username, password: fixtures.accounts.patient.password });

    expect(patientSession.status).toBe(200);
    const patientId = patientSession.body.user.patientId;

    const requestResponse = await request(app)
      .post(`/api/patients/${patientId}/expedited-control`)
      .set('Authorization', `Bearer ${patientSession.body.accessToken}`)
      .send({
        reason: 'Keluhan memburuk sebelum kontrol Jumat',
        preferredDate: '2026-04-09',
        slaHours: 24,
      });

    expect(requestResponse.status).toBe(200);
    expect(requestResponse.body.expeditedControlRequest.status).toBe('REQUESTED');
    expect(requestResponse.body.expeditedControlRequest.reason).toBe('Keluhan memburuk sebelum kontrol Jumat');

    const adminSession = await login();
    const respondResponse = await request(app)
      .patch(`/api/patients/${patientId}/expedited-control`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        action: 'RESCHEDULE',
        responseNote: 'Pasien dimajukan kontrolnya untuk evaluasi cepat',
        appointmentDate: '2026-04-09',
        appointmentTime: '09:30',
      });

    expect(respondResponse.status).toBe(200);
    expect(respondResponse.body.expeditedControlRequest.status).toBe('RESCHEDULED');
    expect(respondResponse.body.appointmentDate).toBe('2026-04-09');
    expect(respondResponse.body.appointmentTime).toBe('09:30');
  }, 10000);

  it('keeps workflow closed while still accepting patient self-check submissions', async () => {
    const db = await getDb();
    const patientSession = await request(app)
      .post('/auth/login')
      .send({ username: fixtures.accounts.patient.username, password: fixtures.accounts.patient.password });

    expect(patientSession.status).toBe(200);
    const patientId = patientSession.body.user.patientId;

    await db.run('UPDATE patients SET workflow_status = ? WHERE id = ?', ['closed', patientId]);

    const evaluateResponse = await request(app)
      .post(`/api/patients/${patientId}/evaluate`)
      .set('Authorization', `Bearer ${patientSession.body.accessToken}`)
      .send({
        sys: 134,
        dia: 82,
        gds: 126,
        adherence: 'Ya',
        notes: 'Kontrol mandiri setelah kasus ditutup',
        symptoms: [],
        source: 'Input Mandiri Pasien',
      });

    expect(evaluateResponse.status).toBe(200);
    expect(evaluateResponse.body.patient.workflowStatus).toBe('closed');
    expect(evaluateResponse.body.monitoringContext?.isClosedSelfCheck).toBe(true);
    expect(evaluateResponse.body.monitoringContext?.action).toBe('recorded_only');
    expect(evaluateResponse.body.selfCheckEntry?.source).toBe('Input Mandiri Pasien');
    expect(evaluateResponse.body.latestSyncLog?.detail).toMatch(/pasca-penutupan/i);

    const dashboardResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${patientSession.body.accessToken}`);

    expect(dashboardResponse.status).toBe(200);
    expect(dashboardResponse.body.patients[0].workflowStatus).toBe('closed');
    expect(dashboardResponse.body.selfCheckEntries.some((entry) => entry.notes === 'Kontrol mandiri setelah kasus ditutup')).toBe(true);
    expect(dashboardResponse.body.syncLogs.some((entry) => /pasca-penutupan/i.test(entry.detail))).toBe(true);
  });

  it('flags manual review when closed self-check triggers yellow alerts', async () => {
    const db = await getDb();
    const patientSession = await request(app)
      .post('/auth/login')
      .send({ username: fixtures.accounts.patient.username, password: fixtures.accounts.patient.password });

    expect(patientSession.status).toBe(200);
    const patientId = patientSession.body.user.patientId;

    await db.run('UPDATE patients SET workflow_status = ?, workflow_note = ? WHERE id = ?', ['closed', '', patientId]);

    const evaluateResponse = await request(app)
      .post(`/api/patients/${patientId}/evaluate`)
      .set('Authorization', `Bearer ${patientSession.body.accessToken}`)
      .send({
        sys: 166,
        dia: 102,
        gds: 120,
        adherence: 'Ya',
        notes: 'Tekanan darah naik lagi di rumah',
        symptoms: [],
        source: 'Input Mandiri Pasien',
      });

    expect(evaluateResponse.status).toBe(200);
    expect(evaluateResponse.body.patient.workflowStatus).toBe('closed');
    expect(evaluateResponse.body.monitoringContext?.action).toBe('manual_review');
    expect(evaluateResponse.body.patient.workflowNote).toMatch(/review manual/i);
    expect(evaluateResponse.body.latestSyncLog?.detail).toMatch(/review manual/i);
  });

  it('reopens workflow automatically when closed self-check triggers red alerts', async () => {
    const db = await getDb();
    const patientSession = await request(app)
      .post('/auth/login')
      .send({ username: fixtures.accounts.patient.username, password: fixtures.accounts.patient.password });

    expect(patientSession.status).toBe(200);
    const patientId = patientSession.body.user.patientId;

    await db.run('UPDATE patients SET workflow_status = ?, workflow_note = ? WHERE id = ?', ['closed', '', patientId]);

    const evaluateResponse = await request(app)
      .post(`/api/patients/${patientId}/evaluate`)
      .set('Authorization', `Bearer ${patientSession.body.accessToken}`)
      .send({
        sys: 186,
        dia: 122,
        gds: 320,
        adherence: 'Ya',
        notes: 'Sakit kepala berat dan tekanan darah sangat tinggi',
        symptoms: ['Nyeri dada'],
        source: 'Input Mandiri Pasien',
      });

    expect(evaluateResponse.status).toBe(200);
    expect(evaluateResponse.body.patient.workflowStatus).toBe('followup_active');
    expect(evaluateResponse.body.monitoringContext?.action).toBe('reopened');
    expect(evaluateResponse.body.patient.workflowNote).toMatch(/dibuka ulang otomatis/i);
    expect(evaluateResponse.body.latestSyncLog?.detail).toMatch(/dibuka kembali/i);
  }, 10000);

  it('lets puskesmas explicitly unassign and reassign kader per patient, and kader visibility follows the assignment', async () => {
    const db = await getDb();
    await db.run("UPDATE patients SET follow_up_facility = 'PUSKESMAS SUBANG KOTA' WHERE name = 'Bpk. Ahmad'");

    const puskesmasSession = await loginAs('dokter-puskesmas', 'FixturePkmDoctor123!');

    const puskesmasDashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${puskesmasSession.accessToken}`);

    expect(puskesmasDashboard.status).toBe(200);
    expect(Array.isArray(puskesmasDashboard.body.assignableKaders)).toBe(true);

    const targetPatient = puskesmasDashboard.body.patients.find((patient) => patient.name === 'Bpk. Ahmad');
    const assignableKader = puskesmasDashboard.body.assignableKaders.find((user) => user.username === 'kader-stc');

    expect(targetPatient).toBeTruthy();
    expect(assignableKader).toBeTruthy();

    const unassignResponse = await request(app)
      .patch(`/api/patients/${targetPatient.id}/kader-assignment`)
      .set('Authorization', `Bearer ${puskesmasSession.accessToken}`)
      .send({ assignedKaderUserId: null });

    expect(unassignResponse.status).toBe(200);
    expect(unassignResponse.body.assignedKaderUserId).toBe(null);
    expect(unassignResponse.body.assignedKaderUsername).toBe('');

    const kaderSession = await loginAs('kader-stc', 'FixtureKader123!');
    const kaderDashboardAfterUnassign = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${kaderSession.accessToken}`);

    expect(kaderDashboardAfterUnassign.status).toBe(200);
    expect(kaderDashboardAfterUnassign.body.patients.some((patient) => patient.name === 'Bpk. Ahmad')).toBe(false);
    expect(kaderDashboardAfterUnassign.body.syncLogs.some((entry) => (
      entry.patient === 'Bpk. Ahmad'
      && /Assignment kader dilepas/i.test(entry.detail)
    ))).toBe(true);

    const assignResponse = await request(app)
      .patch(`/api/patients/${targetPatient.id}/kader-assignment`)
      .set('Authorization', `Bearer ${puskesmasSession.accessToken}`)
      .send({ assignedKaderUserId: assignableKader.id });

    expect(assignResponse.status).toBe(200);
    expect(assignResponse.body.assignedKaderUserId).toBe(assignableKader.id);
    expect(assignResponse.body.assignedKaderUsername).toBe('kader-stc');

    const kaderDashboardAfterAssign = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${kaderSession.accessToken}`);

    expect(kaderDashboardAfterAssign.status).toBe(200);
    expect(kaderDashboardAfterAssign.body.patients.some((patient) => patient.name === 'Bpk. Ahmad')).toBe(true);
    expect(kaderDashboardAfterAssign.body.syncLogs.some((entry) => (
      entry.patient === 'Bpk. Ahmad'
      && /ditugaskan ke kader|dialihkan ke daftar anda/i.test(entry.detail)
    ))).toBe(true);
  }, 15000);

  it('requires institution data for kader accounts and excludes other-puskesmas kader from assignment', async () => {
    const adminSession = await loginAs('admin-stc', 'FixtureAdminStc123!');

    const missingInstitutionResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        username: 'kader-no-unit',
        displayName: 'Kader Tanpa Unit',
        password: 'KaderNoUnit2026!',
        role: 'kader',
        mustChangePassword: true,
        isActive: true,
      });

    expect(missingInstitutionResponse.status).toBe(400);

    const otherFacilityKaderResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        username: 'kader-rawalele',
        displayName: 'Kader Rawalele',
        password: 'KaderRawalele2026!',
        role: 'kader',
        profileSettings: {
          unitName: 'Puskesmas Rawalele',
        },
        mustChangePassword: true,
        isActive: true,
      });

    expect(otherFacilityKaderResponse.status).toBe(201);
    expect(otherFacilityKaderResponse.body.profileSettings.unitName).toBe('PUSKESMAS RAWALELE');

    const puskesmasSession = await loginAs('dokter-puskesmas', 'FixturePkmDoctor123!');
    const dashboardResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${puskesmasSession.accessToken}`);

    expect(dashboardResponse.status).toBe(200);
    expect(dashboardResponse.body.assignableKaders.some((user) => user.username === 'kader-rawalele')).toBe(false);

    const targetPatient = dashboardResponse.body.patients.find((patient) => patient.name === 'Bpk. Ahmad');
    expect(targetPatient).toBeTruthy();

    const forbiddenAssignResponse = await request(app)
      .patch(`/api/patients/${targetPatient.id}/kader-assignment`)
      .set('Authorization', `Bearer ${puskesmasSession.accessToken}`)
      .send({ assignedKaderUserId: otherFacilityKaderResponse.body.id });

    expect(forbiddenAssignResponse.status).toBe(400);
  });

  it('lets admin backfill legacy patients with missing facility and kader assignment', async () => {
    const db = await getDb();
    const adminSession = await loginAs('admin-stc', 'FixtureAdminStc123!');
    const kaderUser = await db.get("SELECT id FROM users WHERE username = 'kader-stc' LIMIT 1");
    const patient = await db.get("SELECT id FROM patients WHERE name = 'Bpk. Ahmad' LIMIT 1");

    expect(kaderUser?.id).toBeTruthy();
    expect(patient?.id).toBeTruthy();

    await db.run(
      'UPDATE patients SET follow_up_facility = ?, assigned_kader_user_id = NULL, assigned_kader_at = ? WHERE id = ?',
      ['', '', patient.id],
    );

    const response = await request(app)
      .post('/api/patients/admin/backfill-access-scope')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        patientIds: [patient.id],
        followUpFacility: 'Puskesmas Subang Kota',
        assignedKaderUserId: kaderUser.id,
      });

    expect(response.status).toBe(200);
    expect(response.body.matchedCount).toBe(1);
    expect(response.body.updatedCount).toBe(1);
    expect(response.body.skippedCount).toBe(0);
    expect(response.body.updatedPatients).toHaveLength(1);
    expect(response.body.updatedPatients[0].followUpFacility).toBe('Puskesmas Subang Kota');
    expect(response.body.updatedPatients[0].assignedKaderUserId).toBe(kaderUser.id);
    expect(response.body.updatedPatients[0].assignedKaderUsername).toBe('kader-stc');
  });

  it('persists backend alert read state for pasien across dashboard and live feed', async () => {
    const loginResponse = await request(app)
      .post('/auth/login')
      .send({ username: fixtures.accounts.family.username, password: fixtures.accounts.family.password });

    expect(loginResponse.status).toBe(200);

    const dashboardResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`);

    expect(dashboardResponse.status).toBe(200);
    expect(dashboardResponse.body.patientNotificationState.lastReadBackendAlertId).toBe(0);

    const latestAlertId = Math.max(...dashboardResponse.body.alerts.map((alert) => Number(alert.id) || 0));
    const patientId = dashboardResponse.body.patients[0].id;

    const markReadResponse = await request(app)
      .patch(`/api/patients/${patientId}/backend-alerts/read`)
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
      .send({ lastReadBackendAlertId: latestAlertId });

    expect(markReadResponse.status).toBe(200);
    expect(markReadResponse.body.lastReadBackendAlertId).toBe(latestAlertId);

    const dashboardAfterResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`);

    expect(dashboardAfterResponse.status).toBe(200);
    expect(dashboardAfterResponse.body.patientNotificationState.lastReadBackendAlertId).toBe(latestAlertId);

    const liveFeedResponse = await request(app)
      .get(`/api/patients/${patientId}/live-feed`)
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`);

    expect(liveFeedResponse.status).toBe(200);
    expect(liveFeedResponse.body.notificationState.lastReadBackendAlertId).toBe(latestAlertId);
  });

  it('persists workflow notification read state for admin users on dashboard data', async () => {
    const session = await login();

    const dashboardResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(dashboardResponse.status).toBe(200);
    expect(Array.isArray(dashboardResponse.body.workflowNotifications)).toBe(true);
    expect(dashboardResponse.body.workflowNotificationState.readSignatures).toEqual([]);

    const signatures = dashboardResponse.body.workflowNotifications.map((item) => item.signature);

    const markReadResponse = await request(app)
      .patch('/api/workflow/notifications/read')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ readSignatures: signatures });

    expect(markReadResponse.status).toBe(200);
    expect(markReadResponse.body.readSignatures).toEqual(signatures);

    const dashboardAfterResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(dashboardAfterResponse.status).toBe(200);
    expect(dashboardAfterResponse.body.workflowNotificationState.readSignatures).toEqual(signatures);
    expect(dashboardAfterResponse.body.workflowNotifications.every((item) => item.read)).toBe(true);
  });

  it('returns workflow live feed data for admin users', async () => {
    const session = await login();

    const response = await request(app)
      .get('/api/workflow/live-feed')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.patients)).toBe(true);
    expect(Array.isArray(response.body.alerts)).toBe(true);
    expect(Array.isArray(response.body.syncLogs)).toBe(true);
    expect(Array.isArray(response.body.workflowNotifications)).toBe(true);
    expect(response.body.latestCursor).toBeTruthy();
    expect(typeof response.body.latestCursor.alertId).toBe('number');
    expect(typeof response.body.latestCursor.syncLogId).toBe('number');
  });

  it('creates a new discharge patient through the API', async () => {
    const session = await loginAs('admin-rs', 'FixtureRsAdmin123!');
    const payload = {
      nik: '3213012345670099',
      name: 'Pasien Test API',
      age: 51,
      phone: '081200000001',
      addressLine: 'Jl. Raya Kalijati Timur No. 8',
      addressVillage: 'Kalijati Timur',
      addressDistrict: 'Kalijati',
      addressCity: 'Subang',
      addressPostalCode: '41271',
      diagnosis: 'Hipertensi',
      diagnosisDetail: 'Hipertensi tidak terkontrol dengan edema tungkai ringan',
      secondaryDiagnosis: 'Diabetes melitus tipe 2',
      laceScore: 7,
      laceComponents: { los: 4, acuteAdmission: 0, comorbidity: 2, emergencyVisits: 1, total: 7 },
      mrsDate: '2026-04-01',
      krsDate: '2026-04-06',
      los: 5,
      roomUnit: 'Ruang Interna 2B',
      doctorName: 'dr. Rani Sari, Sp.PD',
      weight: 70,
      height: 167,
      bmi: 25.1,
      sys: 145,
      dia: 92,
      gds: 132,
      hba1c: '',
      allergies: 'Tidak ada alergi obat yang diketahui',
      functionalStatus: 'Mandiri dengan supervisi ringan',
      dischargeCondition: 'Stabil, hemodinamik baik, toleransi oral baik',
      caregiverName: 'Ny. Lina',
      caregiverPhone: '081200000002',
      accessAccountMode: 'keluarga',
      appointmentDate: '2026-04-12',
      appointmentTime: '09:15',
      followUpFacility: 'Puskesmas Subang Kota',
      followUpOverrideReason: 'Pasien sudah terdaftar program kontrol khusus di fasilitas tersebut.',
      transportPlan: 'Dijemput keluarga dengan kendaraan pribadi',
      diet: 'Diet rendah garam',
      activityLimit: 'Jalan santai 20 menit',
      carePlan: 'Pantau tekanan darah harian dan bawa catatan saat kontrol',
      followUpNotes: 'Perlu evaluasi ulang obat antihipertensi bila TD tetap >140/90',
      comorbidities: ['Diabetes melitus tipe 2', 'Obesitas'],
      procedures: ['Edukasi self monitoring tekanan darah', 'Konseling farmasi'],
      dischargeChecklist: ['reconciliation_obat', 'jadwal_kontrol', 'edukasi_pasien'],
      educationChecklist: ['paham_obat', 'paham_diet', 'paham_tanda_bahaya'],
      medications: [{ name: 'Amlodipine', dose: '5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' }],
      warningSigns: ['Nyeri dada kronis'],
      vitalHistory: [{ date: '2026-04-06', sys: 145, dia: 92, gds: 132 }],
    };

    const response = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.name).toBe('Pasien Test API');
    expect(response.body.doctorName).toBe('dr. Rani Sari, Sp.PD');
    expect(response.body.addressDistrict).toBe('Kalijati');
    expect(response.body.followUpFacility).toBe('Puskesmas Subang Kota');
    expect(response.body.followUpOverrideReason).toContain('program kontrol khusus');
    expect(response.body.comorbidities).toContain('Diabetes melitus tipe 2');
    expect(response.body.dischargeChecklist).toContain('jadwal_kontrol');
    expect(response.body.laceComponents).toEqual({ los: 4, acuteAdmission: 0, comorbidity: 2, emergencyVisits: 1, total: 7 });
    expect(response.body.accessAccount.mode).toBe('keluarga');
    expect(response.body.accessAccount.username).toBe('keluarga-081200000002');
    expect(response.body.accessAccount.temporaryPassword).toMatch(/^STC\d{6}!$/);

    const linkedLogin = await request(app)
      .post('/auth/login')
      .send({
        username: response.body.accessAccount.username,
        password: response.body.accessAccount.temporaryPassword,
      });

    expect(linkedLogin.status).toBe(200);
    expect(linkedLogin.body.user.role).toBe('pasien');
    expect(linkedLogin.body.user.patientId).toBe(response.body.id);

    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(dashboard.body.patients.some((patient) => patient.name === 'Pasien Test API')).toBe(true);
  });

  it('can auto-create a direct patient account during discharge when requested by RS', async () => {
    const session = await loginAs('dokter-rs', 'FixtureRsDoctor123!');

    const response = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        nik: '3213012345670108',
        name: 'Pasien Akun Mandiri',
        age: 45,
        phone: '081200000108',
        addressLine: 'Jl. Jalancagak No. 88',
        addressVillage: 'Jalancagak',
        addressDistrict: 'Jalancagak',
        addressCity: 'Subang',
        addressPostalCode: '41281',
        diagnosis: 'Hipertensi',
        diagnosisDetail: 'Tekanan darah belum stabil',
        secondaryDiagnosis: '',
        laceScore: 5,
        laceComponents: { los: 2, acuteAdmission: 0, comorbidity: 2, emergencyVisits: 1, total: 5 },
        mrsDate: '2026-04-03',
        krsDate: '2026-04-07',
        los: 4,
        roomUnit: 'Interna',
        doctorName: 'dr. Rani Sari, Sp.PD',
        weight: 64,
        height: 162,
        bmi: 24.4,
        sys: 142,
        dia: 90,
        gds: 118,
        hba1c: '',
        allergies: '',
        functionalStatus: 'Mandiri',
        dischargeCondition: 'Stabil',
        caregiverName: 'Tn. Andri',
        caregiverPhone: '081200000109',
        accessAccountMode: 'pasien',
        appointmentDate: '2026-04-15',
        appointmentTime: '09:00',
        followUpFacility: 'PUSKESMAS JALAN CAGAK',
        transportPlan: 'Dijemput keluarga',
        diet: 'Diet rendah garam',
        activityLimit: 'Aktivitas ringan',
        carePlan: 'Cek tekanan darah mandiri',
        followUpNotes: '',
        comorbidities: [],
        procedures: [],
        dischargeChecklist: ['resume_medis'],
        educationChecklist: ['paham_obat'],
        medications: [{ name: 'Amlodipine', dose: '5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' }],
        warningSigns: [],
        vitalHistory: [{ date: '2026-04-07', sys: 142, dia: 90, gds: 118 }],
      });

    expect(response.status).toBe(201);
    expect(response.body.accessAccount.mode).toBe('pasien');
    expect(response.body.accessAccount.displayName).toBe('Pasien Akun Mandiri');
    expect(response.body.accessAccount.username).toBe('pasien-3213012345670108');
  });

  it('updates a patient workflow status and note through the API', async () => {
    const session = await login();
    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);
    const patientId = dashboard.body.patients[0].id;

    const response = await request(app)
      .patch(`/api/patients/${patientId}/workflow-status`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        workflowStatus: 'followup_active',
        workflowNote: 'Puskesmas sudah menghubungi keluarga dan memulai follow-up.',
      });

    expect(response.status).toBe(200);
    expect(response.body.workflowStatus).toBe('followup_active');
    expect(response.body.workflowNote).toContain('Puskesmas');
  });

  it('creates a referral queue entry when workflow update requests a manual referral', async () => {
    const session = await login();
    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);
    const patient = dashboard.body.patients[0];

    const updateResponse = await request(app)
      .patch(`/api/patients/${patient.id}/workflow-status`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        workflowStatus: 'followup_active',
        workflowNote: 'Rujukan aktif dari Puskesmas.',
        queueReferral: true,
        referralTarget: 'RSUD Kabupaten Subang - IGD',
        referralDetail: 'Rujukan manual untuk hipertensi emergensi.',
        referralStatus: 'PENDING_CONFIRMATION',
      });

    expect(updateResponse.status).toBe(200);

    const syncResponse = await request(app)
      .get('/api/sync-logs')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(syncResponse.status).toBe(200);
    expect(
      syncResponse.body.some((entry) => entry.type === 'REFERRAL' && entry.patient === patient.name && entry.to === 'RSUD Kabupaten Subang - IGD'),
    ).toBe(true);
  });

  it('generates explicit hospital referral actions for emergency diabetes and hypertension evaluations', async () => {
    const session = await login();
    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);
    const patientId = dashboard.body.patients[0].id;

    const response = await request(app)
      .post(`/api/patients/${patientId}/evaluate`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        sys: 182,
        dia: 122,
        gds: 320,
        gdp: 210,
        symptoms: ['Nyeri dada'],
        source: 'Puskesmas - Telemonitoring',
      });

    expect(response.status).toBe(200);
    expect(response.body.alerts.some((alert) => alert.actionType === 'REFER_TO_HOSPITAL')).toBe(true);

    const referralAlerts = response.body.alerts.filter((alert) => alert.actionType === 'REFER_TO_HOSPITAL');
    expect(referralAlerts.some((alert) => alert.message.includes('Rujuk'))).toBe(true);
    expect(referralAlerts.some((alert) => alert.escalationTarget === 'RS' || alert.escalationTarget === 'IGD/RS')).toBe(true);
    expect(referralAlerts.every((alert) => Array.isArray(alert.recipients))).toBe(true);

    const refreshedDashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);

    const patientSyncLogs = refreshedDashboard.body.syncLogs.filter((entry) => entry.patient === dashboard.body.patients[0].name);
    expect(patientSyncLogs.some((entry) => entry.type === 'REFERRAL')).toBe(true);
    expect(patientSyncLogs.some((entry) => entry.type === 'NOTIFICATION' && entry.to === 'Keluarga')).toBe(true);
    expect(patientSyncLogs.some((entry) => entry.type === 'REFERRAL' && entry.status === 'PENDING_CONFIRMATION')).toBe(true);
    expect(patientSyncLogs.some((entry) => entry.type === 'NOTIFICATION' && entry.status === 'SENT')).toBe(true);
  });

  it('updates referral queue status through the sync log endpoint', async () => {
    const session = await login();
    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);
    const patientId = dashboard.body.patients[0].id;

    await request(app)
      .post(`/api/patients/${patientId}/evaluate`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        sys: 184,
        dia: 121,
        gds: 315,
        source: 'Puskesmas - Queue Test',
      });

    const refreshedDashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${session.accessToken}`);
    const referralLog = refreshedDashboard.body.syncLogs.find((entry) => entry.type === 'REFERRAL');

    expect(referralLog).toBeTruthy();

    const response = await request(app)
      .patch(`/api/sync-logs/${referralLog.id}/status`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        status: 'ACCEPTED_BY_HOSPITAL',
        statusNote: 'RS tujuan menerima pasien dan menyiapkan tempat.',
      });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ACCEPTED_BY_HOSPITAL');
    expect(response.body.detail).toContain('RS tujuan menerima pasien');

    const notificationLog = refreshedDashboard.body.syncLogs.find((entry) => entry.type === 'NOTIFICATION' && entry.to === 'Keluarga');
    expect(notificationLog).toBeTruthy();

    const notificationResponse = await request(app)
      .patch(`/api/sync-logs/${notificationLog.id}/status`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        status: 'COMPLETED',
        statusNote: 'Keluarga mengonfirmasi telah menerima notifikasi.',
      });

    expect(notificationResponse.status).toBe(200);
    expect(notificationResponse.body.status).toBe('COMPLETED');
    expect(notificationResponse.body.detail).toContain('Keluarga mengonfirmasi');
  }, 10000);

  it('rejects referral queue status updates from RS users who are not unit admins', async () => {
    const adminSession = await login();
    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${adminSession.accessToken}`);
    const patientId = dashboard.body.patients.find((item) => item.sourceHospital === 'RSUD Kabupaten Subang')?.id;

    expect(patientId).toBeTruthy();

    await request(app)
      .patch(`/api/patients/${patientId}/workflow-status`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        workflowStatus: 'followup_active',
        workflowNote: 'Rujukan aktif untuk verifikasi RS tujuan.',
        queueReferral: true,
        referralTarget: 'RSUD Kabupaten Subang - IGD',
        referralDetail: 'Mohon verifikasi penerimaan pasien hipertensi emergensi.',
        referralStatus: 'PENDING_CONFIRMATION',
      });

    const rsSession = await loginAs('dokter-rs', 'FixtureRsDoctor123!');
    const rsDashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${rsSession.accessToken}`);
    const referralLog = rsDashboard.body.syncLogs.find((entry) => entry.type === 'REFERRAL' && entry.to === 'RSUD Kabupaten Subang - IGD');

    expect(referralLog).toBeTruthy();

    const response = await request(app)
      .patch(`/api/sync-logs/${referralLog.id}/status`)
      .set('Authorization', `Bearer ${rsSession.accessToken}`)
      .send({
        status: 'ACCEPTED_BY_HOSPITAL',
        statusNote: 'RS menerima pasien dan menyiapkan observasi IGD.',
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toContain('Hanya admin unit RS');
  });

  it('allows admin unit RS to update referral queue status for inbound referrals in the same hospital', async () => {
    const adminSession = await login();
    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${adminSession.accessToken}`);
    const patientId = dashboard.body.patients.find((item) => item.sourceHospital === 'RSUD Kabupaten Subang')?.id;

    expect(patientId).toBeTruthy();

    await request(app)
      .patch(`/api/patients/${patientId}/workflow-status`)
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        workflowStatus: 'followup_active',
        workflowNote: 'Rujukan aktif untuk verifikasi admin unit RS.',
        queueReferral: true,
        referralTarget: 'RSUD Kabupaten Subang - IGD',
        referralDetail: 'Mohon verifikasi penerimaan pasien oleh admin unit RS.',
        referralStatus: 'PENDING_CONFIRMATION',
      });

    const rsAdminSession = await loginAs('admin-rs', 'FixtureRsAdmin123!');
    const rsAdminDashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${rsAdminSession.accessToken}`);
    const rsAdminReferralLog = rsAdminDashboard.body.syncLogs.find((entry) => entry.type === 'REFERRAL' && entry.to === 'RSUD Kabupaten Subang - IGD');

    expect(rsAdminReferralLog).toBeTruthy();

    const successResponse = await request(app)
      .patch(`/api/sync-logs/${rsAdminReferralLog.id}/status`)
      .set('Authorization', `Bearer ${rsAdminSession.accessToken}`)
      .send({
        status: 'ACCEPTED_BY_HOSPITAL',
        statusNote: 'Admin unit RS menerima pasien dan menyiapkan observasi IGD.',
      });

    expect(successResponse.status).toBe(200);
    expect(successResponse.body.status).toBe('ACCEPTED_BY_HOSPITAL');
    expect(successResponse.body.detail).toContain('Admin unit RS menerima pasien');
  });

  it('rejects discharge creation when follow-up facility is missing', async () => {
    const session = await login();
    const response = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        nik: '3213012345670100',
        name: 'Pasien Tanpa Fasilitas',
        age: 49,
        phone: '081200000010',
        addressLine: 'Jl. Cipeundeuy No. 3',
        addressVillage: 'Cipeundeuy',
        addressDistrict: 'Cipeundeuy',
        addressCity: 'Subang',
        addressPostalCode: '41272',
        diagnosis: 'Hipertensi',
        diagnosisDetail: 'Perlu tindak lanjut rawat jalan',
        secondaryDiagnosis: '',
        laceScore: 5,
        laceComponents: { los: 2, acuteAdmission: 0, comorbidity: 2, emergencyVisits: 1, total: 5 },
        mrsDate: '2026-04-01',
        krsDate: '2026-04-03',
        los: 2,
        roomUnit: 'Interna',
        doctorName: 'dr. Uji Validasi',
        weight: 64,
        height: 160,
        bmi: 25,
        sys: 138,
        dia: 84,
        gds: 118,
        hba1c: '',
        allergies: '',
        functionalStatus: 'Mandiri',
        dischargeCondition: 'Stabil',
        caregiverName: 'Tn. Pendamping',
        caregiverPhone: '081200000011',
        appointmentDate: '2026-04-07',
        appointmentTime: '08:00',
        followUpFacility: '',
        transportPlan: 'Keluarga',
        diet: 'Diet rendah garam',
        activityLimit: 'Aktivitas ringan',
        carePlan: 'Kontrol ulang 3 hari',
        followUpNotes: '',
        comorbidities: [],
        procedures: [],
        dischargeChecklist: ['resume_medis'],
        educationChecklist: ['paham_obat'],
        medications: [{ name: 'Amlodipine', dose: '5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' }],
        warningSigns: [],
        vitalHistory: [{ date: '2026-04-03', sys: 138, dia: 84, gds: 118 }],
      });

    expect(response.status).toBe(400);
  });

  it('allows superadmin to manage users through CRUD endpoints', async () => {
    const session = await login();
    const createLinkTargetResponse = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        nik: '3213012345670199',
        name: 'Pasien Link Manual',
        age: 54,
        phone: '081200000199',
        addressLine: 'Jl. Veteran No. 19',
        addressVillage: 'Cigadung',
        addressDistrict: 'Subang',
        addressCity: 'Subang',
        addressPostalCode: '41212',
        diagnosis: 'Hipertensi',
        diagnosisDetail: 'Monitoring tekanan darah pasca pulang',
        secondaryDiagnosis: '',
        laceScore: 4,
        laceComponents: { los: 1, acuteAdmission: 0, comorbidity: 2, emergencyVisits: 1, total: 4 },
        mrsDate: '2026-04-04',
        krsDate: '2026-04-06',
        los: 2,
        roomUnit: 'Interna',
        doctorName: 'dr. Uji Link',
        weight: 66,
        height: 164,
        bmi: 24.5,
        sys: 138,
        dia: 84,
        gds: 118,
        hba1c: '',
        allergies: '',
        functionalStatus: 'Mandiri',
        dischargeCondition: 'Stabil',
        caregiverName: 'Ny. Link',
        caregiverPhone: '081200000188',
        accessAccountMode: 'none',
        appointmentDate: '2026-04-10',
        appointmentTime: '08:00',
        followUpFacility: 'Puskesmas Subang Kota',
        transportPlan: 'Keluarga',
        diet: 'Diet rendah garam',
        activityLimit: 'Aktivitas ringan',
        carePlan: 'Kontrol ulang',
        followUpNotes: '',
        comorbidities: [],
        procedures: [],
        dischargeChecklist: ['resume_medis'],
        educationChecklist: ['paham_obat'],
        medications: [{ name: 'Amlodipine', dose: '5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' }],
        warningSigns: [],
        vitalHistory: [{ date: '2026-04-06', sys: 138, dia: 84, gds: 118 }],
      });

    expect(createLinkTargetResponse.status).toBe(201);
    const patientId = createLinkTargetResponse.body.id;

    const createResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        username: 'operator-rs-baru',
        displayName: 'Operator RS Baru',
        password: 'passwordbaru123',
        role: 'rs',
        profileSettings: {
          roleLabel: 'Perawat RS',
          unitName: 'RSUD Kabupaten Subang',
        },
        isActive: true,
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.role).toBe('rs');
    expect(createResponse.body.mustChangePassword).toBe(true);
    expect(createResponse.body.profileSettings.roleLabel).toBe('Perawat RS');
    expect(createResponse.body.profileSettings.unitName).toBe('RSUD Kabupaten Subang');

    const createPatientUserResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        username: 'pasien-linked',
        displayName: 'Pasien Linked',
        password: 'passwordbaru123',
        role: 'pasien',
        patientId,
        isActive: true,
      });

    expect(createPatientUserResponse.status).toBe(201);
    expect(createPatientUserResponse.body.patientId).toBe(patientId);

    const updateResponse = await request(app)
      .patch(`/api/users/${createResponse.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        displayName: 'Operator RS Update',
        role: 'puskesmas',
        profileSettings: {
          roleLabel: 'Dokter Puskesmas',
          unitName: 'Puskesmas Subang Kota',
        },
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.displayName).toBe('Operator RS Update');
    expect(updateResponse.body.role).toBe('puskesmas');
    expect(updateResponse.body.profileSettings.roleLabel).toBe('Dokter Puskesmas');
    expect(updateResponse.body.profileSettings.unitName).toBe('Puskesmas Subang Kota');

    const resetPasswordResponse = await request(app)
      .patch(`/api/users/${createResponse.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ password: 'passwordreset123' });

    expect(resetPasswordResponse.status).toBe(200);
    expect(resetPasswordResponse.body.mustChangePassword).toBe(true);

    const deleteResponse = await request(app)
      .delete(`/api/users/${createResponse.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.success).toBe(true);

    await request(app)
      .delete(`/api/users/${createPatientUserResponse.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`);
  }, 15000);

  it('supports server-side user search, role filtering, and pagination', async () => {
    const session = await login();

    const firstUser = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        username: 'paged-query-rs',
        displayName: 'Paged Query RS',
        password: 'PagedQuery2026!',
        role: 'rs',
        profileSettings: {
          roleLabel: 'Perawat RS',
          unitName: 'RSUD Kabupaten Subang',
        },
        isActive: true,
      });

    const secondUser = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        username: 'paged-query-kader',
        displayName: 'Paged Query Kader',
        password: 'PagedQuery2026!',
        role: 'kader',
        profileSettings: {
          unitName: 'Puskesmas Subang Kota',
        },
        isActive: true,
      });

    expect(firstUser.status).toBe(201);
    expect(secondUser.status).toBe(201);

    const firstPage = await request(app)
      .get('/api/users?search=paged-query&page=1&pageSize=1')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(firstPage.status).toBe(200);
    expect(firstPage.body.meta.total).toBe(2);
    expect(firstPage.body.meta.page).toBe(1);
    expect(firstPage.body.meta.pageSize).toBe(1);
    expect(firstPage.body.meta.hasNextPage).toBe(true);
    expect(firstPage.body.items).toHaveLength(1);

    const roleFiltered = await request(app)
      .get('/api/users?search=paged-query&role=rs&page=1&pageSize=10')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(roleFiltered.status).toBe(200);
    expect(roleFiltered.body.meta.total).toBe(1);
    expect(roleFiltered.body.items).toHaveLength(1);
    expect(roleFiltered.body.items[0].username).toBe('paged-query-rs');

    await request(app)
      .delete(`/api/users/${firstUser.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`);
    await request(app)
      .delete(`/api/users/${secondUser.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`);
  });

  it('imports users in bulk from structured CSV rows and reports partial failures', async () => {
    const session = await login();

    const patientResponse = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        nik: '3213012345670299',
        name: 'Pasien CSV Import',
        age: 49,
        phone: '081200000299',
        addressLine: 'Jl. CSV No. 29',
        addressVillage: 'Karanganyar',
        addressDistrict: 'Subang',
        addressCity: 'Subang',
        addressPostalCode: '41211',
        diagnosis: 'Hipertensi',
        diagnosisDetail: 'Pasien untuk uji impor CSV',
        secondaryDiagnosis: '',
        laceScore: 5,
        laceComponents: { los: 2, acuteAdmission: 0, comorbidity: 2, emergencyVisits: 1, total: 5 },
        mrsDate: '2026-04-04',
        krsDate: '2026-04-07',
        los: 3,
        roomUnit: 'Interna',
        doctorName: 'dr. CSV Import',
        weight: 63,
        height: 160,
        bmi: 24.6,
        sys: 140,
        dia: 88,
        gds: 115,
        hba1c: '',
        allergies: '',
        functionalStatus: 'Mandiri',
        dischargeCondition: 'Stabil',
        caregiverName: 'Ny. CSV',
        caregiverPhone: '081200000288',
        accessAccountMode: 'none',
        appointmentDate: '2026-04-12',
        appointmentTime: '09:00',
        followUpFacility: 'Puskesmas Subang Kota',
        transportPlan: 'Keluarga',
        diet: 'Diet rendah garam',
        activityLimit: 'Aktivitas ringan',
        carePlan: 'Kontrol ulang',
        followUpNotes: '',
        comorbidities: [],
        procedures: [],
        dischargeChecklist: ['resume_medis'],
        educationChecklist: ['paham_obat'],
        medications: [{ name: 'Amlodipine', dose: '5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' }],
        warningSigns: [],
        vitalHistory: [{ date: '2026-04-07', sys: 140, dia: 88, gds: 115 }],
      });

    expect(patientResponse.status).toBe(201);

    const response = await request(app)
      .post('/api/users/import')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        rows: [
          {
            username: 'csv-rs-operator',
            displayName: 'CSV RS Operator',
            password: 'CsvImport123!',
            role: 'rs',
            profileSettings: {
              roleLabel: 'Perawat RS',
              unitName: 'RSUD Kabupaten Subang',
              isUnitAdmin: false,
            },
            mustChangePassword: true,
            isActive: true,
          },
          {
            username: 'csv-pasien-linked',
            displayName: 'CSV Pasien Linked',
            password: 'CsvImport123!',
            role: 'pasien',
            patientNik: '3213012345670299',
            mustChangePassword: true,
            isActive: true,
          },
          {
            username: 'csv-rs-operator',
            displayName: 'CSV Duplicate Username',
            password: 'CsvImport123!',
            role: 'rs',
            profileSettings: {
              roleLabel: 'Perawat RS',
              unitName: 'RSUD Kabupaten Subang',
              isUnitAdmin: false,
            },
            mustChangePassword: true,
            isActive: true,
          },
        ],
      });

    expect(response.status).toBe(207);
    expect(response.body.totalRows).toBe(3);
    expect(response.body.successCount).toBe(2);
    expect(response.body.failureCount).toBe(1);
    expect(response.body.createdUsers.some((user) => user.username === 'csv-rs-operator')).toBe(true);
    expect(response.body.createdUsers.some((user) => user.username === 'csv-pasien-linked' && user.patientId === patientResponse.body.id)).toBe(true);
    expect(response.body.failedRows[0].username).toBe('csv-rs-operator');
  });

  it('rejects unknown institution names for clinical account create and update flows', async () => {
    const session = await loginAs('admin-stc', 'FixtureAdminStc123!');

    const invalidCreateResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        username: 'operator-invalid-unit',
        displayName: 'Operator Invalid Unit',
        password: 'PasswordValid2026!',
        role: 'rs',
        profileSettings: {
          roleLabel: 'Perawat RS',
          unitName: 'RS Fiktif Tidak Terdaftar',
        },
        isActive: true,
      });

    expect(invalidCreateResponse.status).toBe(400);

    const validCreateResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        username: 'operator-valid-unit',
        displayName: 'Operator Valid Unit',
        password: 'PasswordValid2026!',
        role: 'puskesmas',
        profileSettings: {
          roleLabel: 'Dokter Puskesmas',
          unitName: 'Puskesmas Subang Kota',
        },
        isActive: true,
      });

    expect(validCreateResponse.status).toBe(201);

    const invalidUpdateResponse = await request(app)
      .patch(`/api/users/${validCreateResponse.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        profileSettings: {
          unitName: 'Puskesmas Tidak Ada',
        },
      });

    expect(invalidUpdateResponse.status).toBe(400);

    await request(app)
      .delete(`/api/users/${validCreateResponse.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`);
  });

  it('returns audit logs for admin actions', async () => {
    const session = await login();

    const response = await request(app)
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(response.body.meta.page).toBe(1);
    expect(response.body.meta.pageSize).toBe(50);
    expect(response.body.items.some((entry) => entry.action === 'auth.login')).toBe(true);
    expect(response.body.items.some((entry) => entry.action === 'auth.password_change' || entry.action === 'user.password_reset')).toBe(true);
  });

  it('filters audit logs by action prefix and date range', async () => {
    const session = await login();
    const today = new Date().toISOString().slice(0, 10);

    const createResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        username: 'audit-filter-user',
        displayName: 'Audit Filter User',
        password: 'AuditFilter2026!',
        role: 'rs',
        profileSettings: {
          roleLabel: 'Perawat RS',
          unitName: 'RSUD Kabupaten Subang',
        },
        isActive: true,
      });

    expect(createResponse.status).toBe(201);

    const response = await request(app)
      .get(`/api/audit-logs?actionPrefix=user&page=1&pageSize=10&dateFrom=${today}&dateTo=${today}`)
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(response.body.items.every((entry) => entry.action.startsWith('user.'))).toBe(true);
    expect(response.body.items.some((entry) => entry.action === 'user.create')).toBe(true);

    await request(app)
      .delete(`/api/users/${createResponse.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`);
  });

  it('supports free-text search on audit log details', async () => {
    const session = await login();

    const createResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        username: 'audit-search-user',
        displayName: 'Audit Search User',
        password: 'AuditSearch2026!',
        role: 'rs',
        profileSettings: {
          roleLabel: 'Perawat RS',
          unitName: 'RSUD Kabupaten Subang',
        },
        isActive: true,
      });

    expect(createResponse.status).toBe(201);

    const response = await request(app)
      .get('/api/audit-logs?search=audit-search-user&page=1&pageSize=10')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(response.body.items.some((entry) => entry.detail.toLowerCase().includes('audit-search-user'))).toBe(true);

    await request(app)
      .delete(`/api/users/${createResponse.body.id}`)
      .set('Authorization', `Bearer ${session.accessToken}`);
  });

  it('filters audit logs by status', async () => {
    const session = await login();

    const response = await request(app)
      .get('/api/audit-logs?status=SUCCESS&page=1&pageSize=10')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeGreaterThan(0);
    expect(response.body.items.every((entry) => entry.status === 'SUCCESS')).toBe(true);
  });

  it('lets admin normalize legacy user unit names for casing and missing values', async () => {
    const db = await getDb();
    const adminSession = await loginAs('admin-stc', 'FixtureAdminStc123!');

    const createResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        username: 'legacy-kader-unit-null',
        displayName: 'Legacy Kader Null Unit',
        password: 'legacykader123',
        role: 'kader',
        profileSettings: {
          unitName: 'Puskesmas Subang Kota',
          extension: '6209',
        },
        mustChangePassword: false,
        isActive: true,
      });

    expect(createResponse.status).toBe(201);

    await db.run(
      'UPDATE users SET profile_settings = ? WHERE id = ?',
      [JSON.stringify({ roleLabel: 'Kader STC', unitName: 'puskesmas subang kota', extension: '6209' }), createResponse.body.id],
    );

    const createAssignedKaderResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        username: 'legacy-kader-missing-unit',
        displayName: 'Legacy Kader Missing Unit',
        password: 'legacykader456',
        role: 'kader',
        profileSettings: {
          unitName: 'Puskesmas Subang Kota',
          extension: '6210',
        },
        mustChangePassword: false,
        isActive: true,
      });

    expect(createAssignedKaderResponse.status).toBe(201);

    await db.run(
      'UPDATE users SET profile_settings = ? WHERE id = ?',
      [JSON.stringify({ extension: '6210' }), createAssignedKaderResponse.body.id],
    );

    const patient = await db.get("SELECT id FROM patients WHERE name = 'Ibu Siti' LIMIT 1");
    await db.run('UPDATE patients SET assigned_kader_user_id = ?, follow_up_facility = ? WHERE id = ?', [createAssignedKaderResponse.body.id, 'Puskesmas Subang Kota', patient.id]);

    const normalizeResponse = await request(app)
      .post('/api/users/admin/normalize-units')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        userIds: [createResponse.body.id, createAssignedKaderResponse.body.id],
      });

    expect(normalizeResponse.status).toBe(200);
    expect(normalizeResponse.body.matchedCount).toBe(2);
    expect(normalizeResponse.body.updatedCount).toBe(2);
    expect(normalizeResponse.body.updatedUsers.some((user) => user.username === 'legacy-kader-unit-null' && user.profileSettings?.unitName === 'Puskesmas Subang Kota')).toBe(true);
    expect(normalizeResponse.body.updatedUsers.some((user) => user.username === 'legacy-kader-missing-unit' && user.profileSettings?.unitName === 'Puskesmas Subang Kota')).toBe(true);

    const puskesmasSession = await loginAs('dokter-puskesmas', 'FixturePkmDoctor123!');
    const dashboardResponse = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${puskesmasSession.accessToken}`);

    expect(dashboardResponse.status).toBe(200);
    expect(dashboardResponse.body.assignableKaders.some((user) => user.username === 'legacy-kader-unit-null')).toBe(true);
    expect(dashboardResponse.body.assignableKaders.some((user) => user.username === 'legacy-kader-missing-unit')).toBe(true);
  });

  it('allows admin STC to access user management but blocks superadmin creation', async () => {
    const adminSession = await loginAs('admin-stc', 'FixtureAdminStc123!');

    const usersResponse = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`);

    expect(usersResponse.status).toBe(200);
    expect(usersResponse.body.items.length).toBeGreaterThan(0);

    const createSuperadminResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        username: 'forbidden-superadmin',
        displayName: 'Forbidden Superadmin',
        password: 'Forbidden123!',
        role: 'superadmin',
        isActive: true,
      });

    expect(createSuperadminResponse.status).toBe(403);
  });

  it('blocks admin STC from accessing clinical discharge actions outside its module', async () => {
    const adminSession = await loginAs('admin-stc', 'FixtureAdminStc123!');

    const response = await request(app)
      .post('/api/patients/discharge')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        nik: '3213012345670101',
        name: 'Pasien Tidak Boleh Dibuat Admin',
        age: 45,
        phone: '081200000021',
        addressLine: 'Jl. Otista No. 1',
        addressVillage: 'Karanganyar',
        addressDistrict: 'Subang',
        addressCity: 'Subang',
        addressPostalCode: '41211',
        diagnosis: 'Hipertensi',
        diagnosisDetail: 'Uji batas akses admin',
        secondaryDiagnosis: '',
        laceScore: 4,
        laceComponents: { los: 1, acuteAdmission: 0, comorbidity: 2, emergencyVisits: 1, total: 4 },
        mrsDate: '2026-04-01',
        krsDate: '2026-04-02',
        los: 1,
        roomUnit: 'Interna',
        doctorName: 'dr. Uji Admin',
        weight: 60,
        height: 160,
        bmi: 23.4,
        sys: 130,
        dia: 82,
        gds: 120,
        hba1c: '',
        allergies: '',
        functionalStatus: 'Mandiri',
        dischargeCondition: 'Stabil',
        caregiverName: 'Pendamping Uji',
        caregiverPhone: '081200000022',
        appointmentDate: '2026-04-09',
        appointmentTime: '08:00',
        followUpFacility: 'Puskesmas Subang Kota',
        transportPlan: 'Keluarga',
        diet: 'Diet biasa',
        activityLimit: 'Aktivitas ringan',
        carePlan: 'Kontrol ulang',
        followUpNotes: '',
        comorbidities: [],
        procedures: [],
        dischargeChecklist: ['resume_medis'],
        educationChecklist: ['paham_obat'],
        medications: [{ name: 'Amlodipine', dose: '5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' }],
        warningSigns: [],
        vitalHistory: [{ date: '2026-04-02', sys: 130, dia: 82, gds: 120 }],
      });

    expect(response.status).toBe(403);
  });

  it('allows RS unit admin to manage only RS users in the same institution', async () => {
    const adminSession = await loginAs('admin-rs', 'FixtureRsAdmin123!');

    const usersResponse = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`);

    expect(usersResponse.status).toBe(200);
    expect(usersResponse.body.items.length).toBeGreaterThan(0);
    expect(usersResponse.body.items.every((user) => user.role === 'rs')).toBe(true);
    expect(usersResponse.body.items.every((user) => user.profileSettings?.unitName === 'RSUD Kabupaten Subang')).toBe(true);

    const createResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        username: 'perawat-rs-unit-baru',
        displayName: 'Perawat RS Unit Baru',
        password: 'PerawatRSBaru2026!',
        role: 'rs',
        profileSettings: {
          roleLabel: 'Perawat RS',
          unitName: 'Unit Yang Harus Ditolak',
          isUnitAdmin: false,
        },
        mustChangePassword: true,
        isActive: true,
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.role).toBe('rs');
    expect(createResponse.body.profileSettings.unitName).toBe('RSUD Kabupaten Subang');

    const forbiddenResponse = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        username: 'dokter-puskesmas-forbidden',
        displayName: 'Dokter Puskesmas Forbidden',
        password: 'DokterPKMForbidden2026!',
        role: 'puskesmas',
        profileSettings: {
          roleLabel: 'Dokter Puskesmas',
          unitName: 'Puskesmas Subang Kota',
        },
        mustChangePassword: true,
        isActive: true,
      });

    expect(forbiddenResponse.status).toBe(403);
  });

  it('allows Puskesmas unit admin to manage scoped users but blocks audit log access', async () => {
    const adminSession = await loginAs('admin-puskesmas', 'FixturePkmAdmin123!');

    const usersResponse = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`);

    expect(usersResponse.status).toBe(200);
    expect(usersResponse.body.items.length).toBeGreaterThan(0);
    expect(usersResponse.body.items.every((user) => user.role === 'puskesmas')).toBe(true);
    expect(usersResponse.body.items.every((user) => user.profileSettings?.unitName === 'Puskesmas Subang Kota')).toBe(true);

    const auditResponse = await request(app)
      .get('/api/audit-logs?limit=10')
      .set('Authorization', `Bearer ${adminSession.accessToken}`);

    expect(auditResponse.status).toBe(403);

    const profileResponse = await request(app)
      .patch('/auth/me')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .send({
        displayName: 'Admin Puskesmas Update',
        profileSettings: {
          unitName: 'Unit Tidak Boleh Berubah',
          extension: '5299',
        },
      });

    expect(profileResponse.status).toBe(200);
    expect(profileResponse.body.displayName).toBe('Admin Puskesmas Update');
    expect(profileResponse.body.profileSettings.unitName).toBe('Puskesmas Subang Kota');
    expect(profileResponse.body.profileSettings.extension).toBe('5299');
  });

  it('rejects invalid institution changes from clinical own-profile settings', async () => {
    const session = await loginAs('dokter-puskesmas', 'FixturePkmDoctor123!');

    const response = await request(app)
      .patch('/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        profileSettings: {
          unitName: 'Puskesmas Fiktif',
        },
      });

    expect(response.status).toBe(400);
  });

  it('blocks non-admin users from accessing admin user management', async () => {
    const loginResponse = await request(app)
      .post('/auth/login')
      .send({ username: 'dokter-rs', password: 'FixtureRsDoctor123!' });

    expect(loginResponse.status).toBe(200);

    const response = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${loginResponse.body.accessToken}`);

    expect(response.status).toBe(403);
  });
});