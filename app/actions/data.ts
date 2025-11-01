'use server';

import { getDistrictsCollection, getMgnregaMetricsCollection, getStatesCollection } from '@/lib/db';
import { getCache, setCache } from '@/lib/cache';

export async function getStates() {
  const cacheKey = 'states:all';
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const collection = await getStatesCollection();
  const states = await collection.find({}).sort({ name: 1 }).toArray();
  
  setCache(cacheKey, states);
  return states;
}

export async function getDistrictsByState(stateCode: string) {
  const cacheKey = `districts:${stateCode}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const collection = await getDistrictsCollection();
  const districts = await collection
    .find({ state_code: stateCode })
    .sort({ name: 1 })
    .toArray();
  
  setCache(cacheKey, districts);
  return districts;
}

export async function getDistrictMetrics(
  districtCode: string,
  year?: number,
  month?: number
) {
  const cacheKey = `metrics:${districtCode}:${year || 'all'}:${month || 'all'}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const collection = await getMgnregaMetricsCollection();
  const query: any = { district_code: districtCode };
  
  if (year) query.year = year;
  if (month) query.month = month;

  const metrics = await collection
    .find(query)
    .sort({ year: -1, month: -1 })
    .toArray();
  
  setCache(cacheKey, metrics, 1000 * 60 * 10); // 10 minutes cache
  return metrics;
}

export async function getDistrictInfo(districtCode: string) {
  const cacheKey = `district:info:${districtCode}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const districtsCollection = await getDistrictsCollection();
  const district = await districtsCollection.findOne({ code: districtCode });
  
  if (!district) return null;

  const statesCollection = await getStatesCollection();
  const state = await statesCollection.findOne({ code: district.state_code });

  const info = {
    ...district,
    state,
  };
  
  setCache(cacheKey, info);
  return info;
}

