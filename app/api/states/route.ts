import { NextRequest, NextResponse } from 'next/server';
import { getStatesCollection } from '@/lib/db';
import { getCache, setCache } from '@/lib/cache';
import { createErrorResponse } from '@/lib/error-handler';

export const revalidate = 600; // 10 minutes

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const force = searchParams.get('force') === '1';

  const cacheKey = 'api:states:all';
  
  // Check cache unless force=1 is provided
  if (!force) {
    const cached = getCache(cacheKey);
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
        },
      });
    }
  }

  try {
    const collection = await getStatesCollection();
    const states = await collection
      .find({})
      .sort({ state_name: 1 })
      .toArray();

    const result = {
      data: states.map(s => ({
        state_code: s.state_code,
        state_name: s.state_name,
      })),
      count: states.length,
    };
    
    // Set cache even if force was used
    setCache(cacheKey, result);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
      },
    });
  } catch (error: any) {
    return createErrorResponse(error, 'Failed to fetch states');
  }
}

