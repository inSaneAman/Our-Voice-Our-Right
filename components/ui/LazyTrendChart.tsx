'use client';

import dynamic from 'next/dynamic';
import { Locale } from '@/lib/i18n';
import Skeleton from './Skeleton';
import Card from './Card';

// Lazy load the chart component using Next.js dynamic import
// Ensure it only loads on client side
const TrendChart = dynamic(
  () => import('./TrendChart'),
  {
    loading: () => (
      <div className="h-[300px] w-full">
        <Skeleton className="h-full w-full" />
      </div>
    ),
    ssr: false, // Disable SSR for charts (client-only)
  }
);

interface TrendDataPoint {
  period: string;
  month_name: string;
  year: number;
  month: number;
  [key: string]: any;
}

interface LazyTrendChartProps {
  title: string;
  data: TrendDataPoint[];
  dataKey: string;
  formattedDataKey: string;
  deltaKey?: string;
  color: string;
  locale: Locale;
}

export default function LazyTrendChart({
  title,
  data,
  dataKey,
  formattedDataKey,
  deltaKey,
  color,
  locale,
}: LazyTrendChartProps) {
  // Transform data to match TrendChart expected format
  const transformedData = data.map((point) => {
    const rawValue = dataKey.split('.').reduce((obj: any, key) => obj?.[key], point) || 0;
    const formattedValue = formattedDataKey.split('.').reduce((obj: any, key) => obj?.[key], point) || '—';
    const delta = deltaKey ? deltaKey.split('.').reduce((obj: any, key) => obj?.[key], point) : null;

    return {
      period: point.period || `${point.month_name} ${point.year}`,
      month_name: point.month_name || '',
      year: point.year,
      month: point.month,
      value: {
        raw: rawValue,
        formatted: formattedValue,
        delta: delta ? {
          value: delta.value || null,
          percentage: delta.percentage || null,
          formatted: delta.formatted || '—',
        } : null,
      },
    };
  });

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <div style={{ minHeight: '300px' }}>
        <TrendChart
          data={transformedData}
          metricKey={dataKey}
          label={title}
          locale={locale}
          height={300}
        />
      </div>
    </Card>
  );
}

