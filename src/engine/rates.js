/**
 * Pure interest-rate conversion and XIRR cashflow solver.
 * All rates are expressed as annual percentage numbers (e.g., 7.5 for 7.5% p.a.).
 */

const COMPOUNDING_PERIODS = {
  ANNUAL: 1,
  QUARTERLY: 4,
  MONTHLY: 12,
};

/**
 * Converts a nominal annual rate (%) and compounding frequency into an effective annual rate (%).
 * Formula: EAR = ((1 + r / m)^m - 1) * 100
 * Example: 7.5% compounded quarterly -> ((1 + 0.075/4)^4 - 1) * 100 = 7.7135866...%
 */
export function effectiveAnnualRate(nominal, compounding = 'ANNUAL') {
  if (!Number.isFinite(nominal) || nominal <= 0) return 0;

  const key = String(compounding || 'ANNUAL').toUpperCase();
  if (key === 'SIMPLE' || key === 'NONE') {
    return nominal;
  }

  const periods = COMPOUNDING_PERIODS[key] || 1;
  const r = nominal / 100;
  return (Math.pow(1 + r / periods, periods) - 1) * 100;
}

/**
 * Net Present Value of monthly-indexed cashflows at a given annual rate (decimal, e.g., 0.075).
 * Cashflow convention: negative = investment outflow, positive = payout/maturity inflow.
 */
function npvMonthly(cashflows, annualRate) {
  return cashflows.reduce((sum, cf) => {
    const years = cf.month / 12;
    return sum + cf.amount / Math.pow(1 + annualRate, years);
  }, 0);
}

/**
 * Derivative of monthly NPV with respect to annualRate for Newton-Raphson iteration.
 */
function npvMonthlyDerivative(cashflows, annualRate) {
  return cashflows.reduce((sum, cf) => {
    const years = cf.month / 12;
    if (years === 0) return sum;
    return sum - (years * cf.amount) / Math.pow(1 + annualRate, years + 1);
  }, 0);
}

/**
 * Computes annualized XIRR-style effective return (%) from irregular monthly cashflows.
 * Input: array of { month: number, amount: number } (negative = deposit, positive = payout).
 * Uses Newton-Raphson first, falling back to guaranteed-convergence bisection if needed.
 */
export function effectiveReturn(cashflows) {
  if (!Array.isArray(cashflows) || cashflows.length < 2) return 0;

  const hasOutflow = cashflows.some((c) => c.amount < 0);
  const hasInflow = cashflows.some((c) => c.amount > 0);
  if (!hasOutflow || !hasInflow) return 0;

  const minMonth = Math.min(...cashflows.map((c) => c.month));
  const normalized = cashflows.map((c) => ({
    month: c.month - minMonth,
    amount: c.amount,
  }));

  // 1. Fast Newton-Raphson from 7% initial guess
  let guess = 0.07;
  for (let i = 0; i < 60; i += 1) {
    const f = npvMonthly(normalized, guess);
    if (Math.abs(f) < 1e-7) {
      return guess * 100;
    }
    const df = npvMonthlyDerivative(normalized, guess);
    if (!Number.isFinite(df) || Math.abs(df) < 1e-10) break;

    const next = guess - f / df;
    if (!Number.isFinite(next) || next <= -0.95 || next > 5) break;
    if (Math.abs(next - guess) < 1e-9) {
      return next * 100;
    }
    guess = next;
  }

  // 2. Robust bisection fallback over [-50%, +100%]
  let low = -0.5;
  let high = 1.0;
  let fLow = npvMonthly(normalized, low);
  let fHigh = npvMonthly(normalized, high);

  if (fLow * fHigh > 0) {
    return 0;
  }

  for (let i = 0; i < 100; i += 1) {
    const mid = (low + high) / 2;
    const fMid = npvMonthly(normalized, mid);
    if (Math.abs(fMid) < 1e-7 || (high - low) < 1e-9) {
      return mid * 100;
    }
    if (fLow * fMid <= 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }

  return ((low + high) / 2) * 100;
}
