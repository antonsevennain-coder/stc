import { z } from 'zod';

export const updateSyncLogStatusSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({
    status: z.enum(['SENT', 'PENDING_CONFIRMATION', 'ACCEPTED_BY_HOSPITAL', 'REJECTED', 'COMPLETED', 'FAILED']),
    statusNote: z.string().max(240).optional().default(''),
  }),
});

export const markWorkflowNotificationsReadSchema = z.object({
  params: z.object({}).default({}),
  query: z.object({}).default({}),
  body: z.object({
    readSignatures: z.array(z.string().min(1).max(160)).max(100).default([]),
  }),
});