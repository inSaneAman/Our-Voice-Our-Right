import { NextRequest, NextResponse } from 'next/server';
import { getAnalyticsCollection } from '@/lib/db';

// Cookie-less analytics - only log anonymous pageviews
// No personal data, no cookies, no tracking

interface AnalyticsEvent {
  path: string;
  referrer?: string;
  userAgent?: string;
  timestamp: Date;
  // Geolocation (country-level only, from IP, optional)
  country?: string;
}

/**
 * POST /api/analytics
 * Log a pageview event (anonymous, no personal data)
 */
export async function POST(request: NextRequest) {
  try {
    // Skip analytics in development unless explicitly enabled
    if (process.env.NODE_ENV === 'development' && !process.env.ENABLE_ANALYTICS) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const body = await request.json().catch(() => ({}));
    const { path } = body;

    if (!path || typeof path !== 'string') {
      return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
    }

    // Extract minimal info
    const userAgent = request.headers.get('user-agent') || undefined;
    const referrer = request.headers.get('referer') || undefined;

    // Get IP for country-level geolocation (optional, can be disabled)
    let country: string | undefined;
    if (process.env.ENABLE_GEO_ANALYTICS === 'true') {
      try {
        const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ||
                   request.headers.get('x-real-ip') ||
                   '127.0.0.1';
        // For production, you might use a service like Cloudflare GeoIP headers
        // or a lightweight geolocation library
        // For now, we skip detailed geolocation
        country = undefined; // Placeholder - implement if needed
      } catch (err) {
        // Ignore geo errors
      }
    }

    const event: AnalyticsEvent = {
      path: path.replace(/\?.*$/, ''), // Remove query params for privacy
      referrer: referrer ? new URL(referrer).origin : undefined,
      userAgent: userAgent ? (userAgent.length > 200 ? userAgent.substring(0, 200) : userAgent) : undefined,
      timestamp: new Date(),
      country,
    };

    // Save to MongoDB (or skip if DB is down - analytics shouldn't break the app)
    try {
      const collection = await getAnalyticsCollection();
      await collection.insertOne(event);
    } catch (dbError) {
      // Log but don't fail the request
      console.warn('[Analytics] Failed to save event:', dbError);
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error('[Analytics] Error:', error);
    // Don't fail the request for analytics errors
    return NextResponse.json({ ok: true, error: 'Analytics failed but request succeeded' });
  }
}

/**
 * GET /api/analytics
 * Get basic stats (admin only, optional)
 */
export async function GET(request: NextRequest) {
  // Optional: Add admin auth here if you want analytics dashboard
  // For now, return empty response
  return NextResponse.json({ message: 'Analytics endpoint - use POST to log events' });
}

