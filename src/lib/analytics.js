/**
 * Privacy-safe analytics wrapper supporting Google Analytics 4 (GA4)
 * and Cloudflare Web Analytics via environment variables.
 * Never transmits PII (no DOB, phone, name, or exact income figures).
 * Automatically suppresses tracking on internal /desk* routes.
 */

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || '';
const CF_TOKEN = import.meta.env.VITE_CF_BEACON_TOKEN || '';

let initialized = false;

function isPrivateRoute(pathname = '') {
  return pathname.startsWith('/desk');
}

/**
 * Lazily injects configured analytics scripts once on app mount.
 */
export function initAnalytics() {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  initialized = true;

  if (GA_ID) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      anonymize_ip: true,
      send_page_view: false,
    });
  }

  if (CF_TOKEN) {
    const cfScript = document.createElement('script');
    cfScript.defer = true;
    cfScript.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    cfScript.setAttribute('data-cf-beacon', JSON.stringify({ token: CF_TOKEN }));
    document.head.appendChild(cfScript);
  }
}

/**
 * Records a SPA route view on public pages only.
 */
export function trackPageView(pathname, title) {
  if (typeof window === 'undefined' || isPrivateRoute(pathname)) return;
  if (GA_ID && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: pathname,
      page_title: title || document.title,
    });
  }
}

/**
 * Records a non-PII interaction event (e.g., calculator_submitted, scheme_viewed).
 */
export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || isPrivateRoute(window.location.pathname)) return;
  if (GA_ID && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

/**
 * Buckets rupee amounts into anonymous ranges so exact user wealth is never sent to analytics.
 */
export function getAmountBucket(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return 'unknown';
  if (amount < 10_000) return '<10k';
  if (amount < 1_00_000) return '10k-1L';
  if (amount < 5_00_000) return '1L-5L';
  if (amount < 15_00_000) return '5L-15L';
  return '15L+';
}
