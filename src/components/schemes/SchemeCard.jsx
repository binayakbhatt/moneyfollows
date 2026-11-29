/**
 * Summary card for a single National Small Savings Scheme or PLI/RPLI policy
 * in the Explore Schemes & Policies directory.
 * Insurance cards display Declared Bonus per ₹1,000 Sum Assured, Sum Assured limits,
 * and Entry/Maturity ages — never "% p.a." interest or deposit limits.
 */
import { ArrowUpRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { effectiveAnnualRate } from '@/engine';
import { formatCompactINR, formatINR, formatPercent, formatTenure } from '@/lib/formatters';
import { getSchemeLifeEvent, getSchemeWhereToOpen } from '@/data/lifeEventNames';

export function SchemeCard({ scheme, onSelect }) {
  const lifeEventInfo = getSchemeLifeEvent(scheme.code);
  const whereToOpen = getSchemeWhereToOpen(scheme);
  const isInsurance = Boolean(scheme.is_insurance);
  const hasVerifiedRate = isInsurance
    ? !scheme.needs_verification && Number(scheme.bonus_per_1000_sa) > 0
    : !scheme.needs_verification && scheme.nominal_rate > 0;
  const ear =
    !isInsurance && hasVerifiedRate
      ? effectiveAnnualRate(scheme.nominal_rate, scheme.compounding)
      : null;

  return (
    <article className="flex flex-col justify-between rounded-3xl border border-[#E5DFCE] bg-white p-5 shadow-xs transition-all hover:border-[#0B3B34]/40 hover:shadow-md">
      <div className="space-y-3.5">
        {/* Category & Status Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="emerald">{scheme.category}</Badge>
            {scheme.tax_flags?.eee && <Badge variant="amber">EEE Tax Status*</Badge>}
            {!scheme.tax_flags?.eee && scheme.tax_flags?.section_80c && (
              <Badge variant="slate">Sec 80C*</Badge>
            )}
          </div>

          {hasVerifiedRate ? (
            isInsurance ? (
              <span
                title="Simple reversionary bonus declared annually (illustrative, not guaranteed)"
                className="inline-flex items-center gap-1 rounded-full bg-[#0B3B34] px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#F2B134]"
              >
                ₹{scheme.bonus_per_1000_sa} / ₹1k SA*
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0B3B34] px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#F2B134]">
                {formatPercent(scheme.nominal_rate)} p.a.
              </span>
            )
          ) : (
            <Badge variant="amber" className="text-[11px]">
              <AlertCircle className="h-3 w-3" aria-hidden="true" />
              <span>Pending Verification</span>
            </Badge>
          )}
        </div>

        {/* Title & Gazette Reference */}
        <div>
          <h2 className="text-base font-extrabold leading-snug text-[#0B3B34]">
            {scheme.name}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {lifeEventInfo && (
              <span className="inline-flex items-center rounded-md bg-[#FEF6E4] px-2 py-0.5 text-[11px] font-bold text-[#8A5A00]">
                Best for: {lifeEventInfo.relatableName}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${
                whereToOpen.channel === 'both'
                  ? 'bg-sky-50 text-sky-900 ring-1 ring-sky-200'
                  : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
              }`}
            >
              Where to open: {whereToOpen.label}
            </span>
          </div>
          {scheme.gazette_ref && (
            <p className="mt-1 text-[11px] font-medium text-[#3D5C56]">{scheme.gazette_ref}</p>
          )}
        </div>

        {/* Key Specs Grid — distinct layout for Insurance vs Small Savings */}
        {isInsurance ? (
          <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-[#FAF7EE] p-3 text-xs">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                Entry Age
              </dt>
              <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                {scheme.entry_age_label || `${scheme.min_age}–${scheme.max_age} Yrs`}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                Declared Bonus*
              </dt>
              <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                ₹{scheme.bonus_per_1000_sa} / ₹1k SA
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                Min Sum Assured
              </dt>
              <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                {formatINR(scheme.min_sum_assured || 10000)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                Max Sum Assured
              </dt>
              <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                {formatCompactINR(scheme.max_sum_assured || 1000000)}
              </dd>
            </div>
          </dl>
        ) : (
          <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-[#FAF7EE] p-3 text-xs">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                Tenure
              </dt>
              <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                {formatTenure(scheme.tenure_months)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                {hasVerifiedRate ? 'Effective Yield' : 'Compounding'}
              </dt>
              <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                {hasVerifiedRate ? formatPercent(ear) : scheme.compounding}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                Min Deposit
              </dt>
              <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                {formatINR(scheme.min_amount)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                Max Limit
              </dt>
              <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                {scheme.max_amount
                  ? `${formatINR(scheme.max_amount)}${scheme.is_annual_cap ? '/yr' : ''}`
                  : 'No Upper Cap'}
              </dd>
            </div>
          </dl>
        )}

        {/* Top Highlight */}
        {scheme.highlights?.[0] && (
          <p className="line-clamp-2 text-xs leading-relaxed text-[#3D5C56]">
            {scheme.highlights[0]}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#E5DFCE] pt-3.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3D5C56]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>{isInsurance ? 'POLI Rules, 2011 (*Illustrative)' : 'NSSF Rules'}</span>
        </span>

        <button
          type="button"
          onClick={() => onSelect(scheme)}
          className="inline-flex items-center gap-1 rounded-xl bg-[#EDF6F3] px-3 py-1.5 text-xs font-extrabold text-[#0B3B34] transition-colors hover:bg-[#0B3B34] hover:text-[#FAF7EE] cursor-pointer"
        >
          <span>View Rules</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
