import { z } from 'zod';

export const DistrictSchema = z.object({
  _id: z.string().optional(),
  state_code: z.string(),
  district_code: z.string(),
  district_name: z.string(),
  created_at: z.date().optional(),
  updated_at: z.date().optional(),
});

export type District = z.infer<typeof DistrictSchema>;
