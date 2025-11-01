import { NextRequest, NextResponse } from 'next/server';
import { getDistrictsCollection } from '@/lib/db';
import { getCache, setCache } from '@/lib/cache';
import { createErrorResponse } from '@/lib/error-handler';

export const revalidate = 600; // 10 minutes

interface RouteParams {
  params: {
    state: string;
  };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { state } = params;
  const searchParams = request.nextUrl.searchParams;
  const force = searchParams.get('force') === '1';

  const cacheKey = `api:districts:${state}`;
  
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
    const collection = await getDistrictsCollection();
    const districts = await collection
      .find({ state_code: state })
      .sort({ district_name: 1 })
      .toArray();

    // Return only district_code and district_name
    const result = {
      data: districts.map(d => ({
        district_code: d.district_code,
        district_name: d.district_name,
      })),
      count: districts.length,
    };
    
    // Set cache even if force was used
    setCache(cacheKey, result);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
      },
    });
  } catch (error: any) {
    return createErrorResponse(error, 'Failed to fetch districts');
  }
}
