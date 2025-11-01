import { z } from 'zod';

// Schema for raw API response (before transformation)
const RawApiMetricSchema = z.object({
  state_code: z.string(),
  state_name: z.string(),
  district_code: z.string(),
  district_name: z.string(),
  year: z.number().or(z.string().transform(Number)),
  month: z.number().or(z.string().transform(Number)),
  persons_worked: z.number().or(z.string().transform(Number)).optional(),
  households_worked: z.number().or(z.string().transform(Number)).optional(),
  person_days: z.number().or(z.string().transform(Number)).optional(),
  // Additional fields that might come from API
  households_demanded: z.number().or(z.string().transform(Number)).optional(),
  households_provided: z.number().or(z.string().transform(Number)).optional(),
  persondays_generated: z.number().or(z.string().transform(Number)).optional(),
  avg_days_employment: z.number().or(z.string().transform(Number)).optional(),
  total_expenditure: z.number().or(z.string().transform(Number)).optional(),
  wage_expenditure: z.number().or(z.string().transform(Number)).optional(),
});

export type RawApiMetric = z.infer<typeof RawApiMetricSchema>;

export interface DataGovResponse {
  records: any[];
  total: number;
  offset: number;
  limit: number;
  links?: {
    next?: string;
  };
}

export interface FetchResult {
  data: DataGovResponse;
  etag?: string;
  lastModified?: string;
}

export class DataGovClient {
  private apiKey: string;
  private datasetId: string;
  private baseUrl = 'https://api.data.gov.in';
  private rateLimitDelay: number; // 333ms = 3 req/sec
  private lastRequestTime = 0;

  constructor() {
    this.apiKey = process.env.DATA_GOV_API_KEY || '';
    // Default to the official MGNREGA resource ID if not specified
    // Resource ID: ee03643a-ee4c-48c2-ac30-9f2ff26ab722
    // From: https://data.gov.in/resource/district-wise-mgnrega-data-glance
    this.datasetId = process.env.DATA_GOV_DATASET_ID_MGNREGA_MONTHLY || 'ee03643a-ee4c-48c2-ac30-9f2ff26ab722';
    // Clamp QPS to 3 req/sec (333ms delay)
    this.rateLimitDelay = 333;
    
    if (!this.apiKey) {
      console.warn('DATA_GOV_API_KEY not set - using default test key from API docs');
      // Default test API key from data.gov.in API docs
      // Note: Test key may have rate limits
      this.apiKey = '579b464db66ec23bdd000001fd61dbdb5c0546544f3c5ba9bf1d71ba';
    }
  }

  private async rateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.rateLimitDelay) {
      await new Promise(resolve => setTimeout(resolve, this.rateLimitDelay - timeSinceLastRequest));
    }
    this.lastRequestTime = Date.now();
  }

  async fetchRecords(
    offset: number = 0,
    limit: number = 100,
    filters?: Record<string, string>,
    etag?: string,
    lastModified?: string
  ): Promise<FetchResult> {
    await this.rateLimit();

    // Resource ID goes in URL path, not query params
    // API format: /resource/{resource_id}?api-key=...&format=json&limit=...&offset=...
    const params = new URLSearchParams({
      'api-key': this.apiKey,
      format: 'json',
      limit: limit.toString(),
      offset: offset.toString(),
    });

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        params.append(`filters[${key}]`, value);
      });
    }

    const headers: HeadersInit = {};
    if (etag) {
      headers['If-None-Match'] = etag;
    }
    if (lastModified) {
      headers['If-Modified-Since'] = lastModified;
    }

    try {
      // API endpoint format: /resource/{resource_id}?api-key=...&format=json&...
      // Resource ID: ee03643a-ee4c-48c2-ac30-9f2ff26ab722
      const url = `${this.baseUrl}/resource/${this.datasetId}?${params.toString()}`;
      console.log(`[DataGovClient] Fetching: ${url.replace(this.apiKey, '***')}`);
      
      const response = await fetch(url, {
        headers,
      });

      if (response.status === 304) {
        return { data: { records: [], total: 0, offset, limit }, etag, lastModified };
      }

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        const errorMsg = `Data.gov.in API error: ${response.status} ${response.statusText}. Response: ${errorText}`;
        console.error(`[DataGovClient] API Error: ${errorMsg}`);
        throw new Error(errorMsg);
      }

      const rawData = await response.json();
      
      // Handle API error responses
      if ((rawData as any).status === 'error') {
        const errorMsg = (rawData as any).message || 'Unknown API error';
        console.error(`[DataGovClient] API returned error: ${errorMsg}`);
        // Return empty response instead of throwing - allows ETL to continue gracefully
        return {
          data: { records: [], total: 0, offset, limit },
          etag,
          lastModified,
        };
      }
      
      // API response includes both metadata (field) and actual records
      // Only skip if there are NO records and status is not 'ok'
      if ((rawData as any).status !== 'ok' || !(rawData as any).records || (rawData as any).records.length === 0) {
        return {
          data: { records: [], total: (rawData as any).total || 0, offset, limit },
          etag,
          lastModified,
        };
      }
      
      const data: DataGovResponse = rawData;
      const responseEtag = response.headers.get('ETag') || undefined;
      const responseLastModified = response.headers.get('Last-Modified') || undefined;

      return { 
        data, 
        etag: responseEtag || etag, 
        lastModified: responseLastModified || lastModified 
      };
    } catch (error) {
      console.error('Error fetching from data.gov.in:', error);
      throw error;
    }
  }

  parseRecords(records: any[]): RawApiMetric[] {
    return records
      .map(record => {
        try {
          // Parse financial year (format: "2023-24") to get the starting year
          const finYear = record.fin_year || '';
          let year = 0;
          if (finYear) {
            // Extract first 4 digits as year (e.g., "2023-24" -> 2023)
            const yearMatch = finYear.match(/^(\d{4})/);
            if (yearMatch) {
              year = parseInt(yearMatch[1], 10);
            }
          }
          
          // Parse month - API uses abbreviated names like "Jan", "Feb", etc.
          let month = 0;
          const monthValue = (record.month || '').toString().trim();
          if (monthValue) {
            // Try number first
            const monthNum = parseInt(monthValue, 10);
            if (!isNaN(monthNum) && monthNum >= 1 && monthNum <= 12) {
              month = monthNum;
            } else {
              // Parse month abbreviations/names
              const monthMap: Record<string, number> = {
                'jan': 1, 'january': 1,
                'feb': 2, 'february': 2,
                'mar': 3, 'march': 3,
                'apr': 4, 'april': 4,
                'may': 5,
                'jun': 6, 'june': 6,
                'jul': 7, 'july': 7,
                'aug': 8, 'august': 8,
                'sep': 9, 'september': 9,
                'oct': 10, 'october': 10,
                'nov': 11, 'november': 11,
                'dec': 12, 'december': 12,
              };
              const monthLower = monthValue.toLowerCase();
              month = monthMap[monthLower] || 0;
            }
          }
          
          // Map API field names to our internal structure
          // API uses: Total_Individuals_Worked, Total_Households_Worked, etc.
          const metric = {
            state_code: record.state_code || '',
            state_name: record.state_name || '',
            district_code: record.district_code || '',
            district_name: record.district_name || '',
            year: year || 0,
            month: month || 0,
            // Map actual API fields
            persons_worked: this.parseNumber(record.Total_Individuals_Worked || record.Total_No_of_Workers),
            households_worked: this.parseNumber(record.Total_Households_Worked),
            person_days: this.parseNumber(record.Persondays_of_Central_Liability_so_far || 
                                         (record.SC_persondays && record.ST_persondays ? 
                                          (this.parseNumber(record.SC_persondays) || 0) + (this.parseNumber(record.ST_persondays) || 0) : undefined)),
            // Additional fields from API
            households_demanded: undefined, // Not available in this dataset
            households_provided: this.parseNumber(record.Total_Households_Worked),
            persondays_generated: this.parseNumber(record.Persondays_of_Central_Liability_so_far),
            avg_days_employment: this.parseNumber(record.Average_days_of_employment_provided_per_Household),
            total_expenditure: this.parseNumber(record.Total_Exp || record.Total_Adm_Expenditure),
            wage_expenditure: this.parseNumber(record.Wages),
          };

          return RawApiMetricSchema.parse(metric);
        } catch (error) {
          console.warn('Failed to parse record:', record, error);
          return null;
        }
      })
      .filter((record): record is RawApiMetric => record !== null);
  }

  private parseNumber(value: any): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const parsed = typeof value === 'string' ? parseFloat(value) : Number(value);
    return isNaN(parsed) ? 0 : parsed;
  }
}
