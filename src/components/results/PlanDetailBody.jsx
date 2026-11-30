/**
 * Shared detailed breakdown rendered inside both the #1 Hero Plan Card
 * and any expanded accordion card in "Other Eligible Plans".
 */
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  Clock,
  Info,
  ListChecks,
  ShieldAlert,
} from 'lucide-react';
import { formatINR, formatPercent } from '@/lib/formatters';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight } from 'lucide-react';
import { findBlogPostForPlan } from '@/data/blogPosts';
import { useBlogPosts } from '@/hooks/useBlogPosts';
import { buildPlanProjectionSeries } from '@/engine';
import { BankComparisonBars } from './BankComparisonBars';
import { ProjectionGraph } from './ProjectionGraph';

function RuleLines({ text }) {
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-800">
      {String(text).split('|').map((part, i) => (
        <p key={i}>{part.trim()}</p>
      ))}
    </div>
  );
}

export function PlanDetailBody({ plan }) {
  const [showBranchChecklist, setShowBranchChecklist] = useState(false);
  const projectionSeries = useMemo(() => buildPlanProjectionSeries(plan), [plan]);
  const { posts: blogPosts } = useBlogPosts(false);
  const linkedGuide = useMemo(() => findBlogPostForPlan(plan, blogPosts), [plan, blogPosts]);
  const hasDeferredPension = (plan.estimatedRetirementMonthlyPension || 0) > 0;
  const payoutFreq = plan.payoutFrequency || 'NONE';
  const premiumsTotal =
    plan.hasLifeCover && plan.insuranceDetails
      ? Math.round((plan.insuranceDetails.monthlyPremium || 0) * 12 * (plan.insuranceDetails.policyTermYears || 0))
      : 0;
  const totalPaid = (plan.totalInvested || 0) + premiumsTotal;

  // Third stat tile strictly reflects statutory payout frequency (never implies TD pays monthly)
  let thirdTile;
  if (plan.isRollingAnnualStagger && (plan.monthlyPayout || 0) > 0) {
    thirdTile = {
      label: 'Staggered Annual Interest (Mo. 13+)',
      value: `${formatINR(plan.monthlyPayout)}/mo`,
      sub: '1 TD’s annual interest paid each month (12 staggered TDs)',
    };
  } else if (payoutFreq === 'MONTHLY' && (plan.periodicPayout || 0) > 0) {
    thirdTile = {
      label: 'Monthly Interest Payout',
      value: `${formatINR(plan.periodicPayout)}/mo`,
      sub: 'Paid monthly to linked POSA',
    };
  } else if (payoutFreq === 'QUARTERLY' && (plan.periodicPayout || 0) > 0) {
    thirdTile = {
      label: 'Quarterly Interest Payout',
      value: `${formatINR(plan.periodicPayout)}/qtr`,
      sub: 'Paid quarterly (Apr/Jul/Oct/Jan) to POSA',
    };
  } else if (payoutFreq === 'ANNUAL' && (plan.periodicPayout || 0) > 0) {
    thirdTile = {
      label: 'Annual Interest Payout',
      value: `${formatINR(plan.periodicPayout)}/yr`,
      sub: 'Paid annually to linked POSA (not monthly)',
    };
  } else if ((plan.monthlyPayout || 0) > 0) {
    thirdTile = {
      label: 'Combined Monthly-Eq. Cashflow',
      value: `${formatINR(plan.monthlyPayout)}/mo`,
      sub: 'Combined across constituent payout schedules',
    };
  } else if (hasDeferredPension) {
    thirdTile = {
      label: 'Est. Monthly Pension (Age 60)',
      value: `${formatINR(plan.estimatedRetirementMonthlyPension)}/mo`,
      sub: 'Projected at active payout rate',
    };
  } else {
    thirdTile = {
      label: 'Total interest earned',
      value: formatINR(plan.totalInterest),
      sub: 'Over full projection horizon',
    };
  }

  return (
    <div className="space-y-5">
      {/* Three Stat Tiles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4">
          {plan.isStandaloneInsurance && plan.insuranceDetails?.bonusPer1000 ? (
            <>
              <p className="text-xs font-bold text-emerald-800">
                Declared Bonus Rate
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-900">
                ₹{plan.insuranceDetails.bonusPer1000} / ₹1k SA
              </p>
              <p className="mt-0.5 text-xs text-emerald-700">
                Simple reversionary (illustrative, not guaranteed)
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-bold text-emerald-800">
                Yearly return
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-900">
                {formatPercent(plan.effectiveAnnualReturn)}
              </p>
              <p className="mt-0.5 text-xs text-emerald-700">Annualized yield (projected)</p>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold text-slate-600">
            Total you pay
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
            {formatINR(totalPaid)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {premiumsTotal > 0
              ? `Savings ${formatINR(plan.totalInvested)} + insurance premiums ${formatINR(premiumsTotal)}`
              : 'All the money you put in'}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4">
          <p className="text-xs font-bold text-amber-900">
            {thirdTile.label}
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-amber-950">
            {thirdTile.value}
          </p>
          <p className="mt-0.5 text-xs text-amber-800">{thirdTile.sub}</p>
        </div>
      </div>

      {/* Allocation Breakdown for Multi-Scheme Combos */}
      {Array.isArray(plan.allocation) && plan.allocation.length > 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="mb-2.5 text-xs font-bold text-slate-600">
            How to split your money
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {plan.allocation.map((part) => (
              <div
                key={part.schemeName}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-slate-800">{part.schemeName}</span>
                <span className="font-extrabold tabular-nums text-slate-900">
                  {formatINR(part.amount)} ({Math.round(part.sharePct)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Statutory Cap Overflow Notice */}
      {plan.capInfo?.capApplied && plan.capInfo.idleAmount > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold">
              Scheme limit reached: {formatINR(plan.capInfo.idleAmount)} is left over
            </p>
            <p className="leading-relaxed text-amber-900">
              This scheme caps deposits at {formatINR(plan.capInfo.capAmount)}.
              {plan.capInfo.suggestedAlternative
                ? ` Consider pairing the remaining ${formatINR(plan.capInfo.idleAmount)} in ${plan.capInfo.suggestedAlternative.name} (${formatPercent(plan.capInfo.suggestedAlternative.rate)} p.a., uncapped) — see the 2-Scheme Combo below.`
                : ' Consider an uncapped National Savings Time Deposit or Recurring Deposit Account for the surplus.'}
            </p>
          </div>
        </div>
      )}

      {/* Strictly Separated Insurance Cover Details (§7.2 Compliance) */}
      {plan.hasLifeCover && plan.insuranceDetails && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-indigo-950">
          <div className="flex items-center gap-2 font-extrabold">
            <ShieldAlert className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <span>Life cover (kept separate): {plan.insuranceDetails.policyName}</span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-xl bg-white/80 p-2.5">
              <span className="block text-xs font-bold text-indigo-700">
                Monthly premium
              </span>
              <span className="text-sm font-extrabold text-slate-900">
                {formatINR(plan.insuranceDetails.monthlyPremium)}/mo
              </span>
            </div>
            <div className="rounded-xl bg-white/80 p-2.5">
              <span className="block text-xs font-bold text-indigo-700">
                Life cover amount
              </span>
              <span className="text-sm font-extrabold text-slate-900">
                {formatINR(plan.insuranceDetails.estimatedSumAssured)}
              </span>
            </div>
            <div className="rounded-xl bg-white/80 p-2.5">
              <span className="block text-xs font-bold text-indigo-700">
                Policy length
              </span>
              <span className="text-sm font-extrabold text-slate-900">
                {plan.insuranceDetails.policyTermYears} Years
              </span>
            </div>
          </div>
          <p className="mt-2 text-xs font-medium text-indigo-900">
            Note: {plan.insuranceDetails.bonusDisclaimer} Kept strictly separate from National Small Savings Scheme projections above (illustrative awareness only; not an insurance solicitation).
          </p>
          {plan.insuranceDetails.sourceNote && (
            <p className="mt-1 text-xs text-indigo-800">
              Eligibility source: {plan.insuranceDetails.sourceNote}
            </p>
          )}
        </div>
      )}

      {/* Plain-English "How this plan works" — Compact Flow Strip + Action Steps */}
      <div className="space-y-4 rounded-2xl border border-[#E5DFCE] bg-white p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#0B3B34]">
          <ListChecks className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          <span>How this plan works</span>
        </div>

        {/* Compact 3-Stage Money-Flow Strip (headlines only — no duplicate prose) */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(Array.isArray(plan.timeline) && plan.timeline.length === 3
            ? plan.timeline
            : [
                {
                  stage: 'Step 1 · Start',
                  title: plan.isStandaloneInsurance
                    ? `Cover ~${formatINR(plan.insuranceDetails?.estimatedSumAssured || 0)}`
                    : `${formatINR(plan.totalInvested)} Invested`,
                },
                {
                  stage: 'Step 2 · Along the Way',
                  title: plan.isStandaloneInsurance
                    ? `₹${plan.insuranceDetails?.bonusPer1000 || 52}/₹1k Bonus*`
                    : plan.payoutFrequency === 'MONTHLY'
                      ? `${formatINR(plan.periodicPayout)}/mo Payout`
                      : plan.payoutFrequency === 'QUARTERLY'
                        ? `${formatINR(plan.periodicPayout)}/qtr Payout`
                        : plan.payoutFrequency === 'ANNUAL'
                          ? `${formatINR(plan.periodicPayout)}/yr Payout`
                          : 'Compounds Automatically',
                },
                {
                  stage: 'Step 3 · At the End',
                  title: `Total ${formatINR(plan.finalMaturityValue)}`,
                },
              ]
          ).map((item, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-center rounded-xl border border-[#E5DFCE] bg-[#FAF7EE]/80 px-3.5 py-2.5"
            >
              <span className="w-fit rounded-full bg-[#0B3B34] px-2 py-0.5 text-[11px] font-bold text-[#F2B134]">
                {item.stage}
              </span>
              <p className="mt-1.5 text-sm font-extrabold text-[#0B3B34]">{item.title}</p>
            </div>
          ))}
        </div>

        {(() => {
          const howToList =
            Array.isArray(plan.howToSteps) && plan.howToSteps.length > 0
              ? plan.howToSteps
              : Array.isArray(plan.steps)
                ? plan.steps
                : [];
          if (howToList.length === 0) {
            return plan.summary ? (
              <p className="text-sm font-medium leading-relaxed text-[#3D5C56]">{plan.summary}</p>
            ) : null;
          }
          return (
            <div className="space-y-2.5 rounded-xl border border-[#E5DFCE] bg-[#FAF7EE]/45 p-3.5">
              <p className="text-xs font-extrabold text-[#0B3B34]">
                What to do
              </p>
              <ol className="space-y-2">
                {howToList.map((step, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[#3D5C56]"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B3B34] text-xs font-bold text-[#FAF7EE]">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          );
        })()}

        {/* Collapsible Branch Visit Checklist (Forms & KYC) */}
        {(() => {
          const reqList =
            Array.isArray(plan.requirements) && plan.requirements.length > 0
              ? plan.requirements
              : [
                  'Active Post Office Savings Account (POSB / POSA) for automatic interest or maturity credit',
                  'KYC documents (Aadhaar, PAN) and Nominee details',
                ];
          const hasHighRiskKyc = (plan.totalInvested || 0) > 1000000;
          return (
            <div className="rounded-xl border border-[#E5DFCE] bg-white">
              <button
                type="button"
                onClick={() => setShowBranchChecklist((prev) => !prev)}
                aria-expanded={showBranchChecklist}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-[#0B3B34]">
                    Before you visit the branch (Forms &amp; KYC)
                  </span>
                  {hasHighRiskKyc && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      &gt; ₹10L Source of Funds KYC
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#3D5C56] transition-transform ${
                    showBranchChecklist ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {showBranchChecklist && (
                <ul className="space-y-1.5 border-t border-[#E5DFCE] px-3.5 py-3">
                  {reqList.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-sm leading-relaxed text-[#3D5C56]"
                    >
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]"
                        aria-hidden="true"
                      />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })()}
      </div>

      <h3 className="pt-1 text-base font-extrabold text-[#0B3B34]">Things to know before you start</h3>
      {/* Loan Eligibility & If you need the money early */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-sky-200/90 bg-sky-50/70 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
            <Building2 className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <span>Borrowing against it</span>
          </div>
          <RuleLines text={plan.loanRules || 'Refer to official Ministry of Finance / National Small Savings Scheme rules.'} />
        </div>

        <div className="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
            <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>If you need the money early</span>
          </div>
          <RuleLines text={plan.prematureRules || 'Refer to official Ministry of Finance / National Small Savings Scheme rules.'} />
        </div>
      </div>

      {/* Tax Caveat */}
      {plan.taxFlags?.tax_note && (
        <div className="flex items-start gap-2 rounded-xl bg-slate-100/80 px-3.5 py-2.5 text-sm leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <p>
            <strong className="text-slate-800">Tax:</strong> {plan.taxFlags.tax_note}
          </p>
        </div>
      )}
      <h3 className="pt-1 text-base font-extrabold text-[#0B3B34]">How it compares with a bank</h3>
      {/* Bank Comparison Bars */}
      <BankComparisonBars plan={plan} />

      {/* Year-by-Year Growth Projection Graph */}
      <ProjectionGraph
        series={projectionSeries}
        schemeName={plan.title}
        bankFdLabel={
          plan.smartBenchmarks?.primary?.label ||
          (plan.benchmarks?.isSeniorFdRate ? 'Leading Bank FD (Senior)' : 'Leading Bank FD')
        }
        secondaryLabel={plan.smartBenchmarks?.secondary?.label || 'Bank Savings'}
        isIllustrative={Boolean(plan.hasIllustrativeBonus)}
      />

      {/* Linked Full guide (Blog) */}
      {linkedGuide && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#0B3B34]/20 bg-[#EDF6F3] p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#0B3B34]" aria-hidden="true" />
            <div>
              <p className="text-xs font-extrabold text-[#0F766E]">
                Full guide
              </p>
              <p className="text-xs font-bold text-[#0B3B34]">{linkedGuide.title}</p>
            </div>
          </div>
          <Link
            to={`/blog/${linkedGuide.slug}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0B3B34] px-4 py-2 text-xs font-bold text-[#FAF7EE] hover:bg-[#0F4A41]"
          >
            <span>Read Full Guide</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

    </div>
  );
}
