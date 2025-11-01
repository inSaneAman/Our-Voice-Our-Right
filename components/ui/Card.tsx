'use client';

import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  role?: string;
  'aria-label'?: string;
}

export default function Card({ 
  children, 
  className = '', 
  onClick,
  role,
  'aria-label': ariaLabel,
}: CardProps) {
  const isClickable = !!onClick;
  const Tag = isClickable ? 'button' : 'div';
  
  return (
    <Tag
      onClick={onClick}
      role={role || (isClickable ? 'button' : undefined)}
      aria-label={ariaLabel}
      tabIndex={isClickable ? 0 : undefined}
      className={`bg-white rounded-xl shadow-md p-6 ${
        isClickable 
          ? 'cursor-pointer hover:shadow-lg transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 min-h-[44px]' 
          : ''
      } ${className}`}
    >
      {children}
    </Tag>
  );
}
