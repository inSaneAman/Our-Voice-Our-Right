import { NextRequest, NextResponse } from 'next/server';
import { getStatesCollection, getDistrictsCollection } from '@/lib/db';

// Popular districts to warm cache for
const POPULAR_DISTRICTS = [
  { state: 'UP', districts: ['LKO', 'AGRA', 'VARANASI', 'KANPUR', 'LUCKNOW'] },
  { state: 'MH', districts: ['MUMBAI', 'PUNE', 'NAGPUR'] },
  { state: 'KA', districts: ['BANGALORE', 'MYSORE'] },
  { state: 'TN', districts: ['CHENNAI', 'COIMBATORE'] },
  { state: 'GJ', districts: ['AHMEDABAD', 'SURAT'] },
];

export async function POST(request: NextRequest) {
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
    // Get base URL
    const host = request.headers.get('host') || 'localhost:3000';
    const protocol = request.headers.get('x-forwarded-proto') || 
                     (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;
    const url = baseUrl;

    const warmed: string[] = [];
    const errors: string[] = [];

    // Warm cache for each popular district
    for (const config of POPULAR_DISTRICTS) {
      for (const districtCode of config.districts) {
        try {
          // Fetch dashboard page (this will trigger cache)
          const dashboardUrl = `${url}/dashboard/${config.state}/${districtCode}`;
          await fetch(dashboardUrl, {
            headers: {
              'User-Agent': 'Admin-Cache-Warmer/1.0',
            },
          });

          // Fetch trends API
          const trendsUrl = `${url}/api/metrics/trends/${config.state}/${districtCode}?months=24`;
          await fetch(trendsUrl);

          // Fetch latest metrics
          const now = new Date();
          const currentYear = now.getFullYear();
          const currentMonth = now.getMonth() + 1;
          
          // Try current month, then previous months if needed
          for (let i = 0; i < 6; i++) {
            const month = currentMonth - i <= 0 ? 12 + (currentMonth - i) : currentMonth - i;
            const year = currentMonth - i <= 0 ? currentYear - 1 : currentYear;
            
            const metricUrl = `${url}/api/metrics/${config.state}/${districtCode}/${year}/${month}`;
            const response = await fetch(metricUrl);
            
            if (response.ok) {
              break; // Found data, move to next district
            }
          }

          warmed.push(`${config.state}/${districtCode}`);
          
          // Small delay to avoid overwhelming the server
          await new Promise(resolve => setTimeout(resolve, 200));
        } catch (error: any) {
          errors.push(`${config.state}/${districtCode}: ${error.message}`);
        }
      }
    }

    return NextResponse.json({
      success: true,
      warmed: warmed.length,
      districts: warmed,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error: any) {
    console.error('[Admin] Cache warming failed:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to warm cache' },
      { status: 500 }
    );
  }
}

