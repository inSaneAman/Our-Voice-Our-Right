'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { t, Locale, getMonths } from '@/lib/i18n';
import { getDistrictMetrics, getDistrictInfo } from '@/app/actions/data';
import MetricCard from '@/components/ui/MetricCard';
import Card from '@/components/ui/Card';

export default function DistrictDashboard() {
  const params = useParams();
  const districtCode = params.district as string;
  const [locale, setLocale] = useState<Locale>('en');
  const [metrics, setMetrics] = useState<any[]>([]);
  const [districtInfo, setDistrictInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('locale') as Locale;
    if (saved) setLocale(saved);

    const handleLocaleChange = (e: CustomEvent) => {
      setLocale(e.detail);
    };
    window.addEventListener('localechange', handleLocaleChange as EventListener);
    return () => window.removeEventListener('localechange', handleLocaleChange as EventListener);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [metricsData, info] = await Promise.all([
          getDistrictMetrics(districtCode, selectedYear || undefined),
          getDistrictInfo(districtCode),
        ]);
        setMetrics(metricsData);
        setDistrictInfo(info);
      } catch (error) {
        console.error('Failed to load dashboard:', error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [districtCode, selectedYear]);

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-xl text-gray-600">{t('loading', locale)}</p>
      </div>
    );
  }

  if (!districtInfo) {
    return (
      <div className="text-center py-12">
        <p className="text-xl text-red-600">{t('noData', locale)}</p>
      </div>
    );
  }

  // Get latest metric
  const latestMetric = metrics[0] || null;
  const years = Array.from(new Set(metrics.map(m => m.year))).sort((a, b) => b - a);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl p-6 shadow-lg">
        <h1 className="text-3xl font-bold mb-2">{districtInfo.name}</h1>
        <p className="text-primary-100">{districtInfo.state?.name || ''}</p>
      </div>

      {years.length > 0 && (
        <Card>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('year', locale)}
          </label>
          <select
            value={selectedYear || ''}
            onChange={(e) => setSelectedYear(e.target.value ? parseInt(e.target.value) : null)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">{t('all', locale)}</option>
            {years.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </Card>
      )}

      {latestMetric ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <MetricCard
            label={t('personsWorked', locale)}
            value={latestMetric.persons_worked || 0}
            icon={<span className="text-4xl">👥</span>}
            locale={locale}
          />
          <MetricCard
            label={t('householdsWorked', locale)}
            value={latestMetric.households_worked || 0}
            icon={<span className="text-4xl">🏠</span>}
            locale={locale}
          />
          <MetricCard
            label={t('personDays', locale)}
            value={latestMetric.person_days || 0}
            icon={<span className="text-4xl">📅</span>}
            locale={locale}
          />
        </div>
      ) : (
        <Card>
          <p className="text-center text-gray-600 py-8">{t('noData', locale)}</p>
        </Card>
      )}

      {metrics.length > 0 && (
        <Card>
          <h2 className="text-xl font-bold mb-4">Historical Data</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b">
                  <th className="p-2">{t('year', locale)}</th>
                  <th className="p-2">{t('month', locale)}</th>
                  <th className="p-2">{t('personsWorked', locale)}</th>
                  <th className="p-2">{t('householdsWorked', locale)}</th>
                  <th className="p-2">{t('personDays', locale)}</th>
                </tr>
              </thead>
              <tbody>
                {metrics.slice(0, 12).map((metric, idx) => (
                  <tr key={idx} className="border-b hover:bg-gray-50">
                    <td className="p-2">{metric.year}</td>
                    <td className="p-2">{getMonths(locale)[metric.month - 1] || metric.month}</td>
                    <td className="p-2">{metric.persons_worked?.toLocaleString() || '-'}</td>
                    <td className="p-2">{metric.households_worked?.toLocaleString() || '-'}</td>
                    <td className="p-2">{metric.person_days?.toLocaleString() || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

