import { z } from 'zod';

const roleSchema = z.enum(['superadmin', 'admin', 'rs', 'puskesmas', 'kader', 'pasien']);
const profileSettingsSchema = z.object({
  roleLabel: z.string().min(1, 'Jabatan wajib diisi').optional(),
  unitName: z.string().min(1, 'Nama institusi wajib diisi').optional(),
  isUnitAdmin: z.boolean().optional(),
  extension: z.string().min(1).optional(),
  defaultFollowUpFacility: z.string().min(1).optional(),
  autoPrintSummary: z.boolean().optional(),
  notifyPuskesmas: z.boolean().optional(),
  defaultOutreachType: z.string().min(1).optional(),
  autoPrintReport: z.boolean().optional(),
  prioritizeUrgentQueue: z.boolean().optional(),
});

const importUserRowSchema = z.object({
  username: z.string().min(3, 'Username minimal 3 karakter'),
  displayName: z.string().min(3, 'Nama tampil minimal 3 karakter'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  role: roleSchema,
  patientId: z.coerce.number().int().positive().nullable().optional(),
  patientNik: z.string().min(8, 'NIK pasien minimal 8 karakter').optional(),
  profileSettings: profileSettingsSchema.optional(),
  mustChangePassword: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export const createUserSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    username: z.string().min(3, 'Username minimal 3 karakter'),
    displayName: z.string().min(3, 'Nama tampil minimal 3 karakter'),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    role: roleSchema,
    patientId: z.coerce.number().int().positive().nullable().optional(),
    patientNik: z.string().min(8, 'NIK pasien minimal 8 karakter').optional(),
    profileSettings: profileSettingsSchema.optional(),
    mustChangePassword: z.boolean().default(true),
    isActive: z.boolean().default(true),
  }),
});

export const getUsersSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({
    search: z.string().trim().max(100).optional(),
    role: roleSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
  }).default({}),
  body: z.object({}).default({}),
});

export const importUsersSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    rows: z.array(importUserRowSchema).min(1, 'Minimal satu baris CSV wajib diunggah').max(500, 'Maksimal 500 akun per impor'),
  }),
});

export const normalizeLegacyUserUnitNamesSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    userIds: z.array(z.coerce.number().int().positive()).max(500).optional().default([]),
    roles: z.array(roleSchema).max(6).optional().default(['rs', 'puskesmas', 'kader']),
    mappings: z.array(z.object({
      userId: z.coerce.number().int().positive().optional(),
      username: z.string().min(3).optional(),
      unitName: z.string().min(1, 'Nama unit wajib diisi'),
    }).refine((item) => Number.isInteger(item.userId) || String(item.username || '').trim().length > 0, {
      message: 'Isi userId atau username pada mapping',
      path: ['userId'],
    })).max(500).optional().default([]),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    username: z.string().min(3).optional(),
    displayName: z.string().min(3).optional(),
    password: z.string().min(8).optional(),
    role: roleSchema.optional(),
    patientId: z.coerce.number().int().positive().nullable().optional(),
    patientNik: z.string().min(8, 'NIK pasien minimal 8 karakter').optional(),
    profileSettings: profileSettingsSchema.optional(),
    mustChangePassword: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }).refine((body) => Object.keys(body).length > 0, 'Minimal satu field harus diubah'),
});

export const userIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({}).default({}),
});