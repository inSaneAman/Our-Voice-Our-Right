import { NextRequest, NextResponse } from 'next/server';
import { getEtlRunsCollection } from '@/lib/db';
import { ETLRunSchema } from '@/models/ETLRun';

export async function GET(request: NextRequest) {
  // Check auth
  const authHeader = request.headers.get('authorization');
  const token = process.env.ADMIN_SYNC_TOKEN;

  if (!token) {
    return NextResponse.json(
      { error: 'Admin access not configured' },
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
    const collection = await getEtlRunsCollection();
    
    // Get last 10 ETL runs
    const runs = await collection
      .find({})
      .sort({ started_at: -1 })
      .limit(10)
      .toArray();

    // Transform to include formatted dates and duration
    const formattedRuns = runs.map((run: any) => {
      const startedAt = run.started_at instanceof Date ? run.started_at : new Date(run.started_at);
      const finishedAt = run.finished_at 
        ? (run.finished_at instanceof Date ? run.finished_at : new Date(run.finished_at))
        : null;
      
      return {
        _id: run._id?.toString(),
        started_at: startedAt.toISOString(),
        finished_at: finishedAt ? finishedAt.toISOString() : null,
        status: run.status,
        notes: run.notes || null,
        counts: run.counts || { inserted: 0, updated: 0 },
        state_code: run.state_code || null,
        duration_ms: finishedAt && startedAt
          ? finishedAt.getTime() - startedAt.getTime()
          : null,
      };
    });

    return NextResponse.json({
      runs: formattedRuns,
      count: formattedRuns.length,
    });
  } catch (error: any) {
    console.error('[Admin] Failed to fetch ETL runs:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch ETL runs' },
      { status: 500 }
    );
  }
}

