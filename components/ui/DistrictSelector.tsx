'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { t, Locale } from '@/lib/i18n';
import { getDistrictsByState } from '@/app/actions/data';
import Card from './Card';

interface DistrictSelectorProps {
  stateCode: string;
  stateName: string;
  locale: Locale;
}

export default function DistrictSelector({ stateCode, stateName, locale }: DistrictSelectorProps) {
  const [districts, setDistricts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      try {
        const data = await getDistrictsByState(stateCode);
        setDistricts(data);
      } catch (error) {
        console.error('Failed to load districts:', error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [stateCode]);

  if (loading) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">{t('loading', locale)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        {t('selectDistrict', locale)}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {districts.map((district) => (
          <Card
            key={district.code}
            onClick={() => router.push(`/dashboard/${district.code}`)}
            className="text-center"
          >
            <div className="space-y-2">
              <div className="text-4xl mb-2">📍</div>
              <h3 className="text-lg font-semibold text-gray-900">
                {district.name}
              </h3>
              <p className="text-sm text-gray-600">
                {stateName}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

