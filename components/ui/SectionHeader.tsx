'use client';

import { ReactNode } from 'react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
  titleClassName?: string;
  level?: 1 | 2 | 3;
}

export default function SectionHeader({
  title,
  subtitle,
  action,
  icon,
  className = '',
  titleClassName = 'text-gray-900',
  level = 2,
}: SectionHeaderProps) {
  const HeadingTag = `h${level}` as 'h1' | 'h2' | 'h3';

  return (
    <header className={`flex items-start justify-between gap-4 mb-6 ${className}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-2">
          {icon && (
            <div className="flex-shrink-0 text-primary-600" aria-hidden="true">
              {icon}
            </div>
          )}
          <HeadingTag className={`text-2xl font-bold ${titleClassName}`}>
            {title}
          </HeadingTag>
        </div>
        {subtitle && (
          <p className="text-sm text-gray-600 ml-0" aria-label={`Subtitle: ${subtitle}`}>
            {subtitle}
          </p>
        )}
      </div>
      {action && (
        <div className="flex-shrink-0" aria-label="Section actions">
          {action}
        </div>
      )}
    </header>
  );
}

