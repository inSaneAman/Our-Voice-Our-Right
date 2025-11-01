import { z } from 'zod';

export const MetricMetricsSchema = z.object({
  households_demanded: z.number().optional(),
  households_provided: z.number().optional(),
  persondays_generated: z.number().optional(),
  avg_days_employment: z.number().optional(),
  total_expenditure: z.number().optional(),
  wage_expenditure: z.number().optional(),
});

export const SourceMetaSchema = z.object({
  dataset_id: z.string(),
  fetched_at: z.date(),
  etag: z.string().optional(),
  last_modified: z.string().optional(),
});

export const MgnregaMetricSchema = z.object({
  _id: z.string().optional(),
  state_code: z.string(),
  district_code: z.string(),
  district_name: z.string(),
  year: z.number().int().positive(),
  month: z.number().int().min(1).max(12),
  metrics: MetricMetricsSchema,
  source_meta: SourceMetaSchema,
  created_at: z.date().optional(),
  updated_at: z.date().optional(),
});

export type MgnregaMetric = z.infer<typeof MgnregaMetricSchema>;
export type MetricMetrics = z.infer<typeof MetricMetricsSchema>;
export type SourceMeta = z.infer<typeof SourceMetaSchema>;

// For trends/queries
export interface MetricTrend {
  year: number;
  month: number;
  value: number;
  metric_type: keyof MetricMetrics;
}
