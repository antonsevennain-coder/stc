import request from 'supertest';

const fixtureUsers = {
  rsDoctor: {
    username: 'dokter-rs',
    password: 'FixtureRsDoctor123!',
    payload: {
      displayName: 'Dokter RS Fixture',
      role: 'rs',
      profileSettings: {
        roleLabel: 'Dokter RS',
        unitName: 'RSUD Kabupaten Subang',
        isUnitAdmin: false,
        extension: '4310',
        defaultFollowUpFacility: 'Puskesmas Subang Kota',
        autoPrintSummary: true,
        notifyPuskesmas: true,
      },
      mustChangePassword: false,
      isActive: true,
    },
  },
  rsAdmin: {
    username: 'admin-rs',
    password: 'FixtureRsAdmin123!',
    payload: {
      displayName: 'Admin RS Fixture',
      role: 'rs',
      profileSettings: {
        roleLabel: 'Admin RS',
        unitName: 'RSUD Kabupaten Subang',
        isUnitAdmin: true,
        extension: '4312',
        defaultFollowUpFacility: 'Puskesmas Subang Kota',
        autoPrintSummary: true,
        notifyPuskesmas: true,
      },
      mustChangePassword: false,
      isActive: true,
    },
  },
  puskesmasDoctor: {
    username: 'dokter-puskesmas',
    password: 'FixturePkmDoctor123!',
    payload: {
      displayName: 'Dokter Puskesmas Fixture',
      role: 'puskesmas',
      profileSettings: {
        roleLabel: 'Dokter Puskesmas',
        unitName: 'Puskesmas Subang Kota',
        isUnitAdmin: false,
        extension: '5201',
        defaultOutreachType: 'Telemonitoring',
        autoPrintReport: false,
        prioritizeUrgentQueue: true,
      },
      mustChangePassword: false,
      isActive: true,
    },
  },
  puskesmasAdmin: {
    username: 'admin-puskesmas',
    password: 'FixturePkmAdmin123!',
    payload: {
      displayName: 'Admin Puskesmas Fixture',
      role: 'puskesmas',
      profileSettings: {
        roleLabel: 'Admin Puskesmas',
        unitName: 'Puskesmas Subang Kota',
        isUnitAdmin: true,
        extension: '5200',
        defaultOutreachType: 'Telemonitoring',
        autoPrintReport: false,
        prioritizeUrgentQueue: true,
      },
      mustChangePassword: false,
      isActive: true,
    },
  },
  kader: {
    username: 'kader-stc',
    password: 'FixtureKader123!',
    payload: {
      displayName: 'Kader STC Fixture',
      role: 'kader',
      profileSettings: {
        roleLabel: 'Kader STC',
        unitName: 'Puskesmas Subang Kota',
        extension: '6201',
      },
      mustChangePassword: false,
      isActive: true,
    },
  },
};

function buildDischargePayload(overrides = {}) {
  return {
    nik: '3213012345670001',
    name: 'Bpk. Ahmad',
    age: 58,
    phone: '08123456789',
    addressLine: 'Jl. Raya Cinangsi No. 11',
    addressVillage: 'Cinangsi',
    addressDistrict: 'Cibogo',
    addressCity: 'Subang',
    addressPostalCode: '41285',
    diagnosis: 'Hipertensi',
    diagnosisDetail: 'Kontrol tekanan darah pasca pulang',
    secondaryDiagnosis: '',
    laceScore: 6,
    laceComponents: { los: 4, acuteAdmission: 0, comorbidity: 1, emergencyVisits: 1, total: 6 },
    mrsDate: '2026-04-01',
    krsDate: '2026-04-05',
    los: 4,
    roomUnit: 'Interna',
    doctorName: 'dr. Fixture',
    weight: 68,
    height: 165,
    bmi: 25,
    sys: 150,
    dia: 95,
    gds: 110,
    hba1c: '',
    allergies: '',
    functionalStatus: 'Mandiri',
    dischargeCondition: 'Stabil',
    caregiverName: 'Ny. Fixture',
    caregiverPhone: '081200000001',
    accessAccountMode: 'pasien',
    appointmentDate: '2026-04-10',
    appointmentTime: '09:00',
    followUpFacility: 'Puskesmas Subang Kota',
    transportPlan: 'Keluarga',
    diet: 'Diet Rendah Garam',
    activityLimit: 'Olahraga ringan 30 menit/hari',
    carePlan: 'Pantau tekanan darah harian',
    followUpNotes: 'Kontrol rutin di puskesmas',
    comorbidities: [],
    procedures: [],
    dischargeChecklist: ['resume_medis'],
    educationChecklist: ['paham_obat'],
    medications: [{ name: 'Amlodipine', dose: '5mg', freq: '1x1', time: 'Pagi', duration: '30 Hari' }],
    warningSigns: ['Nyeri dada kronis'],
    vitalHistory: [{ date: '2026-04-05', sys: 150, dia: 95, gds: 110 }],
    ...overrides,
  };
}

async function loginAs(app, username, password) {
  const response = await request(app)
    .post('/auth/login')
    .send({ username, password });

  if (response.status !== 200) {
    throw new Error(`Gagal login fixture untuk ${username}: ${response.status} ${response.body?.message || ''}`.trim());
  }

  return response.body;
}

async function createUser(app, accessToken, { username, password, payload }) {
  const response = await request(app)
    .post('/api/users')
    .set('Authorization', `Bearer ${accessToken}`)
    .send({
      username,
      password,
      ...payload,
    });

  if (response.status !== 201) {
    throw new Error(`Gagal membuat fixture user ${username}: ${response.status} ${response.body?.message || ''}`.trim());
  }

  return response.body;
}

async function createDischarge(app, accessToken, payload) {
  const response = await request(app)
    .post('/api/patients/discharge')
    .set('Authorization', `Bearer ${accessToken}`)
    .send(payload);

  if (response.status !== 201) {
    throw new Error(`Gagal membuat fixture discharge ${payload.name}: ${response.status} ${response.body?.message || ''}`.trim());
  }

  return response.body;
}

export async function setupStandardTestFixtures(app, { bootstrapUsername, bootstrapPassword }) {
  const bootstrapSession = await loginAs(app, bootstrapUsername, bootstrapPassword);

  for (const fixture of Object.values(fixtureUsers)) {
    await createUser(app, bootstrapSession.accessToken, fixture);
  }

  const rsAdminSession = await loginAs(app, fixtureUsers.rsAdmin.username, fixtureUsers.rsAdmin.password);
  const puskesmasDoctorSession = await loginAs(app, fixtureUsers.puskesmasDoctor.username, fixtureUsers.puskesmasDoctor.password);

  const directPatient = await createDischarge(app, rsAdminSession.accessToken, buildDischargePayload({
    accessAccountMode: 'pasien',
    caregiverName: 'Ny. Ahmad',
    caregiverPhone: '081200000010',
  }));

  const familyPatient = await createDischarge(app, rsAdminSession.accessToken, buildDischargePayload({
    nik: '3213012345670002',
    name: 'Ibu Siti',
    age: 62,
    phone: '08198765432',
    addressLine: 'Jl. Tarum Timur No. 18',
    addressVillage: 'Tanjungsari Barat',
    addressDistrict: 'Cikaum',
    addressPostalCode: '41256',
    diagnosis: 'Diabetes & Hipertensi',
    diagnosisDetail: 'Perlu pemantauan gula darah ketat',
    laceScore: 11,
    laceComponents: { los: 5, acuteAdmission: 3, comorbidity: 2, emergencyVisits: 1, total: 11 },
    weight: 75,
    height: 155,
    bmi: 31.2,
    sys: 140,
    dia: 85,
    gds: 260,
    hba1c: 8.5,
    appointmentDate: '2026-04-08',
    appointmentTime: '10:30',
    diet: 'Diet DM 1500 Kalori',
    activityLimit: 'Hindari angkat beban berat',
    caregiverName: 'Ny. Rina',
    caregiverPhone: '081200000020',
    accessAccountMode: 'keluarga',
    medications: [
      { name: 'Metformin', dose: '500mg', freq: '2x1', time: 'Pagi & Malam', duration: '30 Hari' },
      { name: 'Captopril', dose: '12.5mg', freq: '1x1', time: 'Malam', duration: '30 Hari' },
    ],
    warningSigns: ['Gula darah drop (<70)', 'Luka memburuk'],
    vitalHistory: [{ date: '2026-04-04', sys: 140, dia: 85, gds: 260 }],
  }));

  const dashboardResponse = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${puskesmasDoctorSession.accessToken}`);

  if (dashboardResponse.status !== 200) {
    throw new Error(`Gagal memuat dashboard fixture Puskesmas: ${dashboardResponse.status}`);
  }

  const assignableKader = dashboardResponse.body.assignableKaders.find((user) => user.username === fixtureUsers.kader.username);

  if (!assignableKader) {
    throw new Error('Fixture kader-stc tidak muncul di daftar assignableKaders');
  }

  const assignResponse = await request(app)
    .patch(`/api/patients/${directPatient.id}/kader-assignment`)
    .set('Authorization', `Bearer ${puskesmasDoctorSession.accessToken}`)
    .send({ assignedKaderUserId: assignableKader.id });

  if (assignResponse.status !== 200) {
    throw new Error(`Gagal assign kader fixture: ${assignResponse.status} ${assignResponse.body?.message || ''}`.trim());
  }

  const evaluateResponse = await request(app)
    .post(`/api/patients/${familyPatient.id}/evaluate`)
    .set('Authorization', `Bearer ${puskesmasDoctorSession.accessToken}`)
    .send({
      sys: 166,
      dia: 102,
      gds: 260,
      adherence: 'Ya',
      notes: 'Alert fixture awal untuk dashboard dan notifikasi pasien.',
      symptoms: [],
      source: 'Puskesmas - Fixture Setup',
    });

  if (evaluateResponse.status !== 200) {
    throw new Error(`Gagal membuat alert fixture pasien: ${evaluateResponse.status} ${evaluateResponse.body?.message || ''}`.trim());
  }

  return {
    accounts: {
      superadmin: { username: bootstrapUsername, password: bootstrapPassword },
      adminStc: { username: 'admin-stc', password: process.env.BOOTSTRAP_STC_ADMIN_PASSWORD },
      rsDoctor: { username: fixtureUsers.rsDoctor.username, password: fixtureUsers.rsDoctor.password },
      rsAdmin: { username: fixtureUsers.rsAdmin.username, password: fixtureUsers.rsAdmin.password },
      puskesmasDoctor: { username: fixtureUsers.puskesmasDoctor.username, password: fixtureUsers.puskesmasDoctor.password },
      puskesmasAdmin: { username: fixtureUsers.puskesmasAdmin.username, password: fixtureUsers.puskesmasAdmin.password },
      kader: { username: fixtureUsers.kader.username, password: fixtureUsers.kader.password },
      patient: {
        username: directPatient.accessAccount?.username,
        password: directPatient.accessAccount?.temporaryPassword,
      },
      family: {
        username: familyPatient.accessAccount?.username,
        password: familyPatient.accessAccount?.temporaryPassword,
      },
    },
    patients: {
      direct: { id: directPatient.id, name: directPatient.name },
      family: { id: familyPatient.id, name: familyPatient.name },
    },
  };
}