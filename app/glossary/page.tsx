'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card';
import LanguageToggle from '@/components/ui/LanguageToggle';
import { t, Locale } from '@/lib/i18n';
import { glossaryTerms } from '@/lib/glossary-data';

export default function GlossaryPage() {
  const [locale, setLocale] = useState<Locale>('en');

  useEffect(() => {
    const savedLocale = localStorage.getItem('locale') as Locale;
    if (savedLocale === 'en' || savedLocale === 'hi') {
      setLocale(savedLocale);
    }
  }, []);

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
              {t('glossaryPage', locale)}
            </h1>
            <p className="text-gray-600 text-lg">
              {locale === 'hi' 
                ? 'MGNREGA मेट्रिक्स को समझें - सरल भाषा में'
                : 'Understanding MGNREGA metrics in simple language'}
            </p>
          </div>
          <LanguageToggle />
        </div>

        <Link
          href="/"
          className="text-primary-600 hover:text-primary-700 underline text-sm font-medium inline-flex items-center gap-1 min-h-[44px] px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 rounded"
        >
          <span>←</span>
          <span>{t('back', locale)}</span>
        </Link>
      </div>

      {/* Glossary Terms */}
      <div className="space-y-6">
        {glossaryTerms.map((term) => (
          <Card
            key={term.id}
            className="p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex gap-4">
              <div className="flex-shrink-0 text-4xl" aria-hidden="true">
                {term.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-3">
                  {locale === 'hi' ? term.termHi : term.term}
                </h2>
                
                <div className="space-y-4">
                  {/* Definition */}
                  <div>
                    <p className="text-base text-gray-700 leading-relaxed">
                      {locale === 'hi' ? term.definitionHi : term.definition}
                    </p>
                  </div>

                  {/* How this helps you */}
                  <div className="bg-primary-50 border-l-4 border-primary-500 p-4 rounded-r-lg">
                    <h3 className="font-semibold text-primary-900 mb-2 text-sm uppercase tracking-wide">
                      {t('howThisHelps', locale)}
                    </h3>
                    <p className="text-sm text-gray-800 leading-relaxed">
                      {locale === 'hi' ? term.howItHelpsHi : term.howItHelps}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Footer Note */}
      <div className="mt-12 p-6 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-sm text-gray-600 text-center leading-relaxed">
          {locale === 'hi' 
            ? 'यह जानकारी आपको MGNREGA डेटा को बेहतर तरीके से समझने में मदद करती है। अगर आपके पास प्रश्न हैं, तो कृपया अपने जिला प्रशासन से संपर्क करें।'
            : 'This information helps you understand MGNREGA data better. If you have questions, please contact your district administration.'}
        </p>
      </div>
    </div>
  );
}

