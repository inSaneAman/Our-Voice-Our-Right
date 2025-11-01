import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

/**
 * Health check endpoint
 * Used by Docker healthcheck and monitoring
 */
export async function GET() {
  try {
    // Check MongoDB connection
    const db = await getDb();
    await db.admin().ping();

    return NextResponse.json(
      {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        database: 'connected',
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        database: 'disconnected',
        error: error.message,
      },
      { status: 503 }
    );
  }
}

