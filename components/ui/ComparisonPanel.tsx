'use client';

import { useState, useEffect, useMemo } from 'react';
import Card from '@/components/ui/Card';
import { fuzzySearch } from '@/lib/fuzzy-search';
import { t, Locale } from '@/lib/i18n';
import { formatIndianNumber, formatIndianCurrency } from '@/lib/format';
import Sparkline from './Sparkline';
import Skeleton from './Skeleton';

interface District {
  district_code: string;
  district_name: string;
}

interface ComparisonPanelProps {
  currentStateCode: string;
  currentDistrictCode: string;
  currentDistrictName: string;
  currentMetrics: any;
  currentTrendsData?: any;
  locale: Locale;
}

export default function ComparisonPanel({
  currentStateCode,
  currentDistrictCode,
  currentDistrictName,
  currentMetrics,
  currentTrendsData,
  locale,
}: ComparisonPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [districts, setDistricts] = useState<District[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
  const [compareData, setCompareData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Load districts for current state
  useEffect(() => {
    async function loadDistricts() {
      try {
        const response = await fetch(`/api/districts/${currentStateCode}`);
        if (response.ok) {
          const data = await response.json();
          // Filter out current district
          const filtered = (data.data || []).filter(
            (d: District) => d.district_code !== currentDistrictCode
          );
          setDistricts(filtered);
        }
      } catch (error) {
        console.error('Failed to load districts:', error);
      }
    }

    if (isOpen && districts.length === 0) {
      loadDistricts();
    }
  }, [currentStateCode, currentDistrictCode, isOpen, districts.length]);

  // Fuzzy search filtered districts
  const filteredDistricts = useMemo(() => {
    if (!searchQuery.trim()) {
      return districts.slice(0, 10);
    }
    
    const matches = fuzzySearch(
      searchQuery,
      districts,
      (d) => d.district_name,
      0.3
    );
    
    return matches.slice(0, 10).map(m => m.item);
  }, [districts, searchQuery]);

  // Load comparison data when district is selected
  useEffect(() => {
    async function loadCompareData() {
      if (!selectedDistrict) {
        setCompareData(null);
        return;
      }

      setLoading(true);
      try {
        // Get latest metrics for compared district
        const response = await fetch(
          `/api/metrics/trends/${currentStateCode}/${selectedDistrict.district_code}?months=12`
        );
        
        if (response.ok) {
          const data = await response.json();
          setCompareData(data);
        }
      } catch (error) {
        console.error('Failed to load comparison data:', error);
      } finally {
        setLoading(false);
      }
    }

    loadCompareData();
  }, [selectedDistrict, currentStateCode]);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="w-full p-4 bg-primary-50 border border-primary-200 rounded-lg hover:bg-primary-100 transition-colors text-left min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        aria-label={t('compareWithAnother', locale)}
      >
        <span className="flex items-center gap-2 text-primary-700 font-medium">
          <span aria-hidden="true">⚖️</span>
          {t('compareWithAnother', locale)}
        </span>
      </button>
    );
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          {t('metricComparison', locale)}
        </h3>
        <button
          onClick={() => {
            setIsOpen(false);
            setSelectedDistrict(null);
            setSearchQuery('');
            setCompareData(null);
          }}
          className="text-gray-500 hover:text-gray-700 min-h-[44px] min-w-[44px] px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 rounded"
          aria-label={t('close', locale)}
        >
          {t('close', locale)}
        </button>
      </div>

      {/* District Selector */}
      <div className="space-y-2">
        <label htmlFor="compare-search" className="block text-sm font-medium text-black">
          {t('selectCompareDistrict', locale)}
        </label>
        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-black" aria-hidden="true">
            🔍
          </div>
          <input
            id="compare-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchDistrict', locale)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg text-black min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            aria-label={t('selectCompareDistrict', locale)}
          />
        </div>
      </div>

      {/* District Results */}
      {searchQuery && filteredDistricts.length > 0 && (
        <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg text-black">
          {filteredDistricts.map((district) => (
            <button
              key={district.district_code}
              onClick={() => {
                setSelectedDistrict(district);
                setSearchQuery('');
              }}
              className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-inset text-black"
            >
              {district.district_name}
            </button>
          ))}
        </div>
      )}

      {/* Comparison Display */}
      {loading && <Skeleton className="h-64" />}

      {!loading && compareData && currentMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {/* Current District */}
          <div className="border border-gray-200 rounded-lg p-4">
            <h4 className="font-medium text-black mb-3">
              {t('currentDistrict', locale)}
            </h4>
            <p className="text-sm text-black mb-4">{currentDistrictName}</p>
            
            <div className="space-y-3">
              <div>
                <p className="text-xs text-black mb-1">
                  {t('avgDaysEmployment', locale)}
                </p>
                <p className="text-lg font-bold">
                  {currentMetrics.metrics?.avg_days_employment?.formatted || '—'}
                </p>
                <Sparkline
                  data={(currentTrendsData?.data || []).slice(-12).map((d: any) => d.avg_days_employment?.raw || 0)}
                  height={30}
                />
              </div>
              <div>
                <p className="text-xs text-black mb-1">
                  {t('wageExpenditure', locale)}
                </p>
                <p className="text-lg font-bold">
                  {currentMetrics.metrics?.wage_expenditure?.formatted || '—'}
                </p>
                <Sparkline
                  data={(currentTrendsData?.data || []).slice(-12).map((d: any) => d.total_expenditure?.raw || 0)}
                  height={30}
                />
              </div>
              <div>
                <p className="text-xs text-black mb-1">
                  {t('persondaysGenerated', locale)}
                </p>
                <p className="text-lg font-bold">
                  {currentMetrics.metrics?.persondays_generated?.formatted || '—'}
                </p>
                <Sparkline
                  data={(currentTrendsData?.data || []).slice(-12).map((d: any) => d.persondays_generated?.raw || 0)}
                  height={30}
                />
              </div>
              <div>
                <p className="text-xs text-black mb-1">
                  {t('householdsProvided', locale)}
                </p>
                <p className="text-lg font-bold">
                  {currentMetrics.metrics?.households_provided?.formatted || '—'}
                </p>
                <Sparkline
                  data={(currentTrendsData?.data || []).slice(-12).map((d: any) => d.households_provided?.raw || 0)}
                  height={30}
                />
              </div>
            </div>
          </div>

          {/* Compared District */}
          <div className="border border-gray-200 rounded-lg p-4">
            <h4 className="font-medium text-black mb-3">
              {t('comparedDistrict', locale)}
            </h4>
            <p className="text-sm text-black mb-4">
              {selectedDistrict?.district_name || '—'}
            </p>
            
            {compareData.data && compareData.data.length > 0 ? (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-black mb-1">
                    {t('avgDaysEmployment', locale)}
                  </p>
                  <p className="text-lg font-bold">
                    {compareData.data[compareData.data.length - 1]?.avg_days_employment?.formatted || '—'}
                  </p>
                  <Sparkline
                    data={compareData.data.slice(-12).map((d: any) => d.avg_days_employment?.raw || 0)}
                    height={30}
                    color="#10b981"
                  />
                </div>
                <div>
                  <p className="text-xs text-black mb-1">
                    {t('wageExpenditure', locale)}
                  </p>
                  <p className="text-lg font-bold">
                    {compareData.data[compareData.data.length - 1]?.total_expenditure?.formatted || '—'}
                  </p>
                  <Sparkline
                    data={compareData.data.slice(-12).map((d: any) => d.total_expenditure?.raw || 0)}
                    height={30}
                    color="#10b981"
                  />
                </div>
                <div>
                  <p className="text-xs text-black mb-1">
                    {t('persondaysGenerated', locale)}
                  </p>
                  <p className="text-lg font-bold">
                    {compareData.data[compareData.data.length - 1]?.persondays_generated?.formatted || '—'}
                  </p>
                  <Sparkline
                    data={compareData.data.slice(-12).map((d: any) => d.persondays_generated?.raw || 0)}
                    height={30}
                    color="#10b981"
                  />
                </div>
                <div>
                  <p className="text-xs text-black mb-1">
                    {t('householdsProvided', locale)}
                  </p>
                  <p className="text-lg font-bold">
                    {compareData.data[compareData.data.length - 1]?.households_provided?.formatted || '—'}
                  </p>
                  <Sparkline
                    data={compareData.data.slice(-12).map((d: any) => d.households_provided?.raw || 0)}
                    height={30}
                    color="#10b981"
                  />
                </div>
              </div>
            ) : (
              <p className="text-sm text-black">{t('noData', locale)}</p>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

