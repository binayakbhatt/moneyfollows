/**
 * Global footer displaying brand identity, active rate quarter label,
 * Admin-configured social media links, and mandatory Indian regulatory disclosures.
 */
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { FALLBACK_CATALOG } from '@/config/fallbackCatalog';
import { useSiteSettings } from '@/hooks/useSiteSettings';

const SOCIAL_LABELS = [
  { key: 'youtube', label: 'YouTube' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'twitter', label: 'X (Twitter)' },
  { key: 'telegram', label: 'Telegram' },
  { key: 'whatsapp', label: 'WhatsApp' },
];

export function Footer({ quarterLabel = FALLBACK_CATALOG.ratePeriod.quarter_label }) {
  const { settings } = useSiteSettings();
  const social = settings?.social || {};
  const activeSocials = SOCIAL_LABELS.filter(
    (item) => typeof social[item.key] === 'string' && social[item.key].trim().startsWith('http')
  );

  return (
    <footer className="mt-16 border-t border-[#E5DFCE] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-3xl space-y-2">
          <p className="text-sm font-bold text-[#0B3B34]">
            moneyfollows.com — Independent National Small Savings &amp; PLI/RPLI Strategy Planner
          </p>
          <p className="text-xs leading-relaxed text-[#3D5C56]">
            Every rupee, on its best path. Educational strategy calculator only; does not connect
            users with any intermediary, representative, or sales channel. Not affiliated with,
            endorsed by, or representing the Ministry of Finance, National Savings Institute,
            Directorate of PLI, or any Government authority. Not an IRDAI-licensed insurance
            intermediary, web aggregator, or SEBI-registered investment adviser.
          </p>

          {activeSocials.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#3D5C56]">
                Follow Us:
              </span>
              {activeSocials.map((item) => (
                <a
                  key={item.key}
                  href={social[item.key].trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[#E5DFCE] bg-[#FAF7EE] px-3 py-1 text-xs font-bold text-[#0B3B34] transition-colors hover:border-[#0B3B34] hover:bg-[#EDF6F3]"
                >
                  <span>{item.label}</span>
                  <ExternalLink className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[#0B3B34]/15 bg-[#EDF6F3] px-3.5 py-1.5 text-xs font-semibold text-[#0B3B34]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Active Rate Cycle: {quarterLabel}</span>
        </div>
      </div>
    </footer>
  );
}
