/**
 * Smart Peer & Post-Tax Comparison Bar Chart.
 * Compares each plan against its true category-matched peer and sovereign reality benchmark
 * (instead of only a generic Bank FD), with live Tax Slab (0% / 10% / 20% / 30%) and
 * CPI Inflation (5.7%) toggles plus DICGC ₹5L safety disclosure.
 */
import { useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { applyTaxAndInflation, DEFAULT_CPI_INFLATION_RATE } from '@/engine';
import { formatINR, formatPercent } from '@/lib/formatters';
import { cn } from '@/lib/utils';

const TAX_SLABS = [
  { value: 0, label: '0% (Pre-Tax)' },
  { value: 10, label: '10%' },
  { value: 20, label: '20%' },
  { value: 30, label: '30%' },
];

export function BankComparisonBars({ plan }) {
  const { benchmarks, smartBenchmarks, finalMaturityValue, totalInvested, horizonMonths } = plan;
  const [taxSlab, setTaxSlab] = useState(0);
  const [adjustInflation, setAdjustInflation] = useState(false);

  if (!benchmarks) return null;

  const cpiRate = smartBenchmarks?.cpiRate || DEFAULT_CPI_INFLATION_RATE;
  const isPlanTaxFree = Boolean(smartBenchmarks?.isPlanTaxFree || plan.taxFlags?.eee);

  const primaryPeer = smartBenchmarks?.primary || {
    label: benchmarks.isSeniorFdRate ? 'Leading Bank FD (Senior)' : 'Leading Bank FD',
    rate: benchmarks.bankFdRate,
    taxable: true,
    value: benchmarks.bankFdValue,
  };

  const secondaryPeer = smartBenchmarks?.secondary || {
    label: 'Bank Savings Account',
    rate: benchmarks.bankSavingsRate,
    taxable: true,
    value: benchmarks.bankSavingsValue,
  };

  const schemeAdj = applyTaxAndInflation(finalMaturityValue, totalInvested, horizonMonths, {
    isTaxFree: isPlanTaxFree,
    taxSlabPct: taxSlab,
    adjustInflation,
    cpiRate,
  });

  const primaryAdj = applyTaxAndInflation(primaryPeer.value, totalInvested, horizonMonths, {
    isTaxFree: primaryPeer.taxable === false,
    taxSlabPct: taxSlab,
    adjustInflation,
    cpiRate,
  });

  const secondaryAdj = applyTaxAndInflation(secondaryPeer.value, totalInvested, horizonMonths, {
    isTaxFree: secondaryPeer.taxable === false,
    taxSlabPct: taxSlab,
    adjustInflation,
    cpiRate,
  });

  const maxVal = Math.max(
    schemeAdj.displayValue,
    primaryAdj.displayValue,
    secondaryAdj.displayValue,
    1
  );

  const schemeLabel = plan.title || 'Selected Scheme';
  const deltaVsPrimary = schemeAdj.displayValue - primaryAdj.displayValue;
  const deltaVsSecondary = schemeAdj.displayValue - secondaryAdj.displayValue;
  const beatsPrimary = deltaVsPrimary > 0.5;
  const beatsSecondary = deltaVsSecondary > 0.5;

  const preTaxEquivalent =
    isPlanTaxFree && taxSlab > 0 && plan.effectiveAnnualReturn > 0
      ? plan.effectiveAnnualReturn / (1 - taxSlab / 100)
      : null;

  const rows = [
    {
      key: 'scheme',
      label: schemeLabel,
      badge: isPlanTaxFree ? (plan.isStandaloneInsurance ? 'Sec 10(10D)*' : 'EEE Tax-Free') : null,
      sublabel:
        plan.isStandaloneInsurance && plan.insuranceDetails?.bonusPer1000
          ? `₹${plan.insuranceDetails.bonusPer1000}/₹1k SA bonus (illustrative)`
          : taxSlab > 0
            ? `${formatPercent(isPlanTaxFree ? plan.effectiveAnnualReturn : plan.effectiveAnnualReturn * (1 - taxSlab / 100))} post-tax`
            : `${formatPercent(plan.effectiveAnnualReturn)} eff.`,
      value: schemeAdj.displayValue,
      pct: Math.max(8, (schemeAdj.displayValue / maxVal) * 100),
      barClass: 'bg-[#0B3B34]',
      valueClass: 'text-[#0B3B34]',
    },
    {
      key: 'primary',
      label: primaryPeer.label,
      badge: 'Primary Peer',
      sublabel:
        taxSlab > 0 && primaryPeer.taxable !== false
          ? `${formatPercent(primaryPeer.rate)} pre-tax → ${formatPercent(primaryPeer.rate * (1 - taxSlab / 100))} post-tax`
          : `${formatPercent(primaryPeer.rate)} p.a.`,
      value: primaryAdj.displayValue,
      pct: Math.max(8, (primaryAdj.displayValue / maxVal) * 100),
      barClass: 'bg-[#F2B134]',
      valueClass: 'text-[#8A5A00]',
    },
    {
      key: 'secondary',
      label: secondaryPeer.label,
      badge: 'Market / Sovereign Peer',
      sublabel:
        taxSlab > 0 && secondaryPeer.taxable !== false
          ? `${formatPercent(secondaryPeer.rate)} pre-tax → ${formatPercent(secondaryPeer.rate * (1 - taxSlab / 100))} post-tax`
          : `${formatPercent(secondaryPeer.rate)} p.a.`,
      value: secondaryAdj.displayValue,
      pct: Math.max(8, (secondaryAdj.displayValue / maxVal) * 100),
      barClass: 'bg-[#6F8F87]',
      valueClass: 'text-[#3D5C56]',
    },
  ];

  return (
    <div className="space-y-4 rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/75 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0B3B34]">
            True Peer Benchmark Comparison
          </h4>
          <p className="mt-0.5 text-[11px] text-[#3D5C56]">
            Government-backed National Small Savings (openable via Post Offices &amp; designated banks where eligible) vs. commercial bank FDs &amp; market peers
            {adjustInflation ? ` (in today’s ₹ at ${cpiRate}% CPI)` : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Income tax slab"
            className="inline-flex items-center rounded-xl border border-[#E5DFCE] bg-white p-0.5 text-[11px]"
          >
            <span className="px-2 font-bold text-[#5A756E]">Tax:</span>
            {TAX_SLABS.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setTaxSlab(s.value)}
                className={cn(
                  'rounded-lg px-2 py-1 font-bold transition-colors cursor-pointer',
                  taxSlab === s.value
                    ? 'bg-[#0B3B34] text-[#FAF7EE]'
                    : 'text-[#3D5C56] hover:bg-[#FAF7EE]'
                )}
              >
                {s.value === 0 ? '0%' : `${s.value}%`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAdjustInflation((prev) => !prev)}
            aria-pressed={adjustInflation}
            className={cn(
              'rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer',
              adjustInflation
                ? 'border-[#0F766E] bg-[#EDF6F3] text-[#0B3B34]'
                : 'border-[#E5DFCE] bg-white text-[#3D5C56] hover:bg-[#FAF7EE]'
            )}
          >
            {adjustInflation ? `✓ Real Value (${cpiRate}% CPI)` : `Adjust for ${cpiRate}% CPI`}
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        {rows.map((row) => (
          <div key={row.key} className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-[#0B3B34]">{row.label}</span>
                {row.badge && (
                  <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#3D5C56] ring-1 ring-[#E5DFCE]">
                    {row.badge}
                  </span>
                )}
                <span className="font-medium text-[#3D5C56]">({row.sublabel})</span>
              </div>
              <span className={`shrink-0 font-extrabold tabular-nums ${row.valueClass}`}>
                {formatINR(row.value)}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#E8E1CF]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${row.barClass}`}
                style={{ width: `${row.pct.toFixed(1)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2 rounded-xl border border-[#E5DFCE] bg-white px-3.5 py-3 text-xs leading-relaxed text-[#3D5C56]">
        {beatsPrimary ? (
          <p>
            <strong className="text-[#0B3B34]">
              +{formatINR(deltaVsPrimary)} ahead of {primaryPeer.label}
            </strong>
            {beatsSecondary
              ? ` (and +${formatINR(deltaVsSecondary)} ahead of ${secondaryPeer.label})`
              : ` (trails ${secondaryPeer.label} by ${formatINR(Math.abs(deltaVsSecondary))})`}
            {taxSlab > 0 ? ` at the ${taxSlab}% tax slab.` : ' pre-tax.'}
            {preTaxEquivalent && (
              <span className="ml-1 font-bold text-[#0F766E]">
                Because this scheme is tax-exempt, it equals a {formatPercent(preTaxEquivalent)}{' '}
                pre-tax Bank FD in the {taxSlab}% slab.
              </span>
            )}
          </p>
        ) : (
          <p>
            <strong className="text-amber-800">
              Trails {primaryPeer.label} by {formatINR(Math.abs(deltaVsPrimary))}
            </strong>
            {taxSlab > 0 ? ` at the ${taxSlab}% tax slab` : ''} — evaluate whether sovereign
            safety, liquidity, or scheme-specific rules justify the lower headline return.
          </p>
        )}

        {smartBenchmarks?.verdict && (
          <p className="text-[11px] text-[#3D5C56]">
            <strong className="text-[#0B3B34]">Candid Assessment:</strong> {smartBenchmarks.verdict}{' '}
            {smartBenchmarks.caveat}
          </p>
        )}

        {taxSlab >= 20 && !isPlanTaxFree && !schemeAdj.beatsInflation && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              <strong>Inflation Reality Check:</strong> In the {taxSlab}% tax slab, this taxable
              return drops below the {cpiRate}% CPI inflation floor. Consider filling tax-free
              buckets (PPF / SSA) first or comparing Arbitrage Funds for short horizons.
            </span>
          </div>
        )}
      </div>

      {(totalInvested || 0) > 500000 && (
        <div className="flex items-start gap-2 rounded-xl border border-[#0F766E]/25 bg-[#EDF6F3] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#0B3B34]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
          <p>
            <strong>Safety Cap Note:</strong> Bank FDs are insured by DICGC only up to{' '}
            <strong>₹5,00,000</strong> per depositor per bank (principal + interest combined).
            National Small Savings Schemes carry a <strong>100% Government of India Sovereign Guarantee</strong>{' '}
            with no insurance cap.
          </p>
        </div>
      )}
    </div>
  );
}
