/**
 * Collapsible accordion row for ranked eligible plans (#2..N) styled in the brand palette.
 */
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatINR, formatPercent } from '@/lib/formatters';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { getPlanWhereToOpen } from '@/data/lifeEventNames';
import { PlanDetailBody } from './PlanDetailBody';

function formatHorizonHeader(months) {
  if (!Number.isFinite(months) || months <= 0) return 'MATURITY VALUE';
  if (months < 12) return `${months}-MO VALUE`;
  const years = Math.round(months / 12);
  return `${years}-YR VALUE`;
}

export function PlanAccordionItem({ plan }) {
  const [open, setOpen] = useState(false);
  const whereToOpen = getPlanWhereToOpen(plan);
  const panelId = `plan-panel-${plan.id}`;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      trackEvent('plan_expanded', {
        plan_type: plan.planType,
        rank: plan.rank,
      });
    }
  };

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border bg-white transition-all',
        open ? 'border-[#0B3B34]/40 shadow-md' : 'border-[#E5DFCE] hover:border-[#0B3B34]/30'
      )}
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-[#FAF7EE]/70 sm:p-5 cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0B3B34] px-2 text-[11px] font-extrabold text-[#FAF7EE]">
              #{plan.rank}
            </span>
            <Badge variant="slate" className="text-[11px]">
              {plan.planType}
            </Badge>
            <Badge
              variant={whereToOpen.channel === 'both' ? 'blue' : 'slate'}
              className="text-[10px] font-bold"
            >
              {whereToOpen.shortLabel}
            </Badge>
            <Badge variant="emerald" className="text-[11px] font-extrabold">
              {plan.isStandaloneInsurance && plan.insuranceDetails?.bonusPer1000
                ? `₹${plan.insuranceDetails.bonusPer1000} / ₹1k SA bonus`
                : `${formatPercent(plan.effectiveAnnualReturn)} eff.`}
            </Badge>
          </div>

          <h3 className="truncate text-sm font-extrabold text-[#0B3B34] sm:text-base">
            {plan.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
              {formatHorizonHeader(plan.horizonMonths)}
            </p>
            <p className="text-base font-extrabold tabular-nums text-[#0B3B34] sm:text-lg">
              {formatINR(plan.finalMaturityValue)}
            </p>
          </div>

          <ChevronDown
            className={cn(
              'h-5 w-5 text-[#3D5C56] transition-transform duration-200',
              open && 'rotate-180 text-[#0B3B34]'
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      {open && (
        <div id={panelId} className="border-t border-[#E5DFCE] bg-[#FAF7EE]/40 p-4 sm:p-6">
          <PlanDetailBody plan={plan} />
        </div>
      )}
    </div>
  );
}
