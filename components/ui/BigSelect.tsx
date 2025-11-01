'use client';

import { ReactNode } from 'react';

interface Option {
  value: string;
  label: string;
}

interface BigSelectProps {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: ReactNode;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
}

export default function BigSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  icon,
  className = '',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: BigSelectProps) {
  const selectId = `big-select-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const labelId = `${selectId}-label`;

  return (
    <div className={`space-y-2 ${className}`}>
      <label
        id={labelId}
        htmlFor={selectId}
        className="block text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true">
            {icon}
          </div>
        )}
        <select
          id={selectId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={ariaLabel || label}
          aria-describedby={ariaDescribedBy}
          aria-labelledby={labelId}
          className={`w-full appearance-none bg-white border border-gray-300 rounded-lg px-4 py-3 text-base font-medium text-gray-900 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
            icon ? 'pl-10' : ''
          }`}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div 
          className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400"
          aria-hidden="true"
        >
          ▼
        </div>
      </div>
    </div>
  );
}

