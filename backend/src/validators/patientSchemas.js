import { z } from 'zod';
import { DEFAULT_MEDICATION_ROUTE, MEDICATION_ROUTE_OPTIONS } from '../constants/medicationRoutes.js';

const medicationSchema = z.object({
  name: z.string().min(1, 'Nama obat wajib diisi'),
  dose: z.string().min(1, 'Dosis obat wajib diisi'),
  freq: z.string().min(1, 'Frekuensi obat wajib diisi'),
  time: z.string().min(1, 'Waktu obat wajib diisi'),
  duration: z.string().min(1, 'Durasi obat wajib diisi'),
  route: z.enum(MEDICATION_ROUTE_OPTIONS).optional().default(DEFAULT_MEDICATION_ROUTE),
});

const vitalHistorySchema = z.object({
  date: z.string().min(1, 'Tanggal riwayat vital wajib diisi'),
  sys: z.coerce.number(),
  dia: z.coerce.number(),
  gds: z.coerce.number(),
  gdp: z.coerce.number().optional(),
  hba1c: z.union([z.coerce.number(), z.string().length(0), z.null()]).optional(),
  cholesterol: z.coerce.number().optional(),
  sourceUnit: z.string().max(120).optional(),
});

const laceComponentsSchema = z.object({
  los: z.coerce.number().int().min(0).max(6),
  acuteAdmission: z.coerce.number().int().min(0).max(3),
  comorbidity: z.coerce.number().int().min(0).max(6),
  emergencyVisits: z.coerce.number().int().min(0).max(4),
  total: z.coerce.number().int().min(0).max(19),
}).optional();

export const dischargeSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    nik: z.string().min(1, 'NIK wajib diisi'),
    name: z.string().min(1, 'Nama pasien wajib diisi'),
    gender: z.string().optional().default(''),
    age: z.coerce.number().int().positive('Umur harus lebih dari 0'),
    phone: z.string().min(1, 'Nomor telepon wajib diisi'),
    addressLine: z.string().min(1, 'Alamat pasien wajib diisi'),
    addressVillage: z.string().optional().default(''),
    addressDistrict: z.string().min(1, 'Kecamatan pasien wajib diisi'),
    addressCity: z.string().optional().default('Subang'),
    addressPostalCode: z.string().optional().default(''),
    diagnosis: z.string().min(1, 'Diagnosis wajib diisi'),
    diagnosisDetail: z.string().optional().default(''),
    secondaryDiagnosis: z.string().optional().default(''),
    laceScore: z.coerce.number().int().min(0).max(19),
    laceComponents: laceComponentsSchema,
    mrsDate: z.string().min(1, 'Tanggal MRS wajib diisi'),
    krsDate: z.string().min(1, 'Tanggal KRS wajib diisi'),
    los: z.coerce.number().int().nonnegative(),
    roomUnit: z.string().optional().default(''),
    doctorName: z.string().optional().default(''),
    weight: z.coerce.number().positive(),
    height: z.coerce.number().positive(),
    bmi: z.union([z.coerce.number().positive(), z.string().length(0)]).optional(),
    sys: z.coerce.number(),
    dia: z.coerce.number(),
    gds: z.coerce.number(),
    gdp: z.coerce.number().optional(),
    hba1c: z.union([z.coerce.number(), z.string().length(0), z.null()]).optional(),
    cholesterol: z.coerce.number().optional(),
    allergies: z.string().optional().default(''),
    functionalStatus: z.string().optional().default(''),
    dischargeCondition: z.string().optional().default(''),
    caregiverName: z.string().optional().default(''),
    caregiverPhone: z.string().optional().default(''),
    accessAccountMode: z.enum(['none', 'pasien', 'keluarga']).optional().default('keluarga'),
    appointmentDate: z.string().min(1, 'Tanggal kontrol wajib diisi'),
    appointmentTime: z.string().min(1, 'Waktu kontrol wajib diisi'),
    followUpFacility: z.string().min(1, 'Fasilitas kontrol lanjutan wajib diisi'),
    followUpOverrideReason: z.string().max(240).optional().default(''),
    transportPlan: z.string().optional().default(''),
    diet: z.string().min(1, 'Diet wajib diisi'),
    activityLimit: z.string().min(1, 'Batasan aktivitas wajib diisi'),
    carePlan: z.string().optional().default(''),
    followUpNotes: z.string().optional().default(''),
    comorbidities: z.array(z.string()).default([]),
    procedures: z.array(z.string()).default([]),
    dischargeChecklist: z.array(z.string()).default([]),
    educationChecklist: z.array(z.string()).default([]),
    medications: z.array(medicationSchema).min(1, 'Minimal satu obat wajib diisi'),
    warningSigns: z.array(z.string()).default([]),
    vitalHistory: z.array(vitalHistorySchema).default([]),
  }),
});

export const backfillLegacyPatientAccessScopeSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    patientIds: z.array(z.coerce.number().int().positive()).max(200).optional().default([]),
    followUpFacility: z.string().max(120).optional().default(''),
    assignedKaderUserId: z.coerce.number().int().positive().optional(),
  }).refine(
    (body) => String(body.followUpFacility || '').trim().length > 0 || Number.isInteger(body.assignedKaderUserId),
    {
      message: 'Isi follow-up facility atau pilih kader backfill',
      path: ['followUpFacility'],
    },
  ),
});

// Batas nilai wajar untuk menangkap salah ketik, bukan ambang klinis. Rentangnya sengaja lebar
// agar tidak pernah menolak hasil ukur yang mungkin. Padanannya ada di
// Frontend/src/app/clinicalRanges.js.
export const BATAS_WAJAR = {
  sys: [40, 300],
  dia: [20, 200],
  gds: [10, 1500],
  gdp: [10, 1500],
  cholesterol: [50, 1000],
  pulse: [20, 250],
  weight: [2, 400],
};

function pesanRentang(label, [min, max]) {
  return `${label} di luar batas wajar (${min}–${max}). Periksa kembali hasil pengukuran.`;
}

function nilaiWajib(label, rentang) {
  return z.coerce
    .number({ invalid_type_error: `${label} harus berupa angka` })
    .min(rentang[0], pesanRentang(label, rentang))
    .max(rentang[1], pesanRentang(label, rentang));
}

// Kosong, null, atau 0 berarti tidak diukur pada saat itu.
function nilaiOpsional(label, rentang) {
  return z.preprocess(
    (v) => (v === undefined || v === null || String(v).trim() === '' || Number(v) === 0 ? undefined : v),
    z.coerce
      .number({ invalid_type_error: `${label} harus berupa angka` })
      .min(rentang[0], pesanRentang(label, rentang))
      .max(rentang[1], pesanRentang(label, rentang))
      .optional(),
  );
}

export const evaluateSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    sys: nilaiWajib('Sistolik', BATAS_WAJAR.sys),
    dia: nilaiWajib('Diastolik', BATAS_WAJAR.dia),
    gds: nilaiOpsional('GDS', BATAS_WAJAR.gds),
    gdp: nilaiOpsional('GDP', BATAS_WAJAR.gdp),
    hba1c: z.union([z.coerce.number(), z.string().length(0), z.null()]).optional(),
    cholesterol: nilaiOpsional('Kolesterol', BATAS_WAJAR.cholesterol),
    pulse: nilaiOpsional('Nadi', BATAS_WAJAR.pulse),
    weight: nilaiOpsional('Berat badan', BATAS_WAJAR.weight),
    adherence: z.enum(['Ya', 'Tidak']).optional(),
    nonAdherenceReason: z.string().nullable().optional(),
    symptoms: z.array(z.string()).default([]),
    notes: z.string().optional(),
    educationNotes: z.string().max(1000).optional().default(''),
    source: z.string().optional(),
  }).refine((body) => body.sys > body.dia, {
    message: 'Sistolik harus lebih besar dari diastolik. Periksa apakah angka atas dan bawah tertukar.',
    path: ['sys'],
  }),
});

export const addPatientTherapyChangeSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    medications: z.array(medicationSchema).min(1, 'Minimal satu obat tambahan wajib diisi').max(10),
    educationNotes: z.string().max(1000).optional().default(''),
    clinicalNotes: z.string().max(500).optional().default(''),
    sourceUnit: z.string().max(120).optional().default('Puskesmas'),
  }),
});

export const updatePatientMedicationCatalogSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
    medicationId: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: medicationSchema.extend({
    educationNotes: z.string().max(1000).optional().default(''),
    clinicalNotes: z.string().max(500).optional().default(''),
  }),
});

export const stopPatientMedicationCatalogSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
    medicationId: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    stopReason: z.string().max(500).optional().default(''),
  }),
});

export const reactivatePatientMedicationCatalogSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
    medicationId: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({}),
});

export const requestExpeditedControlSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    reason: z.string().min(1, 'Alasan percepatan kontrol wajib diisi').max(500),
    preferredDate: z.string().max(32).optional().default(''),
    slaHours: z.coerce.number().int().min(1).max(168).optional().default(24),
  }),
});

export const respondExpeditedControlSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    action: z.enum(['ACCEPT', 'RESCHEDULE', 'REFER']),
    responseNote: z.string().max(500).optional().default(''),
    appointmentDate: z.string().max(32).optional().default(''),
    appointmentTime: z.string().max(32).optional().default(''),
    referralTarget: z.string().max(120).optional().default('IGD/RS'),
    referralStatus: z.enum(['PENDING_CONFIRMATION', 'SENT', 'ACCEPTED_BY_HOSPITAL', 'REJECTED', 'COMPLETED', 'FAILED']).optional().default('PENDING_CONFIRMATION'),
  }).superRefine((body, ctx) => {
    if (body.action === 'RESCHEDULE' && !String(body.appointmentDate || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['appointmentDate'],
        message: 'Tanggal kontrol baru wajib diisi saat menjadwalkan ulang',
      });
    }

    if (body.action === 'RESCHEDULE' && !String(body.appointmentTime || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['appointmentTime'],
        message: 'Jam kontrol baru wajib diisi saat menjadwalkan ulang',
      });
    }
  }),
});

export const updateWorkflowStatusSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    workflowStatus: z.enum(['draft_handoff', 'resume_completed', 'sync_pending', 'awaiting_puskesmas', 'followup_active', 'closed']),
    workflowNote: z.string().max(240).optional().default(''),
    queueReferral: z.boolean().optional().default(false),
    referralTarget: z.string().max(120).optional(),
    referralDetail: z.string().max(240).optional(),
    referralStatus: z.enum(['PENDING_CONFIRMATION', 'SENT', 'ACCEPTED_BY_HOSPITAL', 'REJECTED', 'COMPLETED', 'FAILED']).optional().default('PENDING_CONFIRMATION'),
  }),
});

export const updateKaderVisitStatusSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    kaderVisitStatus: z.enum(['BELUM_DIKUNJUNGI', 'SUDAH_DIKUNJUNGI', 'PERLU_ESKALASI']),
  }),
});

export const updateKaderAssignmentSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    assignedKaderUserId: z.union([z.coerce.number().int().positive(), z.null()]).optional().default(null),
  }),
});

export const updateMedicationTrackerSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    medicationKey: z.string().min(1).max(160),
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    taken: z.boolean(),
    medicationLabel: z.string().max(160).optional().default(''),
    medicationRoute: z.enum(MEDICATION_ROUTE_OPTIONS).optional().default(DEFAULT_MEDICATION_ROUTE),
  }),
});

export const updateSelfCheckDraftSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    selfCheckDraft: z.object({
      sys: z.string().max(20).optional().default(''),
      dia: z.string().max(20).optional().default(''),
      gds: z.string().max(20).optional().default(''),
      adherence: z.enum(['Ya', 'Tidak']).optional().default('Ya'),
      notes: z.string().max(500).optional().default(''),
      symptoms: z.array(z.string()).max(20).optional().default([]),
    }),
  }),
});

export const updatePatientBackendAlertsReadSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    lastReadBackendAlertId: z.coerce.number().int().min(0),
  }),
});