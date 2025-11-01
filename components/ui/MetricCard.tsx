'use client';

import { t } from '@/lib/i18n';
import { Locale } from '@/lib/i18n';

interface MetricCardProps {
  label: string;
  value: number | string;
  icon?: React.ReactNode;
  locale?: Locale;
}

export default function MetricCard({ label, value, icon, locale = 'en' }: MetricCardProps) {
  const formattedValue = typeof value === 'number' 
    ? value.toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN')
    : value;

  return (
    <div className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl p-6 shadow-sm border border-primary-200">
      <div className="flex items-center gap-4">
        {icon && (
          <div className="flex-shrink-0 icon-large text-primary-600">
            {icon}
          </div>
        )}
        <div className="flex-1">
          <p className="text-sm text-gray-600 mb-1 font-medium">
            {label}
          </p>
          <p className="text-3xl font-bold text-gray-900">
            {formattedValue || t('noData', locale)}
          </p>
        </div>
      </div>
    </div>
  );
}

