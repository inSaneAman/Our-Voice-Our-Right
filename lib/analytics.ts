/**
 * Cookie-less analytics helper
 * Tracks pageviews without cookies or personal data
 */

/**
 * Track a pageview (called from client-side)
 */
export function trackPageview(path: string, referrer: string | null = null) {
  if (typeof window === 'undefined') return;

  // Skip in development unless explicitly enabled
  const isDev = process.env.NODE_ENV === 'development';
  const analyticsEnabled = process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true';
  if (isDev && !analyticsEnabled) {
    return;
  }

  // Skip if analytics disabled
  try {
    if (localStorage.getItem('analytics_disabled') === 'true') {
      return;
    }
  } catch (e) {
    // localStorage might not be available
  }

  try {
    const payload = JSON.stringify({ path, referrer: referrer || document.referrer || null });
    
    // Use sendBeacon if available for better reliability (requires Blob)
    if (navigator.sendBeacon) {
      try {
        const blob = new Blob([payload], { type: 'application/json' });
        if (navigator.sendBeacon('/api/analytics', blob)) {
          return; // Successfully sent via beacon
        }
      } catch (e) {
        // Fall back to fetch if sendBeacon fails
      }
    }
    
    // Fallback to fetch with keepalive
    fetch('/api/analytics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: payload,
      keepalive: true, // Ensure request completes even if page unloads
    }).catch(() => {
      // Silently fail - analytics shouldn't break the app
    });
  } catch (err) {
    // Ignore errors - analytics should never break the app
  }
}

/**
 * Initialize analytics on page load
 */
export function initAnalytics() {
  if (typeof window === 'undefined') return;

  // Track initial pageview
  trackPageview(window.location.pathname);

  // Track navigation (for SPA routing)
  if (typeof window !== 'undefined') {
    let lastPath = window.location.pathname;

    // Listen for Next.js router changes
    const observer = new MutationObserver(() => {
      const currentPath = window.location.pathname;
      if (currentPath !== lastPath) {
        lastPath = currentPath;
        trackPageview(currentPath);
      }
    });

    // Observe body for changes (Next.js updates body on navigation)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    // Also track popstate (browser back/forward)
    window.addEventListener('popstate', () => {
      trackPageview(window.location.pathname);
    });
  }
}

