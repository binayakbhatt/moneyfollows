/**
 * Ranked results container revealed after the user submits the calculator.
 * Includes aria-live="polite" announcements, #1 Hero Plan Card, Other Eligible Plans
 * accordion list, Ineligible Drawer, and mandatory compliance assumptions footer.
 */
import { forwardRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import { HeroPlanCard } from './HeroPlanCard';
import { PlanAccordionItem } from './PlanAccordionItem';
import { IneligibleDrawer } from './IneligibleDrawer';

export const ResultsSection = forwardRef(function ResultsSection(
  { evaluation, settings },
  ref
) {
  if (!evaluation) return null;

  const { topPlan, otherPlans, ineligibleSchemes, meta } = evaluation;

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

      {/* Other Eligible Plans */}
      {otherPlans.length > 0 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Other Eligible Plans (Ranked by Goal)
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Includes single schemes, 2-scheme combos, and 3-scheme combos. Click any plan to view
              setup steps.
            </p>
          </div>

          <div className="space-y-3">
            {otherPlans.map((plan) => (
              <PlanAccordionItem key={plan.id} plan={plan} />
            ))}
          </div>
        </div>
      )}

      {/* Ineligible Schemes (Collapsed) */}
      <IneligibleDrawer ineligibleSchemes={ineligibleSchemes} />

      {/* Mandatory Compliance & Assumptions Notice (§7.6) */}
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
