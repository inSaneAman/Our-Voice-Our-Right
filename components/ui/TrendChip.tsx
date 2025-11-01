'use client';

interface TrendChipProps {
  value: number;
  percentage: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function TrendChip({
  value,
  percentage,
  label,
  size = 'md',
  className = '',
}: TrendChipProps) {
  const isPositive = percentage >= 0;
  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1.5',
    lg: 'text-base px-4 py-2',
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${
        isPositive 
          ? 'bg-green-100 text-green-700' 
          : 'bg-red-100 text-red-700'
      } ${sizeClasses[size]} ${className}`}
      role="status"
      aria-label={`${label || 'Trend'}: ${isPositive ? 'increase' : 'decrease'} of ${Math.abs(percentage).toFixed(2)}%`}
    >
      <span aria-hidden="true">{isPositive ? '↑' : '↓'}</span>
      <span className="tabular-nums">{Math.abs(percentage).toFixed(1)}%</span>
      {label && <span className="sr-only">{label}</span>}
    </div>
  );
}

