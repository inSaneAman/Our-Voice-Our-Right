'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { t, Locale } from '@/lib/i18n';
import { getLastViewedDashboard, getDashboardSnapshot } from '@/lib/offline-storage';
import Card from '@/components/ui/Card';
import MetricTile from '@/components/ui/MetricTile';
import TrendChip from '@/components/ui/TrendChip';
import LanguageToggle from '@/components/ui/LanguageToggle';
import Skeleton from '@/components/ui/Skeleton';
import { formatMonth } from '@/lib/format';

export default function OfflinePage() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>('en');
  const [isOnline, setIsOnline] = useState(false);
  const [lastViewed, setLastViewed] = useState<{
    stateCode: string;
    districtCode: string;
    districtName: string;
  } | null>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('locale') as Locale;
    if (saved) setLocale(saved);

    const checkOnline = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      if (online) {
        // Redirect after a brief delay to allow network to stabilize
        setTimeout(() => {
          if (lastViewed) {
            router.push(`/dashboard/${lastViewed.stateCode}/${lastViewed.districtCode}`);
          } else {
            router.push('/');
          }
        }, 500);
      }
    };
    
    checkOnline();
    window.addEventListener('online', checkOnline);
    window.addEventListener('offline', checkOnline);

    return () => {
      window.removeEventListener('online', checkOnline);
      window.removeEventListener('offline', checkOnline);
    };
  }, [router, lastViewed]);

  useEffect(() => {
    async function loadLastViewed() {
      try {
        const last = await getLastViewedDashboard();
        if (last) {
          setLastViewed(last);
          
          // Try to load dashboard snapshot
          const snapshot = await getDashboardSnapshot(last.stateCode, last.districtCode);
          if (snapshot) {
            setDashboardData({
              currentMetrics: snapshot.currentMetrics,
              trendsData: snapshot.trendsData,
            });
          }
        }
      } catch (err) {
        console.error('Failed to load last viewed dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    
    loadLastViewed();
  }, []);

  // Prepare metric cards
  const metricCards = dashboardData?.currentMetrics ? [
    {
      key: 'avg_days',
      label: locale === 'hi' ? 'काम के दिन' : 'Avg Days of Work per HH',
      icon: '📅',
      value: dashboardData.currentMetrics.metrics?.avg_days_employment?.raw || 0,
      formatted: dashboardData.currentMetrics.metrics?.avg_days_employment?.formatted || '—',
    },
    {
      key: 'wage_expenditure',
      label: locale === 'hi' ? 'मजदूरी खर्च' : 'Wage Expenditure',
      icon: '💰',
      value: dashboardData.currentMetrics.metrics?.wage_expenditure?.raw || 0,
      formatted: dashboardData.currentMetrics.metrics?.wage_expenditure?.formatted || '—',
    },
    {
      key: 'persondays',
      label: locale === 'hi' ? 'कुल काम' : 'Persondays',
      icon: '👥',
      value: dashboardData.currentMetrics.metrics?.persondays_generated?.raw || 0,
      formatted: dashboardData.currentMetrics.metrics?.persondays_generated?.formatted || '—',
    },
    {
      key: 'households',
      label: locale === 'hi' ? 'रोज़गार मिला' : 'Households Provided Work',
      icon: '🏠',
      value: dashboardData.currentMetrics.metrics?.households_provided?.raw || 0,
      formatted: dashboardData.currentMetrics.metrics?.households_provided?.formatted || '—',
    },
  ] : [];

  if (loading) {
    return (
      <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">{t('offline', locale)}</h1>
          <LanguageToggle />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  // If we have last viewed dashboard data, show it
  if (lastViewed && dashboardData) {
    return (
      <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
        {/* Offline Banner */}
        <div className="mb-4 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded-lg">
          <div className="flex items-start gap-2">
            <span className="text-xl" aria-hidden="true">⚠️</span>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">
                {t('offline', locale)}
              </h3>
              <p className="text-sm text-gray-700">
                {locale === 'hi' 
                  ? 'आप ऑफलाइन हैं। नीचे कैश्ड डेटा दिखाया जा रहा है।'
                  : 'You are offline. Showing cached data below.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
              {lastViewed.districtName}
            </h1>
            <p className="text-gray-600">
              {dashboardData.currentMetrics.period || 
               `${formatMonth(dashboardData.currentMetrics.month)} ${dashboardData.currentMetrics.year}`}
            </p>
          </div>
          <LanguageToggle />
        </div>

        {/* Key Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {metricCards.map((card) => (
            <Card key={card.key} className="p-6">
              <div className="text-3xl mb-4" aria-hidden="true">
                {card.icon}
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">
                {card.label}
              </p>
              <p className="text-3xl md:text-4xl font-bold text-gray-900 tabular-nums">
                {card.formatted}
              </p>
            </Card>
          ))}
        </div>

        <Card className="p-4 bg-gray-50 border-gray-200">
          <p className="text-xs text-gray-600 mb-2">
            {locale === 'hi'
              ? 'यह डेटा ऑफलाइन कैश से लोड किया गया है। जब आप ऑनलाइन होंगे, तो नवीनतम डेटा स्वचालित रूप से अपडेट हो जाएगा।'
              : 'This data was loaded from offline cache. When you come back online, the latest data will be automatically updated.'}
          </p>
        </Card>

        <div className="mt-8 text-center">
          <button
            onClick={() => {
              if (lastViewed) {
                router.push(`/dashboard/${lastViewed.stateCode}/${lastViewed.districtCode}`);
              } else {
                router.push('/');
              }
            }}
            className="bg-primary-600 text-white px-6 py-3 rounded-lg shadow-md hover:bg-primary-700 transition-colors min-h-[44px]"
          >
            {t('tryAgain', locale)}
          </button>
        </div>
      </div>
    );
  }

  // No cached data - show basic offline message
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="mb-6">
          <div className="text-6xl mb-4">📡</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t('offline', locale)}
          </h1>
          <p className="text-gray-600">
            {t('offlineMessage', locale)}
          </p>
        </div>
        <button
          onClick={() => router.push('/')}
          className="bg-primary-600 text-white px-6 py-3 rounded-lg shadow-md hover:bg-primary-700 transition-colors min-h-[44px]"
        >
          {t('tryAgain', locale)}
        </button>
      </div>
    </div>
  );
}
