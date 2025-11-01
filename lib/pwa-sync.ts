/**
 * PWA Background Sync Utilities
 * Handles background data refresh when coming back online
 */

export interface LastViewedDashboard {
  stateCode: string;
  districtCode: string;
  districtName: string;
  timestamp: number;
}

/**
 * Register background sync for dashboard refresh
 */
export function registerBackgroundSync(): void {
  if ('serviceWorker' in navigator && 'sync' in (self as any).registration) {
    navigator.serviceWorker.ready
      .then((registration: any) => {
        return registration.sync.register('refresh-dashboard');
      })
      .catch((err) => {
        console.warn('[PWA Sync] Background sync registration failed:', err);
      });
  }
}

/**
 * Send last viewed dashboard info to service worker
 */
export function sendLastViewedToServiceWorker(
  stateCode: string,
  districtCode: string
): void {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'LAST_VIEWED_INFO',
      stateCode,
      districtCode,
    });
  }
}

/**
 * Listen for data refresh notifications from service worker
 */
export function listenForDataRefresh(
  onDataRefreshed: (stateCode: string, districtCode: string) => void
): () => void {
  if (!('serviceWorker' in navigator)) {
    return () => {};
  }

  const handleMessage = (event: MessageEvent) => {
    if (event.data && event.data.type === 'DATA_REFRESHED') {
      onDataRefreshed(event.data.stateCode, event.data.districtCode);
    }
  };

  navigator.serviceWorker.addEventListener('message', handleMessage);

  return () => {
    navigator.serviceWorker.removeEventListener('message', handleMessage);
  };
}

/**
 * Trigger immediate refresh of dashboard data
 */
export async function refreshDashboardData(
  stateCode: string,
  districtCode: string
): Promise<boolean> {
  try {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Try to fetch latest metrics (try last 6 months)
    let month = currentMonth;
    let year = currentYear;
    let success = false;

    for (let i = 0; i < 6; i++) {
      try {
        const metricUrl = `/api/metrics/${stateCode}/${districtCode}/${year}/${month}`;
        const response = await fetch(metricUrl, {
          cache: 'no-cache',
          headers: {
            'Cache-Control': 'no-cache',
          },
        });

        if (response.ok) {
          success = true;
          break;
        }

        // Move to previous month
        month--;
        if (month < 1) {
          month = 12;
          year--;
        }
      } catch (err) {
        console.warn('[PWA Sync] Failed to refresh for month', year, month, err);
        month--;
        if (month < 1) {
          month = 12;
          year--;
        }
      }
    }

    // Also refresh trends
    try {
      const trendsUrl = `/api/metrics/trends/${stateCode}/${districtCode}?months=24`;
      await fetch(trendsUrl, {
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache',
        },
      });
    } catch (err) {
      console.warn('[PWA Sync] Failed to refresh trends:', err);
    }

    return success;
  } catch (err) {
    console.error('[PWA Sync] Refresh failed:', err);
    return false;
  }
}

