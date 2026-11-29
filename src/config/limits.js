/**
 * Input boundaries, quick-select amount chips, and primary goal definitions.
 * Shared across UI controls, state clamping, and engine validation.
 */

export const AMOUNT_LIMITS = {
  lump_sum: {
    min: 1_000,
    max: 10_00_00_000, // ₹10 Cr upper UI clamp
    step: 1_000,
    defaultValue: 5_00_000, // ₹5L
    quickChips: [
      { label: '₹1L', value: 1_00_000 },
      { label: '₹5L', value: 5_00_000 },
      { label: '₹10L', value: 10_00_000 },
      { label: '₹30L', value: 30_00_000 },
    ],
  },
  monthly: {
    min: 500,
    max: 50_00_000, // ₹50L/month upper UI clamp
    step: 500,
    defaultValue: 10_000, // ₹10k
    quickChips: [
      { label: '₹2k', value: 2_000 },
      { label: '₹5k', value: 5_000 },
      { label: '₹10k', value: 10_000 },
      { label: '₹25k', value: 25_000 },
    ],
  },
};

export const PRIMARY_GOALS = [
  {
    id: 'highest_return',
    label: 'Highest Notified Return',
    shortLabel: 'Highest Return',
    description: 'Maximizes effective annual yield across eligible National Small Savings Schemes.',
  },
  {
    id: 'monthly_income',
    label: 'Regular Monthly Income',
    shortLabel: 'Monthly Income',
    description: 'Prioritizes periodic monthly cashflow per rupee deployed.',
  },
  {
    id: 'retirement_pension',
    label: 'Private Employee Retirement & Monthly Pension',
    shortLabel: 'Retirement & Pension',
    description: 'Builds corpus up to age 60, then transitions into senior payout schemes.',
  },
  {
    id: 'child_milestone',
    label: 'Child Education / Marriage',
    shortLabel: 'Child Milestone',
    description: 'Matches long-term child-eligible schemes to your child’s age timeline.',
  },
  {
    id: 'savings_plus_cover',
    label: 'Safe Savings + Life Cover',
    shortLabel: 'Savings + Life Cover',
    description:
      'Pairs National Small Savings Schemes with separate Post Office Life Insurance (PLI) / Rural Postal Life Insurance (RPLI) cover illustrations.',
  },
];

export const CHILD_OPTIONS = [
  { id: 'none', label: 'None' },
  { id: 'girl_under_10', label: 'Girl (< 10 yrs)' },
  { id: 'boy', label: 'Boy Child' },
];

export function clampAmount(mode, rawAmount) {
  const config = AMOUNT_LIMITS[mode] || AMOUNT_LIMITS.lump_sum;
  const numeric = Number(rawAmount);
  if (!Number.isFinite(numeric) || numeric <= 0) return config.min;
  return Math.min(config.max, Math.max(config.min, Math.round(numeric)));
}

export const HORIZON_LIMITS = {
  min: 1,
  max: 30,
  defaultValue: 5,
  quickChips: [
    { label: '1 Yr', value: 1 },
    { label: '2 Yrs', value: 2 },
    { label: '3 Yrs', value: 3 },
    { label: '5 Yrs', value: 5 },
    { label: '10 Yrs', value: 10 },
    { label: '15 Yrs', value: 15 },
    { label: '20 Yrs', value: 20 },
  ],
};

export function clampHorizonYears(rawYears) {
  const num = Number(rawYears);
  if (!Number.isFinite(num) || num <= 0) return HORIZON_LIMITS.min;
  return Math.min(HORIZON_LIMITS.max, Math.max(HORIZON_LIMITS.min, Math.round(num)));
}
