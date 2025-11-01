'use client';

import { useEffect } from 'react';
import ErrorState from '@/components/ui/ErrorState';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Error boundary caught:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <ErrorState
          title="Something went wrong"
          message={error.message || 'An unexpected error occurred'}
          action={{
            label: 'Try again',
            onClick: reset,
          }}
        />
      </div>
    </div>
  );
}

