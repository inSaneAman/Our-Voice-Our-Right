import { z } from 'zod';

export const ETLRunSchema = z.object({
  _id: z.string().optional(),
  started_at: z.date(),
  finished_at: z.date().optional(),
  status: z.enum(['success', 'partial', 'failed']),
  notes: z.string().optional(),
  counts: z.object({
    inserted: z.number(),
    updated: z.number(),
  }),
  state_code: z.string().optional(),
});

export type ETLRun = z.infer<typeof ETLRunSchema>;
