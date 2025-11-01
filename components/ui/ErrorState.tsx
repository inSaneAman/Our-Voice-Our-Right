'use client';

import { ReactNode } from 'react';
import { t, Locale } from '@/lib/i18n';
import Button from './Button';

interface ErrorStateProps {
  title?: string;
  message?: string;
  icon?: ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  locale?: Locale;
  className?: string;
}

export default function ErrorState({
  title,
  message,
  icon,
  action,
  locale = 'en',
  className = '',
}: ErrorStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center ${className}`}
      role="alert"
      aria-live="polite"
    >
      {icon && (
        <div className="mb-4 text-6xl" aria-hidden="true">
          {icon}
        </div>
      )}
      <h3 className="text-xl font-semibold text-gray-900 mb-2">
        {title || t('error', locale)}
      </h3>
      {message && (
        <p className="text-gray-600 mb-6 max-w-md" aria-label={`Error message: ${message}`}>
          {message}
        </p>
      )}
      {action && (
        <Button
          onClick={action.onClick}
          variant="primary"
          aria-label={`Action: ${action.label}`}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}

