import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApiClient } from './api';
import { setupStandardTestFixtures } from '../../backend/tests/testFixtureSetup.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'frontend-integration-secret';
process.env.BOOTSTRAP_ADMIN_USERNAME = 'frontend-tester';
process.env.BOOTSTRAP_ADMIN_DISPLAY_NAME = 'Frontend Tester';
process.env.BOOTSTRAP_ADMIN_PASSWORD = 'frontend-password';
process.env.BOOTSTRAP_ADMIN_PASSWORD_HASH = '';
process.env.BOOTSTRAP_STC_ADMIN_USERNAME = 'admin-stc';
process.env.BOOTSTRAP_STC_ADMIN_DISPLAY_NAME = 'Admin STC Frontend Test';
process.env.BOOTSTRAP_STC_ADMIN_PASSWORD = 'FixtureAdminStc123!';
process.env.BOOTSTRAP_STC_ADMIN_PASSWORD_HASH = '';
process.env.AUTH_TOKEN_TTL = '1h';

let server;
let client;
let closeDb;

beforeAll(async () => {
  const [{ runMigrations }, { seedDatabaseIfNeeded }, clientModule, appModule] = await Promise.all([
    import('../../backend/src/db/migrate.js'),
    import('../../backend/src/db/seed.js'),
    import('../../backend/src/db/client.js'),
    import('../../backend/src/app.js'),
  ]);

  closeDb = clientModule.closeDb;
  await runMigrations();
  await seedDatabaseIfNeeded();

  server = appModule.default.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  await setupStandardTestFixtures(appModule.default, {
    bootstrapUsername: 'frontend-tester',
    bootstrapPassword: 'frontend-password',
  });

  const { port } = server.address();
  client = createApiClient(`http://127.0.0.1:${port}`, {
    credentials: {
      username: 'frontend-tester',
      password: 'frontend-password',
    },
    persistSession: false,
  });
}, 60000);

afterAll(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }

  if (closeDb) {
    await closeDb();
  }
});

describe('frontend-backend integration', () => {
  it('returns a usable authenticated session from the frontend API client', async () => {
    const session = await client.login();

    expect(session.user.username).toBe('frontend-tester');
    expect(session.accessToken).toBeTruthy();
    expect(session.refreshToken).toBeTruthy();
  });

  it('forces a newly created user to change password and clears the flag after update', async () => {
    await client.login();
    const created = await client.createUser({
      username: 'frontend-force-user',
      displayName: 'Frontend Force User',
      password: 'temp-frontend-123',
      role: 'rs',
      profileSettings: {
        roleLabel: 'Perawat RS',
        unitName: 'RSUD Kabupaten Subang',
      },
      mustChangePassword: true,
      isActive: true,
    });

    const isolatedClient = createApiClient(`http://127.0.0.1:${server.address().port}`, {
      credentials: {
        username: 'frontend-force-user',
        password: 'temp-frontend-123',
      },
      persistSession: false,
    });

    const forcedSession = await isolatedClient.login();
    expect(forcedSession.user.mustChangePassword).toBe(true);

    const changedSession = await isolatedClient.changePassword({
      currentPassword: 'temp-frontend-123',
      newPassword: 'final-frontend-123',
    });

    expect(changedSession.user.mustChangePassword).toBe(false);
    await client.deleteUser(created.id);
  });

  it('refreshes an expired access token automatically before requesting data', async () => {
    await client.login();
    client.getSession().accessTokenExpiresAt = new Date(Date.now() - 1000).toISOString();

    const dashboard = await client.fetchDashboard();
    expect(dashboard.patients.length).toBeGreaterThan(0);
    expect(Date.parse(client.getSession().accessTokenExpiresAt)).toBeGreaterThan(Date.now());
  });

  it('authenticates and fetches dashboard through the frontend API client', async () => {
    const dashboard = await client.fetchDashboard();

    expect(dashboard.patients.length).toBeGreaterThan(0);
    expect(dashboard.alerts.length).toBeGreaterThan(0);
  });

  it('submits discharge data and receives the created patient from the backend', async () => {
    const patient = await client.createDischarge({
      nik: '3213012345670088',
      name: 'Pasien Integrasi',
      age: 47,
      phone: '081200000088',
      addressLine: 'Jl. Ciereng Raya No. 12',
      addressVillage: 'Ciereng',
      addressDistrict: 'Subang',
      addressCity: 'Subang',
      addressPostalCode: '41211',
      diagnosis: 'Diabetes & Hipertensi',
      diagnosisDetail: 'Hiperglikemia persisten dengan hipertensi stage 2',
      secondaryDiagnosis: 'Dislipidemia',
      laceScore: 9,
      mrsDate: '2026-04-02',
      krsDate: '2026-04-06',
      los: 4,
      roomUnit: 'Ruang Penyakit Dalam',
      doctorName: 'dr. Maya Fitri, Sp.PD',
      weight: 72,
      height: 160,
      bmi: 28.1,
      sys: 150,
      dia: 95,
      gds: 210,
      hba1c: 7.9,
      allergies: 'Alergi sulfa',
      functionalStatus: 'Mandiri dengan bantuan keluarga',
      dischargeCondition: 'Stabil dan siap pulang dengan pemantauan ketat',
      caregiverName: 'Bpk. Rahmat',
      caregiverPhone: '081200000099',
      accessAccountMode: 'keluarga',
      appointmentDate: '2026-04-14',
      appointmentTime: '08:30',
      followUpFacility: 'Puskesmas Ciereng',
      transportPlan: 'Ambulans non-emergensi',
      diet: 'Diet DM rendah gula',
      activityLimit: 'Hindari aktivitas berat',
      carePlan: 'Kontrol gula darah sebelum sarapan dan sebelum tidur',
      followUpNotes: 'Kunjungan rumah 48 jam pasca KRS bila gula darah tetap tinggi',
      comorbidities: ['Dislipidemia', 'Hipertensi'],
      procedures: ['Edukasi insulin pen', 'Konseling nutrisi'],
      dischargeChecklist: ['reconciliation_obat', 'resume_medis', 'kontrol_terjadwal'],
      educationChecklist: ['paham_obat', 'paham_diet', 'paham_followup'],
      medications: [{ name: 'Metformin', dose: '500mg', freq: '2x1', time: 'Pagi & Malam', duration: '30 Hari' }],
      warningSigns: ['Luka memburuk'],
      vitalHistory: [{ date: '2026-04-06', sys: 150, dia: 95, gds: 210 }],
    });

    expect(patient.name).toBe('Pasien Integrasi');
    expect(patient.doctorName).toBe('dr. Maya Fitri, Sp.PD');
    expect(patient.educationChecklist).toContain('paham_diet');
    expect(patient.accessAccount.mode).toBe('keluarga');
    expect(patient.accessAccount.username).toBe('keluarga-081200000099');

    const dashboard = await client.fetchDashboard();
    expect(dashboard.patients.some((item) => item.name === 'Pasien Integrasi')).toBe(true);
  });

  it('allows an admin client to manage users end-to-end', async () => {
    const created = await client.createUser({
      username: 'frontend-admin-user',
      displayName: 'Frontend Admin User',
      password: 'frontend-admin-123',
      role: 'rs',
      profileSettings: {
        roleLabel: 'Perawat RS',
        unitName: 'RSUD Kabupaten Subang',
      },
      isActive: true,
    });

    expect(created.username).toBe('frontend-admin-user');
    expect(created.profileSettings.unitName).toBe('RSUD Kabupaten Subang');

    const updated = await client.updateUser(created.id, {
      displayName: 'Frontend Admin User Updated',
      role: 'puskesmas',
      profileSettings: {
        roleLabel: 'Dokter Puskesmas',
        unitName: 'Puskesmas Subang Kota',
      },
    });

    expect(updated.role).toBe('puskesmas');
    expect(updated.profileSettings.roleLabel).toBe('Dokter Puskesmas');
    expect(updated.profileSettings.unitName).toBe('Puskesmas Subang Kota');

    const removal = await client.deleteUser(created.id);
    expect(removal.success).toBe(true);
  });

  it('fetches users with server-side filters and pagination through the frontend API client', async () => {
    const created = await client.createUser({
      username: 'frontend-query-rs',
      displayName: 'Frontend Query RS',
      password: 'FrontendQuery2026!',
      role: 'rs',
      profileSettings: {
        roleLabel: 'Perawat RS',
        unitName: 'RSUD Kabupaten Subang',
      },
      isActive: true,
    });

    const response = await client.fetchUsers({
      search: 'frontend-query',
      role: 'rs',
      page: 1,
      pageSize: 5,
    });

    expect(response.meta.total).toBeGreaterThanOrEqual(1);
    expect(response.meta.page).toBe(1);
    expect(response.meta.pageSize).toBe(5);
    expect(response.items.some((user) => user.username === 'frontend-query-rs')).toBe(true);

    await client.deleteUser(created.id);
  });

  it('fetches audit logs with pagination through the frontend API client', async () => {
    const created = await client.createUser({
      username: 'frontend-audit-log-user',
      displayName: 'Frontend Audit Log User',
      password: 'FrontendAudit2026!',
      role: 'rs',
      profileSettings: {
        roleLabel: 'Perawat RS',
        unitName: 'RSUD Kabupaten Subang',
      },
      isActive: true,
    });

    const response = await client.fetchAuditLogs({
      page: 1,
      pageSize: 5,
    });

    expect(response.meta.page).toBe(1);
    expect(response.meta.pageSize).toBe(5);
    expect(response.items.length).toBeGreaterThan(0);
    expect(response.items.some((entry) => entry.action === 'user.create')).toBe(true);

    await client.deleteUser(created.id);
  });

  it('filters audit logs by action prefix and date range through the frontend API client', async () => {
    const created = await client.createUser({
      username: 'frontend-audit-filter-user',
      displayName: 'Frontend Audit Filter User',
      password: 'FrontendAuditFilter2026!',
      role: 'rs',
      profileSettings: {
        roleLabel: 'Perawat RS',
        unitName: 'RSUD Kabupaten Subang',
      },
      isActive: true,
    });

    const today = new Date().toISOString().slice(0, 10);
    const response = await client.fetchAuditLogs({
      actionPrefix: 'user',
      dateFrom: today,
      dateTo: today,
      page: 1,
      pageSize: 10,
    });

    expect(response.items.length).toBeGreaterThan(0);
    expect(response.items.every((entry) => entry.action.startsWith('user.'))).toBe(true);
    expect(response.items.some((entry) => entry.action === 'user.create')).toBe(true);

    await client.deleteUser(created.id);
  });

  it('searches audit logs by free text through the frontend API client', async () => {
    const created = await client.createUser({
      username: 'frontend-audit-search-user',
      displayName: 'Frontend Audit Search User',
      password: 'FrontendAuditSearch2026!',
      role: 'rs',
      profileSettings: {
        roleLabel: 'Perawat RS',
        unitName: 'RSUD Kabupaten Subang',
      },
      isActive: true,
    });

    const response = await client.fetchAuditLogs({
      search: 'frontend-audit-search-user',
      page: 1,
      pageSize: 10,
    });

    expect(response.items.length).toBeGreaterThan(0);
    expect(response.items.some((entry) => entry.detail.toLowerCase().includes('frontend-audit-search-user'))).toBe(true);

    await client.deleteUser(created.id);
  });

  it('filters audit logs by status through the frontend API client', async () => {
    const response = await client.fetchAuditLogs({
      status: 'SUCCESS',
      page: 1,
      pageSize: 10,
    });

    expect(response.items.length).toBeGreaterThan(0);
    expect(response.items.every((entry) => entry.status === 'SUCCESS')).toBe(true);
  });

  it('imports users in bulk through the frontend API client', async () => {
    const importedPatient = await client.createDischarge({
      nik: '3213012345670388',
      name: 'Pasien Frontend CSV',
      age: 50,
      phone: '081200000388',
      addressLine: 'Jl. Frontend CSV No. 38',
      addressVillage: 'Cibadak',
      addressDistrict: 'Subang',
      addressCity: 'Subang',
      addressPostalCode: '41211',
      diagnosis: 'Hipertensi',
      diagnosisDetail: 'Pasien untuk uji frontend import CSV',
      secondaryDiagnosis: '',
      laceScore: 4,
      mrsDate: '2026-04-02',
      krsDate: '2026-04-06',
      los: 4,
      roomUnit: 'Interna',
      doctorName: 'dr. Frontend CSV',
      weight: 68,
      height: 162,
      bmi: 25.9,
      sys: 142,
      dia: 89,
      gds: 120,
      hba1c: '',
      allergies: '',
      functionalStatus: 'Mandiri',
      dischargeCondition: 'Stabil',
      caregiverName: 'Ny. Frontend',
      caregiverPhone: '081200000389',
      accessAccountMode: 'none',
      appointmentDate: '2026-04-15',
      appointmentTime: '09:30',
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
      vitalHistory: [{ date: '2026-04-06', sys: 142, dia: 89, gds: 120 }],
    });

    const result = await client.importUsers({
      rows: [
        {
          username: 'frontend-csv-rs',
          displayName: 'Frontend CSV RS',
          password: 'CsvFrontend123!',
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
          username: 'frontend-csv-pasien',
          displayName: 'Frontend CSV Pasien',
          password: 'CsvFrontend123!',
          role: 'pasien',
          patientNik: importedPatient.nik,
          mustChangePassword: true,
          isActive: true,
        },
      ],
    });

    expect(result.successCount).toBe(2);
    expect(result.failureCount).toBe(0);
    expect(result.createdUsers.some((user) => user.username === 'frontend-csv-rs')).toBe(true);
    expect(result.createdUsers.some((user) => user.username === 'frontend-csv-pasien' && user.patientId === importedPatient.id)).toBe(true);
  });

  it('propagates referral action metadata through the frontend API client', async () => {
    const dashboard = await client.fetchDashboard();
    const patientId = dashboard.patients[0].id;

    const evaluation = await client.evaluatePatient(patientId, {
      sys: 185,
      dia: 121,
      gds: 318,
      gdp: 205,
      symptoms: ['Nyeri dada'],
      source: 'Frontend Integration - Outreach',
    });

    expect(evaluation.alerts.some((alert) => alert.actionType === 'REFER_TO_HOSPITAL')).toBe(true);
    expect(evaluation.alerts.some((alert) => (alert.recipients || []).includes('Keluarga'))).toBe(true);

    const refreshedDashboard = await client.fetchDashboard();
    const patient = refreshedDashboard.patients.find((item) => item.id === patientId);
    const patientLogs = refreshedDashboard.syncLogs.filter((entry) => entry.patient === patient?.name);
    expect(patientLogs.some((entry) => entry.type === 'REFERRAL')).toBe(true);
    expect(patientLogs.some((entry) => entry.type === 'NOTIFICATION' && entry.to === 'Keluarga')).toBe(true);
    expect(patientLogs.some((entry) => entry.type === 'REFERRAL' && entry.status === 'PENDING_CONFIRMATION')).toBe(true);
  });

  it('updates referral queue status through the frontend API client', async () => {
    const dashboard = await client.fetchDashboard();
    const patientId = dashboard.patients[0].id;

    await client.evaluatePatient(patientId, {
      sys: 186,
      dia: 122,
      gds: 322,
      source: 'Frontend Queue Update',
    });

    const refreshedDashboard = await client.fetchDashboard();
    const referralLog = refreshedDashboard.syncLogs.find((entry) => entry.type === 'REFERRAL');

    expect(referralLog).toBeTruthy();

    const updatedLog = await client.updateSyncLogStatus(referralLog.id, {
      status: 'ACCEPTED_BY_HOSPITAL',
      statusNote: 'RS tujuan mengonfirmasi penerimaan pasien.',
    });

    expect(updatedLog.status).toBe('ACCEPTED_BY_HOSPITAL');
    expect(updatedLog.detail).toContain('mengonfirmasi penerimaan pasien');

    const notificationLog = refreshedDashboard.syncLogs.find((entry) => entry.type === 'NOTIFICATION' && entry.to === 'Keluarga');
    expect(notificationLog).toBeTruthy();

    const updatedNotification = await client.updateSyncLogStatus(notificationLog.id, {
      status: 'COMPLETED',
      statusNote: 'Keluarga sudah menerima dan memahami instruksi rujukan.',
    });

    expect(updatedNotification.status).toBe('COMPLETED');
    expect(updatedNotification.detail).toContain('memahami instruksi rujukan');
  });

  it('rejects referral status updates from non-admin RS clients', async () => {
    await client.login();
    const dashboard = await client.fetchDashboard();
    const patientId = dashboard.patients.find((item) => item.sourceHospital === 'RSUD Kabupaten Subang')?.id;

    expect(patientId).toBeTruthy();

    await client.updatePatientWorkflowStatus(patientId, {
      workflowStatus: 'followup_active',
      workflowNote: 'Rujukan aktif untuk respons Modul RS.',
      queueReferral: true,
      referralTarget: 'RSUD Kabupaten Subang - IGD',
      referralDetail: 'Mohon respons dari RS tujuan via frontend API client.',
      referralStatus: 'PENDING_CONFIRMATION',
    });

    const rsClient = createApiClient(`http://127.0.0.1:${server.address().port}`, {
      credentials: {
        username: 'dokter-rs',
        password: 'FixtureRsDoctor123!',
      },
      persistSession: false,
    });

    await rsClient.login();
    const rsDashboard = await rsClient.fetchDashboard();
    const referralLog = rsDashboard.syncLogs.find((entry) => entry.type === 'REFERRAL' && entry.to === 'RSUD Kabupaten Subang - IGD');

    expect(referralLog).toBeTruthy();

    await expect(rsClient.updateSyncLogStatus(referralLog.id, {
      status: 'COMPLETED',
      statusNote: 'Pasien sudah diterima dan proses rujukan selesai.',
    })).rejects.toThrow(/Hanya admin unit RS/i);
  });

  it('allows admin unit RS clients to update inbound referrals', async () => {
    await client.login();
    const dashboard = await client.fetchDashboard();
    const patientId = dashboard.patients.find((item) => item.sourceHospital === 'RSUD Kabupaten Subang')?.id;

    expect(patientId).toBeTruthy();

    await client.updatePatientWorkflowStatus(patientId, {
      workflowStatus: 'followup_active',
      workflowNote: 'Rujukan aktif untuk respons admin unit RS.',
      queueReferral: true,
      referralTarget: 'RSUD Kabupaten Subang - IGD',
      referralDetail: 'Mohon respons dari admin unit RS via frontend API client.',
      referralStatus: 'PENDING_CONFIRMATION',
    });

    const rsAdminClient = createApiClient(`http://127.0.0.1:${server.address().port}`, {
      credentials: {
        username: 'admin-rs',
        password: 'FixtureRsAdmin123!',
      },
      persistSession: false,
    });

    await rsAdminClient.login();
    const rsAdminDashboard = await rsAdminClient.fetchDashboard();
    const rsAdminReferralLog = rsAdminDashboard.syncLogs.find((entry) => entry.type === 'REFERRAL' && entry.to === 'RSUD Kabupaten Subang - IGD');

    expect(rsAdminReferralLog).toBeTruthy();

    const updatedLog = await rsAdminClient.updateSyncLogStatus(rsAdminReferralLog.id, {
      status: 'COMPLETED',
      statusNote: 'Admin unit RS sudah menerima pasien dan proses rujukan selesai.',
    });

    expect(updatedLog.status).toBe('COMPLETED');
    expect(updatedLog.detail).toContain('Admin unit RS sudah menerima pasien');
  });
});