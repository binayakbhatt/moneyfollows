/**
 * Per-route SEO & LLM-SEO metadata manager.
 * Updates document title, meta description, robots directive, canonical link,
 * Open Graph tags, and optional JSON-LD structured data cleanly on route change.
 */
import { useEffect } from 'react';

const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://moneyfollows.com').replace(/\/$/, '');

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([key, value]) => {
    el.setAttribute(key, value);
  });
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SeoHead({
  title,
  description,
  path = '/',
  noIndex = false,
  jsonLd = null,
}) {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const fullTitle = title
      ? `${title} | moneyfollows.com`
      : 'moneyfollows.com — National Small Savings Schemes & PLI/RPLI Calculator';
    const canonicalUrl = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

    document.title = fullTitle;

    if (description) {
      upsertMeta('meta[name="description"]', { name: 'description', content: description });
      upsertMeta('meta[property="og:description"]', {
        property: 'og:description',
        content: description,
      });
      upsertMeta('meta[name="twitter:description"]', {
        name: 'twitter:description',
        content: description,
      });
    }

    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noIndex ? 'noindex, nofollow' : 'index, follow',
    });

    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });

    if (!noIndex) {
      upsertCanonical(canonicalUrl);
    }

    // Manage route-specific JSON-LD script node
    const existingScript = document.getElementById('route-jsonld');
    if (existingScript) {
      existingScript.remove();
    }

    if (jsonLd && !noIndex) {
      const script = document.createElement('script');
      script.id = 'route-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      const node = document.getElementById('route-jsonld');
      if (node) node.remove();
    };
  }, [title, description, path, noIndex, jsonLd]);

  return null;
}
