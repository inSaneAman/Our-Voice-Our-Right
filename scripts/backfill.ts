// Load environment variables FIRST before any other imports
require('dotenv').config();

import { initializeIndexes } from '@/lib/db';
import { DataGovClient } from '@/lib/etl/client';
import { withRetry } from '@/lib/etl/retry';
import { transformAndStore, RawMetric } from '@/lib/etl/transformer';

const client = new DataGovClient();

interface BackfillOptions {
  stateCode?: string;
  districtCode?: string;
}

/**
 * Fetch all available months from data.gov.in
 */
async function backfill(options: BackfillOptions = {}) {
  console.log('[Backfill] Starting backfill - fetching all available months');
  console.log('[Backfill] Options:', options);
  
  const { stateCode, districtCode } = options;
  const datasetId = process.env.DATA_GOV_DATASET_ID_MGNREGA_MONTHLY || '';
  
  if (!datasetId) {
    throw new Error('DATA_GOV_DATASET_ID_MGNREGA_MONTHLY not configured');
  }
  
  try {
    await initializeIndexes();

    const startedAt = new Date();
    let offset = 0;
    const limit = 1000;
    let hasMore = true;
    let etag: string | undefined;
    let lastModified: string | undefined;
    let totalRecordsFetched = 0;
    let totalProcessed = 0;
    let totalInserted = 0;
    let totalUpdated = 0;

    while (hasMore) {
      const filters: Record<string, string> = {};
      if (stateCode) filters.state_code = stateCode;
      if (districtCode) filters.district_code = districtCode;

      // Fetch with retry for 429/5xx
      const batch = await withRetry(async () => {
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

      console.log(`[Backfill] Fetched ${records.length} records (offset: ${offset}, total so far: ${totalRecordsFetched})`);
      totalRecordsFetched += records.length;

      // Parse and transform
      const parsed = client.parseRecords(records);
      
      // Convert to RawMetric format
      const rawMetrics: RawMetric[] = parsed.map(m => ({
        ...m,
        year: typeof m.year === 'string' ? parseInt(m.year, 10) : m.year,
        month: typeof m.month === 'string' ? parseInt(m.month, 10) : m.month,
        households_provided: m.households_provided ?? m.households_worked,
        persondays_generated: m.persondays_generated ?? m.person_days,
      }));

      // Transform and store in batches
      const batchSize = 1000;
      for (let i = 0; i < rawMetrics.length; i += batchSize) {
        const batch = rawMetrics.slice(i, i + batchSize);
        const transformStats = await transformAndStore(batch, {
          datasetId,
          fetchedAt: startedAt,
          etag,
          lastModified,
        });
        
        totalInserted += transformStats.inserted;
        totalUpdated += transformStats.updated;
        totalProcessed += batch.length;
        
        console.log(`[Backfill] Processed batch: ${batch.length} metrics (Inserted: ${transformStats.inserted}, Updated: ${transformStats.updated})`);
      }

      offset += limit;
      hasMore = records.length === limit && (batch.data.total === 0 || offset < batch.data.total);
    }

    const finishedAt = new Date();
    const duration = finishedAt.getTime() - startedAt.getTime();
    
    console.log(`[Backfill] Complete!`);
    console.log(`[Backfill] Total records fetched: ${totalRecordsFetched}`);
    console.log(`[Backfill] Total metrics processed: ${totalProcessed}`);
    console.log(`[Backfill] Total inserted: ${totalInserted}`);
    console.log(`[Backfill] Total updated: ${totalUpdated}`);
    console.log(`[Backfill] Duration: ${Math.round(duration / 1000)}s`);
    
    process.exit(0);
  } catch (error: any) {
    console.error('[Backfill] Failed:', error);
    process.exit(1);
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const options: BackfillOptions = {};

args.forEach((arg) => {
  if (arg.startsWith('--state=')) {
    options.stateCode = arg.split('=')[1];
  } else if (arg.startsWith('--district=')) {
    options.districtCode = arg.split('=')[1];
  }
});

backfill(options);
