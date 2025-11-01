'use client';

import { useState, useEffect } from 'react';
import { Locale } from '@/lib/i18n';

export default function LanguageToggle() {
  const [locale, setLocale] = useState<Locale>('en');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    try {
      const saved = localStorage.getItem('locale') as Locale;
      if (saved && (saved === 'en' || saved === 'hi')) {
        setLocale(saved);
      }
    } catch (e) {
      console.warn('Failed to load locale from localStorage:', e);
    }

    const handleLocaleChange = (e: CustomEvent) => {
      setLocale(e.detail);
    };
    window.addEventListener('localechange', handleLocaleChange as EventListener);
    return () => window.removeEventListener('localechange', handleLocaleChange as EventListener);
  }, []);

  const toggle = () => {
    const newLocale = locale === 'en' ? 'hi' : 'en';
    setLocale(newLocale);
    localStorage.setItem('locale', newLocale);
    window.dispatchEvent(new CustomEvent('localechange', { detail: newLocale }));
  };

  return (
    <button
      onClick={toggle}
      className="fixed top-4 right-4 z-50 bg-primary-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-primary-700 transition-colors flex items-center gap-2 min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
      aria-label={locale === 'en' ? 'Switch to Hindi' : 'Switch to English'}
      aria-pressed={locale === 'hi'}
    >
      <span className="text-lg font-semibold" aria-hidden="true">
        {locale === 'en' ? 'हिं' : 'EN'}
      </span>
      <span className="sr-only">{locale === 'en' ? 'Hindi' : 'English'}</span>
    </button>
  );
}
