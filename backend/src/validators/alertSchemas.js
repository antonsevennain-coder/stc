import { z } from 'zod';

export const alertQuerySchema = z.object({
  params: z.object({}).default({}),
  query: z.object({
    status: z.string().optional(),
  }),
  body: z.object({}).default({}),
});

export const alertParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).default({}),
  body: z.object({}).default({}),
});