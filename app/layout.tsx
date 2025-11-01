import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "../styles/globals.css";

// Optimize font loading for LCP
const inter = Inter({ 
  subsets: ["latin"],
  display: 'swap', // Optimize font display
  preload: true,
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME || "Our Voice, Our Rights",
  description: "MGNREGA metrics dashboard for citizens",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: process.env.NEXT_PUBLIC_APP_NAME || "Our Voice, Our Rights",
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0ea5e9',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/icons/icon-192x192.png" type="image/png" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
      </head>
      <body className={inter.variable}>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js', { scope: '/' })
                    .then(reg => {
                      console.log('[SW] Registered:', reg.scope);
                      // Update service worker if available
                      reg.addEventListener('updatefound', () => {
                        const newWorker = reg.installing;
                        if (newWorker) {
                          newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                              console.log('[SW] New service worker available');
                            }
                          });
                        }
                      });
                    })
                    .catch(err => console.error('[SW] Registration failed:', err));
                  
                  // Listen for service worker controller changes
                  let refreshing = false;
                  navigator.serviceWorker.addEventListener('controllerchange', () => {
                    if (!refreshing) {
                      refreshing = true;
                      window.location.reload();
                    }
                  });
                });
              }
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Initialize analytics (cookie-less)
              (function() {
                if (typeof window !== 'undefined') {
                  // Load analytics helper
                  fetch('/api/analytics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: window.location.pathname }), keepalive: true }).catch(() => {});
                }
              })();
            `,
          }}
        />
      </body>
    </html>
  );
}
