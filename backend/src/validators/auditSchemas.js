import { z } from 'zod';

const auditDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD');

export const getAuditLogsSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(50),
    search: z.string().trim().max(100).optional(),
    status: z.enum(['SUCCESS', 'FAILED']).optional(),
    actionPrefix: z.string().trim().max(30).regex(/^[a-z]+(?:_[a-z]+)*(?:\.\*)?$/i, 'Filter aksi tidak valid').optional(),
    dateFrom: auditDateSchema.optional(),
    dateTo: auditDateSchema.optional(),
  }).refine((query) => {
    if (!query.dateFrom || !query.dateTo) {
      return true;
    }

    return query.dateFrom <= query.dateTo;
  }, {
    message: 'dateFrom tidak boleh melebihi dateTo',
    path: ['dateFrom'],
  }).default({}),
  body: z.object({}).default({}),
});