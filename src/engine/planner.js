/**
 * Multi-scheme combo generator and goal-driven ranking engine.
 * Strictly config-driven: selects schemes by attributes (mode, category, payout_freq,
 * is_annual_cap, child_rule, is_insurance, supports_rolling_ladder) rather than hardcoded codes.
 */
import { effectiveAnnualRate } from './rates';
import { applySchemeCap, partitionSchemesByEligibility } from './eligibility';
import { lumpSumMaturity, recurringMaturity, rollingTdPlan, payoutToRdCombo, tdToEeeFeeder, insuranceEndowmentProjection } from './calculators';
import { buildAdvancedStrategies } from './strategies';
import { bankBenchmarks, computeSmartBenchmarks } from './benchmarks';
import { isBankAvailableScheme } from '../data/lifeEventNames';
import { getLifeGoalMatchPriority } from '../data/lifeGoals';

/**
 * Returns the nearest eligible PLI/RPLI Endowment maturity age (35, 40, 45, 50, 55, 58, or 60)
 * that satisfies the minimum policy term requirement.
 */
function nearestEndowmentMaturity(age, minTermYears = 5) {
  const safeAge = Math.max(19, Math.min(55, Number(age) || 35));
  const milestones = [35, 40, 45, 50, 55, 58, 60];
  for (const m of milestones) {
    if (m - safeAge >= minTermYears) {
      return { maturityAge: m, yearsToMaturity: m - safeAge };
    }
  }
  return { maturityAge: 60, yearsToMaturity: Math.max(5, 60 - safeAge) };
}

function formatINRShort(val) {
  return '₹' + Math.round(Number(val) || 0).toLocaleString('en-IN');
}


/**
 * Interpolates template placeholders such as {schemeName}, {rate}, {primaryName}.
 */
function interpolate(template = '', vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : ''
  );
}

/**
 * Hydrates step-by-step setup copy from catalog.planTemplates.
 */
function buildTemplateCopy(planTemplates = {}, templateKey, vars) {
  const tpl = planTemplates[templateKey];
  if (!tpl) {
    return {
      summary: vars.fallbackSummary || '',
      steps: [],
    };
  }
  return {
    title: interpolate(tpl.title_pattern, vars),
    summary: interpolate(tpl.summary, vars),
    steps: (tpl.steps || []).map((s) => interpolate(s, vars)),
  };
}

/**
 * Attaches apples-to-apples bank benchmark comparison and computed compliance flags.
 */
function attachBenchmarks(plan, benchmarkInput, settings) {
  const bench = bankBenchmarks(benchmarkInput, plan.horizonMonths, settings);
  const smartBenchmarks = computeSmartBenchmarks(plan, benchmarkInput, settings);
  const deltaVsBankFd = plan.finalMaturityValue - bench.bankFdValue;
  const deltaVsBankSavings = plan.finalMaturityValue - bench.bankSavingsValue;

  return {
    ...plan,
    projectionInput: {
      mode: benchmarkInput.mode,
      pattern: benchmarkInput.pattern || benchmarkInput.mode,
      amount: benchmarkInput.amount,
      contributionMonths: benchmarkInput.contributionMonths || null,
    },
    benchmarks: {
      ...bench,
      deltaVsBankFd,
      deltaVsBankSavings,
      beatsBankFd: deltaVsBankFd > 0.5,
      beatsBankSavings: deltaVsBankSavings > 0.5,
    },
    smartBenchmarks,
  };
}

/**
 * Evaluates a single eligible scheme for the user's mode and amount.
 */

/**
 * Appends CBS Manual 2026 operational requirements dynamically:
 * - High-Risk KYC (> ₹10,00,000): Proof of Source of Funds + Re-KYC every 2 years (Appendix I)
 * - ECS Outward Credit to any bank account on D+1 & no cash maturity > ₹20,000 (Appendix IV)
 */
function appendCbs2026Requirements(baseReqs = [], amount = 0, { requiresPosb = false, isOnlineLadder = false } = {}) {
  const reqs = [...baseReqs];
  if (isOnlineLadder && !reqs.some((r) => r.includes("Joint 'B'"))) {
    reqs.push("Keep your POSB as Single or Joint 'B' (not Joint 'A') to enable DOP Internet / Mobile Banking (CBS Manual 2026, App. V & VI)");
  }
  if (!requiresPosb && !reqs.some((r) => r.includes('ECS'))) {
    reqs.push('ECS Outward Credit (Form ECS-I): Interest & maturity proceeds (> ₹20,000 non-cash) can credit directly to any bank account on D+1 working day');
  }
  if (Number(amount) > 1000000 && !reqs.some((r) => r.includes('High-Risk KYC'))) {
    reqs.push('High-Risk KYC (> ₹10,00,000): Proof of Source of Funds (Bank/PO statement, last 3 yrs ITR, Sale/Gift Deed) mandatory; Re-KYC every 2 years');
  }
  return reqs;
}

function buildSinglePlan(scheme, input, catalog, uncappedAlternatives) {
  const { mode, amount } = input;
  const isMonthly = mode === 'monthly';

  // Skip schemes incompatible with the chosen mode
  if (isMonthly && scheme.mode === 'lump_sum') return null;
  if (!isMonthly && scheme.mode === 'monthly') return null;

  const capInfo = applySchemeCap(amount, mode, scheme);
  const deployedAmount = capInfo.investedAmount;

  let calc;
  let horizonMonths = scheme.tenure_months || 60;

  if (isMonthly) {
    calc = recurringMaturity(deployedAmount, scheme, horizonMonths);
  } else {
    calc = lumpSumMaturity(deployedAmount, scheme, horizonMonths);
  }

  const templateKey = isMonthly ? 'single_monthly' : 'single_lump';
  const copy = buildTemplateCopy(catalog.planTemplates, templateKey, {
    schemeName: scheme.name,
    rate: scheme.nominal_rate.toFixed(2),
    compounding: String(scheme.compounding || 'ANNUAL').toLowerCase(),
  });

  const isPosa = scheme.code === 'POSA';
  const horizonYearsCount = Math.max(1, Math.round(horizonMonths / 12));
  const yearUnit = horizonYearsCount === 1 ? 'year' : 'years';
  const bankChannelAvailable = isBankAvailableScheme(scheme.code);
  const linkedAcctLabel = bankChannelAvailable
    ? 'linked savings account (Designated Bank or POSB)'
    : 'POSB account';
  const reqAcctLine = bankChannelAvailable
    ? 'Active Savings Account (Post Office POSB or Designated Bank branch) for automatic interest or maturity credit'
    : 'Active Post Office Savings Account (POSB / POSA) for automatic interest or maturity credit';

  const suggestedUncapped =
    capInfo.idleAmount > 0 && uncappedAlternatives.length > 0
      ? uncappedAlternatives.find((s) => s.id !== scheme.id) || null
      : null;

  const plan = {
    id: `single_${scheme.id}`,
    planType: 'Single Scheme',
    title: scheme.name,
    schemeIds: [scheme.id],
    schemes: [scheme],
    category: scheme.category,
    horizonMonths: calc.horizonMonths,
    lockInMonths: scheme.lock_in_months || 0,
    totalInvested: calc.totalInvested,
    finalMaturityValue: calc.maturityValue,
    totalInterest: calc.totalInterest,
    effectiveAnnualReturn: calc.effectiveAnnualReturn || effectiveAnnualRate(scheme.nominal_rate, scheme.compounding),
    periodicPayout: calc.periodicPayout || 0,
    payoutFrequency: calc.payoutFrequency || 'NONE',
    monthlyPayout: calc.payoutFrequency === 'MONTHLY' ? (calc.periodicPayout || 0) : 0,
    monthlyPayoutPerRupee:
      calc.totalInvested > 0 ? (calc.monthlyPayout || 0) / calc.totalInvested : 0,
    capInfo: {
      ...capInfo,
      suggestedAlternative: suggestedUncapped
        ? { id: suggestedUncapped.id, name: suggestedUncapped.name, rate: suggestedUncapped.nominal_rate }
        : null,
    },
    hasLifeCover: Boolean(scheme.is_insurance),
    hasIllustrativeBonus: Boolean(scheme.is_insurance),
    insuranceDetails: null,
    unlockBadges: scheme.unlockedByProfile ? [`Unlocked ${scheme.short_name || scheme.name}`] : [],
    unlockSourceNote: scheme.unlockSourceNote || '',
    taxFlags: scheme.tax_flags || {},
    loanRules: scheme.loan_rules || '',
    prematureRules: scheme.premature_rules || '',
    summary: isMonthly
      ? `Open ${scheme.name}${bankChannelAvailable ? ' (at a Post Office or designated bank)' : ''} and deposit ${formatINRShort(deployedAmount)} every month at ${scheme.nominal_rate.toFixed(2)}% p.a. Over ${Math.round(horizonMonths / 12)} years, your total ${formatINRShort(calc.totalInvested)} grows to ${formatINRShort(calc.maturityValue)}.`
      : calc.payoutFrequency === 'MONTHLY'
        ? `Open ${scheme.name} of ${formatINRShort(deployedAmount)} at ${scheme.nominal_rate.toFixed(2)}% p.a. It earns ${formatINRShort(calc.periodicPayout)} every month into your ${linkedAcctLabel}, and returns your ${formatINRShort(deployedAmount)} at maturity.`
        : calc.payoutFrequency === 'QUARTERLY'
          ? `Open ${scheme.name}${bankChannelAvailable ? ' (at a Post Office or designated bank)' : ''} of ${formatINRShort(deployedAmount)} at ${scheme.nominal_rate.toFixed(2)}% p.a. It earns ${formatINRShort(calc.periodicPayout)} every 3 months into your ${linkedAcctLabel}, and returns your ${formatINRShort(deployedAmount)} at maturity.`
          : calc.payoutFrequency === 'ANNUAL'
            ? `Open ${scheme.name} of ${formatINRShort(deployedAmount)} at ${scheme.nominal_rate.toFixed(2)}% p.a. It earns ${formatINRShort(calc.periodicPayout)} as annual interest into your ${linkedAcctLabel}, and returns your ${formatINRShort(deployedAmount)} after ${Math.round(horizonMonths / 12)} years.`
            : `Open ${scheme.name}${bankChannelAvailable ? ' (at a Post Office or designated bank)' : ''} of ${formatINRShort(deployedAmount)} at ${scheme.nominal_rate.toFixed(2)}% p.a. Your interest compounds inside the account and grows to ${formatINRShort(calc.maturityValue)} at maturity.`,
    timeline: [
      {
        stage: 'Step 1 · Open Account',
        title: isMonthly ? `${formatINRShort(deployedAmount)}/month` : `${formatINRShort(deployedAmount)} Once`,
        detail: isMonthly
          ? `Open ${scheme.short_name || scheme.name}${bankChannelAvailable ? ' at a Post Office or designated bank' : ''} and set a monthly deposit of ${formatINRShort(deployedAmount)}.`
          : `Open ${scheme.short_name || scheme.name}${bankChannelAvailable ? ' at a Post Office or designated bank' : ''} with a one-time deposit of ${formatINRShort(deployedAmount)}.`,
      },
      {
        stage: 'Step 2 · Interest / Growth',
        title:
          calc.payoutFrequency === 'MONTHLY'
            ? `${formatINRShort(calc.periodicPayout)}/month`
            : calc.payoutFrequency === 'QUARTERLY'
              ? `${formatINRShort(calc.periodicPayout)}/quarter`
              : calc.payoutFrequency === 'ANNUAL'
                ? `${formatINRShort(calc.periodicPayout)}/year`
                : 'Compounds Automatically',
        detail:
          calc.payoutFrequency === 'NONE'
            ? `Earns ${scheme.nominal_rate.toFixed(2)}% p.a. with interest reinvested automatically.`
            : `Interest credits automatically into your ${linkedAcctLabel}.`,
      },
      {
        stage: `Step 3 · Year ${Math.max(1, Math.round(horizonMonths / 12))}`,
        title: `Total ${formatINRShort(calc.maturityValue)}`,
        detail: `Estimated total value including ${formatINRShort(calc.totalInterest)} growth.`,
      },
    ],
    howToSteps: isPosa
      ? isMonthly
        ? [
            `Open a Post Office Savings Account (POSA) with ₹500 minimum balance (or use your existing POSA).`,
            `Transfer ${formatINRShort(deployedAmount)} every month from your bank account (via NEFT/RTGS) or deposit at the post office into your POSA account before the 10th of each month.`,
            `After ${horizonYearsCount} ${yearUnit}, your balance grows to ${formatINRShort(calc.maturityValue)} (including ${formatINRShort(calc.totalInterest)} interest at ${scheme.nominal_rate.toFixed(2)}% p.a., credited every March 31).`,
          ]
        : [
            `Open a Post Office Savings Account (POSA) and transfer ${formatINRShort(deployedAmount)} from your bank account (via NEFT/RTGS) or deposit at the post office.`,
            `Maintain at least ₹500 minimum balance; interest accrues monthly on the lowest balance between the 10th and end of each month and credits annually every March 31.`,
            `After ${horizonYearsCount} ${yearUnit}, your balance grows to ${formatINRShort(calc.maturityValue)} (with anytime liquidity).`,
          ]
      : isMonthly
        ? [
            `Open ${scheme.name}${bankChannelAvailable ? ' at a Post Office or designated bank branch' : ''} with a monthly deposit of ${formatINRShort(deployedAmount)}.`,
            `Set up a Standing Instruction from your ${linkedAcctLabel} so ${formatINRShort(deployedAmount)} transfers automatically every month.`,
            `At maturity (${horizonYearsCount} ${yearUnit}), collect ${formatINRShort(calc.maturityValue)} (including ${formatINRShort(calc.totalInterest)} interest).`,
          ]
        : calc.payoutFrequency === 'ANNUAL'
          ? [
              `Open ${scheme.name} of ${formatINRShort(deployedAmount)} and link it to your ${linkedAcctLabel}. It will earn ${formatINRShort(calc.periodicPayout)} as annual interest.`,
              `Each year, the ${formatINRShort(calc.periodicPayout)} annual interest gets deposited automatically into your ${linkedAcctLabel}.`,
              `At maturity (${horizonYearsCount} ${yearUnit}), withdraw your ${formatINRShort(deployedAmount)} principal or extend the account (Time Deposits can be extended up to 2 times).`,
            ]
          : calc.payoutFrequency === 'MONTHLY' || calc.payoutFrequency === 'QUARTERLY'
            ? [
                `Open ${scheme.name}${bankChannelAvailable ? ' at a Post Office or designated bank branch' : ''} of ${formatINRShort(deployedAmount)} and link it to your ${linkedAcctLabel}.`,
                `Receive ${formatINRShort(calc.periodicPayout)} every ${calc.payoutFrequency === 'MONTHLY' ? 'month' : '3 months'} directly into your ${linkedAcctLabel}.`,
                `At maturity (${horizonYearsCount} ${yearUnit}), withdraw your ${formatINRShort(deployedAmount)} principal or reinvest as needed.`,
              ]
            : [
                `Open ${scheme.name}${bankChannelAvailable ? ' at a Post Office or designated bank branch' : ''} with a one-time deposit of ${formatINRShort(deployedAmount)} and register a nominee.`,
                `Hold for ${horizonYearsCount} ${yearUnit} while interest compounds at ${scheme.nominal_rate.toFixed(2)}% p.a.`,
                `At maturity, collect ${formatINRShort(calc.maturityValue)} directly into your ${linkedAcctLabel}.`,
              ],
    steps: isPosa
      ? [
          `Open a Post Office Savings Account (POSA) and transfer ${formatINRShort(deployedAmount)}${isMonthly ? '/month' : ''} from your bank account (via NEFT/RTGS) into your POSA account.`,
          `Interest accrues at ${scheme.nominal_rate.toFixed(2)}% p.a. and credits annually every March 31.`,
          `After ${horizonYearsCount} ${yearUnit}, your balance grows to ${formatINRShort(calc.maturityValue)}.`,
        ]
      : isMonthly
        ? [
            `Open ${scheme.name}${bankChannelAvailable ? ' at a Post Office or designated bank branch' : ''} with a monthly deposit of ${formatINRShort(deployedAmount)}.`,
            `Set up a Standing Instruction from your ${linkedAcctLabel} so ${formatINRShort(deployedAmount)} transfers automatically every month.`,
            `At maturity (${horizonYearsCount} ${yearUnit}), collect ${formatINRShort(calc.maturityValue)} (including ${formatINRShort(calc.totalInterest)} interest).`,
          ]
        : [
            `Open ${scheme.name}${bankChannelAvailable ? ' at a Post Office or designated bank' : ''} of ${formatINRShort(deployedAmount)} and link it to your ${linkedAcctLabel}.`,
            `Track automatic ${calc.payoutFrequency === 'NONE' ? 'compounding' : 'interest credits'} every year.`,
            `At maturity (${horizonYearsCount} ${yearUnit}), collect ${formatINRShort(calc.maturityValue)}.`,
          ],
    requirements: [
      reqAcctLine,
      'KYC documents (Aadhaar, PAN) and Nominee details',
      ...(scheme.min_age >= 60 ? ['Age 60+ (or eligible early-retirement / defence category under SCSS rules)'] : []),
      ...(scheme.child_rule === 'GIRL_UNDER_10' ? ['Girl child below 10 years of age with birth certificate'] : []),
      ...(!isMonthly ? ['ECS Outward Credit (Form ECS-I): Interest & maturity (> ₹20,000 non-cash) can credit directly to any bank account on D+1'] : []),
      ...(deployedAmount > 1000000 ? ['High-Risk KYC (> ₹10,00,000): Proof of Source of Funds (Bank/PO statement, last 3 yrs ITR, Sale/Gift Deed) mandatory; Re-KYC every 2 years'] : []),
    ],
    childRule: scheme.child_rule || 'NONE',
  };

  return attachBenchmarks(
    plan,
    {
      mode,
      amount: deployedAmount,
      age: input.age,
      contributionMonths: calc.contributionMonths,
    },
    catalog.settings
  );
}

/**
 * Builds the 12-Month Rolling Deposit Plan when an eligible quarterly-compounded
 * annual-payout TD scheme is available.
 */
function buildRollingLadderPlan(tdScheme, input, catalog) {
  // For monthly mode use monthly amount; for lump_sum mode split into 12 monthly TDs
  const userHorizonMonths = Number(input.horizonYears) > 0 ? Math.round(Number(input.horizonYears) * 12) : null;
  if (userHorizonMonths && userHorizonMonths < (tdScheme.tenure_months || 60)) return null;
  const rawSlice = input.mode === 'monthly' ? input.amount : input.amount / 12;
  const monthlySlice = Math.floor(rawSlice / 100) * 100;
  if (monthlySlice < (tdScheme.min_amount || 1000)) return null;

  const calc = rollingTdPlan(monthlySlice, tdScheme);
  const copy = buildTemplateCopy(catalog.planTemplates, 'rolling_td', {
    schemeName: tdScheme.name,
    shortName: tdScheme.short_name || tdScheme.name,
    rate: tdScheme.nominal_rate.toFixed(2),
  });

  const plan = {
    id: `rolling_${tdScheme.id}`,
    planType: 'Rolling Plan',
    title: `Monthly Income From 12 Deposits (12 × ${tdScheme.short_name})`,
    lifeEvent: 'Monthly Household Cashflow From Year 2',
    schemeIds: [tdScheme.id],
    schemes: [tdScheme],
    category: 'Income',
    horizonMonths: calc.horizonMonths,
    lockInMonths: tdScheme.lock_in_months || 60,
    totalInvested: calc.totalInvested,
    finalMaturityValue: calc.fullHorizonValue,
    totalInterest: calc.totalInterestPaid,
    effectiveAnnualReturn: calc.effectiveAnnualReturn,
    periodicPayout: calc.monthlyPayoutFromMonth13,
    payoutFrequency: 'ANNUAL_STAGGERED',
    isRollingAnnualStagger: true,
    monthlyPayout: calc.monthlyPayoutFromMonth13,
    monthlyPayoutPerRupee:
      calc.totalInvested > 0 ? calc.monthlyPayoutFromMonth13 / calc.totalInvested : 0,
    capInfo: {
      investedAmount: calc.totalInvested,
      idleAmount: 0,
      capApplied: false,
      capAmount: null,
      capType: null,
      suggestedAlternative: null,
    },
    hasLifeCover: false,
    hasIllustrativeBonus: false,
    insuranceDetails: null,
    unlockBadges: [],
    unlockSourceNote: '',
    taxFlags: tdScheme.tax_flags || {},
    loanRules: tdScheme.loan_rules || '',
    prematureRules: tdScheme.premature_rules || '',
    summary: `Open one ${tdScheme.short_name} of ${formatINRShort(monthlySlice)} every month for 12 months (total ${formatINRShort(calc.totalInvested)}). From Month 13, one deposit pays ${formatINRShort(calc.monthlyPayoutFromMonth13)} annual interest into your POSB account every single month.`,
    timeline: [
      {
        stage: 'Months 1–12',
        title: `12 × ${formatINRShort(monthlySlice)} TDs`,
        detail: `Open one ${tdScheme.short_name} of ${formatINRShort(monthlySlice)} each month for 12 months.`,
      },
      {
        stage: 'Month 13 Onward',
        title: `${formatINRShort(calc.monthlyPayoutFromMonth13)}/month in POSB`,
        detail: 'Deposit #1 pays its annual interest in Month 13, Deposit #2 in Month 14—giving you steady monthly cash.',
      },
      {
        stage: 'Years 5–6',
        title: `Total ${formatINRShort(calc.fullHorizonValue)}`,
        detail: `One ${formatINRShort(monthlySlice)} deposit matures every month (each TD can be extended up to 2 times).`,
      },
    ],
    howToSteps: [
      `Open one ${tdScheme.short_name} of ${formatINRShort(monthlySlice)} every month for 12 consecutive months (total ${formatINRShort(calc.totalInvested)}).`,
      `Link all 12 Time Deposits to the same POSB account so each yearly interest payout (${formatINRShort(calc.monthlyPayoutFromMonth13)}) lands automatically.`,
      `From Month 13 onward, collect ${formatINRShort(calc.monthlyPayoutFromMonth13)} every month in your POSB account—or give a Standing Instruction to route it into a 5-Year RD.`,
      `At maturity, withdraw each ${formatINRShort(monthlySlice)} deposit or extend it (maximum 2 extensions allowed per TD account).`,
    ],
    steps: [
      `Open one ${tdScheme.short_name} of ${formatINRShort(monthlySlice)} every month for 12 consecutive months (total ${formatINRShort(calc.totalInvested)}).`,
      `Link all 12 Time Deposits to the same POSB account so each yearly interest payout (${formatINRShort(calc.monthlyPayoutFromMonth13)}) lands automatically.`,
      `From Month 13 onward, collect ${formatINRShort(calc.monthlyPayoutFromMonth13)} every month in your POSB account.`,
    ],
    requirements: appendCbs2026Requirements(
      [
        'Active Post Office Savings Account (POSB / POSA) linked to all 12 Time Deposits',
        'KYC documents (Aadhaar, PAN) and Nominee details',
        'Each Time Deposit must be at least ₹1,000 (strictly in multiples of ₹100 under NSTD Rules 2019)',
      ],
      calc.totalInvested,
      { requiresPosb: true, isOnlineLadder: true }
    ),
    childRule: 'NONE',
  };

  return attachBenchmarks(
    plan,
    {
      mode: 'monthly',
      pattern: 'rolling_12m',
      tdTenureMonths: tdScheme.tenure_months || 60,
      amount: monthlySlice,
      age: input.age,
    },
    catalog.settings
  );
}

/**
 * Builds 2-scheme cap-overflow combos: fills a capped scheme to its limit
 * and routes the remaining idle amount into the best uncapped eligible scheme.
 */
function buildCapOverflowCombos(eligibleSavings, input, catalog) {
  const combos = [];
  const { mode, amount } = input;
  const isMonthly = mode === 'monthly';

  const compatible = eligibleSavings.filter((s) =>
    isMonthly ? s.mode === 'monthly' || s.mode === 'both' : s.mode === 'lump_sum' || s.mode === 'both'
  );

  const cappedSchemes = compatible.filter((s) => Number.isFinite(s.max_amount) && s.max_amount > 0);
  const uncappedSchemes = compatible
    .filter((s) => !Number.isFinite(s.max_amount) || s.max_amount <= 0)
    .sort(
      (a, b) =>
        effectiveAnnualRate(b.nominal_rate, b.compounding) -
        effectiveAnnualRate(a.nominal_rate, a.compounding)
    );

  if (uncappedSchemes.length === 0) return combos;
  const bestUncapped = uncappedSchemes[0];

  for (const primary of cappedSchemes) {
    const cap = applySchemeCap(amount, mode, primary);
    if (!cap.capApplied || cap.idleAmount < (bestUncapped.min_amount || 0)) continue;

    const userHorizonMonths = Number(input.horizonYears) > 0 ? Math.round(Number(input.horizonYears) * 12) : null;
    const horizonMonths = userHorizonMonths || Math.max(primary.tenure_months || 60, bestUncapped.tenure_months || 60);
    const calcA = isMonthly
      ? recurringMaturity(cap.investedAmount, primary, horizonMonths)
      : lumpSumMaturity(cap.investedAmount, primary, horizonMonths);
    const calcB = isMonthly
      ? recurringMaturity(cap.idleAmount, bestUncapped, horizonMonths)
      : lumpSumMaturity(cap.idleAmount, bestUncapped, horizonMonths);

    const totalInvested = calcA.totalInvested + calcB.totalInvested;
    const finalMaturityValue = calcA.maturityValue + calcB.maturityValue;
    const weightedEar =
      totalInvested > 0
        ? (calcA.effectiveAnnualReturn * calcA.totalInvested +
            calcB.effectiveAnnualReturn * calcB.totalInvested) /
          totalInvested
        : 0;
    const monthlyPayout = (calcA.monthlyPayout || 0) + (calcB.monthlyPayout || 0);

    const copy = buildTemplateCopy(catalog.planTemplates, 'multi_combo', {
      primaryName: primary.short_name || primary.name,
      secondaryName: bestUncapped.short_name || bestUncapped.name,
    });

    const plan = {
      id: `combo2_${primary.id}_${bestUncapped.id}`,
      planType: '2-Scheme Combo',
      title: copy.title || `${primary.short_name} + ${bestUncapped.short_name}`,
      schemeIds: [primary.id, bestUncapped.id],
      schemes: [primary, bestUncapped],
      category: primary.category,
      horizonMonths,
      lockInMonths: Math.max(primary.lock_in_months || 0, bestUncapped.lock_in_months || 0),
      totalInvested,
      finalMaturityValue,
      totalInterest: finalMaturityValue - totalInvested,
      effectiveAnnualReturn: weightedEar,
      monthlyPayout,
      monthlyPayoutPerRupee: totalInvested > 0 ? monthlyPayout / totalInvested : 0,
      allocation: [
        { schemeName: primary.name, amount: cap.investedAmount, sharePct: (cap.investedAmount / amount) * 100 },
        { schemeName: bestUncapped.name, amount: cap.idleAmount, sharePct: (cap.idleAmount / amount) * 100 },
      ],
      capInfo: {
        investedAmount: amount,
        idleAmount: 0,
        capApplied: true,
        capAmount: cap.capAmount,
        capType: 'overflow_routed',
        suggestedAlternative: null,
      },
      hasLifeCover: false,
      hasIllustrativeBonus: false,
      insuranceDetails: null,
      unlockBadges: [],
      unlockSourceNote: '',
      taxFlags: {
        section_80c: Boolean(primary.tax_flags?.section_80c || bestUncapped.tax_flags?.section_80c),
        eee: Boolean(primary.tax_flags?.eee && bestUncapped.tax_flags?.eee),
        tax_note: `${primary.tax_flags?.tax_note || ''} ${bestUncapped.tax_flags?.tax_note || ''}`.trim(),
      },
      loanRules: `${primary.short_name}: ${primary.loan_rules} | ${bestUncapped.short_name}: ${bestUncapped.loan_rules}`,
      prematureRules: `${primary.short_name}: ${primary.premature_rules} | ${bestUncapped.short_name}: ${bestUncapped.premature_rules}`,
      summary: `Put ${formatINRShort(cap.investedAmount)}${isMonthly ? '/mo' : ''} into ${primary.short_name} (filling its maximum limit) and route the remaining ${formatINRShort(cap.idleAmount)}${isMonthly ? '/mo' : ''} into ${bestUncapped.short_name} so zero rupees sit idle.`,
      timeline: [
        {
          stage: 'Step 1 · Fill Limit',
          title: `${formatINRShort(cap.investedAmount)} in ${primary.short_name}`,
          detail: `Use ${primary.short_name} up to its allowed cap first.`,
        },
        {
          stage: 'Step 2 · Route Surplus',
          title: `${formatINRShort(cap.idleAmount)} in ${bestUncapped.short_name}`,
          detail: `Put the leftover amount into uncapped ${bestUncapped.short_name} for strong interest.`,
        },
        {
          stage: `Step 3 · Year ${Math.round(horizonMonths / 12)}`,
          title: `Total ${formatINRShort(finalMaturityValue)}`,
          detail: `Combined maturity across both accounts (including ${formatINRShort(finalMaturityValue - totalInvested)} growth).`,
        },
      ],
      howToSteps: [
        `Open ${primary.short_name} with ${formatINRShort(cap.investedAmount)}${isMonthly ? '/month' : ''} to use its full allowed limit.`,
        `Open ${bestUncapped.short_name} with the remaining ${formatINRShort(cap.idleAmount)}${isMonthly ? '/month' : ''} so nothing sits idle in low-interest savings.`,
        'Link both accounts to your POSB account for automatic interest and maturity credit.',
      ],
      steps: [
        `Open ${primary.short_name} with ${formatINRShort(cap.investedAmount)}${isMonthly ? '/month' : ''} to use its full allowed limit.`,
        `Open ${bestUncapped.short_name} with the remaining ${formatINRShort(cap.idleAmount)}${isMonthly ? '/month' : ''} so nothing sits idle.`,
        'Link both accounts to your POSB account for automatic credit.',
      ],
      requirements: [
        'Active Post Office Savings Account (POSB / POSA)',
        'KYC documents (Aadhaar, PAN) and Nominee details',
        ...(primary.min_age >= 60 ? ['Age 60+ (or eligible early-retirement category for SCSS)'] : []),
        ...(primary.child_rule === 'GIRL_UNDER_10' ? ['Girl child below 10 years of age with birth certificate'] : []),
      ],
      childRule: primary.child_rule || 'NONE',
    };

    combos.push(
      attachBenchmarks(
        plan,
        { mode, amount, age: input.age },
        catalog.settings
      )
    );
  }

  return combos;
}

/**
 * Builds a 3-scheme diversified combo when 3 compatible non-insurance schemes exist
 * (e.g., Tax-saving + Growth + Liquid/Income reserve).
 */
function buildThreeSchemeCombo(eligibleSavings, input, catalog) {
  const { mode, amount } = input;
  const isMonthly = mode === 'monthly';

  const compatible = eligibleSavings
    .filter((s) =>
      isMonthly ? s.mode === 'monthly' || s.mode === 'both' : s.mode === 'lump_sum' || s.mode === 'both'
    )
    .sort(
      (a, b) =>
        effectiveAnnualRate(b.nominal_rate, b.compounding) -
        effectiveAnnualRate(a.nominal_rate, a.compounding)
    );

  if (compatible.length < 3) return null;

  const uncappedCompat = compatible.filter((s) => !Number.isFinite(s.max_amount) || s.max_amount <= 0);
  const s1 = compatible[0];
  const s2 = compatible[1];
  const s3 =
    uncappedCompat.find((s) => s.id !== s1.id && s.id !== s2.id) ||
    compatible[2];

  const cap1 = applySchemeCap(Math.round(amount * 0.5), mode, s1);
  const split1 = cap1.investedAmount;
  const remAfter1 = Math.max(0, amount - split1);
  const cap2 = applySchemeCap(Math.min(Math.round(amount * 0.35), remAfter1), mode, s2);
  const split2 = cap2.investedAmount;
  const remAfter2 = Math.max(0, amount - split1 - split2);
  const cap3 = applySchemeCap(remAfter2, mode, s3);
  const split3 = cap3.investedAmount;

  if (
    split1 < (s1.min_amount || 0) ||
    split2 < (s2.min_amount || 0) ||
    split3 < (s3.min_amount || 0) ||
    cap3.idleAmount > 0
  ) {
    return null;
  }

  const userHorizonMonths = Number(input.horizonYears) > 0 ? Math.round(Number(input.horizonYears) * 12) : null;
  const horizonMonths = userHorizonMonths || Math.max(s1.tenure_months || 60, s2.tenure_months || 60, 60);
  const c1 = isMonthly ? recurringMaturity(split1, s1, horizonMonths) : lumpSumMaturity(split1, s1, horizonMonths);
  const c2 = isMonthly ? recurringMaturity(split2, s2, horizonMonths) : lumpSumMaturity(split2, s2, horizonMonths);
  const c3 = isMonthly ? recurringMaturity(split3, s3, horizonMonths) : lumpSumMaturity(split3, s3, horizonMonths);

  const totalInvested = c1.totalInvested + c2.totalInvested + c3.totalInvested;
  const finalMaturityValue = c1.maturityValue + c2.maturityValue + c3.maturityValue;
  const weightedEar =
    totalInvested > 0
      ? (c1.effectiveAnnualReturn * c1.totalInvested +
          c2.effectiveAnnualReturn * c2.totalInvested +
          c3.effectiveAnnualReturn * c3.totalInvested) /
        totalInvested
      : 0;
  const monthlyPayout = (c1.monthlyPayout || 0) + (c2.monthlyPayout || 0) + (c3.monthlyPayout || 0);

  const copy = buildTemplateCopy(catalog.planTemplates, 'three_scheme_combo', {
    primaryName: s1.short_name || s1.name,
    secondaryName: s2.short_name || s2.name,
    tertiaryName: s3.short_name || s3.name,
  });

  const plan = {
    id: `combo3_${s1.id}_${s2.id}_${s3.id}`,
    planType: '3-Scheme Combo',
    title: copy.title || `${s1.short_name} + ${s2.short_name} + ${s3.short_name}`,
    schemeIds: [s1.id, s2.id, s3.id],
    schemes: [s1, s2, s3],
    category: 'Growth',
    horizonMonths,
    lockInMonths: Math.max(s1.lock_in_months || 0, s2.lock_in_months || 0),
    totalInvested,
    finalMaturityValue,
    totalInterest: finalMaturityValue - totalInvested,
    effectiveAnnualReturn: weightedEar,
    monthlyPayout,
    monthlyPayoutPerRupee: totalInvested > 0 ? monthlyPayout / totalInvested : 0,
    allocation: [
      { schemeName: s1.name, amount: split1, sharePct: (split1 / amount) * 100 },
      { schemeName: s2.name, amount: split2, sharePct: (split2 / amount) * 100 },
      { schemeName: s3.name, amount: split3, sharePct: (split3 / amount) * 100 },
    ],
    capInfo: {
      investedAmount: amount,
      idleAmount: 0,
      capApplied: false,
      capAmount: null,
      capType: null,
      suggestedAlternative: null,
    },
    hasLifeCover: false,
    hasIllustrativeBonus: false,
    insuranceDetails: null,
    unlockBadges: [],
    unlockSourceNote: '',
    taxFlags: {
      section_80c: Boolean(s1.tax_flags?.section_80c || s2.tax_flags?.section_80c),
      eee: false,
      tax_note: 'Blended tax treatment across selected schemes. Check current tax rules.',
    },
    loanRules: 'Loan/pledge eligibility applies individually per constituent account.',
    prematureRules: 'Premature closure rules apply individually per constituent account.',
    summary: `Split ${formatINRShort(amount)}${isMonthly ? '/mo' : ''} across 3 safe accounts: ${formatINRShort(split1)} in ${s1.short_name}, ${formatINRShort(split2)} in ${s2.short_name}, and ${formatINRShort(split3)} in ${s3.short_name} to balance growth, tax benefits, and access.`,
    timeline: [
      {
        stage: 'Step 1 · Core (50%)',
        title: `${formatINRShort(split1)} in ${s1.short_name}`,
        detail: `Put the largest share into ${s1.short_name} (${s1.nominal_rate.toFixed(2)}% p.a.).`,
      },
      {
        stage: 'Step 2 · Balance (35% + 15%)',
        title: `${s2.short_name} + ${s3.short_name}`,
        detail: `Put ${formatINRShort(split2)} in ${s2.short_name} and ${formatINRShort(split3)} in ${s3.short_name}.`,
      },
      {
        stage: `Step 3 · Year ${Math.round(horizonMonths / 12)}`,
        title: `Total ${formatINRShort(finalMaturityValue)}`,
        detail: 'Combined projected value across all three accounts.',
      },
    ],
    howToSteps: [
      `Open ${s1.short_name} with ${formatINRShort(split1)}${isMonthly ? '/month' : ''}.`,
      `Open ${s2.short_name} with ${formatINRShort(split2)}${isMonthly ? '/month' : ''} and ${s3.short_name} with ${formatINRShort(split3)}${isMonthly ? '/month' : ''}.`,
      'Link all three accounts to one POSB account so all payouts and maturities land in one place.',
    ],
    steps: [
      `Open ${s1.short_name} with ${formatINRShort(split1)}${isMonthly ? '/month' : ''}.`,
      `Open ${s2.short_name} with ${formatINRShort(split2)}${isMonthly ? '/month' : ''} and ${s3.short_name} with ${formatINRShort(split3)}${isMonthly ? '/month' : ''}.`,
      'Link all three accounts to one POSB account.',
    ],
    requirements: [
      'Active Post Office Savings Account (POSB / POSA)',
      'KYC documents (Aadhaar, PAN) and Nominee details',
    ],
    childRule: 'NONE',
  };

  return attachBenchmarks(plan, { mode, amount, age: input.age }, catalog.settings);
}

/**
 * Builds a Retirement Accumulation -> Age 60 Pension Bridge plan for users under age 60.
 * Phase 1: Accumulate in longest-tenure compounding scheme (e.g., PPF) until age 60.
 * Phase 2: Deploy accumulated corpus into the best payout-capable scheme (e.g., SCSS/MIS or 5-Yr TD).
 */
function buildRetirementBridgePlan(eligibleSavings, allSchemes, input, catalog) {
  const age = Number(input.age);
  if (!Number.isFinite(age) || age >= 60 || age < 18) return null;
  const userHorizonYears = Number(input.horizonYears);
  // Show Retirement Bridge only when the user asks for Retirement & Pension OR selects a long horizon (>= 15 yrs)
  const isRetirementGoal = input.goal === 'retirement_pension';
  if (!isRetirementGoal && Number.isFinite(userHorizonYears) && userHorizonYears > 0 && userHorizonYears < 15) {
    return null;
  }
  if (Number.isFinite(userHorizonYears) && userHorizonYears > 0 && userHorizonYears < 5) return null;

  const yearsTo60 = Math.max(5, 60 - age);
  const accumMonths = yearsTo60 * 12;
  const isMonthly = input.mode === 'monthly';
  const modeMatches = (s) =>
    isMonthly ? s.mode === 'monthly' || s.mode === 'both' : s.mode === 'lump_sum' || s.mode === 'both';

  // Prefer PPF (EEE tax-free) whenever age allows >= 15 yrs to retirement; otherwise pick mode-compatible compounding scheme
  const ppfFromCatalog = allSchemes.find(
    (s) =>
      s.code === 'PPF' &&
      s.active !== false &&
      !s.needs_verification &&
      s.nominal_rate > 0 &&
      modeMatches(s)
  );

  const modeCompatibleSavings = eligibleSavings.filter(
    (s) => modeMatches(s) && s.code !== 'POSA' && s.child_rule === 'NONE'
  );

  let accumScheme = null;
  if (yearsTo60 >= 15 && ppfFromCatalog) {
    accumScheme = ppfFromCatalog;
  } else {
    accumScheme =
      modeCompatibleSavings
        .filter((s) => s.payout_freq === 'NONE' && (s.tenure_months || 0) >= 60 && (s.tenure_months || 0) <= accumMonths)
        .sort((a, b) => effectiveAnnualRate(b.nominal_rate, b.compounding) - effectiveAnnualRate(a.nominal_rate, a.compounding))[0] ||
      modeCompatibleSavings.sort(
        (a, b) => effectiveAnnualRate(b.nominal_rate, b.compounding) - effectiveAnnualRate(a.nominal_rate, a.compounding)
      )[0] ||
      null;
  }

  if (!accumScheme) return null;

  // Select best verified payout scheme available at age 60 (prefers senior/payout schemes if verified)
  const payoutCandidates = allSchemes
    .filter(
      (s) =>
        s.active !== false &&
        !s.needs_verification &&
        s.nominal_rate > 0 &&
        !s.is_insurance &&
        s.payout_freq !== 'NONE'
    )
    .sort(
      (a, b) =>
        effectiveAnnualRate(b.nominal_rate, b.compounding) -
        effectiveAnnualRate(a.nominal_rate, a.compounding)
    );

  const payoutScheme = payoutCandidates[0];
  if (!payoutScheme) return null;

  const scssScheme = payoutCandidates.find((s) => s.code === 'SCSS') || payoutScheme;
  const misScheme = payoutCandidates.find((s) => s.code === 'POMIS');
  const td5Scheme =
    allSchemes.find((s) => s.code === 'POTD_5YR' && s.active !== false) ||
    payoutCandidates.find((s) => !Number.isFinite(s.max_amount));

  const cap = applySchemeCap(input.amount, input.mode, accumScheme);
  const accumResult =
    input.mode === 'monthly'
      ? recurringMaturity(cap.investedAmount, accumScheme, accumMonths, accumMonths)
      : lumpSumMaturity(cap.investedAmount, accumScheme, accumMonths);

  const corpusAt60 = accumResult.maturityValue;

  // Age-60 Statutory Waterfall:
  // 1. Up to ₹30,00,000 in SCSS (multiples of ₹1,000; simple quarterly interest)
  // 2. Next up to ₹9,00,000 in MIS (multiples of ₹1,000; simple monthly interest)
  // 3. Overflow into uncapped 5-Yr TD (multiples of ₹100; annual payout)
  const scssMax = Number.isFinite(scssScheme.max_amount) ? scssScheme.max_amount : 3000000;
  const scssDeploy = Math.floor(Math.min(corpusAt60, scssMax) / 1000) * 1000;
  const remAfterScss = Math.max(0, corpusAt60 - scssDeploy);

  const misMax = misScheme && Number.isFinite(misScheme.max_amount) ? misScheme.max_amount : 900000;
  const misDeploy = misScheme && remAfterScss >= 1000 ? Math.floor(Math.min(remAfterScss, misMax) / 1000) * 1000 : 0;
  const remAfterMis = Math.max(0, remAfterScss - misDeploy);
  const tdDeploy = td5Scheme && remAfterMis >= 1000 ? Math.floor(remAfterMis / 100) * 100 : 0;

  // Simple interest monthly-equivalent pension (SCSS & MIS pay simple interest, not compounded EAR)
  const scssMonthlyEq = (scssDeploy * (scssScheme.nominal_rate / 100)) / 12;
  const misMonthlyEq = misScheme ? (misDeploy * (misScheme.nominal_rate / 100)) / 12 : 0;
  const tdEar = td5Scheme ? effectiveAnnualRate(td5Scheme.nominal_rate, td5Scheme.compounding) : 0;
  const tdMonthlyEq = (tdDeploy * (tdEar / 100)) / 12;
  const estimatedMonthlyPensionAt60 = scssMonthlyEq + misMonthlyEq + tdMonthlyEq;

  const waterfallParts = [`${formatINRShort(scssDeploy)} in ${scssScheme.short_name} (max ₹30L)`];
  if (misDeploy > 0 && misScheme) waterfallParts.push(`${formatINRShort(misDeploy)} in ${misScheme.short_name} (max ₹9L)`);
  if (tdDeploy > 0 && td5Scheme) waterfallParts.push(`${formatINRShort(tdDeploy)} in ${td5Scheme.short_name} (uncapped)`);
  const waterfallText = waterfallParts.join(' + ');

  const phase2Schemes = [accumScheme, scssScheme];
  if (misDeploy > 0 && misScheme) phase2Schemes.push(misScheme);
  if (tdDeploy > 0 && td5Scheme) phase2Schemes.push(td5Scheme);

  const needsScssTdsNote = scssDeploy > 1215000;

  const plan = {
    id: `retirement_bridge_${accumScheme.id}_${payoutScheme.id}`,
    planType: 'Retirement Bridge',
    title: `Salaried Retirement Plan (${accumScheme.short_name} → Age 60 ${misDeploy > 0 ? 'Pension Split' : scssScheme.short_name})`,
    lifeEvent: 'Building Retirement Corpus For Age 60 Pension',
    schemeIds: phase2Schemes.map((s) => s.id),
    schemes: phase2Schemes,
    category: 'Retirement',
    horizonMonths: accumMonths,
    lockInMonths: accumScheme.lock_in_months || 60,
    totalInvested: accumResult.totalInvested,
    finalMaturityValue: corpusAt60,
    totalInterest: corpusAt60 - accumResult.totalInvested,
    effectiveAnnualReturn: accumResult.effectiveAnnualReturn,
    monthlyPayout: 0,
    monthlyPayoutPerRupee: 0,
    estimatedRetirementMonthlyPension: estimatedMonthlyPensionAt60,
    retirementWaterfall: {
      scssDeploy,
      misDeploy,
      tdDeploy,
      scssMonthlyEq,
      misMonthlyEq,
      tdMonthlyEq,
    },
    capInfo: {
      ...cap,
      suggestedAlternative: null,
    },
    hasLifeCover: false,
    hasIllustrativeBonus: false,
    insuranceDetails: null,
    unlockBadges: [],
    unlockSourceNote: '',
    taxFlags: accumScheme.tax_flags || {},
    loanRules: accumScheme.loan_rules || '',
    prematureRules: accumScheme.premature_rules || '',
    summary: `Grow ${formatINRShort(cap.investedAmount)}${input.mode === 'monthly' ? '/month' : ''} in ${accumScheme.short_name} for ${yearsTo60} years until age 60 (building ~${formatINRShort(corpusAt60)}), then split it at age 60 within scheme limits (${waterfallText}) for ~${formatINRShort(estimatedMonthlyPensionAt60)}/month retirement income.`,
    timeline: [
      {
        stage: 'Now to Age 60',
        title: `Build in ${accumScheme.short_name}`,
        detail: `Invest ${formatINRShort(cap.investedAmount)}${input.mode === 'monthly' ? '/month' : ''} to grow ~${formatINRShort(corpusAt60)} by age 60${accumScheme.code === 'PPF' && yearsTo60 > 15 ? ' (extend PPF in 5-yr blocks via Form H after Year 15)' : ''}.`,
      },
      {
        stage: 'At Age 60',
        title: 'Age-60 Income Split',
        detail: `Deploy ${waterfallText} — strictly honoring the ₹30L SCSS & ₹9L MIS caps.`,
      },
      {
        stage: 'Age 60 Onward',
        title: `~${formatINRShort(estimatedMonthlyPensionAt60)}/mo Income`,
        detail: 'Simple quarterly/monthly/annual payouts credit automatically to your linked POSB or bank account (ECS).',
      },
    ],
    howToSteps: [
      `Open ${accumScheme.short_name} now (${isBankAvailableScheme(accumScheme.code) ? 'Post Office or Designated Bank' : 'Post Office'}) and invest ${formatINRShort(cap.investedAmount)}${input.mode === 'monthly' ? '/month' : ''} consistently until age 60 (${yearsTo60} years${accumScheme.code === 'PPF' && yearsTo60 > 15 ? '; submit Form H within 1 year of Year 15 to continue PPF contributions' : ''}).`,
      `At age 60, deploy your matured ~${formatINRShort(corpusAt60)} corpus in strict statutory order: ${waterfallText}.`,
      `Link payouts to POSB or any bank account via Form ECS-I to receive ~${formatINRShort(estimatedMonthlyPensionAt60)}/month equivalent retirement income.${needsScssTdsNote ? ' Note: SCSS interest above ₹1,00,000/FY triggers TDS (submit Form 121 / formerly Form 15H if total income is below taxable limit).' : ''}`,
    ],
    steps: [
      `Grow ~${formatINRShort(corpusAt60)} in ${accumScheme.short_name} until age 60.`,
      `At age 60, split across safe income schemes: ${waterfallText}.`,
      `Collect ~${formatINRShort(estimatedMonthlyPensionAt60)}/month equivalent retirement income.`,
    ],
    requirements: appendCbs2026Requirements(
      [
        isBankAvailableScheme(accumScheme.code)
          ? `Active Savings Account (Post Office POSB or Designated Bank — ${accumScheme.short_name} & SCSS open at both; MIS/TD are Post Office only)`
          : `Active Post Office Savings Account (POSB / POSA) — ${accumScheme.short_name} is Post Office only; SCSS opens at both Post Office & Designated Banks`,
        'KYC documents (Aadhaar, PAN) and Nominee details',
        'Current age below 60 (age 60+ unlocks SCSS ₹30L + MIS ₹9L + 5-Yr TD split)',
      ],
      Math.max(input.amount, corpusAt60),
      { requiresPosb: !isBankAvailableScheme(accumScheme.code) || misDeploy > 0 || tdDeploy > 0 }
    ),
    childRule: 'NONE',
  };

  return attachBenchmarks(
    plan,
    {
      mode: input.mode,
      amount: cap.investedAmount,
      age: input.age,
      contributionMonths: accumMonths,
    },
    catalog.settings
  );
}

/**
 * Builds a Savings + Life Cover combo when an eligible insurance policy is unlocked
 * and has a verified rate/bonus. Keeps premium, sum assured, and illustrative bonus
 * strictly separated from National Small Savings projections (IRDAI / fair-disclosure compliance).
 */
function buildSavingsPlusCoverPlan(eligibleSavings, eligibleInsurance, input, catalog) {
  if (eligibleSavings.length === 0 || eligibleInsurance.length === 0) return null;

  // Restrict Savings + Cover combinations to Endowment / defined-term policies (never Whole Life Suraksha)
  const insurance = eligibleInsurance.find(
    (s) =>
      s.code === 'PLI_SANTOSH' ||
      s.code === 'RPLI_GRAM_SANTOSH' ||
      s.code === 'PLI_YUGAL_SURAKSHA'
  );
  if (!insurance) return null;

  const userAge = Number(input.age) || 35;
  if (userAge < (insurance.min_age || 19) || userAge > (insurance.max_age || 55)) return null;

  const isMonthly = input.mode === 'monthly';
  const modeCompatibleSavings = eligibleSavings.filter((s) =>
    isMonthly ? s.mode === 'monthly' || s.mode === 'both' : s.mode === 'lump_sum' || s.mode === 'both'
  );
  if (modeCompatibleSavings.length === 0) return null;

  const bestSavings = [...modeCompatibleSavings].sort(
    (a, b) =>
      effectiveAnnualRate(b.nominal_rate, b.compounding) -
      effectiveAnnualRate(a.nominal_rate, a.compounding)
  )[0];
  const monthlyBudget = isMonthly ? input.amount : input.amount / 12;
  const premiumShare = Math.min(
    insurance.max_amount || 50000,
    Math.max(insurance.min_amount || 500, Math.round(monthlyBudget * 0.25))
  );

  if (premiumShare > monthlyBudget) return null;

  const rawSavingsAllocation = isMonthly ? input.amount - premiumShare : input.amount - premiumShare * 12;
  if (rawSavingsAllocation < (bestSavings.min_amount || 500)) return null;

  const savingsCap = applySchemeCap(rawSavingsAllocation, input.mode, bestSavings);
  const savingsAllocation = savingsCap.investedAmount;
  const overflowScheme =
    savingsCap.capApplied && savingsCap.idleAmount > 0
      ? eligibleSavings.find(
          (s) =>
            s.id !== bestSavings.id &&
            (!Number.isFinite(s.max_amount) || s.max_amount <= 0) &&
            (isMonthly ? s.mode === 'monthly' || s.mode === 'both' : s.mode === 'lump_sum' || s.mode === 'both')
        )
      : null;

  const requestedYears = Number(input.horizonYears) > 0 ? Math.round(Number(input.horizonYears)) : 5;
  const horizonMonths = Math.max(60, requestedYears * 12);
  const primaryCalc = isMonthly
    ? recurringMaturity(savingsAllocation, bestSavings, horizonMonths)
    : lumpSumMaturity(savingsAllocation, bestSavings, horizonMonths);
  const overflowCalc =
    overflowScheme && savingsCap.idleAmount >= (overflowScheme.min_amount || 500)
      ? isMonthly
        ? recurringMaturity(savingsCap.idleAmount, overflowScheme, horizonMonths)
        : lumpSumMaturity(savingsCap.idleAmount, overflowScheme, horizonMonths)
      : null;

  const savingsCalc = {
    totalInvested: primaryCalc.totalInvested + (overflowCalc ? overflowCalc.totalInvested : 0),
    maturityValue: primaryCalc.maturityValue + (overflowCalc ? overflowCalc.maturityValue : 0),
    totalInterest: primaryCalc.totalInterest + (overflowCalc ? overflowCalc.totalInterest : 0),
    monthlyPayout: (primaryCalc.monthlyPayout || 0) + (overflowCalc ? overflowCalc.monthlyPayout || 0 : 0),
    effectiveAnnualReturn:
      primaryCalc.totalInvested + (overflowCalc ? overflowCalc.totalInvested : 0) > 0
        ? (primaryCalc.effectiveAnnualReturn * primaryCalc.totalInvested +
            (overflowCalc ? overflowCalc.effectiveAnnualReturn * overflowCalc.totalInvested : 0)) /
          (primaryCalc.totalInvested + (overflowCalc ? overflowCalc.totalInvested : 0))
        : primaryCalc.effectiveAnnualReturn,
  };

  const matInfo = nearestEndowmentMaturity(userAge, Math.max(5, Math.min(10, requestedYears)));
  const minSa = insurance.min_sum_assured || (insurance.code?.startsWith('RPLI_') ? 10000 : 20000);
  const maxSa = insurance.max_sum_assured || 1000000;
  const proj = insuranceEndowmentProjection(premiumShare, insurance, matInfo.yearsToMaturity);
  if (!proj) return null;

  const howToSteps = [
    `Put ${formatINRShort(savingsAllocation)}${isMonthly ? '/month' : ''} into ${bestSavings.short_name} for guaranteed Government-backed interest.`,
    `Confirm your eligibility for ${insurance.name} under Post Office Life Insurance Rules, 2011, and pick your cover (minimum Sum Assured ${formatINRShort(minSa)}, up to ${formatINRShort(maxSa)}).`,
    `At age ${userAge}, your nearest eligible endowment maturity age is ${matInfo.maturityAge} (${matInfo.yearsToMaturity} yrs away). Pay ~${formatINRShort(premiumShare)}/month (or yearly for a small discount) and keep receipts for tax filing.`,
  ];

  const plan = {
    id: `cover_${bestSavings.id}_${insurance.id}`,
    planType: 'Savings + Endowment Cover',
    title: `${bestSavings.short_name} + ${insurance.short_name}`,
    schemeIds: [bestSavings.id, insurance.id],
    schemes: [bestSavings, insurance],
    category: 'Insurance',
    horizonMonths,
    lockInMonths: bestSavings.lock_in_months || 60,
    totalInvested: savingsCalc.totalInvested,
    finalMaturityValue: savingsCalc.maturityValue,
    totalInterest: savingsCalc.totalInterest,
    effectiveAnnualReturn: savingsCalc.effectiveAnnualReturn,
    monthlyPayout: savingsCalc.monthlyPayout || 0,
    monthlyPayoutPerRupee:
      savingsCalc.totalInvested > 0 ? (savingsCalc.monthlyPayout || 0) / savingsCalc.totalInvested : 0,
    capInfo: {
      investedAmount: savingsAllocation + (overflowCalc ? savingsCap.idleAmount : 0),
      idleAmount: overflowCalc ? 0 : savingsCap.idleAmount,
      capApplied: savingsCap.capApplied,
      capAmount: savingsCap.capAmount,
      capType: savingsCap.capType,
      suggestedAlternative: null,
    },
    hasLifeCover: true,
    hasIllustrativeBonus: true,
    insuranceDetails: {
      policyName: insurance.name,
      monthlyPremium: premiumShare,
      estimatedSumAssured: proj.estimatedSumAssured,
      policyTermYears: matInfo.yearsToMaturity,
      bonusPer1000: insurance.bonus_per_1000_sa,
      bonusDisclaimer: 'Illustrative, bonus is declared annually (not guaranteed).',
      sourceNote: insurance.unlockSourceNote || '',
    },
    unlockBadges: [`Unlocked ${insurance.short_name || insurance.name}`],
    unlockSourceNote: insurance.unlockSourceNote || '',
    taxFlags: {
      section_80c: true,
      eee: false,
      tax_note: `${bestSavings.tax_flags?.tax_note || ''} ${insurance.tax_flags?.tax_note || ''}`.trim(),
    },
    loanRules: `${bestSavings.short_name}: ${bestSavings.loan_rules} | ${insurance.short_name}: ${insurance.loan_rules}`,
    prematureRules: `${bestSavings.short_name}: ${bestSavings.premature_rules} | ${insurance.short_name}: ${insurance.premature_rules}`,
    summary: `Puts ${formatINRShort(savingsAllocation)}${isMonthly ? '/mo' : ''} into ${bestSavings.short_name} and ~${formatINRShort(premiumShare)}/mo into ${insurance.short_name}. At age ${userAge}, your nearest endowment maturity age is ${matInfo.maturityAge} (${matInfo.yearsToMaturity} yrs) with a minimum Sum Assured of ${formatINRShort(minSa)}.`,
    timeline: [
      {
        stage: 'Step 1 · Split',
        title: 'Save + Insure',
        detail: `Put ${formatINRShort(savingsAllocation)}${isMonthly ? '/mo' : ''} in ${bestSavings.short_name} and ~${formatINRShort(premiumShare)}/mo in ${insurance.short_name}.`,
      },
      {
        stage: 'Step 2 · Cover Active',
        title: `Min Cover ${formatINRShort(minSa)}`,
        detail: `Life cover starts on approval; yearly bonus (₹${insurance.bonus_per_1000_sa}/₹1,000 SA/yr) is illustrative and not fixed.`,
      },
      {
        stage: 'Step 3 · Maturity',
        title: `Nearest Maturity Age ${matInfo.maturityAge}`,
        detail: `Collect your ${bestSavings.short_name} maturity plus separate ${insurance.short_name} payout at age ${matInfo.maturityAge}.`,
      },
    ],
    howToSteps,
    steps: howToSteps,
    requirements: [
      'Active Post Office Savings Account (POSB / POSA)',
      `Eligibility under Post Office Life Insurance Rules, 2011 for ${insurance.short_name} (Graduate/Diploma, Govt/PSU, NSE/BSE listed company, or Rural Resident for RPLI)`,
      'KYC documents (Aadhaar, PAN), basic health details, and Nominee details',
    ],
    childRule: 'NONE',
  };

  return attachBenchmarks(
    plan,
    { mode: input.mode, amount: savingsAllocation + (overflowCalc ? savingsCap.idleAmount : 0), age: input.age },
    catalog.settings
  );
}

/**
 * Generates all eligible single, rolling, 2-scheme, 3-scheme, retirement, and cover plans.
 */
export function buildCombos(schemes, input, catalog) {
  const { eligible, ineligible } = partitionSchemesByEligibility(
    schemes,
    input,
    catalog.profiles
  );

  const eligibleSavings = eligible.filter((s) => !s.is_insurance);
  const eligibleInsurance = eligible.filter((s) => s.is_insurance);

  const uncappedSavings = eligibleSavings
    .filter((s) => !Number.isFinite(s.max_amount) || s.max_amount <= 0)
    .sort(
      (a, b) =>
        effectiveAnnualRate(b.nominal_rate, b.compounding) -
        effectiveAnnualRate(a.nominal_rate, a.compounding)
    );

  const plans = [];

  const userHorizonYears = Number(input.horizonYears) > 0 ? Math.round(Number(input.horizonYears)) : null;
  const userHorizonMonths = userHorizonYears ? userHorizonYears * 12 : null;

  // 1. Single-scheme National Small Savings plans
  for (const scheme of eligibleSavings) {
    const single = buildSinglePlan(scheme, input, catalog, uncappedSavings);
    if (single) plans.push(single);
  }

  // 1B. Standalone PLI / RPLI Endowment Assurance options ONLY (never Whole Life Suraksha on short horizons)
  const standaloneEndowments = eligibleInsurance.filter(
    (s) => s.code === 'PLI_SANTOSH' || s.code === 'RPLI_GRAM_SANTOSH'
  );
  for (const policy of standaloneEndowments) {
    const userAge = Number(input.age) || 35;
    if (userAge < (policy.min_age || 19) || userAge > (policy.max_age || 55)) continue;

    const maxVestingTerm = Math.max(0, 60 - userAge);
    const requestedTerm = userHorizonYears || 15;
    const termYears = Math.min(maxVestingTerm, requestedTerm);
    if (termYears < 5) continue;

    const matInfo = nearestEndowmentMaturity(userAge, termYears);
    const actualTermYears = Math.min(maxVestingTerm, matInfo.yearsToMaturity);
    if (actualTermYears < 5) continue;

    const rawMonthlyPrem =
      input.mode === 'monthly' ? input.amount : input.amount / (actualTermYears * 12);
    const cap = applySchemeCap(rawMonthlyPrem, 'monthly', policy);
    const deployedMonthlyPrem = cap.investedAmount;
    if (deployedMonthlyPrem < (policy.min_amount || 300)) continue;

    const proj = insuranceEndowmentProjection(deployedMonthlyPrem, policy, actualTermYears);
    if (!proj) continue;

    const minSa = policy.min_sum_assured || (policy.code?.startsWith('RPLI_') ? 10000 : 20000);
    const maxSa = policy.max_sum_assured || 1000000;

    const howToSteps = [
      `Confirm your eligibility for ${policy.name} under Post Office Life Insurance Rules, 2011 (graduate/diploma, govt/PSU, listed company staff, or rural resident for RPLI).`,
      `Choose your cover (minimum Sum Assured ${formatINRShort(minSa)}, up to ${formatINRShort(maxSa)}). At age ${userAge}, your nearest eligible maturity age is ${matInfo.maturityAge} (${actualTermYears} yrs away).`,
      `Pay ~${formatINRShort(deployedMonthlyPrem)}/month (or once a year for a small discount) and keep receipts for Section 80C / 10(10D) tax review.`,
    ];

    const insurancePlan = {
      id: `insurance_${policy.id}`,
      isStandaloneInsurance: true,
      planType: 'Endowment Life Cover (Illustrative)',
      title: `${policy.name} (Matures at Age ${matInfo.maturityAge})`,
      schemeIds: [policy.id],
      schemes: [policy],
      category: 'Insurance',
      horizonMonths: proj.horizonMonths,
      lockInMonths: policy.lock_in_months || 60,
      totalInvested: proj.totalInvested,
      finalMaturityValue: proj.illustrativeMaturityValue,
      totalInterest: proj.totalInterest,
      effectiveAnnualReturn: proj.effectiveAnnualReturn,
      monthlyPayout: 0,
      monthlyPayoutPerRupee: 0,
      capInfo: {
        ...cap,
        suggestedAlternative: null,
      },
      hasLifeCover: true,
      hasIllustrativeBonus: true,
      insuranceDetails: {
        policyName: policy.name,
        monthlyPremium: deployedMonthlyPrem,
        estimatedSumAssured: proj.estimatedSumAssured,
        policyTermYears: proj.termYears,
        bonusPer1000: proj.bonusPer1000,
        illustrativeTotalBonus: proj.illustrativeTotalBonus,
        bonusDisclaimer: 'Illustrative, bonus is declared annually (not guaranteed).',
        sourceNote: policy.unlockSourceNote || '',
      },
      unlockBadges: [`Unlocked ${policy.short_name || policy.name}`],
      unlockSourceNote: policy.unlockSourceNote || '',
      taxFlags: policy.tax_flags || {},
      loanRules: policy.loan_rules || '',
      prematureRules: policy.premature_rules || '',
      summary: `Gives your family life cover from Day 1 and matures at age ${matInfo.maturityAge} (${actualTermYears} yrs from age ${userAge}). Minimum Sum Assured is ${formatINRShort(minSa)}; yearly bonus (₹${proj.bonusPer1000} per ₹1,000 cover) is announced each year and not fixed.`,
      timeline: [
        {
          stage: 'Step 1 · Start Cover',
          title: `Min Cover ${formatINRShort(minSa)}`,
          detail: `Life cover (~${formatINRShort(proj.estimatedSumAssured)}) starts once approved with basic health & KYC checks.`,
        },
        {
          stage: 'Step 2 · Yearly Bonus',
          title: `₹${proj.bonusPer1000} / ₹1,000 SA/yr`,
          detail: `Pay ~${formatINRShort(deployedMonthlyPrem)}/month (or yearly for a small discount). Bonus is declared annually, not guaranteed.`,
        },
        {
          stage: `Step 3 · Age ${matInfo.maturityAge}`,
          title: 'Endowment Maturity',
          detail: `Receive your Sum Assured plus all accrued yearly bonuses as a lump sum at age ${matInfo.maturityAge}.`,
        },
      ],
      howToSteps,
      steps: howToSteps,
      requirements: [
        `Eligibility under Post Office Life Insurance Rules, 2011 for ${policy.short_name}`,
        `Minimum Sum Assured ${formatINRShort(minSa)} (up to ${formatINRShort(maxSa)}); entry age 19–55 years`,
        'KYC documents (Aadhaar, PAN), basic health details, and Nominee details',
      ],
      childRule: 'NONE',
    };

    plans.push(
      attachBenchmarks(
        insurancePlan,
        {
          mode: 'monthly',
          amount: deployedMonthlyPrem,
          age: input.age,
          contributionMonths: proj.horizonMonths,
        },
        catalog.settings
      )
    );
  }

  // 2. 12-Month Rolling TD Plans
  const rollingCandidates = eligibleSavings.filter(
    (s) =>
      s.supports_rolling_ladder ||
      (s.compounding === 'QUARTERLY' && s.payout_freq === 'ANNUAL' && s.tenure_months === 60)
  );
  for (const td of rollingCandidates) {
    const rolling = buildRollingLadderPlan(td, input, catalog);
    if (rolling) plans.push(rolling);
  }

  // 2B. Cashflow-to-Compounding Combos (MIS -> RD, 5-Yr TD -> RD, SCSS -> RD) for Lump Sum
  if (input.mode === 'lump_sum' && (!userHorizonMonths || userHorizonMonths >= 60)) {
    const rdScheme = eligibleSavings.find(
      (s) => s.mode === 'monthly' && s.payout_freq === 'NONE' && s.compounding === 'QUARTERLY'
    );
    if (rdScheme) {
      const payoutSources = eligibleSavings.filter(
        (s) =>
          (s.mode === 'lump_sum' || s.mode === 'both') &&
          s.payout_freq !== 'NONE' &&
          (s.tenure_months || 0) >= 60
      );
      for (const source of payoutSources) {
        const cap = applySchemeCap(input.amount, 'lump_sum', source);
        const comboCalc = payoutToRdCombo(cap.investedAmount, source, rdScheme, 60);
        if (!comboCalc) continue;

        const copy = buildTemplateCopy(catalog.planTemplates, 'payout_to_rd', {
          primaryName: source.short_name || source.name,
          secondaryName: rdScheme.short_name || rdScheme.name,
        });

        const comboPlan = {
          id: `payout_rd_${source.id}_${rdScheme.id}`,
          planType: '2-Scheme Combo',
          title: `5-Year Goal Booster (${source.short_name} → ${rdScheme.short_name})`,
          lifeEvent: 'Home Downpayment / Car Upgrade / 5-Yr Milestone',
          schemeIds: [source.id, rdScheme.id],
          schemes: [source, rdScheme],
          category: 'Growth',
          horizonMonths: comboCalc.horizonMonths,
          lockInMonths: Math.max(source.lock_in_months || 0, rdScheme.lock_in_months || 0),
          totalInvested: comboCalc.totalInvested,
          finalMaturityValue: comboCalc.finalMaturityValue,
          totalInterest: comboCalc.totalInterest,
          effectiveAnnualReturn: comboCalc.effectiveAnnualReturn,
          monthlyPayout: 0,
          monthlyPayoutPerRupee: 0,
          allocation: [
            { schemeName: `${source.short_name} (Principal)`, amount: cap.investedAmount, sharePct: 100 },
            {
              schemeName: `${rdScheme.short_name} (Monthly Interest Sweep)`,
              amount: comboCalc.rdMonthlyDeposit,
              sharePct: 0,
            },
          ],
          capInfo: {
            ...cap,
            suggestedAlternative: null,
          },
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: [],
          unlockSourceNote: '',
          taxFlags: {
            section_80c: Boolean(source.tax_flags?.section_80c),
            eee: false,
            tax_note: `${source.tax_flags?.tax_note || ''} ${rdScheme.tax_flags?.tax_note || ''}`.trim(),
          },
          loanRules: `${source.short_name}: ${source.loan_rules} | ${rdScheme.short_name}: ${rdScheme.loan_rules}`,
          prematureRules: `${source.short_name}: ${source.premature_rules} | ${rdScheme.short_name}: ${rdScheme.premature_rules}`,
          summary: `Open a ${source.short_name} of ${formatINRShort(cap.investedAmount)}. Its interest (${formatINRShort(comboCalc.rdMonthlyDeposit * 12)}/year) credits to your POSB account and funds a ${rdScheme.short_name}—growing your total return to ${formatINRShort(comboCalc.finalMaturityValue)}.`,
          timeline: [
            {
              stage: 'Step 1 · Open Deposit',
              title: `${formatINRShort(cap.investedAmount)} in ${source.short_name}`,
              detail: `Open a ${source.short_name} of ${formatINRShort(cap.investedAmount)} linked to your POSB account.`,
            },
            {
              stage: 'Step 2 · Interest → PORD',
              title: `${formatINRShort(comboCalc.rdMonthlyDeposit)}/mo into 5-Yr RD`,
              detail:
                source.payout_freq === 'ANNUAL'
                  ? `Yearly interest (~${formatINRShort(comboCalc.rdMonthlyDeposit * 12)}) lands in POSB; use a 12-month advance RD deposit (₹40/₹100 rebate) or Standing Instruction into a 5-Yr PORD.`
                  : `Periodic interest lands in POSB; give a Standing Instruction to transfer ${formatINRShort(comboCalc.rdMonthlyDeposit)}/month into a 5-Yr PORD.`,
            },
            {
              stage: 'Step 3 · Maturity',
              title: `Total ${formatINRShort(comboCalc.finalMaturityValue)}`,
              detail: `Collect your ${formatINRShort(cap.investedAmount)} principal plus the grown 5-Yr RD maturity (${formatINRShort(comboCalc.finalMaturityValue - cap.investedAmount)}).`,
            },
          ],
          howToSteps:
            source.payout_freq === 'ANNUAL'
              ? [
                  `Open a ${source.short_name} of ${formatINRShort(cap.investedAmount)} linked to your POSB account. It earns ~${formatINRShort(comboCalc.rdMonthlyDeposit * 12)} as annual interest.`,
                  'This annual interest gets deposited automatically in your POSB account every year.',
                  `Give a Standing Instruction (or deposit 12 months in advance at the counter/e-banking for the ₹40 per ₹100 rebate) to invest this interest into a 5-Year PORD of ${formatINRShort(comboCalc.rdMonthlyDeposit)}/month.`,
                  `At maturity, collect your original ${formatINRShort(cap.investedAmount)} principal plus the grown 5-Year RD return—total ${formatINRShort(comboCalc.finalMaturityValue)}.`,
                ]
              : [
                  `Open a ${source.short_name} of ${formatINRShort(cap.investedAmount)} linked to your POSB account. Its interest (~${formatINRShort(comboCalc.rdMonthlyDeposit)}/month equivalent) credits automatically into POSB.`,
                  `Open a 5-Year PORD of ${formatINRShort(comboCalc.rdMonthlyDeposit)}/month (in multiples of ₹10).`,
                  `Give a Standing Instruction from your POSB account to transfer ${formatINRShort(comboCalc.rdMonthlyDeposit)} every month into the 5-Year PORD.`,
                  `At Year 5, collect your original ${formatINRShort(cap.investedAmount)} deposit plus the grown 5-Year RD maturity—total ${formatINRShort(comboCalc.finalMaturityValue)}.`,
                ],
          steps: [
            `Open a ${source.short_name} of ${formatINRShort(cap.investedAmount)} linked to your POSB account.`,
            `Route the interest (~${formatINRShort(comboCalc.rdMonthlyDeposit)}/month equivalent) into a 5-Year PORD via Standing Instruction or 12-month advance deposit.`,
            `Collect your original ${formatINRShort(cap.investedAmount)} plus the grown RD balance (${formatINRShort(comboCalc.finalMaturityValue)} total).`,
          ],
          requirements: [
            'Active Post Office Savings Account (POSB / POSA) for automatic interest credit and Standing Instruction',
            'KYC documents (Aadhaar, PAN) and Nominee details',
            'RD installment must be in multiples of ₹10 (no premature RD closure while an advance deposit period is active)',
            ...(source.min_age >= 60 ? ['Age 60+ (or eligible early-retirement category for SCSS)'] : []),
          ],
          childRule: 'NONE',
        };

        plans.push(
          attachBenchmarks(
            comboPlan,
            { mode: 'lump_sum', amount: cap.investedAmount, age: input.age },
            catalog.settings
          )
        );
      }
    }
  }

  // 3. 2-Scheme Cap-Overflow Combos
  const overflowCombos = buildCapOverflowCombos(eligibleSavings, input, catalog);
  plans.push(...overflowCombos);

  // 3B. Dual Annual-Cap Child Stack (SSA + PPF + Uncapped Overflow) when girl child < 10 and both verified
  const childCapScheme = eligibleSavings.find((s) => s.child_rule === 'GIRL_UNDER_10' && s.is_annual_cap);
  const generalCapScheme = eligibleSavings.find((s) => s.child_rule === 'NONE' && s.is_annual_cap);
  if (childCapScheme && generalCapScheme && uncappedSavings.length > 0) {
    const capA = applySchemeCap(input.amount, input.mode, childCapScheme);
    if (capA.capApplied && capA.idleAmount > 0) {
      const capB = applySchemeCap(capA.idleAmount, input.mode, generalCapScheme);
      const overflowAmt = capB.idleAmount;
      const isMonthly = input.mode === 'monthly';
      const bestUncapped = uncappedSavings.find((s) =>
        isMonthly ? s.mode === 'monthly' || s.mode === 'both' : s.mode === 'lump_sum' || s.mode === 'both'
      );

      if (capB.investedAmount >= (generalCapScheme.min_amount || 500) && bestUncapped && overflowAmt >= (bestUncapped.min_amount || 100)) {
        const horizonMonths = Math.max(childCapScheme.tenure_months || 252, generalCapScheme.tenure_months || 180);
        // Statutory Rule: SSA allows deposits for ONLY 15 years (180 months), then compounds silently to Year 21 (252 months).
        // PPF initial deposit term is 15 years (180 months); extending without contribution compounds to Year 21 cleanly.
        const cA = isMonthly
          ? recurringMaturity(capA.investedAmount, childCapScheme, horizonMonths, 180)
          : lumpSumMaturity(capA.investedAmount, childCapScheme, horizonMonths);
        const cB = isMonthly
          ? recurringMaturity(capB.investedAmount, generalCapScheme, horizonMonths, 180)
          : lumpSumMaturity(capB.investedAmount, generalCapScheme, horizonMonths);
        const cC = isMonthly
          ? recurringMaturity(overflowAmt, bestUncapped, horizonMonths)
          : lumpSumMaturity(overflowAmt, bestUncapped, horizonMonths);

        const totalInvested = cA.totalInvested + cB.totalInvested + cC.totalInvested;
        const finalMaturityValue = cA.maturityValue + cB.maturityValue + cC.maturityValue;
        const weightedEar =
          totalInvested > 0
            ? (cA.effectiveAnnualReturn * cA.totalInvested +
                cB.effectiveAnnualReturn * cB.totalInvested +
                cC.effectiveAnnualReturn * cC.totalInvested) /
              totalInvested
            : 0;

        const copy = buildTemplateCopy(catalog.planTemplates, 'three_scheme_combo', {
          primaryName: childCapScheme.short_name,
          secondaryName: generalCapScheme.short_name,
          tertiaryName: bestUncapped.short_name,
        });

        const stackPlan = {
          id: `child_stack_${childCapScheme.id}_${generalCapScheme.id}_${bestUncapped.id}`,
          planType: '3-Scheme Combo',
          title: `Daughter’s Education & Wedding Plan (${childCapScheme.short_name} + ${generalCapScheme.short_name} + ${bestUncapped.short_name})`,
          lifeEvent: 'Girl Child College & Wedding Fund',
          schemeIds: [childCapScheme.id, generalCapScheme.id, bestUncapped.id],
          schemes: [childCapScheme, generalCapScheme, bestUncapped],
          category: 'Child',
          horizonMonths,
          lockInMonths: childCapScheme.lock_in_months || 180,
          totalInvested,
          finalMaturityValue,
          totalInterest: finalMaturityValue - totalInvested,
          effectiveAnnualReturn: weightedEar,
          monthlyPayout: 0,
          monthlyPayoutPerRupee: 0,
          allocation: [
            { schemeName: childCapScheme.name, amount: capA.investedAmount, sharePct: (capA.investedAmount / input.amount) * 100 },
            { schemeName: generalCapScheme.name, amount: capB.investedAmount, sharePct: (capB.investedAmount / input.amount) * 100 },
            { schemeName: bestUncapped.name, amount: overflowAmt, sharePct: (overflowAmt / input.amount) * 100 },
          ],
          capInfo: {
            investedAmount: input.amount,
            idleAmount: 0,
            capApplied: true,
            capAmount: null,
            capType: 'dual_cap_stack',
            suggestedAlternative: null,
          },
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: [],
          unlockSourceNote: '',
          taxFlags: {
            section_80c: true,
            eee: false,
            tax_note: 'SSA and PPF enjoy EEE status up to statutory caps; overflow scheme interest is taxable as per slab. Verify current tax rules.',
          },
          loanRules: 'Loan and withdrawal rules apply individually per account.',
          prematureRules: 'Premature closure rules apply individually per account.',
          summary: `Fill tax-free ${childCapScheme.short_name} (${formatINRShort(capA.investedAmount)}${isMonthly ? '/mo' : ''}) and ${generalCapScheme.short_name} (${formatINRShort(capB.investedAmount)}${isMonthly ? '/mo' : ''}) first, then put the extra ${formatINRShort(overflowAmt)}${isMonthly ? '/mo' : ''} into ${bestUncapped.short_name}.`,
          timeline: [
            {
              stage: 'Step 1 · Girl Child Fund',
              title: `${formatINRShort(capA.investedAmount)} in ${childCapScheme.short_name}`,
              detail: `Fill ${childCapScheme.short_name} (up to ₹1.5L/FY, completely tax-free).`,
            },
            {
              stage: 'Step 2 · Parent PPF + Extra',
              title: `${generalCapScheme.short_name} + ${bestUncapped.short_name}`,
              detail: `Put ${formatINRShort(capB.investedAmount)} in ${generalCapScheme.short_name} and ${formatINRShort(overflowAmt)} in ${bestUncapped.short_name}.`,
            },
            {
              stage: `Step 3 · Year ${Math.round(horizonMonths / 12)}`,
              title: `Total ${formatINRShort(finalMaturityValue)}`,
              detail: 'Combined education & family wealth corpus across all 3 accounts.',
            },
          ],
          howToSteps: [
            `Open ${childCapScheme.short_name} for your daughter with ${formatINRShort(capA.investedAmount)}${isMonthly ? '/month' : ''} (max ₹1,50,000/FY).`,
            `Open ${generalCapScheme.short_name} in your name with ${formatINRShort(capB.investedAmount)}${isMonthly ? '/month' : ''} (max ₹1,50,000/FY).`,
            `Invest the remaining ${formatINRShort(overflowAmt)}${isMonthly ? '/month' : ''} into ${bestUncapped.short_name} and link all accounts to your POSB account.`,
          ],
          steps: [
            `Open ${childCapScheme.short_name} with ${formatINRShort(capA.investedAmount)}${isMonthly ? '/month' : ''}.`,
            `Open ${generalCapScheme.short_name} with ${formatINRShort(capB.investedAmount)}${isMonthly ? '/month' : ''}.`,
            `Put the remaining ${formatINRShort(overflowAmt)}${isMonthly ? '/month' : ''} into ${bestUncapped.short_name}.`,
          ],
          requirements: [
            'Girl child below 10 years of age (birth certificate required for SSA)',
            'Active Savings Account (Post Office POSB or Designated Bank — SSA & PPF open at both; TD/RD are Post Office only)',
            'Parent KYC documents (Aadhaar, PAN) and Nominee details',
          ],
          childRule: 'GIRL_UNDER_10',
        };

        plans.push(attachBenchmarks(stackPlan, { mode: input.mode, amount: input.amount, age: input.age }, catalog.settings));
      }
    }
  }

  // 4. 3-Scheme Diversified Combo
  const threeCombo = buildThreeSchemeCombo(eligibleSavings, input, catalog);
  if (threeCombo) plans.push(threeCombo);

  // 5. Retirement Bridge Plan
  const retirementBridge = buildRetirementBridgePlan(eligibleSavings, schemes, input, catalog);
  if (retirementBridge) plans.push(retirementBridge);

  // 5B. Lump Sum -> EEE Annual Feeder (e.g., 5-Yr TD -> Annual PPF or SSA)
  if (input.mode === 'lump_sum' && (!userHorizonMonths || userHorizonMonths >= 180)) {
    const tdSource = eligibleSavings
      .filter((s) => s.compounding === 'QUARTERLY' && s.payout_freq === 'ANNUAL' && (s.tenure_months || 0) >= 60)
      .sort(
        (a, b) =>
          effectiveAnnualRate(b.nominal_rate, b.compounding) -
          effectiveAnnualRate(a.nominal_rate, a.compounding)
      )[0];

    const eeeTargets = eligibleSavings.filter(
      (s) => s.is_annual_cap && s.tax_flags?.eee && s.payout_freq === 'NONE'
    );

    if (tdSource) {
      for (const eeeTarget of eeeTargets) {
        const feeder = tdToEeeFeeder(input.amount, tdSource, eeeTarget, 180);
        if (!feeder) continue;

        const copy = buildTemplateCopy(catalog.planTemplates, 'td_to_eee_feeder', {
          primaryName: tdSource.short_name || tdSource.name,
          secondaryName: eeeTarget.short_name || eeeTarget.name,
        });

        const feederPlan = {
          id: `td_eee_${tdSource.id}_${eeeTarget.id}`,
          planType: '2-Scheme Combo',
          title: `Yearly Interest to Tax-Free ${eeeTarget.short_name} (${tdSource.short_name} → ${eeeTarget.short_name})`,
          lifeEvent: 'Converting Lump Sum Into Tax-Free Retirement / Child Corpus',
          schemeIds: [tdSource.id, eeeTarget.id],
          schemes: [tdSource, eeeTarget],
          category: eeeTarget.category,
          horizonMonths: feeder.horizonMonths,
          lockInMonths: tdSource.lock_in_months || 48,
          totalInvested: feeder.totalInvested,
          finalMaturityValue: feeder.finalMaturityValue,
          totalInterest: feeder.totalInterest,
          effectiveAnnualReturn: feeder.effectiveAnnualReturn,
          monthlyPayout: 0,
          monthlyPayoutPerRupee: 0,
          allocation: [
            { schemeName: `${tdSource.short_name} (Principal Kept Intact)`, amount: input.amount, sharePct: 100 },
            { schemeName: `${eeeTarget.short_name} (Annual Interest Swept/Yr)`, amount: feeder.annualEeeDeposit, sharePct: 0 },
          ],
          capInfo: {
            investedAmount: input.amount,
            idleAmount: 0,
            capApplied: feeder.annualOverflowInterest > 0,
            capAmount: eeeTarget.max_amount,
            capType: 'annual_interest_feeder',
            suggestedAlternative: null,
          },
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: [],
          unlockSourceNote: '',
          taxFlags: {
            section_80c: true,
            eee: false,
            tax_note: `${tdSource.tax_flags?.tax_note || ''} ${eeeTarget.tax_flags?.tax_note || ''}`.trim(),
          },
          loanRules: `${tdSource.short_name}: ${tdSource.loan_rules} | ${eeeTarget.short_name}: ${eeeTarget.loan_rules}`,
          prematureRules: `${tdSource.short_name}: ${tdSource.premature_rules} | ${eeeTarget.short_name}: ${eeeTarget.premature_rules}`,
          summary: `Open a ${tdSource.short_name} of ${formatINRShort(input.amount)}. Its yearly interest credits to your POSB account and automatically feeds ${formatINRShort(feeder.annualEeeDeposit)}/year into tax-free ${eeeTarget.short_name} before April 5.`,
          timeline: [
            {
              stage: 'Step 1 · Open 5-Yr TD',
              title: `${formatINRShort(input.amount)} in ${tdSource.short_name}`,
              detail: `Park your lump sum in ${tdSource.short_name} linked to POSB (extendable up to 2 times = 15 yrs).`,
            },
            {
              stage: 'Step 2 · Yearly Transfer',
              title: `${formatINRShort(feeder.annualEeeDeposit)}/yr → ${eeeTarget.short_name}`,
              detail: `Move the annual TD interest from POSB into ${eeeTarget.short_name} between April 1 and April 5 each year.`,
            },
            {
              stage: 'Step 3 · Year 15',
              title: `Total ${formatINRShort(feeder.finalMaturityValue)}`,
              detail: `Your original ${formatINRShort(input.amount)} TD deposit stays intact alongside your tax-free ${eeeTarget.short_name} balance.`,
            },
          ],
          howToSteps: [
            `Open a ${tdSource.short_name} of ${formatINRShort(input.amount)} linked to your POSB account (up to 2 extensions allowed = 15 years).`,
            `Each year when the TD interest lands in your POSB account, transfer ${formatINRShort(feeder.annualEeeDeposit)} into your ${eeeTarget.short_name} between April 1 and April 5.`,
            `At Year 15, collect your original ${formatINRShort(input.amount)} deposit plus your tax-free ${eeeTarget.short_name} maturity (${formatINRShort(feeder.finalMaturityValue)} total).`,
          ],
          steps: [
            `Open a ${tdSource.short_name} of ${formatINRShort(input.amount)} linked to your POSB account.`,
            `Transfer ${formatINRShort(feeder.annualEeeDeposit)}/year from POSB into ${eeeTarget.short_name} before April 5.`,
            `Collect your original deposit plus tax-free ${eeeTarget.short_name} maturity at Year 15.`,
          ],
          requirements: [
            'Active Post Office Savings Account (POSB / POSA) for automatic TD interest credit',
            'KYC documents (Aadhaar, PAN) and Nominee details',
            ...(eeeTarget.child_rule === 'GIRL_UNDER_10' ? ['Girl child below 10 years of age with birth certificate'] : ['Annual deposit cap of ₹1,50,000/FY applies to PPF/SSA']),
          ],
          childRule: eeeTarget.child_rule || 'NONE',
        };

        plans.push(
          attachBenchmarks(
            feederPlan,
            { mode: 'lump_sum', amount: input.amount, age: input.age },
            catalog.settings
          )
        );
      }
    }
  }

  // 5C. Senior Cap-Overflow Stack (SCSS ₹30L -> MIS ₹9L -> Uncapped 5-Yr TD / KVP) for Age 60+
  if (input.mode === 'lump_sum' && Number(input.age) >= 60) {
    const seniorScheme = eligibleSavings.find((s) => s.min_age >= 60 && s.payout_freq === 'QUARTERLY');
    const monthlyPayoutScheme = eligibleSavings.find(
      (s) => s.min_age < 60 && s.payout_freq === 'MONTHLY' && Number.isFinite(s.max_amount)
    );
    const uncappedOverflow = uncappedSavings.find(
      (s) => s.mode === 'lump_sum' || s.mode === 'both'
    );

    if (seniorScheme && monthlyPayoutScheme && uncappedOverflow) {
      const cap1 = applySchemeCap(input.amount, 'lump_sum', seniorScheme);
      if (cap1.capApplied && cap1.idleAmount > 0) {
        const cap2 = applySchemeCap(cap1.idleAmount, 'lump_sum', monthlyPayoutScheme);
        const rem3 = cap2.idleAmount;
        if (cap2.investedAmount >= (monthlyPayoutScheme.min_amount || 1000) && rem3 >= (uncappedOverflow.min_amount || 1000)) {
          const horizonMonths = 60;
          const r1 = lumpSumMaturity(cap1.investedAmount, seniorScheme, horizonMonths);
          const r2 = lumpSumMaturity(cap2.investedAmount, monthlyPayoutScheme, horizonMonths);
          const r3 = lumpSumMaturity(rem3, uncappedOverflow, horizonMonths);

          const totalInvested = r1.totalInvested + r2.totalInvested + r3.totalInvested;
          const finalMaturityValue = r1.maturityValue + r2.maturityValue + r3.maturityValue;
          const monthlyPayout = (r1.monthlyPayout || 0) + (r2.monthlyPayout || 0) + (r3.monthlyPayout || 0);
          const weightedEar =
            totalInvested > 0
              ? (r1.effectiveAnnualReturn * r1.totalInvested +
                  r2.effectiveAnnualReturn * r2.totalInvested +
                  r3.effectiveAnnualReturn * r3.totalInvested) /
                totalInvested
              : 0;

          const copy = buildTemplateCopy(catalog.planTemplates, 'senior_cap_stack', {
            primaryName: seniorScheme.short_name,
            secondaryName: monthlyPayoutScheme.short_name,
            tertiaryName: uncappedOverflow.short_name,
          });

          const seniorStack = {
            id: `senior_stack_${seniorScheme.id}_${monthlyPayoutScheme.id}_${uncappedOverflow.id}`,
            planType: '3-Scheme Combo',
            title: `Complete Senior Pension Plan (${seniorScheme.short_name} + ${monthlyPayoutScheme.short_name} + ${uncappedOverflow.short_name})`,
            lifeEvent: 'Post-Retirement Regular Monthly & Quarterly Pension',
            schemeIds: [seniorScheme.id, monthlyPayoutScheme.id, uncappedOverflow.id],
            schemes: [seniorScheme, monthlyPayoutScheme, uncappedOverflow],
            category: 'Income',
            horizonMonths,
            lockInMonths: 60,
            totalInvested,
            finalMaturityValue,
            totalInterest: finalMaturityValue - totalInvested,
            effectiveAnnualReturn: weightedEar,
            monthlyPayout,
            monthlyPayoutPerRupee: totalInvested > 0 ? monthlyPayout / totalInvested : 0,
            allocation: [
              { schemeName: seniorScheme.name, amount: cap1.investedAmount, sharePct: (cap1.investedAmount / input.amount) * 100 },
              { schemeName: monthlyPayoutScheme.name, amount: cap2.investedAmount, sharePct: (cap2.investedAmount / input.amount) * 100 },
              { schemeName: uncappedOverflow.name, amount: rem3, sharePct: (rem3 / input.amount) * 100 },
            ],
            capInfo: {
              investedAmount: input.amount,
              idleAmount: 0,
              capApplied: true,
              capAmount: null,
              capType: 'senior_cap_stack',
              suggestedAlternative: null,
            },
            hasLifeCover: false,
            hasIllustrativeBonus: false,
            insuranceDetails: null,
            unlockBadges: [],
            unlockSourceNote: '',
            taxFlags: {
              section_80c: true,
              eee: false,
              tax_note: 'SCSS and 5-Yr TD qualify for Section 80C (Old Tax Regime); interest is taxable per slab (senior Section 80TTB / TDS rules apply). Verify current tax rules.',
            },
            loanRules: `${uncappedOverflow.short_name} remains pledgeable for liquidity; SCSS and MIS do not permit loans.`,
            prematureRules: 'Premature closure rules apply individually per constituent scheme.',
            summary: `Put ${formatINRShort(cap1.investedAmount)} into ${seniorScheme.short_name}, ${formatINRShort(cap2.investedAmount)} into ${monthlyPayoutScheme.short_name}, and the remaining ${formatINRShort(rem3)} into ${uncappedOverflow.short_name} for ~${formatINRShort(monthlyPayout)}/month total income.`,
            timeline: [
              {
                stage: 'Step 1 · SCSS (Up to ₹30L)',
                title: `${formatINRShort(cap1.investedAmount)} in ${seniorScheme.short_name}`,
                detail: 'Fill your highest-rate senior account first for quarterly payouts into POSB.',
              },
              {
                stage: 'Step 2 · MIS + Overflow',
                title: `${formatINRShort(cap2.investedAmount)} + ${formatINRShort(rem3)}`,
                detail: `Put ${formatINRShort(cap2.investedAmount)} in ${monthlyPayoutScheme.short_name} (monthly payout) and ${formatINRShort(rem3)} in ${uncappedOverflow.short_name}.`,
              },
              {
                stage: 'Step 3 · Regular Income',
                title: `~${formatINRShort(monthlyPayout)}/mo in POSB`,
                detail: `All payouts credit automatically to your POSB account while your ${formatINRShort(totalInvested)} principal stays safe.`,
              },
            ],
            howToSteps: [
              `Open ${seniorScheme.short_name} with ${formatINRShort(cap1.investedAmount)} (max ₹30,00,000 per senior) and link it to your POSB account.`,
              `Open ${monthlyPayoutScheme.short_name} with ${formatINRShort(cap2.investedAmount)} (max ₹9,00,000 single) for monthly cashflow into POSB.`,
              `Open ${uncappedOverflow.short_name} with the remaining ${formatINRShort(rem3)} (also pledgeable if you ever need a loan).`,
            ],
            steps: [
              `Open ${seniorScheme.short_name} with ${formatINRShort(cap1.investedAmount)} linked to POSB.`,
              `Open ${monthlyPayoutScheme.short_name} with ${formatINRShort(cap2.investedAmount)} for monthly payouts.`,
              `Put the remaining ${formatINRShort(rem3)} in ${uncappedOverflow.short_name}.`,
            ],
            requirements: [
              'Age 60+ (or eligible early-retirement / defence category for SCSS)',
              'Active Post Office Savings Account (POSB / POSA) for automatic quarterly & monthly credits',
              'KYC documents (Aadhaar, PAN), Nominee details, and Form 121 if total income is below taxable limit',
            ],
            childRule: 'NONE',
          };

          plans.push(
            attachBenchmarks(
              seniorStack,
              { mode: 'lump_sum', amount: input.amount, age: input.age },
              catalog.settings
            )
          );
        }
      }
    }
  }

  // 6. Safe Savings + Life Cover Plans
  const coverPlan = buildSavingsPlusCoverPlan(eligibleSavings, eligibleInsurance, input, catalog);
  if (coverPlan) plans.push(coverPlan);

  // 6B. Principal-Preserving TD -> Endowment Policy Cover Bridge (Lump Sum, 5-Yr or 10-Yr window only)
  const bridgeHorizonYears =
    Number(input.horizonYears) > 0 ? Math.round(Number(input.horizonYears)) : 5;
  if (
    input.mode === 'lump_sum' &&
    eligibleInsurance.length > 0 &&
    (bridgeHorizonYears === 5 || bridgeHorizonYears === 10)
  ) {
    const tdSource = eligibleSavings
      .filter((s) => s.compounding === 'QUARTERLY' && s.payout_freq === 'ANNUAL' && (s.tenure_months || 0) >= 60)
      .sort(
        (a, b) =>
          effectiveAnnualRate(b.nominal_rate, b.compounding) -
          effectiveAnnualRate(a.nominal_rate, a.compounding)
      )[0];
    // Restrict TD -> Insurance pairings to Endowment / defined-term policies (never Whole Life Suraksha/Gram Suraksha)
    const insurance = eligibleInsurance.find(
      (s) =>
        s.code === 'PLI_SANTOSH' ||
        s.code === 'RPLI_GRAM_SANTOSH' ||
        s.code === 'PLI_YUGAL_SURAKSHA'
    );
    const userAge = Number(input.age) || 35;

    if (
      tdSource &&
      insurance &&
      userAge >= (insurance.min_age || 19) &&
      userAge <= (insurance.max_age || 55)
    ) {
      const tdCalc = lumpSumMaturity(input.amount, tdSource, bridgeHorizonYears * 12);
      const annualInterest = tdCalc.periodicPayout || 0;
      const monthlyEquivalentPremium = Math.round(annualInterest / 12);

      if (monthlyEquivalentPremium >= (insurance.min_amount || 300)) {
        const cappedMonthlyPrem = Math.min(insurance.max_amount || 50000, monthlyEquivalentPremium);
        const matInfo = nearestEndowmentMaturity(userAge, bridgeHorizonYears);
        const alignedPolicyTerm = Math.min(15, matInfo.yearsToMaturity);
        const proj = insuranceEndowmentProjection(cappedMonthlyPrem, insurance, alignedPolicyTerm);

        if (proj) {
          const minSa =
            insurance.min_sum_assured || (insurance.code?.startsWith('RPLI_') ? 10000 : 20000);
          const maxSa = insurance.max_sum_assured || 1000000;
          const tdTermYrs = Math.max(1, Math.round((tdSource.tenure_months || 60) / 12));

          const howToSteps = [
            `Open a ${tdSource.short_name} with ${formatINRShort(input.amount)} and link a savings account so yearly interest (~${formatINRShort(annualInterest)}/yr) credits automatically (max 2 extensions per TD account, up to ${tdTermYrs * 3} yrs).`,
            `Confirm your eligibility for ${insurance.name} under Post Office Life Insurance Rules, 2011, and pick your Sum Assured (minimum ${formatINRShort(minSa)}, up to ${formatINRShort(maxSa)}).`,
            `At age ${userAge}, your nearest eligible endowment maturity age is ${matInfo.maturityAge} (${matInfo.yearsToMaturity} yrs away); route the yearly TD interest to pay the policy premium and keep receipts for Section 80C / 10(10D) tax review.`,
          ];

          const bridgeCoverPlan = {
            id: `td_cover_bridge_${tdSource.id}_${insurance.id}`,
            planType: 'Savings + Endowment Cover',
            title: `Family Protection Without Touching Salary (${tdSource.short_name} → ${insurance.short_name})`,
            lifeEvent: 'Self-Funded Family Life Cover From Lump Sum',
            schemeIds: [tdSource.id, insurance.id],
            schemes: [tdSource, insurance],
            category: 'Insurance',
            horizonMonths: tdCalc.horizonMonths,
            lockInMonths: tdSource.lock_in_months || 48,
            totalInvested: tdCalc.totalInvested,
            finalMaturityValue: tdCalc.maturityValue,
            totalInterest: tdCalc.totalInterest,
            effectiveAnnualReturn: tdCalc.effectiveAnnualReturn,
            monthlyPayout: 0,
            monthlyPayoutPerRupee: 0,
            capInfo: {
              investedAmount: input.amount,
              idleAmount: 0,
              capApplied: false,
              capAmount: null,
              capType: null,
              suggestedAlternative: null,
            },
            hasLifeCover: true,
            hasIllustrativeBonus: true,
            insuranceDetails: {
              policyName: insurance.name,
              monthlyPremium: cappedMonthlyPrem,
              annualPremiumFundedByInterest: cappedMonthlyPrem * 12,
              estimatedSumAssured: proj.estimatedSumAssured,
              policyTermYears: bridgeHorizonYears,
              bonusPer1000: insurance.bonus_per_1000_sa,
              bonusDisclaimer: 'Illustrative, bonus is declared annually (not guaranteed).',
              sourceNote: insurance.unlockSourceNote || '',
            },
            unlockBadges: [`Unlocked ${insurance.short_name || insurance.name}`],
            unlockSourceNote: insurance.unlockSourceNote || '',
            taxFlags: {
              section_80c: true,
              eee: false,
              tax_note: `${tdSource.tax_flags?.tax_note || ''} ${insurance.tax_flags?.tax_note || ''}`.trim(),
            },
            loanRules: `${tdSource.short_name}: Pledgeable | ${insurance.short_name}: Loan after 3 years of continuous premiums.`,
            prematureRules: `${tdSource.short_name}: Up to 2 extensions permitted (${tdTermYrs * 3} yrs max per account) | ${insurance.short_name}: Surrender after 3 years (bonus applies after 5 years).`,
            summary: `Open a ${tdSource.short_name} and use its yearly interest (~${formatINRShort(annualInterest)}/yr) as the premium for ${insurance.short_name} based on your eligibility. At age ${userAge}, your nearest eligible maturity age is ${matInfo.maturityAge} (${matInfo.yearsToMaturity} yrs away) with a minimum Sum Assured of ${formatINRShort(minSa)}.`,
            timeline: [
              {
                stage: 'Step 1 · Open TD',
                title: `${formatINRShort(input.amount)} in ${tdSource.short_name}`,
                detail: `Deposit ${formatINRShort(input.amount)} in ${tdSource.short_name} (${tdSource.nominal_rate}% p.a., compounded quarterly, paid annually; max 2 extensions).`,
              },
              {
                stage: 'Step 2 · Interest → Premium',
                title: `~${formatINRShort(annualInterest)}/yr to ${insurance.short_name}`,
                detail: `Yearly TD interest pays your ${insurance.short_name} premium (min Sum Assured ${formatINRShort(minSa)}, max ${formatINRShort(maxSa)}).`,
              },
              {
                stage: 'Step 3 · Maturity',
                title: `Nearest Maturity Age ${matInfo.maturityAge}`,
                detail: `At age ${userAge}, nearest maturity age is ${matInfo.maturityAge} (${matInfo.yearsToMaturity} yrs). Bonus (₹${insurance.bonus_per_1000_sa}/₹1,000 SA/yr) is illustrative and not guaranteed.`,
              },
            ],
            howToSteps,
            steps: howToSteps,
            requirements: [
              'Active Post Office Savings Account (POSB / POSA) for automatic yearly TD interest credit',
              `Eligibility under Post Office Life Insurance Rules, 2011 for ${insurance.short_name} (Graduate/Diploma, Govt/PSU, listed company staff, or Rural Resident for RPLI)`,
              `Minimum Sum Assured ${formatINRShort(minSa)} (up to ${formatINRShort(maxSa)}); entry age 19–55 years`,
              'KYC documents (Aadhaar, PAN), basic health details, and Nominee details',
            ],
            childRule: 'NONE',
          };

          plans.push(
            attachBenchmarks(
              bridgeCoverPlan,
              { mode: 'lump_sum', amount: input.amount, age: input.age },
              catalog.settings
            )
          );
        }
      }
    }
  }

  // 7. All additional statutory strategies (Snowball, 80C Loop, Barbell, Zero-TDS Senior, Couple Vault, etc.)
  const advancedPlans = buildAdvancedStrategies(eligibleSavings, eligibleInsurance, input, catalog);
  plans.push(...advancedPlans);

  // 8. Admin-Built Custom Strategies (configured in Admin Console -> Strategy Builder)
  const customStrategies = Array.isArray(catalog?.customStrategies) ? catalog.customStrategies : [];
  for (const cs of customStrategies) {
    if (!cs || cs.active === false) continue;
    const csMode = cs.mode || 'lump_sum';
    if (csMode !== input.mode) continue;

    const userAge = Number(input.age) || 35;
    if (userAge < (Number(cs.minAge) || 18) || userAge > (Number(cs.maxAge) || 100)) continue;

    const csHorizonYears = Math.max(1, Number(cs.horizonYears) || 5);
    if (userHorizonYears && userHorizonYears < csHorizonYears) continue;

    const legs = Array.isArray(cs.allocations) ? cs.allocations : [];
    if (legs.length === 0) continue;

    const totalWeight = legs.reduce((sum, l) => sum + (Number(l.sharePct) || 0), 0);
    if (totalWeight <= 0) continue;

    const resolvedLegs = [];
    let validAll = true;
    for (const leg of legs) {
      const sch = eligible.find((s) => s.code === leg.schemeCode || s.id === leg.schemeCode);
      if (!sch || sch.is_insurance) {
        validAll = false;
        break;
      }
      const share = (Number(leg.sharePct) || 0) / totalWeight;
      const rawLegAmt = Math.round(input.amount * share);
      const legCap = applySchemeCap(rawLegAmt, csMode, sch);
      const legAmt = legCap.investedAmount;
      if (legAmt < (sch.min_amount || 100)) {
        validAll = false;
        break;
      }
      resolvedLegs.push({
        scheme: sch,
        amount: legAmt,
        idleAmount: legCap.idleAmount || 0,
        capApplied: Boolean(legCap.capApplied),
        capAmount: legCap.capAmount || null,
        sharePct: share * 100,
      });
    }
    if (!validAll || resolvedLegs.length === 0) continue;

    const horizonMonths = csHorizonYears * 12;
    let totalInvested = 0;
    let finalMaturityValue = 0;
    let monthlyPayout = 0;
    let weightedEarSum = 0;

    for (const rl of resolvedLegs) {
      const calc =
        csMode === 'monthly'
          ? recurringMaturity(rl.amount, rl.scheme, horizonMonths)
          : lumpSumMaturity(rl.amount, rl.scheme, horizonMonths);
      totalInvested += calc.totalInvested;
      finalMaturityValue += calc.maturityValue;
      monthlyPayout += calc.monthlyPayout || 0;
      weightedEarSum += (calc.effectiveAnnualReturn || 0) * calc.totalInvested;
    }

    const weightedEar = totalInvested > 0 ? weightedEarSum / totalInvested : 0;
    const howToSteps =
      Array.isArray(cs.howToSteps) && cs.howToSteps.length > 0
        ? cs.howToSteps
        : resolvedLegs.map(
            (rl) =>
              `Open ${rl.scheme.short_name || rl.scheme.name} with ${formatINRShort(rl.amount)}${csMode === 'monthly' ? '/month' : ''} (${Math.round(rl.sharePct)}% share).`
          );
    const requirements =
      Array.isArray(cs.requirements) && cs.requirements.length > 0
        ? cs.requirements
        : [
            'Active Post Office Savings Account (POSB / POSA) for automatic interest or maturity credit',
            'KYC documents (Aadhaar, PAN) and Nominee details',
          ];

    const customPlan = {
      id: `custom_${cs.id}`,
      planType: cs.lifeEvent || 'Custom Strategy',
      title: cs.title,
      lifeEvent: cs.lifeEvent || '',
      linkedBlogSlug: cs.linkedBlogSlug || '',
      schemeIds: resolvedLegs.map((r) => r.scheme.id),
      schemes: resolvedLegs.map((r) => r.scheme),
      category: cs.category || 'Growth',
      horizonMonths,
      lockInMonths: Math.max(...resolvedLegs.map((r) => r.scheme.lock_in_months || 0)),
      totalInvested,
      finalMaturityValue,
      totalInterest: finalMaturityValue - totalInvested,
      effectiveAnnualReturn: weightedEar,
      monthlyPayout,
      monthlyPayoutPerRupee: totalInvested > 0 ? monthlyPayout / totalInvested : 0,
      allocation: resolvedLegs.map((r) => ({
        schemeName: r.scheme.short_name || r.scheme.name,
        amount: r.amount,
        sharePct: r.sharePct,
      })),
      capInfo: {
        investedAmount: resolvedLegs.reduce((sum, r) => sum + r.amount, 0),
        idleAmount: resolvedLegs.reduce((sum, r) => sum + (r.idleAmount || 0), 0),
        capApplied: resolvedLegs.some((r) => r.capApplied),
        capAmount: resolvedLegs.find((r) => r.capApplied)?.capAmount || null,
        capType: resolvedLegs.some((r) => r.capApplied) ? 'custom_leg_cap' : null,
        suggestedAlternative: null,
      },
      hasLifeCover: false,
      hasIllustrativeBonus: false,
      insuranceDetails: null,
      unlockBadges: [],
      unlockSourceNote: '',
      taxFlags: {
        section_80c: resolvedLegs.some((r) => r.scheme.tax_flags?.section_80c),
        eee: resolvedLegs.every((r) => r.scheme.tax_flags?.eee),
        tax_note: 'Tax rules apply individually per constituent scheme. Verify under your chosen tax regime.',
      },
      loanRules: 'Loan / pledge eligibility applies individually per constituent account.',
      prematureRules: 'Premature closure rules apply individually per constituent account.',
      summary:
        cs.summary ||
        `Custom multi-scheme strategy combining ${resolvedLegs.map((r) => r.scheme.short_name || r.scheme.name).join(' + ')} over ${csHorizonYears} years.`,
      howToSteps,
      steps: howToSteps,
      requirements,
      childRule: 'NONE',
    };

    plans.push(
      attachBenchmarks(
        customPlan,
        { mode: csMode, amount: input.amount, age: input.age },
        catalog.settings
      )
    );
  }

  return {
    plans,
    eligibleSchemes: eligible,
    ineligibleSchemes: ineligible,
  };
}

/**
 * Ranks generated plans according to the user's selected primary goal.
 */
export function rankPlans(plans = [], goal = 'highest_return', lifeGoalId = null) {
  const sorted = [...plans];

  sorted.sort((a, b) => {
    if (lifeGoalId) {
      const aPri = getLifeGoalMatchPriority(a.id, lifeGoalId);
      const bPri = getLifeGoalMatchPriority(b.id, lifeGoalId);
      if (aPri !== -1 && bPri !== -1 && aPri !== bPri) return aPri - bPri;
      if (aPri !== -1 && bPri === -1) return -1;
      if (bPri !== -1 && aPri === -1) return 1;
    }
    if (goal === 'monthly_income') {
      const diffPayout = (b.monthlyPayoutPerRupee || 0) - (a.monthlyPayoutPerRupee || 0);
      if (Math.abs(diffPayout) > 1e-7) return diffPayout;
      return b.effectiveAnnualReturn - a.effectiveAnnualReturn;
    }

    if (goal === 'retirement_pension') {
      const aIsBridge = a.planType === 'Retirement Bridge' ? 1 : 0;
      const bIsBridge = b.planType === 'Retirement Bridge' ? 1 : 0;
      if (aIsBridge !== bIsBridge) return bIsBridge - aIsBridge;
      const diffHorizon = b.horizonMonths - a.horizonMonths;
      if (diffHorizon !== 0) return diffHorizon;
      return b.effectiveAnnualReturn - a.effectiveAnnualReturn;
    }

    if (goal === 'child_milestone') {
      const aIsChild = a.childRule === 'GIRL_UNDER_10' ? 1 : 0;
      const bIsChild = b.childRule === 'GIRL_UNDER_10' ? 1 : 0;
      if (aIsChild !== bIsChild) return bIsChild - aIsChild;
      const diffEar = b.effectiveAnnualReturn - a.effectiveAnnualReturn;
      if (Math.abs(diffEar) > 0.01) return diffEar;
      return b.horizonMonths - a.horizonMonths;
    }

    if (goal === 'savings_plus_cover') {
      const aCover = a.hasLifeCover ? 1 : 0;
      const bCover = b.hasLifeCover ? 1 : 0;
      if (aCover !== bCover) return bCover - aCover;
      return b.effectiveAnnualReturn - a.effectiveAnnualReturn;
    }

    // Default: highest_return (sort by EAR descending, tie-break shorter lock-in)
    const diffEar = b.effectiveAnnualReturn - a.effectiveAnnualReturn;
    if (Math.abs(diffEar) > 0.01) return diffEar;
    const diffLockIn = (a.lockInMonths || 0) - (b.lockInMonths || 0);
    if (diffLockIn !== 0) return diffLockIn;
    return b.finalMaturityValue - a.finalMaturityValue;
  });

  return sorted.map((plan, index) => ({
    ...plan,
    rank: index + 1,
  }));
}
