'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Locale } from '@/lib/i18n';
import { t } from '@/lib/i18n';
import Dialog from './Dialog';
import { glossaryTerms } from '@/lib/glossary-data';

interface GlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: Locale;
  highlightTermId?: string; // Optional term to scroll to/highlight
}

export default function GlossaryModal({ isOpen, onClose, locale, highlightTermId }: GlossaryModalProps) {
  const [highlightedId, setHighlightedId] = useState<string | undefined>(highlightTermId);

  // Scroll to highlighted term when modal opens
  useEffect(() => {
    if (isOpen && highlightTermId) {
      setTimeout(() => {
        const element = document.getElementById(highlightTermId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setHighlightedId(highlightTermId);
          // Remove highlight after 3 seconds
          setTimeout(() => setHighlightedId(undefined), 3000);
        }
      }, 100);
    }
  }, [isOpen, highlightTermId]);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={t('glossaryPage', locale)}
      aria-label={t('glossaryPage', locale)}
    >
      <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
        {glossaryTerms.map((term) => (
          <div
            key={term.id}
            id={term.id}
            className={`flex gap-4 pb-4 border-b border-gray-200 last:border-0 transition-all ${
              highlightedId === term.id ? 'bg-yellow-50 p-3 -m-3 rounded-lg' : ''
            }`}
          >
            <div className="flex-shrink-0 text-3xl" aria-hidden="true">
              {term.icon}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 mb-2">
                {locale === 'hi' ? term.termHi : term.term}
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed mb-3">
                {locale === 'hi' ? term.definitionHi : term.definition}
              </p>
              
              {/* How this helps you */}
              <div className="bg-primary-50 border-l-4 border-primary-500 p-3 rounded-r-lg">
                <h4 className="font-semibold text-primary-900 mb-1 text-xs uppercase tracking-wide">
                  {t('howThisHelps', locale)}
                </h4>
                <p className="text-xs text-gray-800 leading-relaxed">
                  {locale === 'hi' ? term.howItHelpsHi : term.howItHelps}
                </p>
              </div>
            </div>
          </div>
        ))}
        
        {/* Link to full glossary page */}
        <div className="pt-4 border-t border-gray-200">
          <Link
            href="/glossary"
            onClick={onClose}
            className="text-primary-600 hover:text-primary-700 font-medium text-sm inline-flex items-center gap-2 min-h-[44px] px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 rounded"
          >
            <span>{t('viewFullGlossary', locale)}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </Dialog>
  );
}

