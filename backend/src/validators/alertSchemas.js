import { z } from 'zod';

export const alertQuerySchema = z.object({
  params: z.object({}).default({}),
  query: z.object({
    status: z.string().optional(),
  }),
  body: z.object({}).default({}),
});

export const RESOLUTION_NOTE_MIN_LENGTH = 10;

// Alert hanya boleh ditutup bila tindak lanjutnya terdokumentasi (kesepakatan workshop Pekan 5).
export const resolveAlertSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    resolutionNote: z
      .string({ required_error: 'Catatan tindakan wajib diisi sebelum alert ditutup' })
      .trim()
      .min(RESOLUTION_NOTE_MIN_LENGTH, `Catatan tindakan minimal ${RESOLUTION_NOTE_MIN_LENGTH} karakter: tuliskan tindakan yang sudah dilakukan`)
      .max(1000, 'Catatan tindakan maksimal 1000 karakter'),
  }),
});