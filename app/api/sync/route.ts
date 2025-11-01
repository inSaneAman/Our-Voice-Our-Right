import { NextRequest, NextResponse } from 'next/server';
import { runETL } from '@/jobs/etl';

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
    // Run ETL in background (don't wait)
    runETL().catch(console.error);
    
    return NextResponse.json({
      message: 'Sync initiated',
      status: 'running',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to start sync' },
      { status: 500 }
    );
  }
}

