import { NextRequest, NextResponse } from 'next/server';
import { reverseGeocode, namesMatch } from '@/lib/geo';
import { getCache, setCache } from '@/lib/cache';
import { getDistrictsCollection, getStatesCollection } from '@/lib/db';

export const revalidate = 600; // 10 minutes

// Simple in-memory rate limiter per IP
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 5; // 5 requests per minute per IP

function getClientIP(request: NextRequest): string {
  // Try various headers for IP (behind proxy/load balancer)
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  if (realIP) {
    return realIP;
  }
  if (cfConnectingIP) {
    return cfConnectingIP;
  }
  
  return 'unknown';
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  
  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  
  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  
  record.count++;
  return true;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const lat = searchParams.get('lat');
  const lon = searchParams.get('lon');
  const force = searchParams.get('force') === '1';

  if (!lat || !lon) {
    return NextResponse.json(
      { error: 'lat and lon parameters required' },
      { status: 400 }
    );
  }

  // Rate limiting (skip for force=1)
  if (!force) {
    const clientIP = getClientIP(request);
    if (!checkRateLimit(clientIP)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }
  }

  const cacheKey = `api:geolocate:${lat}:${lon}`;
  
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
    // Call OpenStreetMap Nominatim
    const geocodeResult = await reverseGeocode(parseFloat(lat), parseFloat(lon));
    
    if (geocodeResult.error || !geocodeResult.district || !geocodeResult.state) {
      return NextResponse.json({
        error: geocodeResult.error || 'Could not determine district or state from location',
        district: geocodeResult.district,
        state: geocodeResult.state,
      }, { status: 404 });
    }

    // Map to our district/state codes
    const districtsCollection = await getDistrictsCollection();
    const statesCollection = await getStatesCollection();

    // Find matching state
    const states = await statesCollection.find({}).toArray();
    const matchedState = states.find(s => 
      namesMatch(s.state_name, geocodeResult.state || '')
    );

    if (!matchedState) {
      return NextResponse.json({
        error: 'State not found in our database',
        district: geocodeResult.district,
        state: geocodeResult.state,
      }, { status: 404 });
    }

    // Find matching district
    const districts = await districtsCollection
      .find({ state_code: matchedState.state_code })
      .toArray();
    
    const matchedDistrict = districts.find(d => 
      namesMatch(d.district_name, geocodeResult.district || '')
    );

    const result = {
      district: geocodeResult.district,
      districtCode: matchedDistrict?.district_code || null,
      districtName: matchedDistrict?.district_name || geocodeResult.district,
      state: geocodeResult.state,
      stateCode: matchedState.state_code,
      stateName: matchedState.state_name,
      lat: geocodeResult.lat,
      lon: geocodeResult.lon,
      confidence: geocodeResult.confidence || (matchedDistrict ? 'high' : 'medium'),
      matched: !!matchedDistrict,
    };
    
    // Set cache even if force was used
    setCache(cacheKey, result);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Geocoding failed' },
      { status: 500 }
    );
  }
}
