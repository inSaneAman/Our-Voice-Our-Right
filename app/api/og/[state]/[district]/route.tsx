import { ImageResponse } from '@vercel/og';
import { NextRequest } from 'next/server';
import { getMgnregaMetricsCollection } from '@/lib/db';

// Note: Edge runtime doesn't support MongoDB directly
// We'll need to use Node.js runtime for database access
// export const runtime = 'edge';

export async function GET(
  request: NextRequest,
  { params }: { params: { state: string; district: string } }
) {
  try {
    const { state, district } = params;

    // Fetch latest metric for district
    const collection = await getMgnregaMetricsCollection();
    const metric = await collection
      .findOne(
        {
          state_code: state,
          district_code: district,
        },
        { sort: { year: -1, month: -1 } }
      );

    if (!metric) {
      return new Response('District not found', { status: 404 });
    }

    // Get two key numbers
    const avgDays = metric.metrics.avg_days_employment || 0;
    const householdsProvided = metric.metrics.households_provided || 0;

    // Format numbers
    const formatNumber = (num: number): string => {
      if (num >= 10000000) {
        return `${(num / 10000000).toFixed(1)}Cr`;
      }
      if (num >= 100000) {
        return `${(num / 100000).toFixed(1)}L`;
      }
      if (num >= 1000) {
        return `${(num / 1000).toFixed(1)}K`;
      }
      return num.toString();
    };

    const formatDays = (days: number): string => {
      return days.toFixed(1);
    };

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#0ea5e9',
            backgroundImage: 'linear-gradient(to bottom, #0ea5e9, #0284c7)',
          }}
        >
          {/* App Name */}
          <div
            style={{
              display: 'flex',
              fontSize: 32,
              fontWeight: 700,
              color: 'white',
              marginBottom: 20,
              textAlign: 'center',
            }}
          >
            Our Voice, Our Rights
          </div>

          {/* District Name */}
          <div
            style={{
              display: 'flex',
              fontSize: 56,
              fontWeight: 800,
              color: 'white',
              marginBottom: 10,
              textAlign: 'center',
            }}
          >
            {metric.district_name}
          </div>

          {/* Bilingual */}
          <div
            style={{
              display: 'flex',
              fontSize: 28,
              color: 'rgba(255, 255, 255, 0.9)',
              marginBottom: 40,
              textAlign: 'center',
            }}
          >
            MGNREGA Dashboard
          </div>

          {/* Key Metrics */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              gap: 60,
              marginTop: 40,
            }}
          >
            {/* Avg Days */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                borderRadius: 16,
                padding: 24,
                minWidth: 200,
              }}
            >
              <div
                style={{
                  fontSize: 20,
                  color: 'rgba(255, 255, 255, 0.9)',
                  marginBottom: 8,
                }}
              >
                काम के दिन
              </div>
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 700,
                  color: 'white',
                }}
              >
                {formatDays(avgDays)}
              </div>
            </div>

            {/* Households */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                borderRadius: 16,
                padding: 24,
                minWidth: 200,
              }}
            >
              <div
                style={{
                  fontSize: 20,
                  color: 'rgba(255, 255, 255, 0.9)',
                  marginBottom: 8,
                }}
              >
                रोज़गार मिला
              </div>
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 700,
                  color: 'white',
                }}
              >
                {formatNumber(householdsProvided)}
              </div>
            </div>
          </div>

          {/* Period */}
          <div
            style={{
              display: 'flex',
              fontSize: 20,
              color: 'rgba(255, 255, 255, 0.8)',
              marginTop: 40,
            }}
          >
            {metric.month} / {metric.year}
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch (error: any) {
    console.error('OG image generation error:', error);
    return new Response('Failed to generate image', { status: 500 });
  }
}

