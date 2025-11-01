'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Card from '@/components/ui/Card';
import MetricTile from '@/components/ui/MetricTile';
import TrendChip from '@/components/ui/TrendChip';
import LanguageToggle from '@/components/ui/LanguageToggle';
import SectionHeader from '@/components/ui/SectionHeader';
import ErrorState from '@/components/ui/ErrorState';
import Skeleton from '@/components/ui/Skeleton';
import ComparisonPanel from '@/components/ui/ComparisonPanel';
import GlossaryModal from '@/components/ui/GlossaryModal';
import ShareButtons from '@/components/ui/ShareButtons';
import LazyTrendChart from '@/components/ui/LazyTrendChart';
import { t, Locale } from '@/lib/i18n';
import { saveDashboardSnapshot, saveLastViewedDashboard } from '@/lib/offline-storage';
import { formatMonth } from '@/lib/format';
import { listenForDataRefresh, refreshDashboardData, sendLastViewedToServiceWorker } from '@/lib/pwa-sync';
import Toast from '@/components/ui/Toast';

interface PageProps {
  params: {
    state: string;
    district: string;
  };
}

// Force dynamic rendering - this is a client component that fetches data
export const dynamic = 'force-dynamic';

export default function DistrictDashboardPage({ params }: PageProps) {
  const { state: stateCode, district: districtCode } = params;
  const router = useRouter();

  const [locale, setLocale] = useState<Locale>('en');
  const [currentMetrics, setCurrentMetrics] = useState<any>(null);
  const [trendsData, setTrendsData] = useState<any>(null);
  const [districtName, setDistrictName] = useState<string>('');
  const [trendMonths, setTrendMonths] = useState<12 | 24>(24);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [dataSource, setDataSource] = useState<'database' | 'snapshot'>('database');
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [highlightGlossaryTerm, setHighlightGlossaryTerm] = useState<string | undefined>(undefined);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load locale from localStorage
  useEffect(() => {
    const savedLocale = localStorage.getItem('locale') as Locale;
    if (savedLocale === 'en' || savedLocale === 'hi') {
      setLocale(savedLocale);
    }
    const handleLocaleChange = (e: CustomEvent) => {
      setLocale(e.detail);
    };
    window.addEventListener('localechange', handleLocaleChange as EventListener);
    return () => window.removeEventListener('localechange', handleLocaleChange as EventListener);
  }, []);

  // Background sync - listen for data refresh notifications
  useEffect(() => {
    const cleanup = listenForDataRefresh((refreshedStateCode, refreshedDistrictCode) => {
      if (refreshedStateCode === stateCode && refreshedDistrictCode === districtCode) {
        setToastMessage(t('dataUpdated', locale));
        setShowToast(true);
        setIsRefreshing(true);
        
        // Reload dashboard data
        window.location.reload();
      }
    });

    return cleanup;
  }, [stateCode, districtCode, locale]);

  // Handle online event - refresh data when back online
  useEffect(() => {
    let wasOffline = !navigator.onLine;

    const handleOnline = async () => {
      if (wasOffline) {
        wasOffline = false;
        
        // Small delay to ensure network is stable
        setTimeout(async () => {
          setIsRefreshing(true);
          const success = await refreshDashboardData(stateCode, districtCode);
          
          if (success) {
            setToastMessage(t('dataUpdated', locale));
            setShowToast(true);
            
            // Reload to show fresh data
            setTimeout(() => {
              window.location.reload();
            }, 500);
          }
          
          setIsRefreshing(false);
        }, 1000);
      }
    };

    const handleOffline = () => {
      wasOffline = true;
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [stateCode, districtCode, locale]);

  // Send last viewed info to service worker for background sync
  useEffect(() => {
    if (districtName && stateCode && districtCode) {
      sendLastViewedToServiceWorker(stateCode, districtCode);
    }
  }, [stateCode, districtCode, districtName]);

  // Track pageview
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Dynamically import to avoid SSR issues
    const trackPageview = async () => {
      try {
        const analyticsModule = await import('@/lib/analytics');
        if (analyticsModule?.trackPageview && typeof analyticsModule.trackPageview === 'function') {
          analyticsModule.trackPageview(`/dashboard/${stateCode}/${districtCode}`);
        }
      } catch (err) {
        // Silently fail if analytics isn't available
        // Don't log in production to avoid console noise
        if (process.env.NODE_ENV === 'development') {
          console.warn('Analytics tracking unavailable:', err);
        }
      }
    };
    
    trackPageview();
  }, [stateCode, districtCode]);

  // Fetch latest metrics and trends
  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true);
      setError(null);

      try {
        // Get current date to find latest month
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth() + 1;

        // Try to get latest month's data (might not exist, so try previous months)
        let latestMetric = null;
        let monthToTry = currentMonth;
        let yearToTry = currentYear;

        // Try up to 24 months back (2 years)
        for (let i = 0; i < 24; i++) {
          try {
            const response = await fetch(
              `/api/metrics/${stateCode}/${districtCode}/${yearToTry}/${monthToTry}`
            );
            if (response.ok) {
              const responseData = await response.json();
              latestMetric = responseData.data || responseData;
              
              // Check for warnings
              if (responseData.warnings) {
                setWarnings(prev => [...prev, ...responseData.warnings]);
              }
              if (responseData.source === 'snapshot') {
                setDataSource('snapshot');
              }
              break;
            }
          } catch (e) {
            // Continue to next month
          }

          monthToTry--;
          if (monthToTry < 1) {
            monthToTry = 12;
            yearToTry--;
          }
        }

        // If still no data, try fetching trends to get any available data
        if (!latestMetric) {
          try {
            const trendsResponse = await fetch(
              `/api/metrics/trends/${stateCode}/${districtCode}?months=24`
            );
            
            if (trendsResponse.ok) {
              const trends = await trendsResponse.json();
              if (trends.data && trends.data.length > 0) {
                // Use latest from trends
                const latestTrend = trends.data[trends.data.length - 1];
                const metricResponse = await fetch(
                  `/api/metrics/${stateCode}/${districtCode}/${latestTrend.year}/${latestTrend.month}`
                );
                if (metricResponse.ok) {
                  const metricData = await metricResponse.json();
                  latestMetric = metricData.data || metricData;
                  
                  // Check for warnings
                  if (metricData.warnings) {
                    setWarnings(prev => [...prev, ...metricData.warnings]);
                  }
                  if (metricData.source === 'snapshot') {
                    setDataSource('snapshot');
                    setWarnings(prev => [...prev, 'Using cached snapshot data. Database may be unavailable.']);
                  }
                }
              }
            }
          } catch (trendsError) {
            console.warn('Failed to fetch trends:', trendsError);
          }
        }

        if (!latestMetric) {
          throw new Error('No data available for this district. Please check the district code or sync data.');
        }

        // Handle response structure (may be wrapped in 'data' field)
        const metricData = latestMetric.data || latestMetric;
        setCurrentMetrics(metricData);
        setDistrictName(metricData.district_name || '');
        
        // Check for warnings in latest metric response
        if (latestMetric.warnings) {
          setWarnings(prev => [...prev, ...latestMetric.warnings]);
        }
        if (latestMetric.source === 'snapshot') {
          setDataSource('snapshot');
        }

        // Fetch trends data
        const trendsResponse = await fetch(
          `/api/metrics/trends/${stateCode}/${districtCode}?months=${trendMonths}`
        );

        let trends: { data?: any[]; warnings?: string[]; source?: string } | null = null;
        if (trendsResponse.ok) {
          trends = await trendsResponse.json();
          setTrendsData(trends);
          
          // Check for warnings in trends
          if (trends && trends.warnings && Array.isArray(trends.warnings)) {
            const warningsArray = trends.warnings;
            setWarnings(prev => [...prev, ...warningsArray]);
          }
          if (trends?.source === 'snapshot') {
            setDataSource('snapshot');
          }
        }

        // Save to offline storage
        if (latestMetric && trends) {
          await saveDashboardSnapshot(
            stateCode,
            districtCode,
            latestMetric.district_name,
            latestMetric,
            trends
          );
        }

        // Save as last viewed
        saveLastViewedDashboard(stateCode, districtCode, latestMetric.district_name);

      } catch (err: any) {
        console.error('Failed to load dashboard:', err);
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [stateCode, districtCode, trendMonths]);

  // Calculate month-over-month deltas for current metrics
  const calculateMoMDelta = (currentValue: number, metricKey: string, trends: any[]): { value: number | null; percentage: number | null; formatted: string } | null => {
    if (!trends || trends.length < 2) return null;

    const previous = trends[trends.length - 2];
    if (!previous) return null;

    let prevValue = 0;
    if (metricKey === 'avg_days') {
      prevValue = previous.avg_days_employment?.raw || 0;
    } else if (metricKey === 'wage_expenditure') {
      prevValue = previous.total_expenditure?.raw || 0;
    } else if (metricKey === 'persondays') {
      prevValue = previous.persondays_generated?.raw || 0;
    } else if (metricKey === 'households') {
      prevValue = previous.households_provided?.raw || 0;
    }

    if (prevValue === 0) return null;

    const delta = currentValue - prevValue;
    const percentage = (delta / prevValue) * 100;

    const sign = delta >= 0 ? '+' : '';
    return {
      value: delta,
      percentage,
      formatted: `${sign}${percentage.toFixed(1)}%`,
    };
  };

  // Prepare metric cards data
  const metricCards = useMemo(() => {
    if (!currentMetrics || !trendsData?.data) return [];

    const latestTrend = trendsData.data[trendsData.data.length - 1];
    const prevTrend = trendsData.data[trendsData.data.length - 2];

    return [
      {
        key: 'avg_days',
        label: locale === 'hi' ? 'काम के दिन' : 'Avg Days of Work per HH',
        icon: '📅',
        value: currentMetrics.metrics?.avg_days_employment?.raw || 0,
        formatted: currentMetrics.metrics?.avg_days_employment?.formatted || '—',
        delta: prevTrend ? calculateMoMDelta(
          currentMetrics.metrics?.avg_days_employment?.raw || 0,
          'avg_days',
          trendsData.data
        ) : null,
        glossaryId: 'avg-days-work',
      },
      {
        key: 'wage_expenditure',
        label: locale === 'hi' ? 'मजदूरी खर्च' : 'Wage Expenditure',
        icon: '💰',
        value: currentMetrics.metrics?.wage_expenditure?.raw || 0,
        formatted: currentMetrics.metrics?.wage_expenditure?.formatted || '—',
        delta: prevTrend ? calculateMoMDelta(
          currentMetrics.metrics?.wage_expenditure?.raw || 0,
          'wage_expenditure',
          trendsData.data
        ) : null,
        glossaryId: 'wage-expenditure',
      },
      {
        key: 'persondays',
        label: locale === 'hi' ? 'कुल काम' : 'Persondays',
        icon: '👥',
        value: currentMetrics.metrics?.persondays_generated?.raw || 0,
        formatted: currentMetrics.metrics?.persondays_generated?.formatted || '—',
        delta: prevTrend ? calculateMoMDelta(
          currentMetrics.metrics?.persondays_generated?.raw || 0,
          'persondays',
          trendsData.data
        ) : null,
        glossaryId: 'persondays',
      },
      {
        key: 'households',
        label: locale === 'hi' ? 'रोज़गार मिला' : 'Households Provided Work',
        icon: '🏠',
        value: currentMetrics.metrics?.households_provided?.raw || 0,
        formatted: currentMetrics.metrics?.households_provided?.formatted || '—',
        delta: prevTrend ? calculateMoMDelta(
          currentMetrics.metrics?.households_provided?.raw || 0,
          'households',
          trendsData.data
        ) : null,
        glossaryId: 'households-provided',
      },
    ];
  }, [currentMetrics, trendsData, locale]);

  if (loading) {
    return (
      <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
        <div className="mb-6">
          <Skeleton className="h-12 w-64 mb-4" />
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
        <Skeleton className="h-96 mb-8" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
        <ErrorState
          title={t('error', locale)}
          message={error}
          action={{
            label: locale === 'hi' ? 'फिर से कोशिश करें' : 'Try again',
            onClick: () => window.location.reload(),
          }}
          locale={locale}
        />
      </div>
    );
  }

  if (!currentMetrics) {
    return (
      <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
        <ErrorState
          title={t('noData', locale)}
          message={locale === 'hi' 
            ? 'इस जिले के लिए कोई डेटा उपलब्ध नहीं है'
            : 'No data available for this district'}
          action={{
            label: locale === 'hi' ? 'फिर से कोशिश करें' : 'Try again',
            onClick: () => window.location.reload(),
          }}
          locale={locale}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      {/* Warnings Banner */}
      {(warnings.length > 0 || dataSource === 'snapshot') && (
        <div className={`mb-4 p-4 rounded-lg border-l-4 ${
          dataSource === 'snapshot' 
            ? 'bg-yellow-50 border-yellow-400' 
            : 'bg-blue-50 border-blue-400'
        }`}>
          <div className="flex items-start gap-2">
            <span className="text-xl" aria-hidden="true">
              {dataSource === 'snapshot' ? '⚠️' : 'ℹ️'}
            </span>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">
                {dataSource === 'snapshot' 
                  ? t('cachedData', locale)
                  : t('dataNotice', locale)}
              </h3>
              <ul className="text-sm text-gray-700 space-y-1">
                {warnings.map((warning, idx) => (
                  <li key={idx}>• {warning}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Header - Wrapped for screenshot generation */}
      <div id="dashboard-top-section" className="mb-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-300 mb-2">
              {districtName}
            </h1>
            <p className="text-gray-300">
              {currentMetrics.period || `${formatMonth(currentMetrics.month)} ${currentMetrics.year}`}
            </p>
          </div>
          <LanguageToggle />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300">
            <div>
              <span className="font-medium">{t('lastUpdated', locale)}: </span>
              <span>{currentMetrics.data_freshness?.age || '—'}</span>
            </div>
            <Link
              href="/"
              className="text-primary-600 hover:text-primary-700 underline min-h-[44px] px-2 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 rounded"
            >
              {t('changeDistrict', locale)}
            </Link>
          </div>

          {/* Share Buttons */}
          {typeof window !== 'undefined' && (
            <ShareButtons
              districtName={districtName}
              stateCode={stateCode}
              districtCode={districtCode}
              locale={locale}
            />
          )}
        </div>
      </div>

      {/* Key Metric Cards - Included in screenshot */}
      <div id="dashboard-metrics-section" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {metricCards.map((card) => (
          <Card
            key={card.key}
            className="relative p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="text-3xl" aria-hidden="true">
                {card.icon}
              </div>
              {card.delta && (
                <TrendChip
                  value={card.delta.value || 0}
                  percentage={card.delta.percentage || 0}
                  label={t('vsLastMonth', locale)}
                  size="sm"
                />
              )}
            </div>
            <div className="mb-2">
              <p className="text-sm font-medium text-gray-600 mb-1">
                {card.label}
              </p>
              <p className="text-3xl md:text-4xl font-bold text-gray-900 tabular-nums">
                {card.formatted}
              </p>
            </div>
            
            {/* Link to Glossary */}
            <div className="mt-2">
              <button
                onClick={() => {
                  setHighlightGlossaryTerm(card.glossaryId);
                  setGlossaryOpen(true);
                }}
                className="text-xs text-primary-600 hover:text-primary-700 underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 rounded min-h-[44px] px-1 flex items-center gap-1"
                aria-label={`${t('learnMore', locale)}: ${card.label}`}
              >
                <span>{t('learnMore', locale)}</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </Card>
        ))}
      </div>

      {/* Trends Section */}
      {trendsData && trendsData.data && trendsData.data.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <SectionHeader title={t('trends', locale)} titleClassName='text-gray-300'/>
            <div className="flex gap-2">
              <button
                onClick={() => setTrendMonths(12)}
                className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 ${
                  trendMonths === 12
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {t('last12Months', locale)}
              </button>
              <button
                onClick={() => setTrendMonths(24)}
                className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 ${
                  trendMonths === 24
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {t('last24Months', locale)}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LazyTrendChart
              title={t('avgDaysWork', locale)}
              data={trendsData.data}
              dataKey="avg_days_employment.raw"
              formattedDataKey="avg_days_employment.formatted"
              deltaKey="avg_days_employment.delta"
              color="#0ea5e9"
              locale={locale}
            />
            <LazyTrendChart
              title={t('wageExpenditure', locale)}
              data={trendsData.data}
              dataKey="total_expenditure.raw"
              formattedDataKey="total_expenditure.formatted"
              deltaKey="total_expenditure.delta"
              color="#10b981"
              locale={locale}
            />
            <LazyTrendChart
              title={t('totalWork', locale)}
              data={trendsData.data}
              dataKey="persondays_generated.raw"
              formattedDataKey="persondays_generated.formatted"
              deltaKey="persondays_generated.delta"
              color="#f59e0b"
              locale={locale}
            />
            <LazyTrendChart
              title={t('employmentProvided', locale)}
              data={trendsData.data}
              dataKey="households_provided.raw"
              formattedDataKey="households_provided.formatted"
              deltaKey="households_provided.delta"
              color="#6366f1"
              locale={locale}
            />
          </div>
        </div>
      )}

      {/* Comparison Panel */}
      <div className="mb-8">
        <ComparisonPanel
          currentStateCode={stateCode}
          currentDistrictCode={districtCode}
          currentDistrictName={districtName}
          currentMetrics={currentMetrics}
          currentTrendsData={trendsData}
          locale={locale}
        />
      </div>

      {/* Data Disclaimer */}
      <Card className="p-4 bg-gray-50 border-gray-200">
        <p className="text-xs text-gray-600 mb-2">
          {t('dataDisclaimer', locale)}
        </p>
        <p className="text-xs text-gray-500">
          {t('refreshTime', locale)}: {new Date().toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN')}
        </p>
      </Card>

      {/* Glossary Modal */}
      <GlossaryModal
        isOpen={glossaryOpen}
        onClose={() => {
          setGlossaryOpen(false);
          setHighlightGlossaryTerm(undefined);
        }}
        locale={locale}
        highlightTermId={highlightGlossaryTerm}
      />

      {/* Toast Notification */}
      {showToast && (
        <Toast
          message={toastMessage}
          type="success"
          duration={4000}
          onClose={() => setShowToast(false)}
        />
      )}

      {/* Refreshing Indicator */}
      {isRefreshing && (
        <div className="fixed top-4 right-4 z-50 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
          <span className="text-sm font-medium">
            {t('updating', locale)}
          </span>
        </div>
      )}
    </div>
  );
}
