/**
 * #1 Ranked Plan Hero Card with deep forest 2px border, rupee-gold trophy badge,
 * plan-type & unlock badges, dark forest top-right maturity box, and full detail breakdown.
 */
import { Trophy, Unlock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatINR, formatTenure } from '@/lib/formatters';
import { getPlanWhereToOpen } from '@/data/lifeEventNames';
import { getLifeGoalById } from '@/data/lifeGoals';
import { PlanDetailBody } from './PlanDetailBody';

export function HeroPlanCard({ plan, meta }) {
  if (!plan) return null;
  const whereToOpen = getPlanWhereToOpen(plan);

  const matchedLifeGoal = meta?.lifeGoalId ? getLifeGoalById(meta.lifeGoalId) : null;
  const badgeLabel = matchedLifeGoal
    ? `#1 BEST FOR ${matchedLifeGoal.title.toUpperCase()}`
    : meta?.goal === 'monthly_income'
      ? '#1 HIGHEST MONTHLY PAYOUT'
      : meta?.goal === 'retirement_pension'
        ? '#1 RETIREMENT MATCH'
        : meta?.goal === 'child_milestone'
          ? '#1 CHILD MILESTONE MATCH'
          : meta?.goal === 'savings_plus_cover'
            ? '#1 SAVINGS + COVER MATCH'
            : '#1 HIGHEST RETURN';

  return (
    <article
      aria-label={`Top ranked plan: ${plan.title}`}
      className="rounded-3xl border-2 border-[#0B3B34] bg-white p-5 shadow-xl shadow-[#0B3B34]/8 sm:p-7"
    >
      {/* Header Row */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E5DFCE] pb-6 md:flex-row md:items-start">
        <div className="space-y-3">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="emeraldSolid"
              className="px-3 py-1 text-[11px] font-extrabold tracking-wide"
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{badgeLabel}</span>
            </Badge>

            <Badge variant="slate" className="text-[11px] font-bold">
              {plan.planType}
            </Badge>

            <Badge
              variant={whereToOpen.channel === 'both' ? 'blue' : 'slate'}
              className="text-[11px] font-bold"
            >
              Where to open: {whereToOpen.label}
            </Badge>

            {Array.isArray(plan.unlockBadges) &&
              plan.unlockBadges.map((unlock) => (
                <Badge key={unlock} variant="blue" className="text-[11px] font-bold">
                  <Unlock className="h-3 w-3" aria-hidden="true" />
                  <span>{unlock}</span>
                </Badge>
              ))}
          </div>

          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#0B3B34] sm:text-2xl">
              {plan.title}
            </h2>
            <p className="mt-1 text-xs font-medium text-[#3D5C56]">
              {formatTenure(plan.horizonMonths)} horizon • {meta?.quarterLabel || 'Active Quarter'} •
              Age {meta?.age}
            </p>
          </div>
        </div>

        {/* Deep Forest Rounded Box Top-Right: FINAL MATURITY VALUE */}
        <div className="shrink-0 rounded-2xl bg-[#0B3B34] px-5 py-4 text-left md:min-w-[225px] md:text-right">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#B8CCC6]">
            Final Maturity Value
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#F2B134] sm:text-3xl">
            {formatINR(plan.finalMaturityValue)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#B8CCC6]">
            Illustrative projection ({formatTenure(plan.horizonMonths)})
          </p>
        </div>
      </div>

      {/* Full Plan Details */}
      <PlanDetailBody plan={plan} />
    </article>
  );
}
