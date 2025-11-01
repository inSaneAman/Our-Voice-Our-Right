'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Dot } from 'recharts';
import { Locale } from '@/lib/i18n';

interface TrendDataPoint {
  period: string;
  month_name: string;
  year: number;
  month: number;
  value: {
    raw: number;
    formatted: string;
    delta?: {
      value: number | null;
      percentage: number | null;
      formatted: string;
    } | null;
  };
}

interface TrendChartProps {
  data: TrendDataPoint[];
  metricKey: string;
  label: string;
  locale: Locale;
  height?: number;
}

export default function TrendChart({
  data,
  metricKey,
  label,
  locale,
  height = 300,
}: TrendChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-gray-500">
        <p>{locale === 'hi' ? 'कोई डेटा नहीं' : 'No data available'}</p>
      </div>
    );
  }

  // Prepare data for Recharts (needs array of objects with named fields)
  const chartData = data.map((point) => ({
    period: point.period,
    month: point.month_name,
    value: point.value.raw || 0,
    formatted: point.value.formatted,
    delta: point.value.delta,
  }));

  // Format Y-axis values based on metric type
  const formatYAxis = (value: number) => {
    if (value >= 10000000) {
      return `${(value / 10000000).toFixed(1)}Cr`;
    }
    if (value >= 100000) {
      return `${(value / 100000).toFixed(1)}L`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return value.toString();
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 mb-1">{label}</p>
          <p className="text-lg font-bold text-primary-600">
            {data.formatted}
          </p>
          {data.delta && data.delta.formatted !== '-' && (
            <p className={`text-xs mt-1 ${
              data.delta.percentage && data.delta.percentage >= 0
                ? 'text-green-600'
                : 'text-red-600'
            }`}>
              {data.delta.formatted}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  // Custom dot for hover
  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    return (
      <Dot
        cx={cx}
        cy={cy}
        r={4}
        fill="#0ea5e9"
        stroke="#fff"
        strokeWidth={2}
        className="transition-all hover:r-6"
      />
    );
  };

  return (
    <div className="w-full" style={{ height: `${height}px` }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="month"
            stroke="#6b7280"
            fontSize={12}
            tick={{ fill: '#6b7280' }}
            angle={-45}
            textAnchor="end"
            height={60}
          />
          <YAxis
            stroke="#6b7280"
            fontSize={12}
            tick={{ fill: '#6b7280' }}
            tickFormatter={formatYAxis}
            width={60}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#0ea5e9"
            strokeWidth={2}
            dot={<CustomDot />}
            activeDot={{ r: 6, fill: '#0284c7' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

