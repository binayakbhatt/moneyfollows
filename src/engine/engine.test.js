/**
 * Comprehensive Vitest unit test suite for the moneyfollows.com calculation engine.
 * Covers first-principles math, XIRR solver, rolling TD ladder, cap overflow,
 * age/child/profile eligibility boundaries, unverified scheme guards, and goal ranking.
 */
import { describe, it, expect } from 'vitest';
import { FALLBACK_CATALOG } from '@/config/fallbackCatalog';
import { INITIAL_BLOG_POSTS, findBlogPostForPlan } from '@/data/blogPosts';
import { LIFE_GOALS, LIFE_GOAL_TABS } from '@/data/lifeGoals';
import { getSchemeWhereToOpen, getPlanWhereToOpen } from '@/data/lifeEventNames';
import { getYouTubeEmbedUrl } from '@/lib/youtube';
import {
  effectiveAnnualRate,
  effectiveReturn,
  lumpSumMaturity,
  recurringMaturity,
  payoutStream,
  rollingTdPlan,
  payoutToRdCombo,
  tdToEeeFeeder,
  insuranceEndowmentProjection,
  buildPlanProjectionSeries,
  buildSchemeProjectionSeries,
  simulate1YrTdSnowball,
  bankBenchmarks,
  getBenchmarkProfile,
  applyTaxAndInflation,
  evaluateSchemeEligibility,
  applySchemeCap,
  buildCombos,
  rankPlans,
  evaluatePlanner,
} from './index';

/**
 * Helper to clone fallback catalog and optionally activate specific test schemes
 * with explicit test rates (without mutating seed data).
 */
function buildTestCatalog(overrides = {}) {
  const cloned = structuredClone(FALLBACK_CATALOG);
  cloned.schemes = cloned.schemes.map((s) =>
    overrides[s.code] ? { ...s, ...overrides[s.code] } : s
  );
  return cloned;
}

describe('effectiveAnnualRate', () => {
  it('converts 7.5% nominal quarterly compounding to ~7.71% effective', () => {
    const ear = effectiveAnnualRate(7.5, 'QUARTERLY');
    expect(ear).toBeCloseTo(7.713587, 4);
    expect(Number(ear.toFixed(2))).toBe(7.71);
  });

  it('returns nominal rate unchanged for ANNUAL, SIMPLE, and NONE compounding', () => {
    expect(effectiveAnnualRate(7.1, 'ANNUAL')).toBeCloseTo(7.1, 6);
    expect(effectiveAnnualRate(7.4, 'SIMPLE')).toBeCloseTo(7.4, 6);
    expect(effectiveAnnualRate(8.2, 'NONE')).toBeCloseTo(8.2, 6);
  });

  it('converts monthly compounding accurately', () => {
    const ear = effectiveAnnualRate(12, 'MONTHLY');
    expect(ear).toBeCloseTo(12.6825, 3);
  });
});

describe('effectiveReturn (XIRR solver)', () => {
  it('recovers exact annual return for simple 1-year and 5-year lump sums', () => {
    const oneYear = effectiveReturn([
      { month: 0, amount: -100000 },
      { month: 12, amount: 107500 },
    ]);
    expect(oneYear).toBeCloseTo(7.5, 4);

    const fiveYear = effectiveReturn([
      { month: 0, amount: -100000 },
      { month: 60, amount: 100000 * Math.pow(1.071, 5) },
    ]);
    expect(fiveYear).toBeCloseTo(7.1, 4);
  });

  it('handles irregular multi-cashflow schedules accurately', () => {
    const rate = effectiveReturn([
      { month: 0, amount: -50000 },
      { month: 6, amount: -50000 },
      { month: 12, amount: 10000 },
      { month: 24, amount: 105000 },
    ]);
    expect(rate).toBeGreaterThan(7.5);
    expect(rate).toBeLessThan(9.5);
  });
});

describe('lumpSumMaturity & payoutStream', () => {
  const tdScheme = FALLBACK_CATALOG.schemes.find((s) => s.code === 'POTD_5YR');

  it('computes 5-Year TD annual payout using 7.71% effective quarterly compounding', () => {
    const res = lumpSumMaturity(100000, tdScheme, 60);
    // Annual interest = 100,000 * 0.077135866 = 7,713.59; 5 years = 38,567.93
    expect(res.periodicPayout).toBeCloseTo(7713.59, 1);
    expect(res.totalInterest).toBeCloseTo(38567.93, 0);
    expect(res.maturityValue).toBeCloseTo(138567.93, 0);
    expect(res.effectiveAnnualReturn).toBeCloseTo(7.7136, 3);
  });

  it('computes monthly payout streams cleanly', () => {
    const mockMis = {
      nominal_rate: 7.4,
      compounding: 'NONE',
      payout_freq: 'MONTHLY',
      tenure_months: 60,
    };
    const stream = payoutStream(900000, mockMis, 60);
    expect(stream.periodicPayout).toBeCloseTo(5550, 2);
    expect(stream.monthlyEquivalentPayout).toBeCloseTo(5550, 2);
    expect(stream.totalPayouts).toBeCloseTo(5550 * 60, 1);
  });
});

describe('recurringMaturity', () => {
  const rdScheme = FALLBACK_CATALOG.schemes.find((s) => s.code === 'PORD_5YR');
  const ppfScheme = FALLBACK_CATALOG.schemes.find((s) => s.code === 'PPF');

  it('computes 5-Year Post Office RD (6.7% quarterly compounded) accurately', () => {
    const res = recurringMaturity(10000, rdScheme, 60);
    expect(res.totalInvested).toBe(600000);
    // Standard 5-Yr PO RD at 6.7% for ₹10,000/mo matures around ₹7,13,659
    expect(res.maturityValue).toBeGreaterThan(712000);
    expect(res.maturityValue).toBeLessThan(716000);
    expect(res.effectiveAnnualReturn).toBeCloseTo(6.87, 1);
  });

  it('computes 15-Year PPF (7.1% annual compounding) accurately', () => {
    const res = recurringMaturity(12500, ppfScheme, 180);
    expect(res.totalInvested).toBe(2250000);
    // ₹1.5L/yr for 15 yrs at 7.1% yields ~₹40.68L (monthly deposits earn ~₹39.4L)
    expect(res.maturityValue).toBeGreaterThan(3900000);
    expect(res.maturityValue).toBeLessThan(4100000);
    expect(res.effectiveAnnualReturn).toBeCloseTo(7.1, 1);
  });
});

describe('rollingTdPlan (12 × 5-Yr TDs)', () => {
  const tdScheme = FALLBACK_CATALOG.schemes.find((s) => s.code === 'POTD_5YR');

  it('gives approximately ₹771/month payout from Month 13 for ₹10,000 × 12 months', () => {
    const res = rollingTdPlan(10000, tdScheme);
    expect(res.totalInvested).toBe(120000);
    expect(Math.round(res.monthlyPayoutFromMonth13)).toBe(771);
    expect(res.totalInterestPaid).toBeCloseTo(res.monthlyPayoutFromMonth13 * 60, 1);
    expect(res.fullHorizonValue).toBeCloseTo(120000 + res.totalInterestPaid, 1);
    expect(res.effectiveAnnualReturn).toBeCloseTo(7.71, 1);
  });
});

describe('Eligibility & Statutory Caps', () => {
  it('enforces age boundaries (59 vs 60 for SCSS)', () => {
    const testCatalog = buildTestCatalog({
      SCSS: { nominal_rate: 8.2, needs_verification: false },
    });
    const scss = testCatalog.schemes.find((s) => s.code === 'SCSS');

    const age59 = evaluateSchemeEligibility(
      scss,
      { age: 59, amount: 500000, profileId: 'prof_retired', childType: 'none' },
      testCatalog.profiles
    );
    const age60 = evaluateSchemeEligibility(
      scss,
      { age: 60, amount: 500000, profileId: 'prof_retired', childType: 'none' },
      testCatalog.profiles
    );

    expect(age59.eligible).toBe(false);
    expect(age60.eligible).toBe(true);
  });

  it('enforces girl child age boundaries (9 eligible, 10 and 11 ineligible for SSA)', () => {
    const testCatalog = buildTestCatalog({
      SSA: { nominal_rate: 8.2, needs_verification: false },
    });
    const ssa = testCatalog.schemes.find((s) => s.code === 'SSA');

    const age9 = evaluateSchemeEligibility(
      ssa,
      { age: 35, amount: 10000, profileId: 'prof_grad', childType: 'girl_under_10', childAge: 9 },
      testCatalog.profiles
    );
    const age10 = evaluateSchemeEligibility(
      ssa,
      { age: 35, amount: 10000, profileId: 'prof_grad', childType: 'girl_under_10', childAge: 10 },
      testCatalog.profiles
    );
    const age11 = evaluateSchemeEligibility(
      ssa,
      { age: 35, amount: 10000, profileId: 'prof_grad', childType: 'girl_under_10', childAge: 11 },
      testCatalog.profiles
    );
    const boyChild = evaluateSchemeEligibility(
      ssa,
      { age: 35, amount: 10000, profileId: 'prof_grad', childType: 'boy', childAge: 5 },
      testCatalog.profiles
    );

    expect(age9.eligible).toBe(true);
    expect(age10.eligible).toBe(false);
    expect(age11.eligible).toBe(false);
    expect(boyChild.eligible).toBe(false);
  });

  it('excludes unverified schemes (needs_verification = true) from eligible ranks', () => {
    const scss = {
      ...FALLBACK_CATALOG.schemes.find((s) => s.code === 'SCSS'),
      nominal_rate: 0,
      needs_verification: true,
    };
    const res = evaluateSchemeEligibility(
      scss,
      { age: 65, amount: 500000, profileId: 'prof_retired', childType: 'none' },
      FALLBACK_CATALOG.profiles
    );
    expect(res.eligible).toBe(false);
    expect(res.reasons.some((r) => r.toLowerCase().includes('verification'))).toBe(true);
  });

  it('applies annual cap on PPF and reports exact idle overflow amount', () => {
    const ppf = FALLBACK_CATALOG.schemes.find((s) => s.code === 'PPF');
    const monthlyCap = applySchemeCap(25000, 'monthly', ppf);
    expect(monthlyCap.capApplied).toBe(true);
    expect(monthlyCap.investedAmount).toBe(12500);
    expect(monthlyCap.idleAmount).toBe(12500);

    const lumpCap = applySchemeCap(500000, 'lump_sum', ppf);
    expect(lumpCap.capApplied).toBe(true);
    expect(lumpCap.investedAmount).toBe(150000);
    expect(lumpCap.idleAmount).toBe(350000);
  });
});

describe('bankBenchmarks', () => {
  it('computes bank savings (2.75%) and leading bank FD (6.05%) accurately for 5-yr lump sum', () => {
    const bench = bankBenchmarks(
      { mode: 'lump_sum', amount: 500000, age: 35 },
      60,
      FALLBACK_CATALOG.settings
    );
    expect(bench.bankSavingsRate).toBe(2.75);
    expect(bench.bankFdRate).toBe(6.05);
    expect(bench.bankFdValue).toBeGreaterThan(bench.bankSavingsValue);
    expect(bench.bankFdValue).toBeCloseTo(500000 * Math.pow(1 + 0.0605 / 4, 20), 1);
  });
});

describe('Goal Ranking & Multi-Scheme Combos', () => {
  it('ranks Highest Notified Return by effective annual return', () => {
    const result = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );

    expect(result.topPlan).not.toBeNull();
    // Top plan beats Bank FD (6.05%) and Bank Savings (2.75%) with >= 7.7% effective return
    expect(result.topPlan.effectiveAnnualReturn).toBeGreaterThanOrEqual(7.7);
    expect(result.topPlan.benchmarks.beatsBankFd).toBe(true);
    expect(result.topPlan.benchmarks.beatsBankSavings).toBe(true);
  });

  it('builds 2-scheme cap-overflow combo when PPF annual cap is exceeded', () => {
    const { plans } = buildCombos(
      FALLBACK_CATALOG.schemes,
      {
        mode: 'lump_sum',
        amount: 500000,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const overflow = plans.find((p) => p.planType === '2-Scheme Combo');
    expect(overflow).toBeDefined();
    expect(overflow.totalInvested).toBe(500000);
  });

  it('ranks Regular Monthly Income by monthly payout per rupee invested', () => {
    const result = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 10000,
        age: 35,
        profileId: 'prof_grad',
        goal: 'monthly_income',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(result.topPlan.monthlyPayout).toBeGreaterThan(0);
    expect(result.topPlan.planType).toBe('Rolling Plan');
  });

  it('prioritizes Retirement Bridge for retirement_pension goal under age 60', () => {
    const result = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 10000,
        age: 35,
        profileId: 'prof_private',
        goal: 'retirement_pension',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(result.topPlan.planType).toBe('Retirement Bridge');
    expect(result.topPlan.horizonMonths).toBe(25 * 12);
  });

  it('prioritizes SSA for child_milestone when girl child < 10 and SSA is verified', () => {
    const testCatalog = buildTestCatalog({
      SSA: { nominal_rate: 8.2, needs_verification: false },
    });
    const result = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 10000,
        age: 35,
        profileId: 'prof_grad',
        goal: 'child_milestone',
        childType: 'girl_under_10',
        childAge: 5,
      },
      testCatalog
    );
    expect(result.topPlan.childRule).toBe('GIRL_UNDER_10');
  });

  it('prioritizes Savings + Life Cover and keeps insurance details separate when PLI is verified & unlocked', () => {
    const testCatalog = buildTestCatalog({
      PLI_SANTOSH: { nominal_rate: 5.2, needs_verification: false },
    });
    const result = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 10000,
        age: 35,
        profileId: 'prof_grad',
        goal: 'savings_plus_cover',
        childType: 'none',
      },
      testCatalog
    );
    expect(result.topPlan.hasLifeCover).toBe(true);
    expect(result.topPlan.hasIllustrativeBonus).toBe(true);
    expect(result.topPlan.insuranceDetails.bonusDisclaimer.toLowerCase()).toContain('illustrative');
  });

  it('preserves deterministic rank numbering from 1..N', () => {
    const ranked = rankPlans(
      [
        { id: 'a', effectiveAnnualReturn: 6.7, lockInMonths: 36, finalMaturityValue: 700000 },
        { id: 'b', effectiveAnnualReturn: 7.71, lockInMonths: 60, finalMaturityValue: 750000 },
      ],
      'highest_return'
    );
    expect(ranked[0].id).toBe('b');
    expect(ranked[0].rank).toBe(1);
    expect(ranked[1].rank).toBe(2);
  });
});

describe('Statutory Multi-Scheme Combos (TD/MIS -> RD & Dual Child Cap Stack)', () => {
  it('compounds 5-Yr TD annual payouts inside a 5-Yr RD for higher effective return than standalone TD', () => {
    const td = FALLBACK_CATALOG.schemes.find((s) => s.code === 'POTD_5YR');
    const rd = FALLBACK_CATALOG.schemes.find((s) => s.code === 'PORD_5YR');

    const combo = payoutToRdCombo(500000, td, rd, 60);
    expect(combo).not.toBeNull();
    expect(combo.totalInvested).toBe(500000);
    // Monthly-equivalent interest on ₹5L @ 7.7136% is ~₹3,214 -> rounded down to ₹3,210/mo RD
    expect(combo.rdMonthlyDeposit).toBe(3210);
    expect(combo.finalMaturityValue).toBeGreaterThan(500000 + 3214 * 60);
    expect(combo.effectiveAnnualReturn).toBeGreaterThan(7.71);
  });

  it('automatically generates MIS -> RD combo when MIS is verified', () => {
    const testCatalog = buildTestCatalog({
      POMIS: { nominal_rate: 7.4, needs_verification: false },
    });
    const { plans } = buildCombos(
      testCatalog.schemes,
      {
        mode: 'lump_sum',
        amount: 900000,
        age: 40,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      testCatalog
    );
    const misRd = plans.find((p) => p.id === 'payout_rd_sch_mis_sch_rd_5yr');
    expect(misRd).toBeDefined();
    expect(misRd.effectiveAnnualReturn).toBeGreaterThan(7.4);
  });

  it('builds 3-scheme SSA + PPF + RD child stack when girl child < 10 and monthly saving exceeds ₹25,000', () => {
    const testCatalog = buildTestCatalog({
      SSA: { nominal_rate: 8.2, needs_verification: false },
    });
    const { plans } = buildCombos(
      testCatalog.schemes,
      {
        mode: 'monthly',
        amount: 35000,
        age: 35,
        profileId: 'prof_grad',
        goal: 'child_milestone',
        childType: 'girl_under_10',
        childAge: 4,
      },
      testCatalog
    );
    const childStack = plans.find((p) => p.id.startsWith('child_stack_'));
    expect(childStack).toBeDefined();
    expect(childStack.allocation).toHaveLength(3);
    expect(childStack.allocation[0].amount).toBe(12500);
    expect(childStack.allocation[1].amount).toBe(12500);
    expect(childStack.allocation[2].amount).toBe(10000);
  });
});

describe('Expanded Multi-Scheme & Cover Bridge Strategies', () => {
  it('models 5-Yr TD -> Annual PPF Feeder while preserving lump-sum principal', () => {
    const td = FALLBACK_CATALOG.schemes.find((s) => s.code === 'POTD_5YR');
    const ppf = FALLBACK_CATALOG.schemes.find((s) => s.code === 'PPF');

    const feeder = tdToEeeFeeder(1000000, td, ppf, 180);
    expect(feeder).not.toBeNull();
    expect(feeder.totalInvested).toBe(1000000);
    expect(feeder.annualEeeDeposit).toBeCloseTo(77135.87, 0);
    expect(feeder.finalMaturityValue).toBeGreaterThan(2900000);
    expect(feeder.effectiveAnnualReturn).toBeGreaterThan(7.3);
  });

  it('builds Senior Cap-Overflow Stack (SCSS ₹30L + MIS ₹9L + 5-Yr TD) for age 60+ with ₹45L', () => {
    const testCatalog = buildTestCatalog({
      SCSS: { nominal_rate: 8.2, needs_verification: false },
      POMIS: { nominal_rate: 7.4, needs_verification: false },
    });
    const { plans } = buildCombos(
      testCatalog.schemes,
      {
        mode: 'lump_sum',
        amount: 4500000,
        age: 62,
        profileId: 'prof_retired',
        goal: 'monthly_income',
        childType: 'none',
      },
      testCatalog
    );
    const seniorStack = plans.find((p) => p.id.startsWith('senior_stack_'));
    expect(seniorStack).toBeDefined();
    expect(seniorStack.allocation[0].amount).toBe(3000000);
    expect(seniorStack.allocation[1].amount).toBe(900000);
    expect(seniorStack.allocation[2].amount).toBe(600000);
    expect(seniorStack.monthlyPayout).toBeGreaterThan(25000);
  });

  it('builds Principal-Preserving 5-Yr TD -> PLI Cover Bridge with separated insurance disclosure', () => {
    const testCatalog = buildTestCatalog({
      PLI_SANTOSH: { nominal_rate: 5.2, needs_verification: false },
    });
    const { plans } = buildCombos(
      testCatalog.schemes,
      {
        mode: 'lump_sum',
        amount: 500000,
        age: 35,
        profileId: 'prof_grad',
        goal: 'savings_plus_cover',
        childType: 'none',
      },
      testCatalog
    );
    const bridge = plans.find((p) => p.id.startsWith('td_cover_bridge_'));
    expect(bridge).toBeDefined();
    expect(bridge.totalInvested).toBe(500000);
    expect(bridge.hasLifeCover).toBe(true);
    expect(bridge.insuranceDetails.annualPremiumFundedByInterest).toBeGreaterThan(0);
    expect(bridge.insuranceDetails.bonusDisclaimer.toLowerCase()).toContain('illustrative');
  });
});

describe('Investment Horizon Filtering & Standalone PLI/RPLI Option', () => {
  it('excludes PPF (15-yr) and 5-Yr TD when user selects a 2-year horizon, showing 2-Yr TD / 1-Yr TD / POSA', () => {
    const result = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 2,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );

    const eligibleCodes = result.eligibleSchemes.map((s) => s.code);
    expect(eligibleCodes).not.toContain('PPF');
    expect(eligibleCodes).not.toContain('POTD_5YR');
    expect(eligibleCodes).not.toContain('PORD_5YR');
    expect(eligibleCodes).toContain('POTD_2YR');
    expect(eligibleCodes).toContain('POTD_1YR');
    expect(eligibleCodes).toContain('POSA');

    expect(result.topPlan).not.toBeNull();
    expect(result.topPlan.horizonMonths).toBe(24);
    expect(result.ineligibleSchemes.some((item) => item.scheme.code === 'PPF')).toBe(true);
  });

  it('includes standalone PLI Santosh as an eligible investment + life cover option for 10-year horizon', () => {
    const result = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 5000,
        horizonYears: 10,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );

    const pliPlan = result.allPlans.find((p) => p.id === 'insurance_sch_pli_santosh');
    expect(pliPlan).toBeDefined();
    expect(pliPlan.horizonMonths).toBe(120);
    expect(pliPlan.hasLifeCover).toBe(true);
    expect(pliPlan.hasIllustrativeBonus).toBe(true);
    expect(pliPlan.finalMaturityValue).toBeGreaterThan(pliPlan.totalInvested);
    expect(pliPlan.insuranceDetails.bonusDisclaimer.toLowerCase()).toContain('illustrative');
  });

  it('includes standalone RPLI Gram Santosh for rural/other profile on a 15-year horizon', () => {
    const proj = insuranceEndowmentProjection(
      2000,
      FALLBACK_CATALOG.schemes.find((s) => s.code === 'RPLI_GRAM_SANTOSH'),
      15
    );
    expect(proj).not.toBeNull();
    expect(proj.totalInvested).toBe(360000);
    expect(proj.illustrativeMaturityValue).toBeGreaterThan(550000);
    expect(proj.effectiveAnnualReturn).toBeGreaterThan(5.0);
  });
});

describe('Projection Graph Series Builders', () => {
  it('builds a monotonic year-by-year projection series anchored to the plan maturity value', () => {
    const result = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const series = buildPlanProjectionSeries(result.topPlan);
    expect(series).toHaveLength(6); // Year 0..5
    expect(series[0].year).toBe(0);
    expect(series[5].year).toBe(5);
    expect(series[5].schemeValue).toBeCloseTo(result.topPlan.finalMaturityValue, 2);
    expect(series[5].bankFdValue).toBeCloseTo(result.topPlan.benchmarks.bankFdValue, 2);
  });

  it('builds an illustrative projection series for individual schemes in the Explore Schemes modal', () => {
    const td5 = FALLBACK_CATALOG.schemes.find((s) => s.code === 'POTD_5YR');
    const proj = buildSchemeProjectionSeries(td5, 500000, 'lump_sum', FALLBACK_CATALOG.settings);
    expect(proj).not.toBeNull();
    expect(proj.points).toHaveLength(6);
    expect(proj.points[5].schemeValue).toBeGreaterThan(proj.points[5].bankFdValue);
  });
});

describe('21-Strategy Engine Expansion', () => {
  it('simulates 1-Year TD Monthly Snowball accurately over 5 years (₹10k/mo -> ~₹7.40L)', () => {
    const sim = simulate1YrTdSnowball(10000, 5, 6.9);
    expect(sim.totalInvested).toBe(600000);
    expect(sim.finalMaturityValue).toBeGreaterThan(735000);
    expect(sim.effectiveAnnualReturn).toBeGreaterThan(7.0);
  });

  it('includes TD Barbell Ladder and RD Advance Rebate Booster for ₹5L 5-Yr Lump Sum', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const ids = res.allPlans.map((p) => p.id);
    expect(ids).toContain('strat_td_barbell_ladder');
    expect(ids).toContain('strat_rd_advance_rebate');
  });

  it('includes Zero-TDS Senior Sweet Spot and Couple Pension Vault for senior with ₹45L', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 4500000,
        horizonYears: 5,
        age: 62,
        profileId: 'prof_retired',
        goal: 'monthly_income',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const ids = res.allPlans.map((p) => p.id);
    expect(ids).toContain('strat_zero_tds_senior');
    expect(ids).toContain('strat_couple_pension_vault');
  });
});

describe('TD -> Endowment Bridge & Statutory Constraints', () => {
  it('uses Endowment policy with age-aware nearest maturity and min Sum Assured on 5-Yr horizon', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 38,
        profileId: 'prof_grad',
        goal: 'savings_plus_cover',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const bridges = res.allPlans.filter((p) => p.id.startsWith('td_cover_bridge_'));
    expect(bridges).toHaveLength(1);
    expect(bridges[0].insuranceDetails.policyName).toContain('Santosh');
    expect(bridges[0].summary).toContain('maturity age is 45');
    expect(bridges[0].summary).toContain('₹20,000');
    expect(Array.isArray(bridges[0].howToSteps)).toBe(true);
    expect(bridges[0].howToSteps.length).toBe(3);
  });

  it('does not generate TD -> Endowment bridge on 15-Yr horizon or pair with Whole Life Suraksha', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 15,
        age: 35,
        profileId: 'prof_grad',
        goal: 'savings_plus_cover',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(res.allPlans.some((p) => p.id.startsWith('td_cover_bridge_'))).toBe(false);
    expect(res.allPlans.some((p) => p.id.startsWith('strat_estate_multiplier_'))).toBe(false);
  });
});

describe('Whole Life Exclusion & Plain-English How-To Verification', () => {
  it('never shows Suraksha or Gram Suraksha Whole Life plans in 5-Yr or 10-Yr planner results', () => {
    for (const h of [5, 10]) {
      const res = evaluatePlanner(
        {
          mode: 'lump_sum',
          amount: 500000,
          horizonYears: h,
          age: 38,
          profileId: 'prof_grad',
          goal: 'highest_return',
          childType: 'none',
        },
        FALLBACK_CATALOG
      );
      const hasWholeLife = res.allPlans.some(
        (p) =>
          p.id.includes('suraksha') ||
          p.id.includes('suvidha') ||
          (p.title && p.title.toLowerCase().includes('whole life'))
      );
      expect(hasWholeLife).toBe(false);
    }
  });
});

describe('Every Plan Includes Live How-To Steps & Requirements', () => {
  it('populates non-empty howToSteps and requirements on all generated plans', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 38,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(res.allPlans.length).toBeGreaterThan(5);
    for (const p of res.allPlans) {
      expect(Array.isArray(p.howToSteps)).toBe(true);
      expect(p.howToSteps.length).toBeGreaterThanOrEqual(2);
      expect(Array.isArray(p.requirements)).toBe(true);
      expect(p.requirements.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Strategy Blog Linking (Phase 5)', () => {
  it('links every generated planner strategy to a published blog guide', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 38,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(INITIAL_BLOG_POSTS.length).toBeGreaterThanOrEqual(10);
    // Dedicated strategy plans must map to their exact matching guide; standalone & non-matching combos return null
    const bridge = res.allPlans.find((p) => p.id.startsWith('td_cover_bridge_'));
    expect(findBlogPostForPlan(bridge, INITIAL_BLOG_POSTS)?.slug).toBe('td-to-endowment-cover-bridge');
    const tdRd = res.allPlans.find((p) => p.id.startsWith('payout_rd_sch_td_5yr_'));
    expect(findBlogPostForPlan(tdRd, INITIAL_BLOG_POSTS)?.slug).toBe('5-year-td-to-rd-compounding-combo');
    const misRd = res.allPlans.find((p) => p.id.startsWith('payout_rd_sch_mis_'));
    if (misRd) {
      expect(findBlogPostForPlan(misRd, INITIAL_BLOG_POSTS)).toBeNull();
    }
    const singleTd = res.allPlans.find((p) => p.id === 'single_sch_td_5yr');
    expect(findBlogPostForPlan(singleTd, INITIAL_BLOG_POSTS)).toBeNull();
    const posaPlan = res.allPlans.find((p) => p.id === 'single_sch_posa');
    if (posaPlan) {
      expect(findBlogPostForPlan(posaPlan, INITIAL_BLOG_POSTS)).toBeNull();
    }
  });
});

describe('Psychology Playbook Blog Fields', () => {
  it('populates comparisonHook, fitProfile, executionSteps, statutoryWarnings, and faqs on all 10 guides', () => {
    for (const post of INITIAL_BLOG_POSTS) {
      expect(post.comparisonHook).toBeDefined();
      expect(post.fitProfile?.bestFor?.length).toBeGreaterThan(0);
      expect(post.executionSteps?.length).toBeGreaterThan(0);
      expect(post.statutoryWarnings?.length).toBeGreaterThan(0);
      expect(post.ledgerRows?.length).toBeGreaterThan(0);
      expect(post.faqs?.length).toBeGreaterThan(0);
    }
  });
});

describe('YouTube Embed Helper (Admin Blog Video Links)', () => {
  it('converts watch, youtu.be, and shorts URLs to privacy-enhanced embed URLs and rejects invalid URLs', () => {
    expect(getYouTubeEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0'
    );
    expect(getYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0'
    );
    expect(getYouTubeEmbedUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0'
    );
    expect(getYouTubeEmbedUrl('')).toBeNull();
    expect(getYouTubeEmbedUrl('https://example.com/not-youtube')).toBeNull();
  });
});

describe('Life-Event Naming & Admin Custom Strategy Builder', () => {
  it('assigns relatable Indian middle-class lifeEvents to every blog guide', () => {
    for (const post of INITIAL_BLOG_POSTS) {
      expect(Array.isArray(post.lifeEvents)).toBe(true);
      expect(post.lifeEvents.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('evaluates Admin-built custom strategies inside evaluatePlanner and links to selected blog slug', () => {
    const customStrategy = {
      id: 'home_downpayment_5yr',
      title: 'Home Downpayment 5-Yr Split (5-Yr TD + NSC)',
      lifeEvent: 'Home Downpayment in 5 Years',
      mode: 'lump_sum',
      horizonYears: 5,
      minAge: 21,
      maxAge: 60,
      category: 'Growth',
      linkedBlogSlug: '5-year-td-to-rd-compounding-combo',
      allocations: [
        { schemeCode: 'POTD_5YR', sharePct: 60 },
        { schemeCode: 'NSC', sharePct: 40 },
      ],
      summary: 'Splits ₹5L across 5-Yr TD and NSC for a 5-year home downpayment.',
      howToSteps: ['Put 60% in 5-Yr TD.', 'Put 40% in 5-Yr NSC.'],
      requirements: ['Active POSB account', 'Aadhaar & PAN'],
      active: true,
    };

    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      { ...FALLBACK_CATALOG, customStrategies: [customStrategy] }
    );

    const found = res.allPlans.find((p) => p.id === 'custom_home_downpayment_5yr');
    expect(found).toBeDefined();
    expect(found.totalInvested).toBe(500000);
    expect(found.finalMaturityValue).toBeGreaterThan(500000);
    expect(findBlogPostForPlan(found, INITIAL_BLOG_POSTS).slug).toBe(
      '5-year-td-to-rd-compounding-combo'
    );
  });
});

describe('Category-Matched Smart Benchmarks, Tax Slabs & Inflation Check', () => {
  it('assigns tailored peer benchmarks per scheme instead of a single generic Bank FD', () => {
    expect(getBenchmarkProfile({ code: 'POSA' }).primary.label).toContain('Bank Savings');
    expect(getBenchmarkProfile({ code: 'PORD_5YR' }).primary.label).toContain('5-Yr RD');
    expect(getBenchmarkProfile({ code: 'SCSS' }, 65).secondary.label).toContain('RBI Floating Rate');
    expect(getBenchmarkProfile({ code: 'KVP' }).primary.label).toContain('10-Yr Sovereign G-Sec');
    expect(getBenchmarkProfile({ code: 'PLI_SANTOSH', is_insurance: true }).primary.label).toContain(
      'Participating Endowment'
    );
  });

  it('shows PPF EEE post-tax superiority over taxable Bank FD in 30% tax slab and flags CPI drag on taxable schemes', () => {
    const ppfPostTax = applyTaxAndInflation(4068000, 2250000, 180, {
      isTaxFree: true,
      taxSlabPct: 30,
      adjustInflation: false,
    });
    const taxableFdPostTax = applyTaxAndInflation(4068000, 2250000, 180, {
      isTaxFree: false,
      taxSlabPct: 30,
      adjustInflation: false,
    });
    expect(ppfPostTax.postTaxValue).toBe(4068000);
    expect(ppfPostTax.postTaxValue).toBeGreaterThan(taxableFdPostTax.postTaxValue);

    const td1Yr30Pct = applyTaxAndInflation(107080, 100000, 12, {
      isTaxFree: false,
      taxSlabPct: 30,
      adjustInflation: true,
      cpiRate: 5.7,
    });
    expect(td1Yr30Pct.beatsInflation).toBe(false);
    expect(td1Yr30Pct.displayValue).toBeLessThan(100000);
  });

  it('attaches smartBenchmarks with exceedsDicgcLimit flag on plans above ₹5,00,000', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 1000000,
        horizonYears: 5,
        age: 62,
        profileId: 'prof_retired',
        goal: 'monthly_income',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(res.topPlan.smartBenchmarks).toBeDefined();
    expect(res.topPlan.smartBenchmarks.exceedsDicgcLimit).toBe(true);
    expect(res.topPlan.smartBenchmarks.primary.value).toBeGreaterThan(1000000);
  });
});

describe('Where to Open Channel Classification & Unbiased Copy', () => {
  it('classifies PPF, SSA, SCSS, KVP, NSC as Post Office & Designated Banks and TD/RD/MIS/PLI as Post Office Only', () => {
    for (const code of ['PPF', 'SSA', 'SCSS', 'KVP', 'NSC']) {
      expect(getSchemeWhereToOpen(code).channel).toBe('both');
      expect(getSchemeWhereToOpen(code).label).toBe('Post Office & Designated Banks');
    }
    for (const code of ['POTD_5YR', 'PORD_5YR', 'POMIS', 'POSA', 'PLI_SANTOSH', 'RPLI_GRAM_SANTOSH']) {
      expect(getSchemeWhereToOpen(code).channel).toBe('post_office');
      expect(getSchemeWhereToOpen(code).label).toBe('Post Office Only');
    }
  });

  it('aggregates multi-scheme plans accurately into both, mixed, or post_office', () => {
    expect(getPlanWhereToOpen({ schemes: [{ code: 'PPF' }, { code: 'NSC' }] }).channel).toBe('both');
    expect(getPlanWhereToOpen({ schemes: [{ code: 'SCSS' }, { code: 'POMIS' }] }).channel).toBe('mixed');
    expect(getPlanWhereToOpen({ schemes: [{ code: 'POTD_5YR' }, { code: 'PORD_5YR' }] }).channel).toBe(
      'post_office'
    );
  });

  it('mentions Designated Bank in requirements for standalone PPF and SCSS plans', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 150000,
        horizonYears: 15,
        age: 62,
        profileId: 'prof_retired',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const scssPlan = res.allPlans.find((p) => p.id === 'single_sch_scss');
    expect(scssPlan).toBeDefined();
    expect(scssPlan.requirements.join(' ')).toContain('Designated Bank');
    expect(scssPlan.howToSteps.join(' ')).toContain('designated bank');
  });
});

describe('CBS Manual 2026 Statutory Strategy Redesigns', () => {
  it('applies Age-60 Statutory Waterfall (SCSS ₹30L -> MIS ₹9L -> 5-Yr TD) in Salaried Retirement Bridge', () => {
    const res = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 12500,
        horizonYears: 25,
        age: 35,
        profileId: 'prof_grad',
        goal: 'retirement_pension',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const bridge = res.allPlans.find((p) => p.id.startsWith('retirement_bridge_'));
    expect(bridge).toBeDefined();
    expect(bridge.finalMaturityValue).toBeGreaterThan(3900000);
    expect(bridge.retirementWaterfall.scssDeploy).toBe(3000000);
    expect(bridge.retirementWaterfall.misDeploy).toBe(900000);
    expect(bridge.retirementWaterfall.tdDeploy).toBeGreaterThan(0);
    const expectedScssMo = (3000000 * 0.082) / 12;
    const expectedMisMo = (900000 * 0.074) / 12;
    expect(bridge.retirementWaterfall.scssMonthlyEq).toBeCloseTo(expectedScssMo, 1);
    expect(bridge.retirementWaterfall.misMonthlyEq).toBeCloseTo(expectedMisMo, 1);
  });

  it('caps SSA deposits at 15 years (180 months) inside Child Education Vault while compounding to 21 years', () => {
    const res = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 35000,
        horizonYears: 21,
        age: 35,
        profileId: 'prof_grad',
        goal: 'child_milestone',
        childType: 'girl_under_10',
        childAge: 3,
      },
      FALLBACK_CATALOG
    );
    const childStack = res.allPlans.find((p) => p.id.startsWith('child_stack_'));
    expect(childStack).toBeDefined();
    expect(childStack.totalInvested).toBe(7020000);
  });

  it('shows PPF Tax-Free Pension only in monthly mode and deploys 100% of ₹90L in Couple Pension Shield', () => {
    const lumpRes = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 20,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(lumpRes.allPlans.some((p) => p.id === 'strat_ppf_taxfree_pension')).toBe(false);

    const coupleRes = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 9000000,
        horizonYears: 5,
        age: 62,
        profileId: 'prof_retired',
        goal: 'monthly_income',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const vault = coupleRes.allPlans.find((p) => p.id === 'strat_couple_pension_vault');
    expect(vault).toBeDefined();
    expect(vault.totalInvested).toBe(9000000);
    expect(vault.allocation).toHaveLength(3);
    expect(vault.requirements.join(' ')).toContain('High-Risk KYC');
  });

  it('floors Rolling 12-Month TD monthly slices to ₹100 multiples and enforces High-Risk KYC > ₹10L', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 1205000,
        horizonYears: 5,
        age: 40,
        profileId: 'prof_grad',
        goal: 'monthly_income',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const rolling = res.allPlans.find((p) => p.id.startsWith('rolling_'));
    expect(rolling).toBeDefined();
    expect(rolling.totalInvested).toBe(1204800);
    expect(rolling.requirements.join(' ')).toContain('High-Risk KYC');
    expect(rolling.requirements.join(' ')).toContain("Joint 'B'");
  });
});

describe('POSA Bank Transfer Steps, PSU vs Private Bank Benchmarks & Projection Sync', () => {
  it('instructs bank-to-POSA transfer, compares against PSU & Private Bank Savings, syncs projection series, and returns null blog link', () => {
    const res = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 5000,
        horizonYears: 1,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const posa = res.allPlans.find((p) => p.id === 'single_sch_posa');
    expect(posa).toBeDefined();
    expect(posa.howToSteps.join(' ')).toContain('from your bank account');
    expect(posa.howToSteps.join(' ')).not.toContain('Standing Instruction from your POSB');
    expect(posa.howToSteps.join(' ')).not.toContain('1 years');

    expect(posa.smartBenchmarks.primary.label).toContain('PSU Bank');
    expect(posa.smartBenchmarks.secondary.label).toContain('Private Bank');

    const series = buildPlanProjectionSeries(posa);
    expect(series.length).toBe(2);
    expect(series[1].primaryBenchmarkValue).toBeCloseTo(posa.smartBenchmarks.primary.value, 2);
    expect(series[1].secondaryBenchmarkValue).toBeCloseTo(posa.smartBenchmarks.secondary.value, 2);

    expect(findBlogPostForPlan(posa, INITIAL_BLOG_POSTS)).toBeNull();
  });
});

describe('Strict Strategy-to-Blog Alignment & Mode/Scheme Integrity', () => {
  it('picks PPF (not KVP) for Age 38 Retirement Bridge and avoids PPF Form H text on non-PPF Age 50 Bridge', () => {
    const res38 = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 10,
        age: 38,
        profileId: 'prof_grad',
        goal: 'retirement_pension',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const bridge38 = res38.allPlans.find((p) => p.id.startsWith('retirement_bridge_'));
    expect(bridge38).toBeDefined();
    expect(bridge38.schemes[0].code).toBe('PPF');
    expect(findBlogPostForPlan(bridge38, INITIAL_BLOG_POSTS)?.slug).toBe('ppf-15-year-tax-free-pension');

    // Age 50 has 10 yrs to 60 (< 15 yrs), so picks NSC (lump_sum) and must NOT link to PPF blog or mention Form H
    const res50 = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 10,
        age: 50,
        profileId: 'prof_grad',
        goal: 'retirement_pension',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const bridge50 = res50.allPlans.find((p) => p.id.startsWith('retirement_bridge_'));
    expect(bridge50).toBeDefined();
    expect(bridge50.schemes[0].code).not.toBe('PPF');
    expect(bridge50.howToSteps.join(' ')).not.toContain('Form H');
    expect(findBlogPostForPlan(bridge50, INITIAL_BLOG_POSTS)).toBeNull();
  });

  it('never leaks Retirement Bridge into short 5-Yr highest_return queries and never picks lump-sum savings in monthly cover combos', () => {
    const shortRes = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 38,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(shortRes.allPlans.some((p) => p.id.startsWith('retirement_bridge_'))).toBe(false);

    const monthlyCoverRes = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 10000,
        horizonYears: 5,
        age: 35,
        profileId: 'prof_grad',
        goal: 'savings_plus_cover',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const cover = monthlyCoverRes.allPlans.find((p) => p.id.startsWith('cover_'));
    expect(cover).toBeDefined();
    expect(['monthly', 'both']).toContain(cover.schemes[0].mode);
    expect(findBlogPostForPlan(cover, INITIAL_BLOG_POSTS)).toBeNull();
  });

  it('blocks mismatched legacy D1 blog prefixes (e.g., KVP retirement_bridge_ -> PPF guide, single_ -> combo guide)', () => {
    const legacyPosts = [
      {
        id: 'post_ppf',
        slug: 'ppf-15-year-tax-free-pension',
        title: 'PPF After 15 Years',
        published: true,
        linkedStrategyPrefixes: ['retirement_bridge_', 'td_eee_'],
      },
      {
        id: 'post_combo',
        slug: 'cap-overflow-multi-scheme-combos',
        title: 'Cap-Overflow Combos',
        published: true,
        linkedStrategyPrefixes: ['combo2_', 'single_'],
      },
    ];

    const kvpBridge = { id: 'retirement_bridge_sch_kvp_sch_scss', schemes: [{ code: 'KVP' }, { code: 'SCSS' }] };
    const singlePosa = { id: 'single_sch_posa', schemes: [{ code: 'POSA' }] };
    const tdSsa = { id: 'td_eee_sch_td_5yr_sch_ssa', schemes: [{ code: 'POTD_5YR' }, { code: 'SSA' }] };

    expect(findBlogPostForPlan(kvpBridge, legacyPosts)).toBeNull();
    expect(findBlogPostForPlan(singlePosa, legacyPosts)).toBeNull();
    expect(findBlogPostForPlan(tdSsa, legacyPosts)).toBeNull();
  });
});

describe('4-Tab, 19-Goal Life-Event Front Door & New Household Strategies', () => {
  it('defines 4 category tabs and 19 distinct life goals with valid defaults', () => {
    expect(LIFE_GOAL_TABS).toHaveLength(4);
    expect(LIFE_GOALS).toHaveLength(19);
    const tabIds = new Set(LIFE_GOAL_TABS.map((t) => t.id));
    for (const g of LIFE_GOALS) {
      expect(tabIds.has(g.tabId)).toBe(true);
      expect(g.defaults.amount).toBeGreaterThan(0);
    }
  });

  it('ranks Loan EMI-Offset Cashflow Shield #1 for loan_offset goal and deploys ₹15L (₹9L MIS + ₹6L 5-Yr TD)', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 1500000,
        horizonYears: 5,
        age: 36,
        profileId: 'prof_grad',
        goal: 'monthly_income',
        lifeGoalId: 'loan_offset',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(res.topPlan).not.toBeNull();
    expect(res.topPlan.id).toBe('strat_loan_emi_offset');
    expect(res.topPlan.totalInvested).toBe(1500000);
    expect(res.topPlan.allocation).toHaveLength(2);
    expect(res.topPlan.allocation[0].amount).toBe(900000);
    expect(res.topPlan.allocation[1].amount).toBe(600000);
  });

  it('adapts Medical & Health Insurance Buffer for under-60 (POSA + 1-Yr TD) vs. 60+ (SCSS + MIS)', () => {
    const resYoung = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 300000,
        horizonYears: 5,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        lifeGoalId: 'medical_buffer',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(resYoung.topPlan.id).toBe('strat_medical_buffer');
    expect(resYoung.topPlan.schemes.map((s) => s.code)).toContain('POSA');
    expect(resYoung.topPlan.schemes.map((s) => s.code)).toContain('POTD_1YR');

    const resSenior = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 1000000,
        horizonYears: 5,
        age: 64,
        profileId: 'prof_retired',
        goal: 'monthly_income',
        lifeGoalId: 'medical_buffer',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(resSenior.topPlan.id).toBe('strat_medical_buffer');
    expect(resSenior.topPlan.schemes.map((s) => s.code)).toContain('SCSS');
    expect(resSenior.topPlan.schemes.map((s) => s.code)).toContain('POMIS');
  });

  it('ranks Perpetual Annual Renewal Fund #1 for lump-sum annual_renewals and 1-Yr TD Snowball #1 for monthly', () => {
    const resLump = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 34,
        profileId: 'prof_grad',
        goal: 'highest_return',
        lifeGoalId: 'annual_renewals',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(resLump.topPlan.id).toBe('strat_annual_renewal_endowment');

    const resMonthly = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 3000,
        horizonYears: 5,
        age: 34,
        profileId: 'prof_grad',
        goal: 'highest_return',
        lifeGoalId: 'annual_renewals',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    expect(resMonthly.topPlan.id).toBe('strat_1yr_td_snowball');
  });
});

describe('Matched Rolling & Payout-Stream Benchmark Accuracy + Plain-English Names', () => {
  it('evaluates 12 x 1-Yr TD rolling benchmarks apples-to-apples (7.08% TD beats 6.40% Bank FD & 6.85% G-Sec)', () => {
    const res = evaluatePlanner(
      {
        mode: 'monthly',
        amount: 3000,
        horizonYears: 5,
        age: 34,
        profileId: 'prof_grad',
        goal: 'monthly_income',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const rolling1Yr = res.allPlans.find((p) => p.id === 'rolling_sch_td_1yr');
    expect(rolling1Yr).toBeDefined();
    expect(rolling1Yr.finalMaturityValue).toBeCloseTo(38549.02, 0);
    expect(rolling1Yr.smartBenchmarks.primary.value).toBeCloseTo(38359.89, 0);
    expect(rolling1Yr.finalMaturityValue).toBeGreaterThan(rolling1Yr.smartBenchmarks.primary.value);
    expect(rolling1Yr.smartBenchmarks.secondary.value).toBeCloseTo(38466, 0);
    expect(rolling1Yr.finalMaturityValue).toBeGreaterThan(rolling1Yr.smartBenchmarks.secondary.value);
  });

  it('matches payout-stream benchmarks on MIS (7.40% beats 6.50% Monthly FD) and SCSS (8.20% beats 7.25% Senior FD)', () => {
    const misRes = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 900000,
        horizonYears: 5,
        age: 35,
        profileId: 'prof_grad',
        goal: 'monthly_income',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const misPlan = misRes.allPlans.find((p) => p.id === 'single_sch_mis');
    expect(misPlan.finalMaturityValue).toBeCloseTo(1233000, 0);
    expect(misPlan.smartBenchmarks.primary.value).toBeCloseTo(1192500, 0);
    expect(misPlan.finalMaturityValue).toBeGreaterThan(misPlan.smartBenchmarks.primary.value);

    const scssRes = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 1000000,
        horizonYears: 5,
        age: 62,
        profileId: 'prof_retired',
        goal: 'monthly_income',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const scssPlan = scssRes.allPlans.find((p) => p.id === 'single_sch_scss');
    expect(scssPlan.finalMaturityValue).toBeCloseTo(1410000, 0);
    expect(scssPlan.smartBenchmarks.primary.value).toBeCloseTo(1362500, 0);
    expect(scssPlan.finalMaturityValue).toBeGreaterThan(scssPlan.smartBenchmarks.primary.value);
  });

  it('uses plain everyday titles without jargon like Snowball, Barbell, Escalator, or Waterfall', () => {
    const res = evaluatePlanner(
      {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 35,
        profileId: 'prof_grad',
        goal: 'highest_return',
        childType: 'none',
      },
      FALLBACK_CATALOG
    );
    const jargon = /snowball|barbell|escalator|waterfall/i;
    for (const p of res.allPlans) {
      expect(jargon.test(p.title)).toBe(false);
    }
  });
});
