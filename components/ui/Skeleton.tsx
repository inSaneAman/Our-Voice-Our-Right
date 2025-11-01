'use client';

export default function Skeleton({ 
  className = '',
  'aria-label': ariaLabel = 'Loading',
}: { 
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <div
      className={`animate-pulse bg-gray-200 rounded ${className}`}
      aria-label={ariaLabel}
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">{ariaLabel}</span>
    </div>
  );
}

export function MetricTileSkeleton() {
  return (
    <div 
      className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl p-6 shadow-sm border border-primary-200"
      role="status"
      aria-label="Loading metric"
    >
      <div className="flex items-center gap-4">
        <Skeleton className="w-12 h-12 rounded-full" aria-label="Loading icon" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" aria-label="Loading label" />
          <Skeleton className="h-10 w-40" aria-label="Loading value" />
        </div>
      </div>
    </div>
  );
}

export function DistrictCardSkeleton() {
  return (
    <div 
      className="bg-white rounded-xl shadow-md p-6 min-h-[44px]"
      role="status"
      aria-label="Loading district card"
    >
      <div className="space-y-2 text-center">
        <Skeleton className="w-12 h-12 mx-auto rounded-full" aria-label="Loading icon" />
        <Skeleton className="h-6 w-32 mx-auto" aria-label="Loading district name" />
        <Skeleton className="h-4 w-24 mx-auto" aria-label="Loading state name" />
      </div>
    </div>
  );
}

export function BigSelectSkeleton() {
  return (
    <div className="space-y-2" role="status" aria-label="Loading select">
      <Skeleton className="h-4 w-24" aria-label="Loading label" />
      <Skeleton className="h-11 w-full rounded-lg" aria-label="Loading select" />
    </div>
  );
}
