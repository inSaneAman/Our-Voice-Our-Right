export function formatNumber(value: number | null | undefined, locale: string = 'en-IN'): string {
  if (value === null || value === undefined) return '-';
  return value.toLocaleString(locale);
}

/**
 * Format number in Indian numbering system: 1,23,456 (thousands separated every 2 digits after first 3)
 */
export function formatIndianNumberWithCommas(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return '-';
  
  const numStr = Math.abs(value).toString();
  const sign = value < 0 ? '-' : '';
  
  if (numStr.length <= 3) {
    return sign + numStr;
  }
  
  // Indian numbering: first 3 digits, then groups of 2
  let result = numStr.slice(-3); // Last 3 digits
  let remaining = numStr.slice(0, -3);
  
  while (remaining.length > 0) {
    result = remaining.slice(-2) + ',' + result;
    remaining = remaining.slice(0, -2);
  }
  
  return sign + result;
}

export function formatCurrency(value: number | null | undefined, locale: string = 'en-IN'): string {
  if (value === null || value === undefined) return '-';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(date: Date | string, locale: string = 'en-IN'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}

export function formatMonth(month: number, locale: string = 'en'): string {
  const months = locale === 'hi'
    ? [
        'जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
        'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'
      ]
    : [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
  return months[month - 1] || String(month);
}

export function formatYearMonth(year: number, month: number, locale: string = 'en'): string {
  return `${formatMonth(month, locale)} ${year}`;
}

/**
 * Format number in Indian numbering system (lakh/crore with unit suffix)
 * 1 lakh = 100,000
 * 1 crore = 10,000,000
 */
export function formatIndianNumber(value: number | null | undefined): {
  value: string;
  unit: string;
  raw: number;
  formatted: string; // Full formatted string with unit
} {
  if (value === null || value === undefined || isNaN(value)) {
    return { value: '-', unit: '', raw: 0, formatted: '-' };
  }

  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  
  if (absValue >= 10000000) {
    // Crore
    const crores = absValue / 10000000;
    const formatted = `${sign}${crores.toFixed(2)} Cr`;
    return {
      value: crores.toFixed(2),
      unit: 'Cr',
      raw: value,
      formatted,
    };
  } else if (absValue >= 100000) {
    // Lakh
    const lakhs = absValue / 100000;
    const formatted = `${sign}${lakhs.toFixed(2)} L`;
    return {
      value: lakhs.toFixed(2),
      unit: 'L',
      raw: value,
      formatted,
    };
  } else if (absValue >= 1000) {
    // Thousand
    const thousands = absValue / 1000;
    const formatted = `${sign}${thousands.toFixed(2)} K`;
    return {
      value: thousands.toFixed(2),
      unit: 'K',
      raw: value,
      formatted,
    };
  } else {
    const formatted = formatIndianNumberWithCommas(value);
    return {
      value: absValue.toFixed(0),
      unit: '',
      raw: value,
      formatted,
    };
  }
}

/**
 * Format currency in Indian numbering system
 */
export function formatIndianCurrency(value: number | null | undefined): string {
  const formatted = formatIndianNumber(value);
  if (formatted.value === '-') return '-';
  if (formatted.unit) {
    return `₹${formatted.formatted}`;
  }
  return `₹${formatted.formatted}`;
}

/**
 * Calculate percentage change (delta)
 */
export function calculateDelta(current: number | null | undefined, previous: number | null | undefined): {
  value: number | null;
  percentage: number | null;
  formatted: string;
} {
  if (current === null || current === undefined || previous === null || previous === undefined || previous === 0) {
    return {
      value: null,
      percentage: null,
      formatted: '-',
    };
  }

  const delta = current - previous;
  const percentage = (delta / previous) * 100;

  return {
    value: delta,
    percentage,
    formatted: `${delta >= 0 ? '+' : ''}${percentage.toFixed(2)}%`,
  };
}

/**
 * Calculate data freshness (time since update)
 */
export function calculateFreshness(updatedAt: Date | string | undefined): {
  age: string;
  hours: number;
  isFresh: boolean;
} {
  if (!updatedAt) {
    return {
      age: 'Unknown',
      hours: Infinity,
      isFresh: false,
    };
  }

  const updated = typeof updatedAt === 'string' ? new Date(updatedAt) : updatedAt;
  const now = new Date();
  const diffMs = now.getTime() - updated.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  let age: string;
  if (diffHours < 1) {
    const minutes = Math.floor(diffMs / (1000 * 60));
    age = `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
  } else if (diffHours < 24) {
    const hours = Math.floor(diffHours);
    age = `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  } else {
    const days = Math.floor(diffHours / 24);
    age = `${days} day${days !== 1 ? 's' : ''} ago`;
  }

  return {
    age,
    hours: diffHours,
    isFresh: diffHours < 24, // Fresh if less than 24 hours old
  };
}
