import { z } from 'zod';

export const loginSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    username: z.string().min(1, 'Username wajib diisi'),
    password: z.string().min(1, 'Password wajib diisi'),
  }),
});

export const refreshSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token wajib diisi'),
  }),
});

export const logoutSchema = refreshSchema;

export const changePasswordSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    currentPassword: z.string().min(1, 'Password saat ini wajib diisi'),
    newPassword: z.string().min(8, 'Password baru minimal 8 karakter'),
  }),
});

export const updateOwnProfileSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    displayName: z.string().min(1, 'Nama tampilan wajib diisi').optional(),
    profileSettings: z.object({
      roleLabel: z.string().min(1).optional(),
      unitName: z.string().min(1).optional(),
      extension: z.string().min(1).optional(),
      defaultFollowUpFacility: z.string().min(1).optional(),
      autoPrintSummary: z.boolean().optional(),
      notifyPuskesmas: z.boolean().optional(),
    }).optional(),
  }),
});