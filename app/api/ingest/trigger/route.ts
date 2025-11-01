import { NextRequest, NextResponse } from 'next/server';
import { runETL, ETLOptions } from '@/jobs/etl';

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const token = process.env.ADMIN_SYNC_TOKEN;

  if (!token) {
    return NextResponse.json(
      { error: 'Sync not configured' },
      { status: 500 }
    );
  }

  if (authHeader !== `Bearer ${token}`) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    // Parse request body for state and month range
    const body = await request.json().catch(() => ({}));
    const options: ETLOptions = {};

    if (body.stateCode) {
      options.stateCode = String(body.stateCode);
    }

    if (body.startYear) {
      options.startYear = parseInt(String(body.startYear), 10);
    }

    if (body.startMonth) {
      const month = parseInt(String(body.startMonth), 10);
      if (month >= 1 && month <= 12) {
        options.startMonth = month;
      } else {
        return NextResponse.json(
          { error: 'startMonth must be between 1 and 12' },
          { status: 400 }
        );
      }
    }

    if (body.endYear) {
      options.endYear = parseInt(String(body.endYear), 10);
    }

    if (body.endMonth) {
      const month = parseInt(String(body.endMonth), 10);
      if (month >= 1 && month <= 12) {
        options.endMonth = month;
      } else {
        return NextResponse.json(
          { error: 'endMonth must be between 1 and 12' },
          { status: 400 }
        );
      }
    }

    // Validate month range if provided
    if (options.startYear && options.endYear && options.startMonth && options.endMonth) {
      if (options.startYear > options.endYear || 
          (options.startYear === options.endYear && options.startMonth > options.endMonth)) {
        return NextResponse.json(
          { error: 'Invalid date range: start date must be before end date' },
          { status: 400 }
        );
      }
    }

    console.log(`[API] Triggering ETL with options:`, options);
    
    // Run ETL in background (don't wait)
    runETL(options).catch((error) => {
      console.error('[API] ETL execution error:', error);
    });
    
    return NextResponse.json({
      message: 'Sync initiated',
      status: 'running',
      options,
    });
  } catch (error: any) {
    console.error('[API] Trigger error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to start sync' },
      { status: 500 }
    );
  }
}
