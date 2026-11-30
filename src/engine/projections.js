/**
 * Pure year-by-year projection series generators for interactive growth graphs.
 * Computes matched trajectories for the selected scheme/plan, Leading Bank FD,
 * Bank Savings, and cumulative invested principal from Year 0 to final horizon.
 */
import {
  lumpSumMaturity,
  recurringMaturity,
  insuranceEndowmentProjection,
} from './calculators';
import { bankBenchmarks } from './benchmarks';

/**
 * Helper: computes cumulative invested and value at a given month `m` using
 * an annual effective rate (%) and cashflow pattern ('lump_sum' | 'monthly' | 'rolling_12m').
 */
function valueAtMonth(
  months,
  pattern,
  amount,
  annualRatePct,
  contributionMonths = null,
  payoutFreq = 'NONE',
  totalHorizonMonths = 60
) {
  if (months <= 0) {
    return {
      invested: pattern === 'lump_sum' ? amount : 0,
      value: pattern === 'lump_sum' ? amount : 0,
    };
  }

  const r = Math.max(0, Number(annualRatePct) || 0) / 100;

  if (pattern === 'lump_sum') {
    const years = months / 12;
    if (payoutFreq && payoutFreq !== 'NONE') {
      return {
        invested: amount,
        value: amount * (1 + r * years),
      };
    }
    return {
      invested: amount,
      value: amount * Math.pow(1 + r, years),
    };
  }

  if (pattern === 'rolling_12m') {
    const maxContrib = Math.min(12, months);
    const tenureMonths = Math.max(12, totalHorizonMonths - 11);
    let value = 0;
    for (let k = 1; k <= maxContrib; k += 1) {
      const activeMonths = Math.min(tenureMonths, months - k + 1);
      value += amount * (1 + r * (activeMonths / 12));
    }
    return {
      invested: amount * maxContrib,
      value,
    };
  }

  const maxContrib = Math.min(contributionMonths || months, months);
  const mRate = Math.pow(1 + r, 1 / 12) - 1;
  let value = 0;
  for (let k = 1; k <= maxContrib; k += 1) {
    value += amount * Math.pow(1 + mRate, months - k + 1);
  }

  return {
    invested: amount * maxContrib,
    value,
  };
}

/**
 * Generates year-by-year projection points for any ranked plan object returned by evaluatePlanner().
 * Anchors the final point exactly to the plan's computed maturity & benchmark figures so the graph
 * and summary cards always match to the rupee.
 */
export function buildPlanProjectionSeries(plan) {
  if (!plan || !plan.benchmarks) return [];

  const totalMonths = Math.max(12, Math.round(plan.horizonMonths || 60));
  const totalYears = Math.max(1, Math.round(totalMonths / 12));
  const projInput = plan.projectionInput || {
    pattern: 'lump_sum',
    amount: plan.totalInvested,
    contributionMonths: null,
  };

  const pattern = projInput.pattern || projInput.mode || 'lump_sum';
  const amount = projInput.amount || plan.totalInvested;
  const contribMonths = projInput.contributionMonths || null;

  const schemeEar = plan.effectiveAnnualReturn || 0;
  const fdRate = plan.benchmarks.bankFdRate || 0;
  const savingsRate = plan.benchmarks.bankSavingsRate || 0;

  const primaryBenchRate = plan.smartBenchmarks?.primary?.rate ?? fdRate;
  const secondaryBenchRate = plan.smartBenchmarks?.secondary?.rate ?? savingsRate;
  const primaryBenchFinal = plan.smartBenchmarks?.primary?.value ?? plan.benchmarks.bankFdValue;
  const secondaryBenchFinal = plan.smartBenchmarks?.secondary?.value ?? plan.benchmarks.bankSavingsValue;

  const points = [];

  for (let yr = 0; yr <= totalYears; yr += 1) {
    if (yr === totalYears) {
      points.push({
        year: yr,
        label: `Yr ${yr}`,
        invested: plan.totalInvested,
        schemeValue: plan.finalMaturityValue,
        bankFdValue: plan.benchmarks.bankFdValue,
        bankSavingsValue: plan.benchmarks.bankSavingsValue,
        primaryBenchmarkValue: primaryBenchFinal,
        secondaryBenchmarkValue: secondaryBenchFinal,
      });
      continue;
    }

    const m = yr * 12;
    const isPayoutStream =
      pattern === 'lump_sum' &&
      (['MONTHLY', 'QUARTERLY', 'ANNUAL'].includes(plan.payoutFrequency) ||
        ((plan.monthlyPayout || 0) > 0 && !plan.isRollingAnnualStagger));
    const pFreq = isPayoutStream ? plan.payoutFrequency || 'MONTHLY' : 'NONE';

    const schemePt = valueAtMonth(m, pattern, amount, schemeEar, contribMonths, pFreq, totalMonths);
    const fdPt = valueAtMonth(m, pattern, amount, fdRate, contribMonths, 'NONE', totalMonths);
    const savPt = valueAtMonth(m, pattern, amount, savingsRate, contribMonths, 'NONE', totalMonths);
    const primPt = valueAtMonth(m, pattern, amount, primaryBenchRate, contribMonths, pFreq, totalMonths);
    const secPt = valueAtMonth(m, pattern, amount, secondaryBenchRate, contribMonths, pFreq, totalMonths);

    points.push({
      year: yr,
      label: yr === 0 ? 'Start' : `Yr ${yr}`,
      invested: schemePt.invested,
      schemeValue: schemePt.value,
      bankFdValue: fdPt.value,
      bankSavingsValue: savPt.value,
      primaryBenchmarkValue: primPt.value,
      secondaryBenchmarkValue: secPt.value,
    });
  }

  return points;
}

/**
 * Generates year-by-year projection points for a single scheme inside the Explore Schemes modal.
 * Uses the exact calculators (lumpSumMaturity, recurringMaturity, insuranceEndowmentProjection)
 * and bankBenchmarks at every year step.
 */
export function buildSchemeProjectionSeries(scheme, amount, mode, settings) {
  if (!scheme || !Number.isFinite(amount) || amount <= 0) return null;
  if (scheme.needs_verification || !Number.isFinite(scheme.nominal_rate) || scheme.nominal_rate <= 0) {
    return null;
  }

  const effectiveMode =
    scheme.mode === 'lump_sum'
      ? 'lump_sum'
      : scheme.mode === 'monthly'
        ? 'monthly'
        : mode || 'lump_sum';

  const defaultYears = scheme.is_insurance
    ? 15
    : Math.max(1, Math.min(21, Math.round((scheme.tenure_months || 60) / 12)));

  const points = [];
  let finalSummary = null;

  for (let yr = 0; yr <= defaultYears; yr += 1) {
    if (yr === 0) {
      const startVal = effectiveMode === 'lump_sum' ? amount : 0;
      points.push({
        year: 0,
        label: 'Start',
        invested: startVal,
        schemeValue: startVal,
        bankFdValue: startVal,
        bankSavingsValue: startVal,
      });
      continue;
    }

    const m = yr * 12;
    let invested = 0;
    let schemeValue = 0;
    let contributionMonths = null;

    if (scheme.is_insurance) {
      const proj = insuranceEndowmentProjection(amount, scheme, yr);
      // For early years < 5, smoothly interpolate illustrative progression toward 5-yr term
      if (yr < 5) {
        const proj5 = insuranceEndowmentProjection(amount, scheme, 5);
        const ratio = yr / 5;
        invested = amount * m;
        schemeValue = invested + (proj5 ? (proj5.illustrativeMaturityValue - proj5.totalInvested) * ratio * ratio : 0);
      } else if (proj) {
        invested = proj.totalInvested;
        schemeValue = proj.illustrativeMaturityValue;
      }
      contributionMonths = m;
    } else if (effectiveMode === 'monthly') {
      const calc = recurringMaturity(amount, scheme, m);
      invested = calc.totalInvested;
      schemeValue = calc.maturityValue;
      contributionMonths = calc.contributionMonths;
    } else {
      const calc = lumpSumMaturity(amount, scheme, m);
      invested = calc.totalInvested;
      schemeValue = calc.maturityValue;
    }

    const bench = bankBenchmarks(
      {
        mode: effectiveMode,
        amount,
        age: Math.max(35, scheme.min_age || 35),
        contributionMonths,
      },
      m,
      settings
    );

    const pt = {
      year: yr,
      label: `Yr ${yr}`,
      invested,
      schemeValue,
      bankFdValue: bench.bankFdValue,
      bankSavingsValue: bench.bankSavingsValue,
    };
    points.push(pt);

    if (yr === defaultYears) {
      finalSummary = {
        horizonYears: defaultYears,
        mode: effectiveMode,
        totalInvested: invested,
        finalValue: schemeValue,
        bankFdValue: bench.bankFdValue,
        bankSavingsValue: bench.bankSavingsValue,
        bankFdRate: bench.bankFdRate,
        bankSavingsRate: bench.bankSavingsRate,
      };
    }
  }

  return {
    points,
    summary: finalSummary,
  };
}
