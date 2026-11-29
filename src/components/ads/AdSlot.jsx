/**
 * Admin-configurable, CLS-safe Display Ad Slot.
 * Completely hidden (returns null) unless ads are explicitly enabled in Admin
 * AND both Publisher ID (ca-pub-...) and the placement Slot ID are configured.
 */
import { useEffect } from 'react';
import { useSiteSettings } from '@/hooks/useSiteSettings';

function ensureAdSenseScript(clientId) {
  if (typeof document === 'undefined' || !clientId) return;
  const existing = document.querySelector('script[data-mf-adsense="true"]');
  if (existing) return;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.dataset.mfAdsense = 'true';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
  document.head.appendChild(script);
}

export function AdSlot({ placement = 'in-article', className = '' }) {
  const { settings } = useSiteSettings();
  const ads = settings?.ads || {};

  const clientId = String(ads.adsenseClient || '').trim();
  const slotId =
    placement === 'bottom'
      ? String(ads.bottomSlotId || '').trim()
      : String(ads.inArticleSlotId || '').trim();

  const shouldRender = Boolean(ads.enabled && clientId && slotId);
  const minHeightClass =
    placement === 'bottom' ? 'min-h-[100px] sm:min-h-[96px]' : 'min-h-[140px] sm:min-h-[112px]';

  useEffect(() => {
    if (!shouldRender || typeof window === 'undefined') return;
    ensureAdSenseScript(clientId);
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // Ignore AdSense push errors in blocked environments
    }
  }, [shouldRender, clientId, slotId]);

  if (!shouldRender) return null;

  return (
    <aside
      aria-label="Advertisement"
      className={`rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 px-4 py-3 text-center ${className}`}
    >
      <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-[#6B807A]">
        Advertisement
      </p>
      <div className={`flex w-full items-center justify-center ${minHeightClass}`}>
        <ins
          className="adsbygoogle block w-full"
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
