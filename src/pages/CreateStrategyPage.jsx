/**
 * Interactive "Create Your Own Strategy" builder page.
 * Lets users combine 1 to 4 National Small Savings Schemes and/or PLI/RPLI policies
 * from a dropdown, checks statutory caps and eligibility in real time, and renders
 * combined projections and a live year-by-year ProjectionGraph.
 */
import { useMemo, useState } from 'react';
import { Plus, Trash2, AlertTriangle, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';
import { useCatalog } from '@/hooks/useCatalog';
import {
  lumpSumMaturity,
  recurringMaturity,
  insuranceEndowmentProjection,
  bankBenchmarks,
  effectiveReturn,
} from '@/engine';
import { formatINR } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { SeoHead } from '@/components/seo/SeoHead';
import { Badge } from '@/components/ui/badge';
import { ProjectionGraph } from '@/components/results/ProjectionGraph';

const DEFAULT_LEGS = [
  { id: 'leg-1', schemeCode: 'POTD_5YR', amount: 300000 },
  { id: 'leg-2', schemeCode: 'PPF', amount: 150000 },
];

export function CreateStrategyPage() {
  const { catalog } = useCatalog();
  const { schemes, settings, ratePeriod } = catalog;

  const savingsSchemes = useMemo(
    () => schemes.filter((s) => s.active !== false && !s.is_insurance),
    [schemes]
  );
  const insuranceSchemes = useMemo(
    () => schemes.filter((s) => s.active !== false && s.is_insurance),
    [schemes]
  );

  const [mode, setMode] = useState('lump_sum');
  const [horizonYears, setHorizonYears] = useState(5);
  const [age, setAge] = useState(35);
  const [legs, setLegs] = useState(DEFAULT_LEGS);

  const handleAddLeg = () => {
    if (legs.length >= 4) return;
    const usedCodes = new Set(legs.map((l) => l.schemeCode));
    const nextScheme =
      savingsSchemes.find((s) => !usedCodes.has(s.code)) || savingsSchemes[0];
    setLegs((prev) => [
      ...prev,
      {
        id: `leg-${Date.now()}`,
        schemeCode: nextScheme.code,
        amount: mode === 'monthly' ? 5000 : 100000,
      },
    ]);
  };

  const handleRemoveLeg = (id) => {
    if (legs.length <= 1) return;
    setLegs((prev) => prev.filter((l) => l.id !== id));
  };

  const handleUpdateLeg = (id, patch) => {
    setLegs((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setLegs((prev) =>
      prev.map((l) => ({
        ...l,
        amount: nextMode === 'monthly' ? Math.min(25000, Math.max(1000, Math.round(l.amount / 20))) : Math.max(50000, l.amount * 20),
      }))
    );
  };

  const analysis = useMemo(() => {
    const years = Math.max(1, Math.min(30, Math.round(Number(horizonYears) || 5)));
    const months = years * 12;
    const safeAge = Math.max(18, Math.min(90, Math.round(Number(age) || 35)));

    let savingsInvested = 0;
    let savingsFinal = 0;
    let insuranceInvested = 0;
    let insuranceIllustrativeMaturity = 0;
    let insuranceTotalSumAssured = 0;
    const warnings = [];
    const legDetails = [];

    for (const leg of legs) {
      const scheme = schemes.find((s) => s.code === leg.schemeCode);
      const amt = Math.max(0, Number(leg.amount) || 0);
      if (!scheme || amt <= 0) continue;

      if (safeAge < scheme.min_age) {
        warnings.push(`${scheme.short_name} requires you to be at least ${scheme.min_age} years old.`);
      }
      if (safeAge > scheme.max_age) {
        warnings.push(`${scheme.short_name} is open up to age ${scheme.max_age}.`);
      }
      if (scheme.is_annual_cap && scheme.max_amount) {
        const annualEntered = mode === 'monthly' ? amt * 12 : amt;
        if (annualEntered > scheme.max_amount) {
          warnings.push(
            `${scheme.short_name} has a yearly limit of ${formatINR(scheme.max_amount)}. Any extra amount does not earn interest.`
          );
        }
      } else if (scheme.max_amount && !scheme.is_insurance && amt > scheme.max_amount) {
        warnings.push(
          `${scheme.short_name} has a maximum deposit limit of ${formatINR(scheme.max_amount)} per person.`
        );
      }
      if (!scheme.is_insurance && (scheme.lock_in_months || 0) > months) {
        warnings.push(
          `${scheme.short_name} normally runs for ${Math.round(scheme.tenure_months / 12)} years, which is longer than your ${years}-year goal.`
        );
      }

      if (scheme.is_insurance) {
        const term = Math.max(5, Math.min(years, Math.max(5, 60 - safeAge)));
        const monthlyPrem = mode === 'monthly' ? amt : Math.round(amt / (term * 12));
        const proj = insuranceEndowmentProjection(monthlyPrem, scheme, term);
        if (proj) {
          insuranceInvested += proj.totalInvested;
          insuranceIllustrativeMaturity += proj.illustrativeMaturityValue;
          insuranceTotalSumAssured += proj.estimatedSumAssured;
          legDetails.push({
            scheme,
            amount: amt,
            invested: proj.totalInvested,
            finalValue: proj.illustrativeMaturityValue,
            isInsurance: true,
            sumAssured: proj.estimatedSumAssured,
          });
        }
      } else {
        const useMonthly =
          scheme.mode === 'monthly' || (scheme.mode === 'both' && mode === 'monthly');
        const calc = useMonthly
          ? recurringMaturity(amt, scheme, months)
          : lumpSumMaturity(amt, scheme, months);

        savingsInvested += calc.totalInvested;
        savingsFinal += calc.maturityValue;

        legDetails.push({
          scheme,
          amount: amt,
          invested: calc.totalInvested,
          finalValue: calc.maturityValue,
          isInsurance: false,
          ear: calc.effectiveAnnualReturn,
        });
      }
    }

    const combinedInvested = savingsInvested + insuranceInvested;
    const combinedFinal = savingsFinal + insuranceIllustrativeMaturity;
    const totalInputAmount = legs.reduce((sum, l) => sum + (Number(l.amount) || 0), 0);

    const bench = bankBenchmarks(
      { mode, amount: totalInputAmount, age: safeAge, contributionMonths: months },
      months,
      settings
    );

    const savingsEar =
      savingsInvested > 0 && savingsFinal > savingsInvested
        ? effectiveReturn([
            { month: 0, amount: -savingsInvested },
            { month: months, amount: savingsFinal },
          ])
        : 0;

    const series = [];
    for (let yr = 0; yr <= years; yr += 1) {
      if (yr === 0) {
        const startVal = mode === 'lump_sum' ? totalInputAmount : 0;
        series.push({
          year: 0,
          label: 'Start',
          invested: startVal,
          schemeValue: startVal,
          bankFdValue: startVal,
          bankSavingsValue: startVal,
        });
        continue;
      }
      if (yr === years) {
        series.push({
          year: yr,
          label: `Yr ${yr}`,
          invested: combinedInvested,
          schemeValue: combinedFinal,
          bankFdValue: bench.bankFdValue,
          bankSavingsValue: bench.bankSavingsValue,
        });
        continue;
      }
      const m = yr * 12;
      const frac = yr / years;
      const bYr = bankBenchmarks(
        { mode, amount: totalInputAmount, age: safeAge, contributionMonths: m },
        m,
        settings
      );
      const approxInv = mode === 'lump_sum' ? combinedInvested : combinedInvested * frac;
      const approxVal =
        approxInv + (combinedFinal - combinedInvested) * Math.pow(frac, 1.15);
      series.push({
        year: yr,
        label: `Yr ${yr}`,
        invested: approxInv,
        schemeValue: approxVal,
        bankFdValue: bYr.bankFdValue,
        bankSavingsValue: bYr.bankSavingsValue,
      });
    }

    return {
      years,
      savingsEar,
      insuranceTotalSumAssured,
      combinedInvested,
      combinedFinal,
      bench,
      warnings,
      legDetails,
      series,
    };
  }, [legs, mode, horizonYears, age, schemes, settings]);

  return (
    <div className="space-y-8">
      <SeoHead
        title="Create Your Own Savings Strategy"
        description="Build your own custom mix of National Small Savings Schemes, Post Office Life Insurance (PLI), and Rural Postal Life Insurance (RPLI) and see live year-by-year projections."
        path="/create-strategy"
      />

      {/* Hero Header */}
      <section className="rounded-3xl bg-[#0B3B34] px-6 py-8 text-[#FAF7EE] shadow-lg sm:px-9">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#FAF7EE]/15 bg-[#0F4A41] px-3 py-1 text-xs font-semibold text-[#F2B134]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Custom Strategy Builder • {ratePeriod.quarter_label}</span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
          Create Your Own Savings Strategy
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#CFE0DA]">
          Pick up to 4 schemes from the dropdown, enter how much you want to put in each, and
          instantly see how your custom plan grows compared to a bank FD.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Strategy Builder Controls */}
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-5 rounded-3xl border border-[#E5DFCE] bg-white p-5 shadow-sm sm:p-6">
            <div>
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
                1. How will you invest?
              </span>
              <div className="grid grid-cols-2 rounded-2xl bg-[#F2EDE0] p-1">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('lump_sum')}
                  className={cn(
                    'rounded-xl py-2 text-xs font-bold transition-all cursor-pointer',
                    mode === 'lump_sum'
                      ? 'bg-[#0B3B34] text-[#FAF7EE]'
                      : 'text-[#3D5C56] hover:text-[#0B3B34]'
                  )}
                >
                  One-Time Lump Sum
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('monthly')}
                  className={cn(
                    'rounded-xl py-2 text-xs font-bold transition-all cursor-pointer',
                    mode === 'monthly'
                      ? 'bg-[#0B3B34] text-[#FAF7EE]'
                      : 'text-[#3D5C56] hover:text-[#0B3B34]'
                  )}
                >
                  Monthly Saving
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="custom-horizon"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]"
                >
                  2. Years to Invest
                </label>
                <input
                  id="custom-horizon"
                  type="number"
                  min={1}
                  max={30}
                  value={horizonYears}
                  onChange={(e) => setHorizonYears(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DFCE] bg-[#FAF7EE]/70 px-3 py-2.5 text-sm font-extrabold text-[#0B3B34] focus:border-[#0B3B34] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-age"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]"
                >
                  3. Your Age
                </label>
                <input
                  id="custom-age"
                  type="number"
                  min={18}
                  max={90}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DFCE] bg-[#FAF7EE]/70 px-3 py-2.5 text-sm font-extrabold text-[#0B3B34] focus:border-[#0B3B34] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  4. Choose Your Schemes ({legs.length}/4)
                </span>
                {legs.length < 4 && (
                  <button
                    type="button"
                    onClick={handleAddLeg}
                    className="inline-flex items-center gap-1 rounded-full bg-[#EDF6F3] px-3 py-1 text-xs font-extrabold text-[#0B3B34] hover:bg-[#0B3B34] hover:text-[#FAF7EE] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Scheme</span>
                  </button>
                )}
              </div>

              {legs.map((leg, idx) => (
                <div
                  key={leg.id}
                  className="space-y-2.5 rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/60 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#0B3B34]">
                      Scheme #{idx + 1}
                    </span>
                    {legs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLeg(leg.id)}
                        aria-label={`Remove scheme ${idx + 1}`}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <select
                    aria-label={`Select scheme ${idx + 1}`}
                    value={leg.schemeCode}
                    onChange={(e) => handleUpdateLeg(leg.id, { schemeCode: e.target.value })}
                    className="w-full rounded-xl border border-[#E5DFCE] bg-white px-3 py-2 text-xs font-bold text-[#0B3B34] focus:border-[#0B3B34] focus:outline-none"
                  >
                    <optgroup label="National Small Savings Schemes">
                      {savingsSchemes.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name} ({s.nominal_rate}% p.a.)
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Post Office Life Insurance (PLI) & RPLI (Illustrative)">
                      {insuranceSchemes.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name} (Bonus ₹{s.bonus_per_1000_sa}/₹1k SA*)
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-extrabold text-[#3D5C56]">
                      ₹
                    </span>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      aria-label={`Amount for scheme ${idx + 1}`}
                      value={leg.amount}
                      onChange={(e) =>
                        handleUpdateLeg(leg.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full rounded-xl border border-[#E5DFCE] bg-white py-2 pl-7 pr-14 text-sm font-extrabold text-[#0B3B34] focus:border-[#0B3B34] focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#3D5C56]">
                      {mode === 'monthly' ? '/mo' : 'once'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {analysis.warnings.length > 0 && (
            <div
              role="status"
              className="space-y-1.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
            >
              <div className="flex items-center gap-1.5 font-extrabold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span>Things to Keep in Mind</span>
              </div>
              <ul className="list-disc space-y-1 pl-5">
                {analysis.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Live Combined Projection & Graph */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-3xl border-2 border-[#0B3B34] bg-white p-5 shadow-md sm:p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E5DFCE] pb-5 sm:flex-row sm:items-center">
              <div>
                <Badge variant="emerald">Your Custom Mix ({analysis.years} Years)</Badge>
                <h2 className="mt-2 text-xl font-extrabold text-[#0B3B34]">
                  Projected Custom Strategy Summary
                </h2>
              </div>
              <div className="rounded-2xl bg-[#0B3B34] px-5 py-3.5 text-left sm:text-right">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#B8CCC6]">
                  Estimated Final Value
                </p>
                <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-[#F2B134]">
                  {formatINR(analysis.combinedFinal)}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#FAF7EE] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Total You Put In
                </p>
                <p className="mt-1 text-lg font-extrabold tabular-nums text-[#0B3B34]">
                  {formatINR(analysis.combinedInvested)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#EDF6F3] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#0B3B34]">
                  Estimated Growth
                </p>
                <p className="mt-1 text-lg font-extrabold tabular-nums text-[#0B3B34]">
                  {formatINR(Math.max(0, analysis.combinedFinal - analysis.combinedInvested))}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FEF6E4] p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A5A00]">
                  Leading Bank FD Value
                </p>
                <p className="mt-1 text-lg font-extrabold tabular-nums text-[#8A5A00]">
                  {formatINR(analysis.bench.bankFdValue)}
                </p>
              </div>
            </div>

            {analysis.insuranceTotalSumAssured > 0 && (
              <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-sky-950">
                <div className="flex items-center gap-1.5 font-extrabold text-sky-900">
                  <ShieldCheck className="h-4 w-4 text-sky-600" aria-hidden="true" />
                  <span>Separate Life Insurance Protection Included</span>
                </div>
                <p className="mt-1 leading-relaxed">
                  Estimated Life Cover (Sum Assured):{' '}
                  <strong>{formatINR(analysis.insuranceTotalSumAssured)}</strong>. Policy bonuses
                  are announced yearly and are illustrative (not guaranteed). Kept separate from
                  National Small Savings returns.
                </p>
              </div>
            )}

            <div className="mt-5 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
                Your Selected Schemes Breakdown
              </p>
              <div className="space-y-2">
                {analysis.legDetails.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DFCE] bg-[#FAF7EE]/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                      <span className="font-bold text-[#0B3B34]">{item.scheme.short_name}</span>
                    </div>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="text-[#3D5C56]">In: {formatINR(item.invested)}</span>
                      <span className="font-extrabold text-[#0B3B34]">
                        Est. Out: {formatINR(item.finalValue)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <ProjectionGraph
            series={analysis.series}
            schemeName="Your Custom Strategy"
            bankFdLabel={
              analysis.bench.isSeniorFdRate ? 'Leading Bank FD (Senior)' : 'Leading Bank FD'
            }
            isIllustrative={analysis.insuranceTotalSumAssured > 0}
          />
        </div>
      </div>
    </div>
  );
}
