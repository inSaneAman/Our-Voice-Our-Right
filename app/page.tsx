'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { t, Locale } from '@/lib/i18n';
import LanguageToggle from '@/components/ui/LanguageToggle';
import BigSelect from '@/components/ui/BigSelect';
import Button from '@/components/ui/Button';
import GlossaryModal from '@/components/ui/GlossaryModal';
import { fuzzySearch } from '@/lib/fuzzy-search';
import { DEFAULT_STATE_CODE, DEFAULT_STATE_NAME } from '@/config/constants';
import Card from '@/components/ui/Card';

interface District {
  district_code: string;
  district_name: string;
}

interface State {
  state_code: string;
  state_name: string;
}

export default function HomePage() {
  const [locale, setLocale] = useState<Locale>('en');
  const [states, setStates] = useState<State[]>([]);
  const [selectedStateCode, setSelectedStateCode] = useState<string>(() => {
    try {
      return DEFAULT_STATE_CODE || 'HP';
    } catch {
      return 'HP';
    }
  });
  const [districts, setDistricts] = useState<District[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const router = useRouter();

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

  // Track homepage pageview
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Use setTimeout to ensure this runs after hydration
    const timeoutId = setTimeout(async () => {
      try {
        const analyticsModule = await import('@/lib/analytics');
        if (analyticsModule?.trackPageview && typeof analyticsModule.trackPageview === 'function') {
          analyticsModule.trackPageview('/');
        }
      } catch (err) {
        // Silently fail if analytics isn't available
        if (process.env.NODE_ENV === 'development') {
          console.warn('Analytics tracking unavailable:', err);
        }
      }
    }, 0);
    
    return () => clearTimeout(timeoutId);
  }, []);

  // Load states
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    async function loadStates() {
      try {
        // Check localStorage cache first
        try {
          const cached = localStorage.getItem('states_list');
          if (cached) {
            try {
              const cachedData = JSON.parse(cached);
              const cacheAge = Date.now() - (cachedData.timestamp || 0);
              if (cacheAge < 24 * 60 * 60 * 1000) {
                setStates(cachedData.states || []);
                return;
              }
            } catch (e) {
              // Invalid cache
            }
          }
        } catch (e) {
          // localStorage not available
        }

        const response = await fetch('/api/states');
        if (response.ok) {
          const data = await response.json();
          const statesList = data.data || [];
          setStates(statesList);
          
          // Cache in localStorage
          try {
            localStorage.setItem('states_list', JSON.stringify({
              states: statesList,
              timestamp: Date.now(),
            }));
          } catch (e) {
            // localStorage not available, ignore
          }
        }
      } catch (error) {
        console.error('Failed to load states:', error);
      }
    }
    loadStates();
  }, []);

  // Load districts for selected state (with client-side caching)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!selectedStateCode) return;

    async function loadDistricts() {
      setLoading(true);

      try {
        // Check localStorage cache first
        const cacheKey = `districts_${selectedStateCode}`;
        let cached: string | null = null;
        
        try {
          cached = localStorage.getItem(cacheKey);
        } catch (e) {
          // localStorage not available
        }
        
        if (cached) {
          try {
            const cachedData = JSON.parse(cached);
            const cacheAge = Date.now() - (cachedData.timestamp || 0);
            
            // Use cache if less than 24 hours old
            if (cacheAge < 24 * 60 * 60 * 1000) {
              setDistricts(cachedData.districts || []);
              setLoading(false);
              return;
            }
          } catch (e) {
            // Invalid cache, continue to fetch
          }
        }

        // Fetch from API
        const response = await fetch(`/api/districts/${selectedStateCode}`);
        if (response.ok) {
          const data = await response.json();
          const districtsList = data.data || [];
          setDistricts(districtsList);
          
          // Cache in localStorage
          try {
            localStorage.setItem(cacheKey, JSON.stringify({
              districts: districtsList,
              timestamp: Date.now(),
            }));
          } catch (e) {
            // localStorage not available, ignore
          }
        } else {
          // Handle non-200 responses
          const errorText = await response.text().catch(() => 'Unknown error');
          console.error(`Failed to load districts: ${response.status} ${response.statusText}`, errorText);
          setDistricts([]); // Set empty array to stop loading state
        }
      } catch (error) {
        console.error('Failed to load districts:', error);
        setDistricts([]); // Set empty array on error to stop loading
        // Try to use cached data even if stale
        const cacheKey = `districts_${selectedStateCode}`;
        try {
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            try {
              const cachedData = JSON.parse(cached);
              setDistricts(cachedData.districts || []);
            } catch (e) {
              // Ignore
            }
          }
        } catch (e) {
          // localStorage not available
        }
      } finally {
        setLoading(false);
      }
    }

    loadDistricts();
  }, [selectedStateCode]);

  // Fuzzy search filtered districts
  const filteredDistricts = useMemo(() => {
    if (!searchQuery.trim()) {
      return districts.slice(0, 20); // Show first 20 if no search
    }
    
    const matches = fuzzySearch(
      searchQuery,
      districts,
      (d) => d.district_name,
      0.2 // Lower threshold for fuzzy matching
    );
    
    return matches.slice(0, 20).map(m => m.item);
  }, [districts, searchQuery]);

  const selectedDistrict = filteredDistricts.length === 1 && searchQuery.trim() 
    ? filteredDistricts[0] 
    : null;

  const handleViewDistrict = () => {
    if (selectedDistrict) {
      router.push(`/dashboard/${selectedStateCode}/${selectedDistrict.district_code}`);
    }
  };

  const handleUseLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const response = await fetch(
              `/api/geolocate/reverse?lat=${position.coords.latitude}&lon=${position.coords.longitude}`
            );

            if (response.ok) {
              const data = await response.json();
              if (data.districtCode && data.stateCode) {
                router.push(`/dashboard/${data.stateCode}/${data.districtCode}`);
              }
            }
          } catch (error) {
            console.error('Geocoding failed:', error);
          }
        },
        () => {
          // Permission denied - silently fail
        }
      );
    }
  };

  const stateOptions = states.length > 0
    ? states.map(s => ({
        value: s.state_code,
        label: s.state_name,
      }))
    : [{ value: DEFAULT_STATE_CODE, label: DEFAULT_STATE_NAME }];

  const selectedStateName = states.find(s => s.state_code === selectedStateCode)?.state_name || DEFAULT_STATE_NAME;

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      <LanguageToggle />
      
      {/* Hero Section */}
      <div className="text-center mb-12 mt-8">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-300 mb-3" suppressHydrationWarning>
          {t('appName', locale)}
        </h1>
        <p className="text-lg text-gray-600 mb-6">
          {t('appPurpose', locale)}
        </p>
        
        {/* Use My Location CTA */}
        <Button
          onClick={handleUseLocation}
          variant="outline"
          size="lg"
          className="mb-8"
          aria-label={t('useLocation', locale)}
        >
          <span className="mr-2" aria-hidden="true">📍</span>
          {t('useLocation', locale)}
        </Button>
      </div>

      {/* State and District Selector */}
      <div className="max-w-2xl mx-auto space-y-6">
        {/* State Selector */}
        <BigSelect
          label={t('selectState', locale)}
          value={selectedStateCode}
          options={stateOptions}
          onChange={setSelectedStateCode}
          icon={<span aria-hidden="true">🗺️</span>}
          aria-label={t('selectState', locale)}
        />

        {/* District Search */}
        <div className="space-y-2">
          <label
            htmlFor="district-search"
            className="block text-sm font-medium text-gray-700"
          >
            {t('selectDistrict', locale)}
          </label>
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true">
              🔍
            </div>
            <input
              id="district-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchDistrict', locale)}
              className="w-full pl-10 pr-4 py-3 border text-black border-gray-300 rounded-lg text-base min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              aria-label={t('selectDistrict', locale)}
              aria-describedby="district-search-help"
            />
          </div>
          {/* <p id="district-search-help" className="text-xs text-gray-500">
            {t('fuzzySearchHint', locale)}
          </p> */}
        </div>

        {/* District Results */}
        {loading ? (
          <div className="text-center py-8">
            <p className="text-gray-600">{t('loading', locale)}</p>
          </div>
        ) : districts.length === 0 ? (
          <div className="text-center py-8 space-y-4">
            <div className="text-4xl mb-2" aria-hidden="true">📭</div>
            <p className="text-gray-700 font-medium">
              {locale === 'hi' 
                ? 'डेटाबेस में जिला डेटा नहीं है'
                : 'No district data available'}
            </p>
            <p className="text-sm text-gray-500">
              {locale === 'hi' 
                ? 'कृपया पहले डेटा सिंक करें। प्रशासन पैनल से ETL सिंक चलाएं या seed स्क्रिप्ट चलाएं।'
                : 'Please sync data first. Run ETL sync from admin panel or run: npm run seed'}
            </p>
          </div>
        ) : filteredDistricts.length > 0 ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto p-2">
              {filteredDistricts.map((district) => (
                <Card
                  key={district.district_code}
                  onClick={() => router.push(`/dashboard/${selectedStateCode}/${district.district_code}`)}
                  className="text-center cursor-pointer"
                  aria-label={`${district.district_name}, ${selectedStateName}`}
                >
                  <div className="space-y-2">
                    <div className="text-3xl mb-2" aria-hidden="true"></div>
                    <h3 className="font-semibold text-gray-900">
                      {district.district_name}
                    </h3>
                    {/* <p className="text-xs text-gray-600">{selectedStateName}</p> */}
                  </div>
                </Card>
              ))}
            </div>

            {/* View My District Button (if exactly one match) */}
            {selectedDistrict && (
              <Button
                onClick={handleViewDistrict}
                variant="primary"
                size="lg"
                fullWidth
                className="mt-4"
                aria-label={`${t('viewDashboard', locale)}: ${selectedDistrict.district_name}`}
              >
                {t('viewDashboard', locale)}: {selectedDistrict.district_name}
              </Button>
            )}
          </div>
        ) : searchQuery.trim() && districts.length > 0 ? (
          <div className="text-center py-8 space-y-2">
            <p className="text-gray-600">{t('noResults', locale)}</p>
            <p className="text-xs text-gray-400">
              {locale === 'hi'
                ? `"${searchQuery}" से मेल खाने वाला कोई जिला नहीं मिला`
                : `No district found matching "${searchQuery}"`}
            </p>
          </div>
        ) : null}

        {/* Glossary Link */}
        <div className="text-center mt-8">
          <button
            onClick={() => setGlossaryOpen(true)}
            className="text-primary-600 hover:text-primary-700 underline text-sm font-medium min-h-[44px] px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 rounded"
            aria-label={t('viewGlossary', locale)}
          >
            {t('whatDoTheseMean', locale)}
          </button>
        </div>
      </div>

      {/* Glossary Modal */}
      <GlossaryModal
        isOpen={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        locale={locale}
      />
    </div>
  );
}
