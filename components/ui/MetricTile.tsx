'use client';

import { ReactNode } from 'react';
import { formatIndianNumber } from '@/lib/format';

interface MetricTileProps {
  label: string;
  value: number | null | undefined;
  icon?: ReactNode;
  unit?: string;
  delta?: {
    value: number | null;
    percentage: number | null;
    formatted: string;
  };
  className?: string;
  'aria-label'?: string;
}

export default function MetricTile({
  label,
  value,
  icon,
  unit,
  delta,
  className = '',
  'aria-label': ariaLabel,
}: MetricTileProps) {
  const formatted = formatIndianNumber(value);
  const displayValue = formatted.unit 
    ? `${formatted.value} ${formatted.unit}`
    : formatted.formatted;

  return (
    <div
      className={`bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl p-6 shadow-sm border border-primary-200 ${className}`}
      role="region"
      aria-label={ariaLabel || `${label}: ${displayValue}`}
    >
      <div className="flex items-start gap-4">
        {icon && (
          <div className="flex-shrink-0 text-primary-600" aria-hidden="true">
            {icon}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-600 mb-2" aria-label={`Label: ${label}`}>
            {label}
          </p>
          <div className="space-y-1">
            <p 
              className="text-3xl font-bold text-gray-900 tabular-nums" 
              aria-label={`Value: ${displayValue}${unit ? ` ${unit}` : ''}`}
            >
              {displayValue}
              {unit && <span className="text-xl ml-1">{unit}</span>}
            </p>
            {delta && delta.formatted !== '-' && (
              <div 
                className={`text-sm font-medium ${
                  delta.percentage && delta.percentage >= 0 
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}
                aria-label={`Change: ${delta.formatted}`}
              >
                {delta.formatted}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

