/**
 * Generate static snapshots for all districts after ETL runs
 * Run this script after successful ETL to create fallback data
 */

// Load environment variables FIRST before any other imports
require('dotenv').config();

import { getStatesCollection, getDistrictsCollection, getMgnregaMetricsCollection } from '@/lib/db';
import { saveSnapshot } from '@/lib/snapshots';
import { formatIndianNumber, formatIndianCurrency, formatMonth, calculateFreshness } from '@/lib/format';

interface SnapshotData {
  district_name: string;
  latest_metric: any;
  trends_data: any[];
  last_updated: string;
}

async function generateSnapshot(stateCode: string, districtCode: string): Promise<void> {
  try {
    const collection = await getMgnregaMetricsCollection();
    
    // Get latest metric
    const latestMetric = await collection.findOne(
      {
        state_code: stateCode,
        district_code: districtCode,
      },
      { sort: { year: -1, month: -1 } }
    );

    if (!latestMetric) {
      console.log(`[Snapshot] No data for ${stateCode}/${districtCode}, skipping`);
      return;
    }

    // Get trends (last 24 months)
    const trends = await collection
      .find({
        state_code: stateCode,
        district_code: districtCode,
      })
      .sort({ year: -1, month: -1 })
      .limit(24)
      .toArray();

    // Format latest metric
    const formattedMetric = {
      state_code: latestMetric.state_code,
      district_code: latestMetric.district_code,
      district_name: latestMetric.district_name,
      year: latestMetric.year,
      month: latestMetric.month,
      month_name: formatMonth(latestMetric.month),
      period: `${formatMonth(latestMetric.month)} ${latestMetric.year}`,
      metrics: {
        persondays_generated: {
          raw: latestMetric.metrics.persondays_generated || 0,
          formatted: formatIndianNumber(latestMetric.metrics.persondays_generated || 0),
        },
        households_provided: {
          raw: latestMetric.metrics.households_provided || 0,
          formatted: formatIndianNumber(latestMetric.metrics.households_provided || 0),
        },
        avg_days_employment: {
          raw: latestMetric.metrics.avg_days_employment || 0,
          formatted: (latestMetric.metrics.avg_days_employment || 0).toFixed(2),
        },
        total_expenditure: {
          raw: latestMetric.metrics.total_expenditure || 0,
          formatted: formatIndianCurrency(latestMetric.metrics.total_expenditure || 0),
        },
        wage_expenditure: {
          raw: latestMetric.metrics.wage_expenditure || 0,
          formatted: formatIndianCurrency(latestMetric.metrics.wage_expenditure || 0),
        },
        households_demanded: {
          raw: latestMetric.metrics.households_demanded || 0,
          formatted: formatIndianNumber(latestMetric.metrics.households_demanded || 0),
        },
      },
      data_freshness: calculateFreshness(latestMetric.updated_at || latestMetric.source_meta.fetched_at),
    };

    // Format trends
    const sortedTrends = [...trends].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.month - b.month;
    });

    const formattedTrends = sortedTrends.map(m => ({
      year: m.year,
      month: m.month,
      month_name: formatMonth(m.month),
      period: `${formatMonth(m.month)} ${m.year}`,
      persondays_generated: {
        raw: m.metrics.persondays_generated || 0,
        formatted: formatIndianNumber(m.metrics.persondays_generated || 0),
      },
      households_provided: {
        raw: m.metrics.households_provided || 0,
        formatted: formatIndianNumber(m.metrics.households_provided || 0),
      },
      avg_days_employment: {
        raw: m.metrics.avg_days_employment || 0,
        formatted: (m.metrics.avg_days_employment || 0).toFixed(2),
      },
      total_expenditure: {
        raw: m.metrics.total_expenditure || 0,
        formatted: formatIndianCurrency(m.metrics.total_expenditure || 0),
      },
      data_freshness: calculateFreshness(m.updated_at || m.source_meta.fetched_at),
    }));

    const snapshotData: SnapshotData = {
      district_name: latestMetric.district_name,
      latest_metric: formattedMetric,
      trends_data: formattedTrends,
      last_updated: new Date().toISOString(),
    };

    saveSnapshot(stateCode, districtCode, snapshotData);
  } catch (error: any) {
    console.error(`[Snapshot] Failed to generate snapshot for ${stateCode}/${districtCode}:`, error.message);
  }
}

async function generateAllSnapshots() {
  console.log('[Snapshot] Starting snapshot generation...');
  
  try {
    const statesCollection = await getStatesCollection();
    const districtsCollection = await getDistrictsCollection();
    
    const states = await statesCollection.find({}).toArray();
    
    let total = 0;
    let success = 0;
    let failed = 0;
    
    for (const state of states) {
      const districts = await districtsCollection
        .find({ state_code: state.state_code })
        .toArray();
      
      for (const district of districts) {
        total++;
        try {
          await generateSnapshot(state.state_code, district.district_code);
          success++;
          if (success % 10 === 0) {
            console.log(`[Snapshot] Processed ${success} districts...`);
          }
        } catch (error: any) {
          failed++;
          console.error(`[Snapshot] Failed for ${state.state_code}/${district.district_code}:`, error.message);
        }
      }
    }
    
    console.log(`[Snapshot] Completed: ${success} successful, ${failed} failed, ${total} total`);
  } catch (error: any) {
    console.error('[Snapshot] Fatal error:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  generateAllSnapshots()
    .then(() => {
      console.log('[Snapshot] Generation complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('[Snapshot] Generation failed:', error);
      process.exit(1);
    });
}

export { generateSnapshot, generateAllSnapshots };

