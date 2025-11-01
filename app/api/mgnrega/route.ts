import { NextRequest, NextResponse } from 'next/server';
import { getMgnregaMetricsCollection } from '@/lib/db';
import { getCache, setCache } from '@/lib/cache';

export const revalidate = 300; // 5 minutes

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const districtCode = searchParams.get('district');
  const stateCode = searchParams.get('state');
  const year = searchParams.get('year');
  const month = searchParams.get('month');

  if (!districtCode && !stateCode) {
    return NextResponse.json(
      { error: 'district or state code required' },
      { status: 400 }
    );
  }

  const cacheKey = `api:metrics:${districtCode || stateCode}:${year || 'all'}:${month || 'all'}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  }

  const collection = await getMgnregaMetricsCollection();
  const query: any = {};

  if (districtCode) {
    query.district_code = districtCode;
  } else if (stateCode) {
    query.state_code = stateCode;
  }

  if (year) query.year = parseInt(year, 10);
  if (month) query.month = parseInt(month, 10);

  const metrics = await collection
    .find(query)
    .sort({ year: -1, month: -1 })
    .limit(100)
    .toArray();

  const result = {
    data: metrics,
    count: metrics.length,
    filters: { districtCode, stateCode, year, month },
  };

  setCache(cacheKey, result, 1000 * 60 * 5);
  
  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}

