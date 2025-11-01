// Load environment variables FIRST before any other imports
require('dotenv').config();

import { initializeIndexes, createETLRun } from '@/lib/db';
import { DataGovClient, FetchResult } from '@/lib/etl/client';
import { withRetry } from '@/lib/etl/retry';
import { transformAndStore, RawMetric } from '@/lib/etl/transformer';
import { clearCache } from '@/lib/cache';

export interface ETLOptions {
  stateCode?: string;
  startYear?: number;
  startMonth?: number;
  endYear?: number;
  endMonth?: number;
}

export async function runETL(options: ETLOptions = {}) {
  const startedAt = new Date();
  const { stateCode, startYear, startMonth, endYear, endMonth } = options;
  
  console.log(`[ETL] Starting sync at ${startedAt.toISOString()}`, options);

  // Validate environment variables
  const apiKey = process.env.DATA_GOV_API_KEY;
  const datasetId = process.env.DATA_GOV_DATASET_ID_MGNREGA_MONTHLY;

  if (!apiKey || !datasetId) {
    throw new Error('DATA_GOV_API_KEY or DATA_GOV_DATASET_ID_MGNREGA_MONTHLY not configured');
  }

  const client = new DataGovClient();
  
  let status: 'success' | 'partial' | 'failed' = 'success';
  let notes: string | undefined;
  let counts = { inserted: 0, updated: 0 };
  let lastError: string | null = null;

  try {
    await initializeIndexes();

    let offset = 0;
    const limit = 1000;
    let hasMore = true;
    let etag: string | undefined;
    let lastModified: string | undefined;
    let totalRecordsFetched = 0;
    const allRawMetrics: RawMetric[] = [];

    while (hasMore) {
      // Build filters
      // Note: API requires uppercase state names (e.g., "UTTAR PRADESH" not "Uttar Pradesh")
      const filters: Record<string, string> = {};
      if (stateCode) {
        // Map state codes to state names (as API requires)
        const stateNameMap: Record<string, string> = {
          'UP': 'UTTAR PRADESH',
          'HP': 'HIMACHAL PRADESH',
          'MP': 'MADHYA PRADESH',
          'MH': 'MAHARASHTRA',
          'TN': 'TAMIL NADU',
          'WB': 'WEST BENGAL',
          // Add more as needed
        };
        
        const stateName = stateNameMap[stateCode.toUpperCase()];
        if (stateName) {
          filters.state_name = stateName;
          console.log(`[ETL] Filtering by state: ${stateName}`);
        } else {
          console.warn(`[ETL] No state name mapping for code: ${stateCode}, fetching all states`);
        }
      }

      // Fetch with retry and exponential backoff for 429/5xx
      const batch: FetchResult = await withRetry(async () => {
        const result = await client.fetchRecords(offset, limit, Object.keys(filters).length > 0 ? filters : undefined, etag, lastModified);
        return result;
      });

      etag = batch.etag;
      lastModified = batch.lastModified;
      const records = batch.data.records;

      if (records.length === 0) {
        hasMore = false;
        break;
      }

      console.log(`[ETL] Fetched ${records.length} records (offset: ${offset})`);
      totalRecordsFetched += records.length;

      // Parse raw records
      const parsed = client.parseRecords(records);
      
      // Filter by month range if specified
      let filteredMetrics = parsed;
      if (startYear || startMonth || endYear || endMonth) {
        filteredMetrics = parsed.filter(m => {
          const year = typeof m.year === 'string' ? parseInt(m.year, 10) : m.year;
          const month = typeof m.month === 'string' ? parseInt(m.month, 10) : m.month;
          
          if (startYear && year < startYear) return false;
          if (startYear && year === startYear && startMonth && month < startMonth) return false;
          if (endYear && year > endYear) return false;
          if (endYear && year === endYear && endMonth && month > endMonth) return false;
          
          return true;
        });
      }
      
      // Convert year/month to numbers
      const rawMetrics: RawMetric[] = filteredMetrics.map(m => ({
        ...m,
        year: typeof m.year === 'string' ? parseInt(m.year, 10) : m.year,
        month: typeof m.month === 'string' ? parseInt(m.month, 10) : m.month,
        // Ensure new field names are populated from old ones if needed
        households_provided: m.households_provided ?? m.households_worked,
        persondays_generated: m.persondays_generated ?? m.person_days,
      }));

      allRawMetrics.push(...rawMetrics);

      offset += limit;
      hasMore = records.length === limit && (batch.data.total === 0 || offset < batch.data.total);
    }

    if (allRawMetrics.length === 0) {
      notes = 'No records to process';
      status = 'partial';
    } else {
      // Transform and store all metrics in batches
      const batchSize = 1000;
      for (let i = 0; i < allRawMetrics.length; i += batchSize) {
        const batch = allRawMetrics.slice(i, i + batchSize);
        const transformStats = await transformAndStore(batch, {
          datasetId,
          fetchedAt: startedAt,
          etag,
          lastModified,
        });
        
        counts.inserted += transformStats.inserted;
        counts.updated += transformStats.updated;
      }
      
      clearCache();
      notes = `Fetched ${totalRecordsFetched} records, processed ${allRawMetrics.length} metrics`;
      console.log(`[ETL] Sync completed: ${notes}, Inserted: ${counts.inserted}, Updated: ${counts.updated}`);
      
      // Generate snapshots after successful ETL (run in background)
      if (status === 'success' && counts.inserted + counts.updated > 0) {
        import('@/scripts/generate-snapshots').then(({ generateAllSnapshots }) => {
          generateAllSnapshots().catch((err) => {
            console.error('[ETL] Snapshot generation failed:', err);
          });
        }).catch((err) => {
          console.warn('[ETL] Failed to load snapshot generator:', err);
        });
      }
    }
    
  } catch (err: any) {
    status = 'failed';
    lastError = err.message || String(err);
    notes = `Error: ${lastError}`;
    console.error(`[ETL] Sync failed:`, lastError);
  } finally {
    const finishedAt = new Date();
    
    try {
      await createETLRun({
        started_at: startedAt,
        finished_at: finishedAt,
        status,
        notes,
        counts,
        state_code: stateCode,
      });
      console.log(`[ETL] Run recorded: ${status}`);
    } catch (recordError: any) {
      console.error('[ETL] Failed to record run:', recordError);
    }
  }
}

// Run immediately if called directly
if (require.main === module) {
  const args = process.argv.slice(2);
  const options: ETLOptions = {};
  
  args.forEach((arg) => {
    if (arg.startsWith('--state=')) {
      options.stateCode = arg.split('=')[1];
    } else if (arg.startsWith('--start-year=')) {
      options.startYear = parseInt(arg.split('=')[1], 10);
    } else if (arg.startsWith('--start-month=')) {
      options.startMonth = parseInt(arg.split('=')[1], 10);
    } else if (arg.startsWith('--end-year=')) {
      options.endYear = parseInt(arg.split('=')[1], 10);
    } else if (arg.startsWith('--end-month=')) {
      options.endMonth = parseInt(arg.split('=')[1], 10);
    }
  });
  
  runETL(options)
    .then(() => {
      console.log('[ETL] Script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('[ETL] Script failed:', error);
      process.exit(1);
    });
}
