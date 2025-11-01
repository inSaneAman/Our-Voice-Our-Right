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
    year: string;
    month: string;
  };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { state, district, year, month } = params;
  const searchParams = request.nextUrl.searchParams;
  const force = searchParams.get('force') === '1';

  const yearNum = parseInt(year, 10);
  const monthNum = parseInt(month, 10);

  const cacheKey = `api:metrics:${state}:${district}:${year}:${month}`;
  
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

  let usingSnapshot = false;
  let warnings: string[] = [];

  try {
    const collection = await getMgnregaMetricsCollection();
    
    // Get current month metric
    const metric = await collection.findOne({
      state_code: state,
      district_code: district,
      year: yearNum,
      month: monthNum,
    });

    if (!metric) {
      // Try to load from snapshot
      const snapshot = loadSnapshot(state, district);
      if (snapshot?.latest_metric) {
        const snapshotMetric = snapshot.latest_metric;
        
        // Check if snapshot matches requested period
        if (snapshotMetric.year === yearNum && snapshotMetric.month === monthNum) {
          usingSnapshot = true;
          warnings.push('Using cached snapshot data. Database may be unavailable.');
          
          return NextResponse.json({
            data: snapshotMetric,
            warnings,
            source: 'snapshot',
          }, {
            headers: {
              'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
              'X-Data-Source': 'snapshot',
            },
          });
        }
      }
      
      return NextResponse.json(
        { error: 'Metric not found' },
        { status: 404 }
      );
    }

    // Check for partial data (missing fields)
    const hasPartialData = !metric.metrics.persondays_generated || 
                           !metric.metrics.households_provided ||
                           !metric.metrics.avg_days_employment;
    
    if (hasPartialData) {
      warnings.push('Some metric fields are missing. Data may be incomplete.');
    }

    // Get previous year same month for YOY delta
    let previousYearMetric = null;
    try {
      previousYearMetric = await collection.findOne({
        state_code: state,
        district_code: district,
        year: yearNum - 1,
        month: monthNum,
      });
    } catch (error: any) {
      // Ignore error, just skip YOY delta
      warnings.push('Could not fetch year-over-year comparison data.');
    }

    // Build response with formatted values and YOY deltas
    const response: any = {
      state_code: metric.state_code,
      district_code: metric.district_code,
      district_name: metric.district_name,
      year: metric.year,
      month: metric.month,
      month_name: formatMonth(metric.month),
      period: `${formatMonth(metric.month)} ${metric.year}`,
      metrics: {
        persondays_generated: {
          raw: metric.metrics.persondays_generated || 0,
          formatted: formatIndianNumber(metric.metrics.persondays_generated || 0).formatted,
        },
        households_provided: {
          raw: metric.metrics.households_provided || 0,
          formatted: formatIndianNumber(metric.metrics.households_provided || 0).formatted,
        },
        avg_days_employment: {
          raw: metric.metrics.avg_days_employment || 0,
          formatted: (metric.metrics.avg_days_employment || 0).toFixed(2),
        },
        total_expenditure: {
          raw: metric.metrics.total_expenditure || 0,
          formatted: formatIndianCurrency(metric.metrics.total_expenditure || 0),
        },
        wage_expenditure: {
          raw: metric.metrics.wage_expenditure || 0,
          formatted: formatIndianCurrency(metric.metrics.wage_expenditure || 0),
        },
        households_demanded: {
          raw: metric.metrics.households_demanded || 0,
          formatted: formatIndianNumber(metric.metrics.households_demanded || 0).formatted,
        },
      },
      data_freshness: calculateFreshness(metric.updated_at || metric.source_meta.fetched_at),
    };

    // Add warnings if present
    if (warnings.length > 0) {
      response.warnings = warnings;
    }

    // Add YOY deltas if previous year data exists
    if (previousYearMetric) {
      response.yoy_delta = {
        persondays_generated: calculateDelta(
          metric.metrics.persondays_generated,
          previousYearMetric.metrics.persondays_generated
        ),
        households_provided: calculateDelta(
          metric.metrics.households_provided,
          previousYearMetric.metrics.households_provided
        ),
        avg_days_employment: calculateDelta(
          metric.metrics.avg_days_employment,
          previousYearMetric.metrics.avg_days_employment
        ),
        total_expenditure: calculateDelta(
          metric.metrics.total_expenditure,
          previousYearMetric.metrics.total_expenditure
        ),
      };
    }

    // Add source info
    response.source = 'database';
    
    const result = { data: response };
    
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
      if (snapshot?.latest_metric) {
        const snapshotMetric = snapshot.latest_metric;
        
        // Use snapshot if it matches requested period or is close
        if (snapshotMetric.year === yearNum && snapshotMetric.month === monthNum) {
          return NextResponse.json({
            data: snapshotMetric,
            warnings: ['Database unavailable. Serving cached snapshot data.'],
            source: 'snapshot',
          }, {
            status: 200,
            headers: {
              'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
              'X-Data-Source': 'snapshot',
              'X-Data-Warnings': 'Database unavailable',
            },
          });
        }
      }
      
      return createErrorResponse(error, 'Database temporarily unavailable', 60);
    }
    
    return createErrorResponse(error, 'Failed to fetch metric');
  }
}
