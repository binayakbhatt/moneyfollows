/**
 * Smart Return Maximizer home page designed around the moneyfollows.com brand identity:
 * Deep Forest Green (#0B3B34) hero, Rupee Gold (#F2B134) accent, Warm Cream (#FAF7EE) canvas.
 * Compliant with Ministry of Finance & IRDAI fair-disclosure guidelines (independent educational tool).
 */
import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useCatalog } from '@/hooks/useCatalog';
import { useCustomStrategies } from '@/hooks/useCustomStrategies';
import { usePlannerStore } from '@/store/usePlannerStore';
import { evaluatePlanner } from '@/engine';
import { calculateCompletedAge, formatPercent } from '@/lib/formatters';
import { getAmountBucket, trackEvent } from '@/lib/analytics';
import { SeoHead } from '@/components/seo/SeoHead';
import { BrandMark } from '@/components/brand/BrandLogo';
import { CalculatorCard } from '@/components/calculator/CalculatorCard';
import { LifeEventCalculator } from '@/components/calculator/LifeEventCalculator';
import { getLifeGoalById } from '@/data/lifeGoals';
import { cn } from '@/lib/utils';
import { TrustStrip } from '@/components/calculator/TrustStrip';
import { ResultsSection } from '@/components/results/ResultsSection';

const HOME_FAQ_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How does the 12-Month Rolling Deposit Plan (12 × 5-Yr Time Deposits) work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You open one National Savings Time Deposit Account (5-Year) every month for 12 consecutive months. Since each 5-Year Time Deposit pays annual interest 12 months after opening, from Month 13 onward one deposit pays out its annual interest every month.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is moneyfollows.com affiliated with the Ministry of Finance or an insurance intermediary?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. moneyfollows.com is an independent educational mathematical calculator. It is not affiliated with the Ministry of Finance, National Savings Institute, Directorate of PLI, or any Government authority, and is not an IRDAI-licensed insurance intermediary or SEBI-registered investment adviser.',
      },
    },
  ],
};

export function HomePage() {
  const { catalog } = useCatalog();
  const { customStrategies } = useCustomStrategies(false);
  const { ratePeriod, settings, profiles } = catalog;

  const [searchParams, setSearchParams] = useSearchParams();
  const calculatorView = usePlannerStore((s) => s.calculatorView);
  const activeLifeGoalId = usePlannerStore((s) => s.activeLifeGoalId);
  const setCalculatorView = usePlannerStore((s) => s.setCalculatorView);
  const selectLifeGoal = usePlannerStore((s) => s.selectLifeGoal);

  const mode = usePlannerStore((s) => s.mode);
  const lumpSumAmount = usePlannerStore((s) => s.lumpSumAmount);
  const monthlyAmount = usePlannerStore((s) => s.monthlyAmount);
  const horizonYears = usePlannerStore((s) => s.horizonYears);
  const dob = usePlannerStore((s) => s.dob);
  const profileId = usePlannerStore((s) => s.profileId);
  const goal = usePlannerStore((s) => s.goal);
  const childType = usePlannerStore((s) => s.childType);
  const childAge = usePlannerStore((s) => s.childAge);
  const hasSubmitted = usePlannerStore((s) => s.hasSubmitted);
  const submissionCount = usePlannerStore((s) => s.submissionCount);
  const submitCalculation = usePlannerStore((s) => s.submitCalculation);

  const resultsRef = useRef(null);

  const amount = mode === 'monthly' ? monthlyAmount : lumpSumAmount;
  const age = calculateCompletedAge(dob);

  useEffect(() => {
    const urlGoal = searchParams.get('goal');
    if (urlGoal && getLifeGoalById(urlGoal)) {
      selectLifeGoal(urlGoal);
    }
  }, [searchParams, selectLifeGoal]);

  const effectiveLifeGoalId = calculatorView === 'life_event' ? activeLifeGoalId : null;

  const evaluation = useMemo(() => {
    if (!hasSubmitted || age === null || age < 18) return null;
    return evaluatePlanner(
      {
        mode,
        amount,
        horizonYears,
        age,
        profileId,
        goal,
        lifeGoalId: effectiveLifeGoalId,
        childType,
        childAge,
      },
      { ...catalog, customStrategies }
    );
  }, [
    hasSubmitted,
    mode,
    amount,
    horizonYears,
    age,
    profileId,
    goal,
    effectiveLifeGoalId,
    childType,
    childAge,
    catalog,
    customStrategies,
  ]);

  useEffect(() => {
    if (submissionCount > 0 && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [submissionCount]);

  const handleSubmit = () => {
    submitCalculation();
    trackEvent('calculator_submitted', {
      mode,
      goal,
      amount_bucket: getAmountBucket(amount),
      horizon_years: horizonYears,
    });
  };

  return (
    <div className="space-y-8">
      <SeoHead
        title="Smart Return Maximizer — National Small Savings Schemes Calculator"
        description="Compare National Small Savings Schemes (5-Yr Time Deposit, PPF, RD, SCSS, MIS, SSA), Post Office Life Insurance (PLI), and Rural Postal Life Insurance (RPLI) transparently against bank savings and bank FDs."
        path="/"
        jsonLd={HOME_FAQ_JSONLD}
      />

      {/* Deep Forest Brand Hero Card */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0B3B34] px-6 py-10 text-[#FAF7EE] shadow-xl shadow-[#0B3B34]/15 sm:px-10 sm:py-12">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#F2B134]/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-[#166055]/40 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#FAF7EE]/15 bg-[#0F4A41] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7EE]">
            <Shield className="h-3.5 w-3.5 shrink-0 text-[#F2B134]" aria-hidden="true" />
            <span>{ratePeriod.quarter_label} rates as notified by the Ministry of Finance</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#FAF7EE] sm:text-5xl">
            Compare low-interest bank accounts against{' '}
            <span className="text-[#F2B134]">National Small Savings Schemes.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#CFE0DA] sm:text-base">
            Most bank savings accounts pay around {formatPercent(settings.bank_savings_rate)} a year.
            See which Government-backed National Small Savings Schemes and smart combinations fit your
            age, goal, and time frame in 10 seconds.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#F2B134]/95">
            <BrandMark variant="tile" className="h-5 w-5" />
            <span>Every rupee, on its best path.</span>
          </div>
        </div>
      </section>

      {/* Calculator Mode Switcher: Life-Event First (Default) | Classic All-Schemes */}
      <div className="space-y-4">
        <div className="mx-auto flex w-fit items-center gap-1 rounded-2xl border border-[#E5DFCE] bg-white p-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setCalculatorView('life_event')}
            className={cn(
              'cursor-pointer rounded-xl px-4 py-2 text-xs font-extrabold transition-all sm:text-sm',
              calculatorView === 'life_event'
                ? 'bg-[#0B3B34] text-[#FAF7EE] shadow-xs'
                : 'text-[#3D5C56] hover:text-[#0B3B34]'
            )}
          >
            Choose by Life Goal (19 Goals)
          </button>
          <button
            type="button"
            onClick={() => {
              setCalculatorView('classic');
              if (searchParams.get('goal')) {
                searchParams.delete('goal');
                setSearchParams(searchParams, { replace: true });
              }
            }}
            className={cn(
              'cursor-pointer rounded-xl px-4 py-2 text-xs font-extrabold transition-all sm:text-sm',
              calculatorView === 'classic'
                ? 'bg-[#0B3B34] text-[#FAF7EE] shadow-xs'
                : 'text-[#3D5C56] hover:text-[#0B3B34]'
            )}
          >
            Classic Calculator (All Schemes)
          </button>
        </div>

        {calculatorView === 'life_event' ? (
          <LifeEventCalculator profiles={profiles} onSubmit={handleSubmit} />
        ) : (
          <CalculatorCard profiles={profiles} onSubmit={handleSubmit} />
        )}
      </div>

      {/* Conditional Trust Strip */}
      <TrustStrip
        settings={settings}
        topPlan={evaluation?.topPlan}
        hasSubmitted={hasSubmitted}
      />

      {/* Ranked Results (Revealed Only After CTA) */}
      {hasSubmitted && evaluation && (
        <ResultsSection ref={resultsRef} evaluation={evaluation} settings={settings} />
      )}
    </div>
  );
}
