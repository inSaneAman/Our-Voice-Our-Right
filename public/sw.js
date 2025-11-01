const CACHE_VERSION = 'v2';
const SHELL_CACHE = `our-voice-shell-${CACHE_VERSION}`;
const DATA_CACHE = `our-voice-data-${CACHE_VERSION}`;

// Shell assets - CSS, JS, fonts, icons
// Only include assets that actually exist
const shellAssets = [
  '/',
  '/offline',
  '/manifest.json',
  // Icons - only the ones we actually have
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
];

// Cache shell on install
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => {
        // Add all shell assets
        return cache.addAll(shellAssets.filter(url => url && !url.endsWith('/')))
          .catch((err) => {
            console.warn('[SW] Some shell assets failed to cache:', err);
            // Don't fail installation if some assets fail
          });
      })
      .then(() => {
        console.log('[SW] Shell cached successfully');
        return self.skipWaiting();
      })
  );
});

// Activate - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((cacheName) => 
            cacheName !== SHELL_CACHE && 
            cacheName !== DATA_CACHE &&
            cacheName.startsWith('our-voice-')
          )
          .map((cacheName) => {
            console.log('[SW] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          })
      );
    }).then(() => {
      console.log('[SW] Service worker activated');
      return self.clients.claim();
    })
  );
});

// Helper: Cache API response
async function cacheApiResponse(request, response) {
  if (response && response.status === 200) {
    try {
      const cache = await caches.open(DATA_CACHE);
      await cache.put(request, response.clone());
      console.log('[SW] Cached API response:', request.url);
    } catch (err) {
      console.warn('[SW] Failed to cache API response:', err);
    }
  }
}

// Helper: Get cached API response
async function getCachedApiResponse(request) {
  try {
    const cache = await caches.open(DATA_CACHE);
    const cached = await cache.match(request);
    if (cached) {
      console.log('[SW] Serving from cache:', request.url);
      return cached;
    }
  } catch (err) {
    console.warn('[SW] Cache lookup failed:', err);
  }
  return null;
}

// Fetch event - network first for API, cache first for assets
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip cross-origin requests (except API routes on same origin)
  if (url.origin !== self.location.origin && !url.pathname.startsWith('/api/')) {
    return;
  }

  // API routes - network first, fallback to cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful responses
          if (response.status === 200) {
            cacheApiResponse(request, response.clone());
          }
          return response;
        })
        .catch(() => {
          // Network failed, try cache
          return getCachedApiResponse(request)
            .then((cached) => {
              if (cached) {
                // Add header to indicate cached response
                const response = cached.clone();
                response.headers.set('X-Served-From', 'cache');
                return response;
              }
              // No cache, return offline response for JSON requests
              if (request.headers.get('accept')?.includes('application/json')) {
                return new Response(
                  JSON.stringify({ error: 'Offline', message: 'No cached data available' }),
                  {
                    status: 503,
                    headers: { 'Content-Type': 'application/json' },
                  }
                );
              }
              throw new Error('No cache available');
            });
        })
    );
    return;
  }

  // Static assets (CSS, JS, images, fonts) - cache first, fallback to network
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.includes('.woff') ||
    url.pathname.includes('.woff2') ||
    url.pathname.includes('.ttf') ||
    url.pathname.includes('.css') ||
    url.pathname.includes('.js')
  ) {
    event.respondWith(
      caches.match(request)
        .then((cached) => {
          if (cached) {
            return cached;
          }
          return fetch(request).then((response) => {
            // Cache successful responses
            if (response.status === 200) {
              const responseClone = response.clone();
              caches.open(SHELL_CACHE).then((cache) => {
                cache.put(request, responseClone);
              });
            }
            return response;
          });
        })
    );
    return;
  }

  // HTML pages - network first, fallback to cache, then offline page
  event.respondWith(
    fetch(request)
      .then((response) => {
        // Cache HTML pages
        if (response.status === 200) {
          const responseClone = response.clone();
          caches.open(SHELL_CACHE).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Try cache
        return caches.match(request)
          .then((cached) => {
            if (cached) {
              return cached;
            }
            // Fallback to offline page for navigation requests
            if (request.mode === 'navigate') {
              return caches.match('/offline');
            }
            throw new Error('No cache available');
          });
      })
  );
});

// Background sync - refresh data when back online
self.addEventListener('sync', (event) => {
  if (event.tag === 'refresh-dashboard') {
    console.log('[SW] Background sync: refreshing dashboard data');
    event.waitUntil(refreshLastViewedDashboard());
  }
});

// Helper: Refresh last viewed dashboard data
async function refreshLastViewedDashboard() {
  try {
    // Get last viewed dashboard from localStorage (via postMessage)
    const clients = await self.clients.matchAll();
    
    for (const client of clients) {
      // Request last viewed info from client
      client.postMessage({ type: 'REQUEST_LAST_VIEWED' });
    }
  } catch (err) {
    console.error('[SW] Background sync failed:', err);
  }
}

// Message handler - receive last viewed dashboard info and refresh
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'LAST_VIEWED_INFO') {
    const { stateCode, districtCode } = event.data;
    
    if (stateCode && districtCode) {
      // Refresh dashboard data
      refreshDashboardData(stateCode, districtCode)
        .then(() => {
          // Notify client
          event.ports[0].postMessage({ 
            type: 'DATA_REFRESHED', 
            stateCode, 
            districtCode 
          });
        })
        .catch((err) => {
          console.error('[SW] Failed to refresh dashboard:', err);
        });
    }
  }
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Helper: Refresh dashboard data
async function refreshDashboardData(stateCode, districtCode) {
  const baseUrl = self.location.origin;
  
  // Get current month
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  
  // Try to fetch latest metrics (try last 6 months)
  let month = currentMonth;
  let year = currentYear;
  
  for (let i = 0; i < 6; i++) {
    try {
      const metricUrl = `${baseUrl}/api/metrics/${stateCode}/${districtCode}/${year}/${month}`;
      const response = await fetch(metricUrl);
      
      if (response.ok) {
        const data = await response.clone().json();
        // Cache the response
        await cacheApiResponse(new Request(metricUrl), response.clone());
        console.log('[SW] Refreshed metric data');
      }
      
      // Also fetch trends
      const trendsUrl = `${baseUrl}/api/metrics/trends/${stateCode}/${districtCode}?months=24`;
      const trendsResponse = await fetch(trendsUrl);
      
      if (trendsResponse.ok) {
        await cacheApiResponse(new Request(trendsUrl), trendsResponse.clone());
        console.log('[SW] Refreshed trends data');
        break; // Found data, no need to check older months
      }
      
      // Move to previous month
      month--;
      if (month < 1) {
        month = 12;
        year--;
      }
    } catch (err) {
      console.warn('[SW] Failed to refresh for month', year, month, err);
      month--;
      if (month < 1) {
        month = 12;
        year--;
      }
    }
  }
}

// Listen for online event and trigger sync
self.addEventListener('online', () => {
  console.log('[SW] Back online, triggering background sync');
  self.registration.sync.register('refresh-dashboard').catch((err) => {
    // Background sync not supported, trigger refresh immediately
    console.log('[SW] Background sync not supported, refreshing immediately');
    refreshLastViewedDashboard();
  });
});
