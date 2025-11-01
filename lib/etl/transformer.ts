import { 
  getStatesCollection, 
  getDistrictsCollection, 
  getMgnregaMetricsCollection,
} from '../db';
import { MgnregaMetric, MetricMetrics, SourceMeta } from '@/models/Metric';
import { State } from '@/models/State';
import { District } from '@/models/District';
import { RawApiMetric } from '@/lib/etl/client';

// Alias for clarity
export type RawMetric = RawApiMetric;

export interface TransformOptions {
  datasetId: string;
  fetchedAt: Date;
  etag?: string;
  lastModified?: string;
}

export async function transformAndStore(
  rawMetrics: RawMetric[],
  options: TransformOptions
): Promise<{
  statesProcessed: number;
  districtsProcessed: number;
  metricsProcessed: number;
  inserted: number;
  updated: number;
}> {
  const statesCollection = await getStatesCollection();
  const districtsCollection = await getDistrictsCollection();
  const metricsCollection = await getMgnregaMetricsCollection();

  const states = new Map<string, State>();
  const districts = new Map<string, District>();
  let inserted = 0;
  let updated = 0;

  // Load existing states and districts to map API codes to our codes
  const existingStates = await statesCollection.find({}).toArray();
  const existingDistricts = await districtsCollection.find({}).toArray();
  
  // Map API state_name -> our state_code
  const stateNameToCode = new Map<string, string>();
  for (const state of existingStates) {
    stateNameToCode.set(state.state_name.toUpperCase(), state.state_code);
    stateNameToCode.set(state.state_name.toLowerCase(), state.state_code);
    stateNameToCode.set(state.state_name, state.state_code);
  }
  
  // Map API (state_name + district_name) -> our (state_code + district_code)
  const districtMap = new Map<string, { state_code: string; district_code: string }>();
  for (const district of existingDistricts) {
    const key = `${district.state_code}:${district.district_name.toUpperCase()}`;
    districtMap.set(key, { state_code: district.state_code, district_code: district.district_code });
  }

  // Extract unique states and districts - use our codes, not API codes
  for (const raw of rawMetrics) {
    if (raw.state_name) {
      // Find our state code by matching state name - MUST match, don't use API codes
      const ourStateCode = stateNameToCode.get(raw.state_name.toUpperCase()) || 
                          stateNameToCode.get(raw.state_name);
      
      // Only add if we found a match - don't create states with API numeric codes
      if (ourStateCode && !states.has(ourStateCode)) {
        states.set(ourStateCode, {
          state_code: ourStateCode,
          state_name: raw.state_name,
        });
      }
    }

    if (raw.district_name && raw.state_name) {
      // Find our state code first - MUST match, don't use API codes
      const ourStateCode = stateNameToCode.get(raw.state_name.toUpperCase()) || 
                          stateNameToCode.get(raw.state_name);
      
      // Only process if we found a matching state code
      if (ourStateCode) {
        // Find our district code by matching district name - MUST match
        const districtKey = `${ourStateCode}:${raw.district_name.toUpperCase()}`;
        const ourDistrict = districtMap.get(districtKey);
        
        // Only add district if we found a match - skip API numeric codes
        if (ourDistrict) {
          const uniqueKey = `${ourStateCode}:${ourDistrict.district_code}`;
          if (!districts.has(uniqueKey)) {
            districts.set(uniqueKey, {
              state_code: ourStateCode,
              district_code: ourDistrict.district_code,
              district_name: raw.district_name,
            });
          }
        }
      }
    }
  }

  // Upsert states
  for (const state of states.values()) {
    await statesCollection.updateOne(
      { state_code: state.state_code },
      { 
        $set: { 
          ...state,
          updated_at: new Date(),
        },
        $setOnInsert: {
          created_at: new Date(),
        },
      },
      { upsert: true }
    );
  }

  // Upsert districts
  for (const district of districts.values()) {
    await districtsCollection.updateOne(
      { state_code: district.state_code, district_code: district.district_code },
      { 
        $set: { 
          ...district,
          updated_at: new Date(),
        },
        $setOnInsert: {
          created_at: new Date(),
        },
      },
      { upsert: true }
    );
  }

  // Transform and upsert metrics
  const sourceMeta: SourceMeta = {
    dataset_id: options.datasetId,
    fetched_at: options.fetchedAt,
    etag: options.etag,
    last_modified: options.lastModified,
  };

  // Create maps for quick lookup during bulk ops - ONLY use our codes
  const stateCodeMap = new Map<string, string>();
  for (const raw of rawMetrics) {
    if (raw.state_name) {
      const ourStateCode = stateNameToCode.get(raw.state_name.toUpperCase()) || 
                          stateNameToCode.get(raw.state_name);
      // Only map if we found a matching state code (ignore API codes)
      if (ourStateCode) {
        stateCodeMap.set(raw.state_code || '', ourStateCode);
      }
    }
  }
  
  const districtCodeMap = new Map<string, { state_code: string; district_code: string }>();
  for (const raw of rawMetrics) {
    const ourStateCode = stateCodeMap.get(raw.state_code || '');
    // Only process if we have a valid state code match
    if (ourStateCode && raw.district_name) {
      const key = `${ourStateCode}:${raw.district_name.toUpperCase()}`;
      const ourDistrict = districtMap.get(key);
      if (ourDistrict) {
        districtCodeMap.set(`${raw.state_code}:${raw.district_code}`, ourDistrict);
      }
    }
  }

  // Filter out metrics that don't have matching state/district codes
  const validMetrics = rawMetrics.filter((raw) => {
    const ourStateCode = stateCodeMap.get(raw.state_code || '');
    if (!ourStateCode) return false; // Skip if no state match
    const ourDistrict = districtCodeMap.get(`${raw.state_code}:${raw.district_code}`);
    return !!ourDistrict; // Only include if district matched
  });

  const bulkOps = validMetrics.map((raw) => {
    // Get our codes (not API codes) - guaranteed to exist after filter
    const ourStateCode = stateCodeMap.get(raw.state_code || '')!;
    const ourDistrict = districtCodeMap.get(`${raw.state_code}:${raw.district_code}`)!;
    
    // Build metrics object
    const metrics: MetricMetrics = {};
    
    if (raw.households_demanded !== undefined) metrics.households_demanded = raw.households_demanded;
    if (raw.households_provided !== undefined) metrics.households_provided = raw.households_provided;
    // Map old field names to new structure
    if (raw.households_worked !== undefined) metrics.households_provided = raw.households_worked;
    
    if (raw.persondays_generated !== undefined) metrics.persondays_generated = raw.persondays_generated;
    // Map old field names
    if (raw.person_days !== undefined) metrics.persondays_generated = raw.person_days;
    
    if (raw.avg_days_employment !== undefined) metrics.avg_days_employment = raw.avg_days_employment;
    if (raw.total_expenditure !== undefined) metrics.total_expenditure = raw.total_expenditure;
    if (raw.wage_expenditure !== undefined) metrics.wage_expenditure = raw.wage_expenditure;

    const metric: Omit<MgnregaMetric, '_id'> = {
      state_code: ourDistrict.state_code,
      district_code: ourDistrict.district_code,
      district_name: raw.district_name,
      year: raw.year,
      month: raw.month,
      metrics,
      source_meta: sourceMeta,
      updated_at: new Date(),
    };

    return {
      updateOne: {
        filter: {
          state_code: metric.state_code,
          district_code: metric.district_code,
          year: metric.year,
          month: metric.month,
        },
        update: {
          $set: {
            ...metric,
          },
          $setOnInsert: {
            created_at: new Date(),
          },
        },
        upsert: true,
      },
    };
  });

  if (bulkOps.length > 0) {
    const result = await metricsCollection.bulkWrite(bulkOps);
    inserted = result.insertedCount + result.upsertedCount;
    updated = result.modifiedCount;
  }

  return {
    statesProcessed: states.size,
    districtsProcessed: districts.size,
    metricsProcessed: validMetrics.length, // Use valid metrics count, not all raw metrics
    inserted,
    updated,
  };
}
