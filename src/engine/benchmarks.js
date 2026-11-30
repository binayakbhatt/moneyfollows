/**
 * Multi-benchmark comparison engine for National Small Savings & PLI/RPLI plans.
 * 1. Preserves bankBenchmarks() for apples-to-apples Bank Savings & Leading Bank FD projections.
 * 2. Adds category-matched Peer & Sovereign Benchmarks (computeSmartBenchmarks) so every
 *    scheme is judged against its real-world alternative (e.g., Tier-1 Bank RD for 5-Yr RD,
 *    Tier-1 Senior FD & RBI FRSB for SCSS, 10-Yr G-Sec for KVP, Post-Tax FD for PPF/SSA,
 *    and Participating Endowment for PLI/RPLI).
 * 3. Provides live Post-Tax (0% / 10% / 20% / 30%) and Real Purchasing Power (5.7% CPI) helpers.
 */
import { lumpSumMaturity, recurringMaturity, rollingTdPlan } from './calculators';

export const DEFAULT_CPI_INFLATION_RATE = 5.7;

export const SCHEME_BENCHMARK_PROFILES = {
  POSA: {
    primary: { label: 'Leading PSU Bank Savings', rate: 2.7, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: 'Leading Private Bank Savings', rate: 2.5, compounding: 'QUARTERLY', taxable: true },
    verdict: 'Strong winner for everyday retail liquidity (+130 to +150 bps over leading PSU and Private Bank savings accounts with sovereign safety).',
    caveat: 'Interest is calculated on the lowest balance between the 10th and end of each month; for idle cash above ₹1,00,000 not needed immediately, a 1-Yr TD earns more.',
  },
  POTD_1YR: {
    primary: { label: 'Tier-1 Bank 1-Yr FD', rate: 6.4, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: 'Arbitrage Fund / 1-Yr G-Sec', rate: 6.85, compounding: 'ANNUAL', taxable: true },
    verdict: 'Beats Tier-1 bank 1-Yr FDs on sovereign yield, but carries stricter early-exit rules.',
    caveat: 'In the 30% tax slab, post-tax yield drops below 5.7% inflation; Arbitrage Funds offer lower equity taxation and T+2 liquidity.',
  },
  POTD_2YR: {
    primary: { label: 'Tier-1 Bank 2-Yr FD', rate: 6.6, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: '2-Yr Sovereign G-Sec', rate: 6.88, compounding: 'ANNUAL', taxable: true },
    verdict: 'Competitive sovereign 2-year rate ahead of Tier-1 PSU/private banks.',
    caveat: 'Closing between 6–12 months drops interest to 4.0% POSA; 30% slab savers face post-tax inflation drag.',
  },
  POTD_3YR: {
    primary: { label: 'Tier-1 Bank 3-Yr FD', rate: 6.65, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: '3-Yr Sovereign G-Sec', rate: 7.05, compounding: 'ANNUAL', taxable: true },
    verdict: 'Steady medium-term sovereign deposit beating major bank 3-Yr FDs.',
    caveat: 'Only 40 bps below 5-Yr TD; consider 5-Yr TD if you can hold 2 extra years or need Old Regime Sec 80C.',
  },
  POTD_5YR: {
    primary: { label: 'Tier-1 Bank 5-Yr Tax-Saver FD', rate: 6.75, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: '5-Yr Sovereign G-Sec', rate: 7.32, compounding: 'ANNUAL', taxable: true },
    verdict: 'Strong sovereign winner: 7.71% effective annual yield beats Tier-1 5-Yr FDs and 5-Yr G-Sec.',
    caveat: 'Interest pays annually (not compounded inside TD); route payouts into RD/PPF so interest never sits idle.',
  },
  PORD_5YR: {
    primary: { label: 'Tier-1 Bank 5-Yr RD', rate: 6.7, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: 'Monthly 1-Yr TD Reinvestment (Est.)', rate: 7.08, compounding: 'ANNUAL', taxable: true },
    verdict: 'Modest standalone yield (6.70%)—best used with the 12-month advance rebate or to compound MIS/TD payouts.',
    caveat: 'Standalone monthly RD lags 5-Yr TD by 80 bps and trails competitive bank RDs; 30% slab post-tax return falls below inflation.',
  },
  POMIS: {
    primary: { label: 'Tier-1 Monthly-Payout Bank FD', rate: 6.5, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: '12 Monthly 5-Yr TDs (Eq.)', rate: 7.5, compounding: 'QUARTERLY', taxable: true },
    verdict: 'Strong monthly-income option: beats monthly-payout Tier-1 Bank FDs with zero TDS deducted at source.',
    caveat: 'Capped at ₹9L single / ₹15L joint; if you can wait 12 months, opening 12 monthly 5-Yr TDs gives a higher effective return.',
  },
  SCSS: {
    primary: { label: 'Tier-1 Senior Citizen 5-Yr FD', rate: 7.25, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: 'RBI Floating Rate Bonds (FRSB)', rate: 8.05, compounding: 'ANNUAL', taxable: true },
    verdict: 'Unbeatable sovereign senior yield: 8.20% quarterly beats Tier-1 Senior FDs and RBI FRSB (8.05% semi-annual).',
    caveat: 'Capped at ₹30L per senior; TDS triggers above ₹1,00,000/FY interest (keep under ₹12.15L if avoiding TDS).',
  },
  NSC: {
    primary: { label: 'Tier-1 Bank 5-Yr Tax-Saver FD', rate: 6.75, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: '5-Yr Sovereign G-Sec', rate: 7.32, compounding: 'ANNUAL', taxable: true },
    verdict: 'Strong for fixed 5-year milestones and Old Regime Sec 80C (Years 1–4 accrued interest qualifies for 80C).',
    caveat: 'No routine premature withdrawal before 5 years (pledgeable as bank loan collateral under Form-3).',
  },
  KVP: {
    primary: { label: '10-Yr Sovereign G-Sec', rate: 7.25, compounding: 'ANNUAL', taxable: true },
    secondary: { label: 'RBI Floating Rate Bonds (FRSB)', rate: 8.05, compounding: 'ANNUAL', taxable: true },
    verdict: 'Simple uncapped sovereign doubler (115 mos), ahead of 10-Yr G-Sec and Tier-1 10-Yr FDs.',
    caveat: 'No Section 80C benefit and fully taxable interest—trails RBI FRSB on coupon and erodes purchasing power after 30% tax.',
  },
  PPF: {
    primary: { label: 'Tier-1 Long-Term Bank FD', rate: 6.75, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: '15-Yr Sovereign G-Sec', rate: 7.54, compounding: 'ANNUAL', taxable: true },
    verdict: 'Elite for 20%–30% tax slabs (7.10% EEE equals 10.14% pre-tax FD in the 30% bracket).',
    caveat: 'For 0% tax-slab savers, locking funds 15 years at 7.10% lags 5-Yr TD (7.50%), NSC (7.70%), and 15-Yr G-Sec.',
  },
  SSA: {
    primary: { label: 'Tier-1 Long-Term Bank FD', rate: 6.75, compounding: 'QUARTERLY', taxable: true },
    secondary: { label: '20-Yr Sovereign G-Sec', rate: 7.68, compounding: 'ANNUAL', taxable: true },
    verdict: 'India’s strongest risk-free sovereign instrument (8.20% EEE equals 11.71% pre-tax FD in the 30% slab).',
    caveat: 'Restricted to girl child under age 10 (max ₹1.5L/FY) with a 21-year maturity horizon.',
  },
  INSURANCE: {
    primary: { label: 'Comparable Participating Endowment', rate: 5.5, compounding: 'ANNUAL', taxable: false },
    secondary: { label: 'Tier-1 Bank FD (Taxable)', rate: 6.75, compounding: 'QUARTERLY', taxable: true },
    verdict: 'Low-expense, high-bonus participating cover (illustrative ₹52–₹76/₹1k SA) outperforming typical private/LIC endowments.',
    caveat: 'Bonuses are declared annually (not guaranteed). For maximum protection + wealth, compare against Pure Term + PPF.',
  },
};

function runVirtualBenchmark(
  { mode, amount, contributionMonths = null, pattern = null, tdTenureMonths = null },
  horizonMonths,
  rate,
  compounding = 'QUARTERLY',
  payoutFreq = 'NONE'
) {
  const effectivePattern = pattern || mode;

  // Apples-to-apples 12-deposit rolling benchmark (each deposit held for its exact tenure, NOT compounded for tenure + 11m)
  if (effectivePattern === 'rolling_12m') {
    const matchedTenure = Math.max(12, tdTenureMonths || horizonMonths - 11);
    const virtualRollingScheme = {
      nominal_rate: Number(rate) || 0,
      compounding,
      payout_freq: 'ANNUAL',
      tenure_months: matchedTenure,
      is_annual_cap: false,
    };
    return rollingTdPlan(amount, virtualRollingScheme, horizonMonths).fullHorizonValue;
  }

  const virtualScheme = {
    nominal_rate: Number(rate) || 0,
    compounding,
    payout_freq: payoutFreq || 'NONE',
    tenure_months: horizonMonths,
    is_annual_cap: false,
  };

  if (effectivePattern === 'monthly') {
    return recurringMaturity(amount, virtualScheme, horizonMonths, contributionMonths || horizonMonths)
      .maturityValue;
  }
  return lumpSumMaturity(amount, virtualScheme, horizonMonths).maturityValue;
}

export function getBenchmarkProfile(planOrScheme, age = 35) {
  const isSenior = Number(age) >= 60;
  if (!planOrScheme) {
    return {
      primary: {
        label: isSenior ? 'Tier-1 Senior Citizen FD' : 'Tier-1 Bank 5-Yr FD',
        rate: isSenior ? 7.25 : 6.75,
        compounding: 'QUARTERLY',
        taxable: true,
      },
      secondary: { label: '5-Yr Sovereign G-Sec', rate: 7.32, compounding: 'ANNUAL', taxable: true },
      verdict: 'Compared against matched-tenure Tier-1 Bank FDs and Sovereign G-Sec yields.',
      caveat: 'Verify post-tax returns under your income tax slab.',
    };
  }

  if (planOrScheme.code) {
    if (planOrScheme.is_insurance) return SCHEME_BENCHMARK_PROFILES.INSURANCE;
    if (SCHEME_BENCHMARK_PROFILES[planOrScheme.code]) {
      return SCHEME_BENCHMARK_PROFILES[planOrScheme.code];
    }
  }

  const schemes = Array.isArray(planOrScheme.schemes) ? planOrScheme.schemes : [];
  if (planOrScheme.isStandaloneInsurance) {
    return SCHEME_BENCHMARK_PROFILES.INSURANCE;
  }
  if (schemes.length === 1 && schemes[0]?.code && SCHEME_BENCHMARK_PROFILES[schemes[0].code]) {
    return SCHEME_BENCHMARK_PROFILES[schemes[0].code];
  }

  const id = String(planOrScheme.id || '');
  if (id.includes('senior') || id.includes('couple_pension')) {
    return SCHEME_BENCHMARK_PROFILES.SCSS;
  }
  if (id.includes('ppf_taxfree')) {
    return SCHEME_BENCHMARK_PROFILES.PPF;
  }
  if (id.includes('child_stack') || id.includes('child_waiver')) {
    return SCHEME_BENCHMARK_PROFILES.SSA;
  }
  if (id.includes('kvp')) {
    return SCHEME_BENCHMARK_PROFILES.KVP;
  }
  if (id.includes('nsc')) {
    return SCHEME_BENCHMARK_PROFILES.NSC;
  }
  if (id.includes('rd_advance')) {
    return SCHEME_BENCHMARK_PROFILES.PORD_5YR;
  }
  if (id.includes('rolling_') || id.includes('snowball') || id.includes('barbell') || id.includes('payout_rd_')) {
    return {
      primary: {
        label: isSenior ? 'Tier-1 Senior Citizen 5-Yr FD' : 'Tier-1 Bank 5-Yr FD',
        rate: isSenior ? 7.25 : 6.75,
        compounding: 'QUARTERLY',
        taxable: true,
      },
      secondary: { label: '5-Yr Sovereign G-Sec', rate: 7.32, compounding: 'ANNUAL', taxable: true },
      verdict: 'Multi-deposit plan compared against matched-tenure Tier-1 Bank FDs and Government Bonds.',
      caveat: 'Interest across TD/RD/MIS legs is taxable per slab; keep deposits linked to POSB so payouts never sit idle.',
    };
  }

  return {
    primary: {
      label: isSenior ? 'Tier-1 Senior Citizen FD' : 'Tier-1 Bank 5-Yr FD',
      rate: isSenior ? 7.25 : 6.75,
      compounding: 'QUARTERLY',
      taxable: true,
    },
    secondary: { label: '5-Yr Sovereign G-Sec', rate: 7.32, compounding: 'ANNUAL', taxable: true },
    verdict: 'Multi-scheme sovereign combination benchmarked against Tier-1 Bank FDs and Sovereign G-Sec.',
    caveat: 'Toggle your tax slab above to compare true post-tax and inflation-adjusted purchasing power.',
  };
}

export function bankBenchmarks(
  { mode, amount, age, contributionMonths = null, pattern = null, tdTenureMonths = null },
  horizonMonths,
  settings
) {
  const savingsRate = Number(settings?.bank_savings_rate) || 0;
  const seniorRateAvailable =
    Number(age) >= 60 &&
    Number.isFinite(settings?.bank_fd_senior_rate) &&
    settings.bank_fd_senior_rate > 0;
  const fdRate = seniorRateAvailable
    ? Number(settings.bank_fd_senior_rate)
    : Number(settings?.bank_fd_general_rate) || 0;

  const bankSavingsValue = runVirtualBenchmark(
    { mode, amount, contributionMonths, pattern, tdTenureMonths },
    horizonMonths,
    savingsRate,
    'QUARTERLY'
  );
  const bankFdValue = runVirtualBenchmark(
    { mode, amount, contributionMonths, pattern, tdTenureMonths },
    horizonMonths,
    fdRate,
    'QUARTERLY'
  );

  return {
    bankSavingsRate: savingsRate,
    bankFdRate: fdRate,
    isSeniorFdRate: seniorRateAvailable,
    bankSavingsValue,
    bankFdValue,
    horizonMonths,
  };
}

export function computeSmartBenchmarks(plan, benchmarkInput, settings) {
  const horizonMonths = plan.horizonMonths || 60;
  const profile = getBenchmarkProfile(plan, benchmarkInput?.age);
  const cpiRate = Number(settings?.cpi_inflation_rate) || DEFAULT_CPI_INFLATION_RATE;

  // Match payout frequency for non-compounding income plans (MIS, SCSS, annual-payout TD, senior income combos)
  // so a monthly/quarterly/annual payout scheme is never compared against a cumulative compounding FD
  let matchedPayoutFreq = 'NONE';
  const isLump = (benchmarkInput?.pattern || benchmarkInput?.mode) === 'lump_sum';
  if (isLump && !plan.isRollingAnnualStagger) {
    if (['MONTHLY', 'QUARTERLY', 'ANNUAL'].includes(plan.payoutFrequency)) {
      matchedPayoutFreq = plan.payoutFrequency;
    } else if ((plan.monthlyPayout || 0) > 0) {
      matchedPayoutFreq = 'MONTHLY';
    }
  }

  const primaryValue = runVirtualBenchmark(
    benchmarkInput,
    horizonMonths,
    profile.primary.rate,
    profile.primary.compounding,
    matchedPayoutFreq
  );
  const secondaryValue = runVirtualBenchmark(
    benchmarkInput,
    horizonMonths,
    profile.secondary.rate,
    profile.secondary.compounding,
    matchedPayoutFreq
  );

  const isPlanTaxFree = Boolean(plan.taxFlags?.eee || plan.isStandaloneInsurance);

  return {
    primary: {
      ...profile.primary,
      value: primaryValue,
    },
    secondary: {
      ...profile.secondary,
      value: secondaryValue,
    },
    isPlanTaxFree,
    cpiRate,
    verdict: profile.verdict,
    caveat: profile.caveat,
    exceedsDicgcLimit: (plan.totalInvested || 0) > 500000,
  };
}

export function applyTaxAndInflation(
  maturityValue,
  totalInvested,
  horizonMonths,
  { isTaxFree = false, taxSlabPct = 0, adjustInflation = false, cpiRate = DEFAULT_CPI_INFLATION_RATE } = {}
) {
  const safeInv = Math.max(0, Number(totalInvested) || 0);
  const safeMat = Math.max(safeInv, Number(maturityValue) || 0);
  const years = Math.max(1 / 12, (Number(horizonMonths) || 60) / 12);
  const slab = Math.max(0, Math.min(45, Number(taxSlabPct) || 0)) / 100;

  const grossGain = safeMat - safeInv;
  const postTaxGain = isTaxFree ? grossGain : grossGain * (1 - slab);
  const postTaxValue = safeInv + postTaxGain;

  const inflationFactor = Math.pow(1 + (Number(cpiRate) || DEFAULT_CPI_INFLATION_RATE) / 100, years);
  const displayValue = adjustInflation ? postTaxValue / inflationFactor : postTaxValue;

  const nominalPostTaxRate =
    safeInv > 0 ? (Math.pow(postTaxValue / safeInv, 1 / years) - 1) * 100 : 0;
  const realPostTaxRate =
    ((1 + nominalPostTaxRate / 100) / (1 + (Number(cpiRate) || DEFAULT_CPI_INFLATION_RATE) / 100) - 1) *
    100;

  return {
    postTaxValue,
    displayValue,
    nominalPostTaxRate,
    realPostTaxRate,
    beatsInflation: realPostTaxRate >= 0,
  };
}
