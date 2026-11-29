/**
 * Top-level page wrapper providing the sticky Navbar, skip-to-content link,
 * privacy-safe analytics page-view tracking, main content landmark, and compliance Footer.
 */
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { FALLBACK_CATALOG } from '@/config/fallbackCatalog';
import { initAnalytics, trackPageView } from '@/lib/analytics';

export function AppShell({ quarterLabel = FALLBACK_CATALOG.ratePeriod.quarter_label }) {
  const location = useLocation();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7EE] text-[#0B3B34]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#0B3B34] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#FAF7EE]"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <Footer quarterLabel={quarterLabel} />
    </div>
  );
}
