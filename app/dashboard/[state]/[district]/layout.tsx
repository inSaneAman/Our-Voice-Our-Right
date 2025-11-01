import { Metadata } from 'next';
import { getMgnregaMetricsCollection } from '@/lib/db';
import { formatIndianNumber } from '@/lib/format';

export async function generateMetadata({
  params,
}: {
  params: { state: string; district: string };
}): Promise<Metadata> {
  const { state: stateCode, district: districtCode } = params;

  try {
    const collection = await getMgnregaMetricsCollection();
    const metric = await collection
      .findOne(
        {
          state_code: stateCode,
          district_code: districtCode,
        },
        { sort: { year: -1, month: -1 } }
      );

    if (!metric) {
      return {
        title: 'District Dashboard - Our Voice, Our Rights',
        description: 'MGNREGA metrics dashboard for citizens. View district-level employment and wage data.',
        alternates: {
          languages: {
            'en': `/dashboard/${stateCode}/${districtCode}`,
            'hi': `/dashboard/${stateCode}/${districtCode}`,
          },
        },
      };
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const ogImageUrl = `${appUrl}/api/og/${stateCode}/${districtCode}`;
    const pageUrl = `${appUrl}/dashboard/${stateCode}/${districtCode}`;

    const avgDays = metric.metrics.avg_days_employment || 0;
    const households = metric.metrics.households_provided || 0;
    const persondays = metric.metrics.persondays_generated || 0;
    const expenditure = metric.metrics.total_expenditure || 0;

    // English description
    const descriptionEn = `${metric.district_name} MGNREGA Dashboard - Average days of work: ${avgDays.toFixed(1)}, Households provided work: ${formatIndianNumber(households).formatted}, Total persondays: ${formatIndianNumber(persondays).formatted}. Track employment metrics and wage expenditure for this district.`;

    // Hindi description
    const descriptionHi = `${metric.district_name} MGNREGA डैशबोर्ड - काम के औसत दिन: ${avgDays.toFixed(1)}, रोज़गार मिला: ${formatIndianNumber(households).formatted}, कुल काम: ${formatIndianNumber(persondays).formatted}। इस जिले के लिए रोज़गार मेट्रिक्स और मजदूरी खर्च को ट्रैक करें।`;

    // Combined bilingual title
    const titleEn = `${metric.district_name} - MGNREGA Dashboard | Our Voice, Our Rights`;
    const titleHi = `${metric.district_name} - MGNREGA डैशबोर्ड | हमारी आवाज़, हमारे अधिकार`;

    return {
      title: titleEn,
      description: descriptionEn,
      alternates: {
        languages: {
          'en': pageUrl,
          'hi': pageUrl,
        },
      },
      openGraph: {
        title: titleEn,
        description: descriptionEn,
        siteName: 'Our Voice, Our Rights',
        url: pageUrl,
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            alt: `${metric.district_name} MGNREGA Dashboard`,
          },
        ],
        locale: 'en_IN',
        alternateLocale: 'hi_IN',
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: titleEn,
        description: descriptionEn,
        images: [ogImageUrl],
      },
      other: {
        'description:hi': descriptionHi,
        'title:hi': titleHi,
      },
    };
  } catch (error) {
    console.error('Failed to generate metadata:', error);
    return {
      title: 'District Dashboard - Our Voice, Our Rights',
      description: 'MGNREGA metrics dashboard for citizens',
      alternates: {
        languages: {
          'en': `/dashboard/${stateCode}/${districtCode}`,
          'hi': `/dashboard/${stateCode}/${districtCode}`,
        },
      },
    };
  }
}

export default function DistrictLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
