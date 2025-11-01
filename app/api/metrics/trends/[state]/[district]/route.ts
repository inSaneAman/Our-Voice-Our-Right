import { NextRequest, NextResponse } from 'next/server';
import { getMgnregaMetricsCollection } from '@/lib/db';
import { getCache, setCache } from '@/lib/cache';
import { formatIndianNumber, formatIndianCurrency, calculateDelta, formatMonth, calculateFreshness } from '@/lib/format';
import { loadSnapshot } from '@/lib/snapshots';
import { createErrorResponse, isMongoError } from '@/lib/error-handler';

export const revalidate = 600; // 10 minutes

interface RouteParams {
  params: {
    state: string;
    district: string;
  };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { state, district } = params;
  const searchParams = request.nextUrl.searchParams;
  const months = parseInt(searchParams.get('months') || '24', 10);
  const force = searchParams.get('force') === '1';

  const cacheKey = `api:trends:${state}:${district}:${months}`;
  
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

  let warnings: string[] = [];

  try {
    const collection = await getMgnregaMetricsCollection();
    const metrics = await collection
      .find({
        state_code: state,
        district_code: district,
      })
      .sort({ year: -1, month: -1 })
      .limit(months)
      .toArray();

    if (metrics.length === 0) {
      // Try snapshot fallback
      const snapshot = loadSnapshot(state, district);
      if (snapshot?.trends_data && snapshot.trends_data.length > 0) {
        warnings.push('Database unavailable. Serving cached snapshot data.');
        
        // Limit to requested months
        const limitedTrends = snapshot.trends_data.slice(-months);
        
        return NextResponse.json({
          data: limitedTrends,
          count: limitedTrends.length,
          state_code: state,
          district_code: district,
          district_name: snapshot.district_name || null,
          data_freshness: {
            age: 'From snapshot',
            hours: null,
            isFresh: false,
          },
          period_range: {
            start: limitedTrends.length > 0 ? limitedTrends[0].period : null,
            end: limitedTrends.length > 0 ? limitedTrends[limitedTrends.length - 1].period : null,
          },
          warnings,
          source: 'snapshot',
        }, {
          headers: {
            'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
            'X-Data-Source': 'snapshot',
          },
        });
      }
      
      return NextResponse.json({
        data: [],
        count: 0,
        state_code: state,
        district_code: district,
        district_name: null,
      });
    }

    // Check for partial data
    const hasPartialData = metrics.some(m => 
      !m.metrics.persondays_generated || 
      !m.metrics.households_provided ||
      !m.metrics.avg_days_employment
    );
    
    if (hasPartialData) {
      warnings.push('Some metrics have missing fields. Data may be incomplete.');
    }

    // Check if we got fewer records than requested
    if (metrics.length < months) {
      warnings.push(`Only ${metrics.length} months of data available (requested ${months}).`);
    }

    // Sort chronologically (oldest first) for trend calculation
    const sortedMetrics = [...metrics].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.month - b.month;
    });

    // Build time series arrays for key metrics
    const timeSeries = sortedMetrics.map((m, index) => {
      const period = `${formatMonth(m.month)} ${m.year}`;
      
      // Calculate deltas from previous period
      let persondaysDelta = null;
      let householdsDelta = null;
      let avgDaysDelta = null;
      let expenditureDelta = null;

      if (index > 0) {
        const prev = sortedMetrics[index - 1];
        persondaysDelta = calculateDelta(
          m.metrics.persondays_generated,
          prev.metrics.persondays_generated
        );
        householdsDelta = calculateDelta(
          m.metrics.households_provided,
          prev.metrics.households_provided
        );
        avgDaysDelta = calculateDelta(
          m.metrics.avg_days_employment,
          prev.metrics.avg_days_employment
        );
        expenditureDelta = calculateDelta(
          m.metrics.total_expenditure,
          prev.metrics.total_expenditure
        );
      }

      return {
        year: m.year,
        month: m.month,
        month_name: formatMonth(m.month),
        period,
        persondays_generated: {
          raw: m.metrics.persondays_generated || 0,
          formatted: formatIndianNumber(m.metrics.persondays_generated || 0).formatted,
          delta: persondaysDelta,
        },
        households_provided: {
          raw: m.metrics.households_provided || 0,
          formatted: formatIndianNumber(m.metrics.households_provided || 0).formatted,
          delta: householdsDelta,
        },
        avg_days_employment: {
          raw: m.metrics.avg_days_employment || 0,
          formatted: (m.metrics.avg_days_employment || 0).toFixed(2),
          delta: avgDaysDelta,
        },
        total_expenditure: {
          raw: m.metrics.total_expenditure || 0,
          formatted: formatIndianCurrency(m.metrics.total_expenditure || 0),
          delta: expenditureDelta,
        },
        data_freshness: calculateFreshness(m.updated_at || m.source_meta.fetched_at),
      };
    });

    // Get latest metric for district name and overall freshness
    const latestMetric = metrics[0];
    const overallFreshness = calculateFreshness(latestMetric.updated_at || latestMetric.source_meta.fetched_at);

    const result: any = {
      data: timeSeries,
      count: timeSeries.length,
      state_code: state,
      district_code: district,
      district_name: latestMetric.district_name,
      data_freshness: overallFreshness,
      period_range: {
        start: timeSeries.length > 0 ? timeSeries[0].period : null,
        end: timeSeries.length > 0 ? timeSeries[timeSeries.length - 1].period : null,
      },
      source: 'database',
    };

    // Add warnings if present
    if (warnings.length > 0) {
      result.warnings = warnings;
    }
    
    // Set cache even if force was used
    setCache(cacheKey, result);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
        ...(warnings.length > 0 ? { 'X-Data-Warnings': warnings.join('; ') } : {}),
      },
    });
  } catch (error: any) {
    // MongoDB error - try snapshot fallback
    if (isMongoError(error)) {
      const snapshot = loadSnapshot(state, district);
      if (snapshot?.trends_data && snapshot.trends_data.length > 0) {
        const limitedTrends = snapshot.trends_data.slice(-months);
        
        return NextResponse.json({
          data: limitedTrends,
          count: limitedTrends.length,
          state_code: state,
          district_code: district,
          district_name: snapshot.district_name || null,
          data_freshness: {
            age: 'From snapshot',
            hours: null,
            isFresh: false,
          },
          period_range: {
            start: limitedTrends.length > 0 ? limitedTrends[0].period : null,
            end: limitedTrends.length > 0 ? limitedTrends[limitedTrends.length - 1].period : null,
          },
          warnings: ['Database unavailable. Serving cached snapshot data.'],
          source: 'snapshot',
        }, {
          status: 200,
          headers: {
            'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
            'X-Data-Source': 'snapshot',
          },
        });
      }
      
      return createErrorResponse(error, 'Database temporarily unavailable', 60);
    }
    
    return createErrorResponse(error, 'Failed to fetch trends');
  }
}
