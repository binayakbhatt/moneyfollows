/**
 * Post-Tax & Inflation Impact Breakdown for the selected plan.
 * Shows only the user's own Total Invested vs. Projected Plan Value across
 * selectable Income Tax Slabs (0% / 10% / 20% / 30%) and optional 5.7% CPI adjustment.
 */
import { useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { applyTaxAndInflation, DEFAULT_CPI_INFLATION_RATE } from '@/engine';
import { formatINR, formatPercent } from '@/lib/formatters';
import { cn } from '@/lib/utils';

const TAX_SLABS = [
  { value: 0, label: '0%' },
  { value: 10, label: '10%' },
  { value: 20, label: '20%' },
  { value: 30, label: '30%' },
];

export function BankComparisonBars({ plan }) {
  const { smartBenchmarks, finalMaturityValue, totalInvested, horizonMonths } = plan;
  const [taxSlab, setTaxSlab] = useState(0);
  const [adjustInflation, setAdjustInflation] = useState(false);

  if (!finalMaturityValue && !totalInvested) return null;

  const cpiRate = smartBenchmarks?.cpiRate || DEFAULT_CPI_INFLATION_RATE;
  const isPlanTaxFree = Boolean(smartBenchmarks?.isPlanTaxFree || plan.taxFlags?.eee);

  const schemeAdj = applyTaxAndInflation(finalMaturityValue, totalInvested, horizonMonths, {
    isTaxFree: isPlanTaxFree,
    taxSlabPct: taxSlab,
    adjustInflation,
    cpiRate,
  });

  const investedDisplay = totalInvested || 0;
  const maxVal = Math.max(schemeAdj.displayValue, investedDisplay, 1);
  const netGain = schemeAdj.displayValue - investedDisplay;

  const schemeLabel = plan.title || 'Selected Plan';
  const yieldSublabel =
    plan.isStandaloneInsurance && plan.insuranceDetails?.bonusPer1000
      ? `₹${plan.insuranceDetails.bonusPer1000}/₹1k SA bonus (illustrative)`
      : taxSlab > 0
        ? `${formatPercent(
            isPlanTaxFree
              ? plan.effectiveAnnualReturn
              : plan.effectiveAnnualReturn * (1 - taxSlab / 100)
          )} post-tax`
        : `${formatPercent(plan.effectiveAnnualReturn)} eff.`;

  const rows = [
    {
      key: 'invested',
      label: 'Total You Put In',
      badge: null,
      sublabel: 'Your principal deposits',
      value: investedDisplay,
      pct: Math.max(8, (investedDisplay / maxVal) * 100),
      barClass: 'bg-[#94A8A2]',
      valueClass: 'text-[#3D5C56]',
    },
    {
      key: 'scheme',
      label: schemeLabel,
      badge: isPlanTaxFree
        ? plan.isStandaloneInsurance
          ? 'Sec 10(10D)*'
          : 'EEE Tax-Free'
        : null,
      sublabel: yieldSublabel,
      value: schemeAdj.displayValue,
      pct: Math.max(8, (schemeAdj.displayValue / maxVal) * 100),
      barClass: 'bg-[#0B3B34]',
      valueClass: 'text-[#0B3B34]',
    },
  ];

  return (
    <div className="space-y-4 rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/75 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0B3B34]">
            Post-Tax &amp; Inflation Check
          </h4>
          <p className="mt-0.5 text-[11px] text-[#3D5C56]">
            See your projected return after income tax
            {adjustInflation ? ` and ${cpiRate}% annual inflation (in today’s ₹)` : ''}.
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
                  'cursor-pointer rounded-lg px-2 py-1 font-bold transition-colors',
                  taxSlab === s.value
                    ? 'bg-[#0B3B34] text-[#FAF7EE]'
                    : 'text-[#3D5C56] hover:bg-[#FAF7EE]'
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAdjustInflation((prev) => !prev)}
            aria-pressed={adjustInflation}
            className={cn(
              'cursor-pointer rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors',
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
        <p>
          <strong className="text-[#0B3B34]">
            Estimated Net Gain: {netGain >= 0 ? `+${formatINR(netGain)}` : formatINR(netGain)}
          </strong>
          {taxSlab > 0
            ? isPlanTaxFree
              ? ` — 100% tax-exempt (EEE), so zero tax is deducted even in the ${taxSlab}% slab.`
              : ` after ${taxSlab}% income tax on interest.`
            : ' (pre-tax projection).'}
        </p>

        {taxSlab >= 20 && !isPlanTaxFree && !schemeAdj.beatsInflation && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              <strong>Inflation Check:</strong> In the {taxSlab}% tax slab, this taxable post-tax
              return falls below {cpiRate}% CPI inflation. Consider utilizing tax-free schemes
              (PPF / SSA) where eligible.
            </span>
          </div>
        )}
      </div>

      {(totalInvested || 0) > 500000 && (
        <div className="flex items-start gap-2 rounded-xl border border-[#0F766E]/25 bg-[#EDF6F3] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#0B3B34]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
          <p>
            <strong>Sovereign Backing:</strong> National Small Savings Schemes carry a{' '}
            <strong>100% Government of India Sovereign Guarantee</strong> across the entire
            permitted deposit balance.
          </p>
        </div>
      )}
    </div>
  );
}
