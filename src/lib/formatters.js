/**
 * Indian numbering, currency, percentage, age, and horizon formatting utilities.
 * Uses Intl.NumberFormat('en-IN') and half-up rounding to the nearest rupee at display time.
 */

const inrIntegerFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const inrExactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/**
 * Half-up rounding to nearest integer rupee (avoids banker's rounding edge cases).
 */
export function roundRupee(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.floor(value + 0.5);
}

/**
 * Formats an amount in rupees with ₹ symbol and Indian comma grouping (e.g., ₹10,00,000).
 */
export function formatINR(amount, { showDecimals = false } = {}) {
  if (!Number.isFinite(amount)) return '₹0';
  if (showDecimals) {
    return inrExactFormatter.format(amount);
  }
  return inrIntegerFormatter.format(roundRupee(amount));
}

/**
 * Formats a plain number using Indian grouping without currency symbol.
 */
export function formatIndianNumber(value) {
  if (!Number.isFinite(value)) return '0';
  return indianNumberFormatter.format(roundRupee(value));
}

/**
 * Compact Indian currency shorthand (e.g., ₹1.5 L, ₹1.2 Cr, ₹25k) for chips and bars.
 */
export function formatCompactINR(amount) {
  if (!Number.isFinite(amount) || amount === 0) return '₹0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (abs >= 1_00_00_000) {
    const crores = abs / 1_00_00_000;
    return `${sign}₹${Number(crores.toFixed(2))} Cr`;
  }
  if (abs >= 1_00_000) {
    const lakhs = abs / 1_00_000;
    return `${sign}₹${Number(lakhs.toFixed(2))} L`;
  }
  if (abs >= 1_000) {
    const thousands = abs / 1_000;
    return `${sign}₹${Number(thousands.toFixed(1))}k`;
  }
  return `${sign}₹${roundRupee(abs)}`;
}

/**
 * Formats an annual percentage rate (e.g., 7.71 -> "7.71%").
 */
export function formatPercent(rate, decimals = 2) {
  if (!Number.isFinite(rate)) return '0.00%';
  return `${rate.toFixed(decimals)}%`;
}

/**
 * Computes completed age in whole years from an ISO date string (YYYY-MM-DD).
 * Returns null if invalid or in the future.
 */
export function calculateCompletedAge(dobString, referenceDate = new Date()) {
  if (!dobString || typeof dobString !== 'string') return null;
  const parts = dobString.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

  const [year, month, day] = parts;
  const dob = new Date(year, month - 1, day);
  if (
    dob.getFullYear() !== year ||
    dob.getMonth() !== month - 1 ||
    dob.getDate() !== day
  ) {
    return null;
  }

  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDiff = referenceDate.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age >= 0 && age <= 120 ? age : null;
}

/**
 * Formats a month duration into human-readable years/months (e.g., 60 -> "5 Yrs", 18 -> "1 Yr 6 Mos").
 */
export function formatTenure(months) {
  if (!Number.isFinite(months) || months <= 0) return 'Flexible';
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (years === 0) return `${remMonths} ${remMonths === 1 ? 'Mo' : 'Mos'}`;
  if (remMonths === 0) return `${years} ${years === 1 ? 'Yr' : 'Yrs'}`;
  return `${years} ${years === 1 ? 'Yr' : 'Yrs'} ${remMonths} ${remMonths === 1 ? 'Mo' : 'Mos'}`;
}
