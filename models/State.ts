import { z } from 'zod';

export const StateSchema = z.object({
  _id: z.string().optional(),
  state_code: z.string(),
  state_name: z.string(),
  created_at: z.date().optional(),
  updated_at: z.date().optional(),
});

export type State = z.infer<typeof StateSchema>;
