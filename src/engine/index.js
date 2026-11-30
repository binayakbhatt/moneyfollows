/**
 * Public entry point for the moneyfollows.com calculation engine.
 * Exposes both individual primitives and the unified evaluatePlanner() orchestrator.
 */
export { effectiveAnnualRate, effectiveReturn } from './rates';
export {
  getProfileUnlockInfo,
  evaluateSchemeEligibility,
  partitionSchemesByEligibility,
  applySchemeCap,
} from './eligibility';
export {
  lumpSumMaturity,
  payoutStream,
  recurringMaturity,
  rollingTdPlan,
  payoutToRdCombo,
  tdToEeeFeeder,
  insuranceEndowmentProjection,
} from './calculators';
export {
  bankBenchmarks,
  computeSmartBenchmarks,
  getBenchmarkProfile,
  applyTaxAndInflation,
  DEFAULT_CPI_INFLATION_RATE,
  SCHEME_BENCHMARK_PROFILES,
} from './benchmarks';
export { buildCombos, rankPlans } from './planner';
export { buildPlanProjectionSeries, buildSchemeProjectionSeries } from './projections';

import { buildCombos, rankPlans } from './planner';

/**
 * End-to-end pure evaluation called by UI selectors/memos.
 * Returns { topPlan, otherPlans, allPlans, ineligibleSchemes, meta }.
 */
export function evaluatePlanner(input, catalog) {
  const { plans, eligibleSchemes, ineligibleSchemes } = buildCombos(
    catalog?.schemes || [],
    input,
    catalog
  );

  const ranked = rankPlans(plans, input.goal, input.lifeGoalId || null);

  return {
    topPlan: ranked[0] || null,
    otherPlans: ranked.slice(1),
    allPlans: ranked,
    eligibleSchemes,
    ineligibleSchemes,
    meta: {
      quarterLabel: catalog?.ratePeriod?.quarter_label || '',
      source: catalog?.source || 'fallback',
      goal: input.goal,
      lifeGoalId: input.lifeGoalId || null,
      age: input.age,
    },
  };
}

export { buildAdvancedStrategies, simulate1YrTdSnowball } from './strategies';
