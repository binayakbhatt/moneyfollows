/**
 * Ranked results container revealed after the user submits the calculator.
 * Includes aria-live="polite" announcements, #1 Hero Plan Card, a beginner-friendly
 * Top 3 Picks vs. All Strategies toggle, Ineligible Drawer, and compliance footer.
 */
import { forwardRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HeroPlanCard } from './HeroPlanCard';
import { PlanAccordionItem } from './PlanAccordionItem';
import { IneligibleDrawer } from './IneligibleDrawer';

export const ResultsSection = forwardRef(function ResultsSection(
  { evaluation, settings },
  ref
) {
  const [showAllPlans, setShowAllPlans] = useState(false);

  if (!evaluation) return null;

  const { topPlan, otherPlans, ineligibleSchemes, meta } = evaluation;
  const visibleOtherPlans = showAllPlans ? otherPlans : otherPlans.slice(0, 3);
  const hiddenCount = Math.max(0, otherPlans.length - visibleOtherPlans.length);

  return (
    <section
      ref={ref}
      id="planner-results"
      aria-live="polite"
      aria-label="Ranked National Small Savings plan comparisons"
      className="mx-auto max-w-4xl scroll-mt-20 space-y-8 pt-2"
    >
      {topPlan ? (
        <HeroPlanCard plan={topPlan} meta={meta} />
      ) : (
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-950">
          <p className="font-bold">No verified eligible plans matched your current criteria.</p>
          <p className="mt-1 text-xs text-amber-800">
            Adjust your deposit amount, mode, or review the eligibility reasons below.
          </p>
        </div>
      )}

      {otherPlans.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                {showAllPlans ? 'All Eligible Plans & Smart Combos' : 'Top Alternative Plans'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Click any plan to view step-by-step setup, bank comparisons, and year-by-year growth.
              </p>
            </div>

            {otherPlans.length > 3 && (
              <div className="inline-flex w-fit rounded-xl border border-[#E5DFCE] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setShowAllPlans(false)}
                  className={cn(
                    'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-all',
                    !showAllPlans
                      ? 'bg-[#0B3B34] text-[#FAF7EE]'
                      : 'text-[#3D5C56] hover:text-[#0B3B34]'
                  )}
                >
                  Top 3 Picks
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllPlans(true)}
                  className={cn(
                    'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-all',
                    showAllPlans
                      ? 'bg-[#0B3B34] text-[#FAF7EE]'
                      : 'text-[#3D5C56] hover:text-[#0B3B34]'
                  )}
                >
                  All Strategies ({otherPlans.length})
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {visibleOtherPlans.map((plan) => (
              <PlanAccordionItem key={plan.id} plan={plan} />
            ))}
          </div>

          {!showAllPlans && hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAllPlans(true)}
              className="w-full cursor-pointer rounded-2xl border border-dashed border-[#0B3B34]/35 bg-[#FAF7EE] py-3 text-xs font-extrabold text-[#0B3B34] hover:bg-[#EDF6F3]"
            >
              Show {hiddenCount} more eligible strategies &amp; smart combos
            </button>
          )}
        </div>
      )}

      <IneligibleDrawer ineligibleSchemes={ineligibleSchemes} />

      <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <div className="space-y-1">
          <p>
            <strong className="text-slate-800">Assumptions &amp; Rate Cycle ({meta.quarterLabel}):</strong>{' '}
            {settings?.disclaimer}
          </p>
          {settings?.protection_note && <p>{settings.protection_note}</p>}
        </div>
      </div>
    </section>
  );
});
