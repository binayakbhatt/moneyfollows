/**
 * Pure financial calculators for lump sum, recurring deposits, payout streams,
 * and 12-month rolling Time Deposit ladders.
 * All calculations stay unrounded in floating-point rupees internally;
 * half-up rupee rounding is performed only at display boundaries.
 */
import { effectiveAnnualRate, effectiveReturn } from './rates';

/**
 * Calculates maturity value and cashflows for a lump-sum deposit into a configured scheme.
 *
 * Formulas:
 * - Cumulative (payout_freq === 'NONE'):
 *   - ANNUAL:    P * (1 + r)^t
 *   - QUARTERLY: P * (1 + r/4)^(4*t)
 *   - MONTHLY:   P * (1 + r/12)^(12*t)
 *   - SIMPLE:    P * (1 + r*t)
 * - Periodic Payout (payout_freq in MONTHLY | QUARTERLY | ANNUAL):
 *   - Principal P is returned at maturity; periodic interest is paid out on schedule.
 *   - For ANNUAL payout with QUARTERLY compounding (e.g. 5-Yr Post Office TD):
 *     each annual payout = P * ((1 + r/4)^4 - 1) = P * (EAR / 100).
 */
export function lumpSumMaturity(principal, scheme, horizonMonths = null) {
  const months = horizonMonths || scheme.tenure_months || 60;
  const years = months / 12;
  const r = (scheme.nominal_rate || 0) / 100;
  const ear = effectiveAnnualRate(scheme.nominal_rate, scheme.compounding);
  const payoutFreq = String(scheme.payout_freq || 'NONE').toUpperCase();

  if (principal <= 0 || months <= 0) {
    return {
      principal: 0,
      totalInvested: 0,
      maturityValue: 0,
      totalInterest: 0,
      monthlyPayout: 0,
      effectiveAnnualReturn: 0,
      horizonMonths: months,
      cashflows: [],
    };
  }

  // Payout-stream lump sum schemes (MIS, SCSS, 5-Yr TD annual payout, POSA)
  if (payoutFreq !== 'NONE') {
    const stream = payoutStream(principal, scheme, months);
    return {
      principal,
      totalInvested: principal,
      maturityValue: stream.totalValueReceived,
      totalInterest: stream.totalPayouts,
      monthlyPayout: stream.monthlyEquivalentPayout,
      periodicPayout: stream.periodicPayout,
      payoutFrequency: payoutFreq,
      effectiveAnnualReturn: ear,
      horizonMonths: months,
      cashflows: stream.cashflows,
    };
  }

  // Cumulative compounding schemes (NSC, KVP, PPF lump-sum)
  const comp = String(scheme.compounding || 'ANNUAL').toUpperCase();
  let maturityValue = principal;

  if (comp === 'QUARTERLY') {
    maturityValue = principal * Math.pow(1 + r / 4, 4 * years);
  } else if (comp === 'MONTHLY') {
    maturityValue = principal * Math.pow(1 + r / 12, 12 * years);
  } else if (comp === 'SIMPLE' || comp === 'NONE') {
    maturityValue = principal * (1 + r * years);
  } else {
    // ANNUAL
    maturityValue = principal * Math.pow(1 + r, years);
  }

  const cashflows = [
    { month: 0, amount: -principal },
    { month: months, amount: maturityValue },
  ];

  return {
    principal,
    totalInvested: principal,
    maturityValue,
    totalInterest: maturityValue - principal,
    monthlyPayout: 0,
    periodicPayout: 0,
    payoutFrequency: 'NONE',
    effectiveAnnualReturn: effectiveReturn(cashflows),
    horizonMonths: months,
    cashflows,
  };
}

/**
 * Calculates periodic payout schedule for income-generating lump-sum schemes.
 * - MONTHLY:   P * (r / 12) paid every month
 * - QUARTERLY: P * (r / 4) paid every 3 months
 * - ANNUAL:    P * (EAR / 100) paid every 12 months (captures quarterly-compounded annual payout like 5-Yr TD)
 */
export function payoutStream(principal, scheme, horizonMonths = null) {
  const months = horizonMonths || scheme.tenure_months || 60;
  const r = (scheme.nominal_rate || 0) / 100;
  const earDecimal = effectiveAnnualRate(scheme.nominal_rate, scheme.compounding) / 100;
  const freq = String(scheme.payout_freq || 'MONTHLY').toUpperCase();

  let stepMonths = 1;
  let periodicPayout = 0;

  if (freq === 'QUARTERLY') {
    stepMonths = 3;
    periodicPayout = principal * (r / 4);
  } else if (freq === 'ANNUAL') {
    stepMonths = 12;
    periodicPayout = principal * earDecimal;
  } else {
    stepMonths = 1;
    periodicPayout = principal * (r / 12);
  }

  const cashflows = [{ month: 0, amount: -principal }];
  let totalPayouts = 0;

  for (let m = stepMonths; m <= months; m += stepMonths) {
    totalPayouts += periodicPayout;
    cashflows.push({ month: m, amount: periodicPayout });
  }

  // Handle any fractional final period if horizonMonths is not a multiple of stepMonths
  const remainder = months % stepMonths;
  if (remainder > 0) {
    const proRata = periodicPayout * (remainder / stepMonths);
    totalPayouts += proRata;
    cashflows.push({ month: months, amount: proRata });
  }

  // Principal returned at maturity
  cashflows.push({ month: months, amount: principal });

  return {
    principal,
    periodicPayout,
    monthlyEquivalentPayout: periodicPayout / stepMonths,
    payoutFrequency: freq,
    totalPayouts,
    totalValueReceived: principal + totalPayouts,
    horizonMonths: months,
    cashflows,
  };
}

/**
 * Calculates maturity value for recurring monthly deposits (RD, PPF, SSA, etc.) driven by scheme config.
 *
 * Conventions:
 * - QUARTERLY compounding (Post Office RD standard):
 *   Each monthly installment deposited at the start of month k (1..n) compounds for (n - k + 1)/3 quarters:
 *   FV = sum_{k=1..n} M * (1 + r/4)^((n - k + 1) / 3)
 * - ANNUAL compounding (PPF / SSA standard):
 *   Each monthly deposit earns simple monthly interest (r/12) for the remaining months of the financial year;
 *   total accrued year interest is credited and compounded at the end of every 12-month cycle.
 *   For schemes with deposit tenure shorter than maturity (e.g., SSA 15-yr deposits, 21-yr maturity),
 *   contributionMonths defaults to min(months, 180) when tenure_months > 180 and is_annual_cap is true.
 * - MONTHLY compounding:
 *   Standard annuity-due formula: sum_{k=1..n} M * (1 + r/12)^(n - k + 1)
 */
export function recurringMaturity(monthly, scheme, horizonMonths = null, contributionMonthsOverride = null) {
  const months = horizonMonths || scheme.tenure_months || 60;
  const r = (scheme.nominal_rate || 0) / 100;
  const comp = String(scheme.compounding || 'QUARTERLY').toUpperCase();

  // For long child accounts like SSA (252m tenure, 180m deposit window), stop contributions at 180m
  const defaultContributionMonths =
    scheme.is_annual_cap && months > 180 ? 180 : months;
  const contributionMonths = Math.min(
    months,
    contributionMonthsOverride || defaultContributionMonths
  );

  if (monthly <= 0 || months <= 0) {
    return {
      monthlyDeposit: 0,
      totalInvested: 0,
      maturityValue: 0,
      totalInterest: 0,
      effectiveAnnualReturn: 0,
      horizonMonths: months,
      contributionMonths: 0,
      cashflows: [],
    };
  }

  const cashflows = [];
  for (let m = 0; m < contributionMonths; m += 1) {
    cashflows.push({ month: m, amount: -monthly });
  }

  let maturityValue = 0;

  if (comp === 'QUARTERLY') {
    const qRate = r / 4;
    for (let k = 1; k <= contributionMonths; k += 1) {
      const remainingQuarters = (months - k + 1) / 3;
      maturityValue += monthly * Math.pow(1 + qRate, remainingQuarters);
    }
  } else if (comp === 'MONTHLY') {
    const mRate = r / 12;
    for (let k = 1; k <= contributionMonths; k += 1) {
      maturityValue += monthly * Math.pow(1 + mRate, months - k + 1);
    }
  } else if (comp === 'SIMPLE' || comp === 'NONE') {
    for (let k = 1; k <= contributionMonths; k += 1) {
      const remainingYears = (months - k + 1) / 12;
      maturityValue += monthly * (1 + r * remainingYears);
    }
  } else {
    // ANNUAL compounding (PPF / SSA monthly balance convention)
    let balance = 0;
    let accruedYearInterest = 0;
    for (let m = 1; m <= months; m += 1) {
      if (m <= contributionMonths) {
        balance += monthly;
      }
      accruedYearInterest += balance * (r / 12);
      if (m % 12 === 0 || m === months) {
        balance += accruedYearInterest;
        accruedYearInterest = 0;
      }
    }
    maturityValue = balance;
  }

  cashflows.push({ month: months, amount: maturityValue });

  const totalInvested = monthly * contributionMonths;

  return {
    monthlyDeposit: monthly,
    totalInvested,
    maturityValue,
    totalInterest: maturityValue - totalInvested,
    effectiveAnnualReturn: effectiveReturn(cashflows),
    horizonMonths: months,
    contributionMonths,
    cashflows,
  };
}

/**
 * Models the 12-Month Rolling Deposit Plan (12 × 5-Yr TDs).
 *
 * Mechanics:
 * - User opens 1 TD of amount `monthly` at months 0, 1, ..., 11 (12 consecutive months).
 * - Total invested = 12 * monthly.
 * - Each TD has tenure `tdScheme.tenure_months` (60 months) and pays annual interest
 *   equal to `monthly * (effectiveAnnualRate / 100)` every 12 months after its opening.
 * - From Month 13 (index 12) onward, one TD pays its annual interest EVERY single month:
 *   e.g. ₹10,000 × 12 TDs at 7.5% quarterly -> ₹10,000 * 0.077135866 = ₹771.36/month (~₹771/mo).
 * - Full-cycle horizon is 12 + tenure_months - 1 (71 months, ~6 years) when the 12th TD matures.
 */
export function rollingTdPlan(monthly, tdScheme, horizonMonths = null) {
  const tenure = tdScheme.tenure_months || 60;
  const fullCycleMonths = horizonMonths || tenure + 11; // Month 0..71 covers all 12 TDs' 5-yr maturity
  const earDecimal = effectiveAnnualRate(tdScheme.nominal_rate, tdScheme.compounding) / 100;
  const totalInvested = monthly * 12;
  const monthlyPayoutFromMonth13 = monthly * earDecimal;

  const cashflowMap = new Map();
  const addCashflow = (month, amount) => {
    cashflowMap.set(month, (cashflowMap.get(month) || 0) + amount);
  };

  let totalInterestPaid = 0;
  let totalPrincipalReturned = 0;

  for (let tdIndex = 0; tdIndex < 12; tdIndex += 1) {
    // Open TD #tdIndex at month = tdIndex
    addCashflow(tdIndex, -monthly);

    const maturityMonth = tdIndex + tenure;

    // Annual interest credits at tdIndex + 12, +24, +36, +48, +60 (within horizon)
    for (let yr = 1; yr * 12 <= tenure; yr += 1) {
      const payMonth = tdIndex + yr * 12;
      if (payMonth <= fullCycleMonths) {
        addCashflow(payMonth, monthlyPayoutFromMonth13);
        totalInterestPaid += monthlyPayoutFromMonth13;
      }
    }

    // Principal returned at maturity (or valued at horizon end)
    const exitMonth = Math.min(maturityMonth, fullCycleMonths);
    addCashflow(exitMonth, monthly);
    totalPrincipalReturned += monthly;
  }

  const cashflows = Array.from(cashflowMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([month, amount]) => ({ month, amount }));

  return {
    monthlyDeposit: monthly,
    depositMonths: 12,
    totalInvested,
    monthlyPayoutFromMonth13,
    totalInterestPaid,
    fullHorizonValue: totalPrincipalReturned + totalInterestPaid,
    effectiveAnnualReturn: effectiveReturn(cashflows),
    horizonMonths: fullCycleMonths,
    cashflows,
  };
}

/**
 * Models a Cashflow-to-Compounding combo (e.g., MIS -> 5-Yr RD, 5-Yr TD -> 5-Yr RD, SCSS -> 5-Yr RD).
 * Principal stays intact in `payoutScheme` while periodic interest payouts are swept into
 * `rdScheme` (rounded down to ₹10 multiples per RD Scheme Para 5(2)) to compound quarterly.
 * Any residual rupees below the ₹10 multiple remain as simple interest collected at maturity.
 */
export function payoutToRdCombo(principal, payoutScheme, rdScheme, horizonMonths = null) {
  const months = horizonMonths || Math.min(payoutScheme.tenure_months || 60, rdScheme.tenure_months || 60);
  const stream = payoutStream(principal, payoutScheme, months);

  // RD monthly denomination must be >= min_amount (₹100) and in multiples of ₹10
  const rawMonthlyInterest = stream.monthlyEquivalentPayout;
  const rdMonthlyDeposit = Math.floor(rawMonthlyInterest / 10) * 10;

  if (principal <= 0 || rdMonthlyDeposit < (rdScheme.min_amount || 100)) {
    return null;
  }

  const rdResult = recurringMaturity(rdMonthlyDeposit, rdScheme, months, months);
  const leftoverMonthlyInterest = Math.max(0, rawMonthlyInterest - rdMonthlyDeposit);
  const leftoverTotal = leftoverMonthlyInterest * months;
  const finalMaturityValue = principal + rdResult.maturityValue + leftoverTotal;

  const cashflows = [
    { month: 0, amount: -principal },
    { month: months, amount: finalMaturityValue },
  ];

  return {
    principal,
    totalInvested: principal,
    rdMonthlyDeposit,
    rdMaturityValue: rdResult.maturityValue,
    leftoverInterest: leftoverTotal,
    finalMaturityValue,
    totalInterest: finalMaturityValue - principal,
    effectiveAnnualReturn: effectiveReturn(cashflows),
    horizonMonths: months,
    cashflows,
  };
}

/**
 * Models the Lump Sum -> EEE Annual Feeder strategy (e.g., 5-Yr TD -> Annual PPF or SSA).
 * Principal remains intact in `tdScheme` (renewed across the horizon), while each year's
 * annual TD interest payout (capped at `eeeScheme.max_amount`, e.g., ₹1,50,000/FY) is
 * deposited into `eeeScheme` at the start of the following year to compound annually.
 * Any annual interest exceeding the EEE cap is accumulated separately without loss.
 */
export function tdToEeeFeeder(principal, tdScheme, eeeScheme, horizonMonths = 180) {
  const years = Math.max(5, Math.round(horizonMonths / 12));
  const earDecimal = effectiveAnnualRate(tdScheme.nominal_rate, tdScheme.compounding) / 100;
  const eeeRate = (eeeScheme.nominal_rate || 0) / 100;
  const annualTdInterest = principal * earDecimal;
  const annualCap = eeeScheme.max_amount || Infinity;

  if (principal <= 0 || annualTdInterest < (eeeScheme.min_amount || 500)) {
    return null;
  }

  const annualEeeDeposit = Math.min(annualTdInterest, annualCap);
  const annualOverflowInterest = Math.max(0, annualTdInterest - annualEeeDeposit);

  // TD pays annual interest at end of Year 1..years; deposits into EEE occur at end of Year 1..years
  let eeeBalance = 0;
  let overflowCollected = 0;
  for (let yr = 1; yr <= years; yr += 1) {
    eeeBalance = eeeBalance * (1 + eeeRate) + annualEeeDeposit;
    overflowCollected += annualOverflowInterest;
  }

  const finalMaturityValue = principal + eeeBalance + overflowCollected;
  const cashflows = [
    { month: 0, amount: -principal },
    { month: years * 12, amount: finalMaturityValue },
  ];

  return {
    principal,
    totalInvested: principal,
    annualTdInterest,
    annualEeeDeposit,
    annualOverflowInterest,
    eeeMaturityValue: eeeBalance,
    overflowCollected,
    finalMaturityValue,
    totalInterest: finalMaturityValue - principal,
    effectiveAnnualReturn: effectiveReturn(cashflows),
    horizonMonths: years * 12,
    cashflows,
  };
}

/**
 * Models a standalone Post Office Life Insurance (PLI Santosh) or Rural Postal Life Insurance
 * (RPLI Gram Santosh) Endowment Assurance policy as a savings + life cover option.
 *
 * Illustrative Formula (Post Office Life Insurance Rules, 2011):
 * - Policy term T = clamped between 5 years and min(horizonYears, 60 - age).
 * - Monthly premium M (capped at scheme.max_amount).
 * - Illustrative Sum Assured (SA) ≈ (M * 12 * T) / 1.04 (approximate endowment premium ratio;
 *   actual SA depends on official age-at-entry tabular rates).
 * - Simple reversionary bonus = (SA / 1000) * bonus_per_1000_sa * T (illustrative, declared annually,
 *   NOT guaranteed).
 * - Illustrative Maturity Value = SA + Total Bonus.
 * - Effective Annual Return (XIRR) solved across monthly premium outflows and maturity payout.
 */
export function insuranceEndowmentProjection(monthlyPremium, policy, termYears) {
  const years = Math.max(5, Math.round(termYears || 15));
  const months = years * 12;
  const bonusPer1000 = Number(policy.bonus_per_1000_sa) || (Number(policy.nominal_rate) || 0) * 10;

  if (monthlyPremium <= 0 || bonusPer1000 <= 0) return null;

  const totalInvested = monthlyPremium * months;
  // Approximate Sum Assured from total premium over term (illustrative endowment ratio)
  const estimatedSumAssured = Math.round(totalInvested / 1.04);
  const illustrativeTotalBonus = (estimatedSumAssured / 1000) * bonusPer1000 * years;
  const illustrativeMaturityValue = estimatedSumAssured + illustrativeTotalBonus;

  const cashflows = [];
  for (let m = 0; m < months; m += 1) {
    cashflows.push({ month: m, amount: -monthlyPremium });
  }
  cashflows.push({ month: months, amount: illustrativeMaturityValue });

  return {
    monthlyPremium,
    termYears: years,
    horizonMonths: months,
    totalInvested,
    estimatedSumAssured,
    bonusPer1000,
    illustrativeTotalBonus,
    illustrativeMaturityValue,
    totalInterest: illustrativeMaturityValue - totalInvested,
    effectiveAnnualReturn: effectiveReturn(cashflows),
    cashflows,
  };
}
