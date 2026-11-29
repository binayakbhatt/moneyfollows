/**
 * Relatable Indian middle-class life-event titles and tags for National Small Savings
 * schemes and PLI/RPLI policies, while keeping official statutory names intact.
 */
export const SCHEME_LIFE_EVENTS = {
  POTD_1YR: {
    relatableName: 'Short-Term Emergency & School Fee Buffer',
    lifeEvent: 'Annual Fees / Emergency Cash',
  },
  POTD_2YR: {
    relatableName: '2-Year Planned Expense Fund',
    lifeEvent: 'Home Appliance / Family Travel',
  },
  POTD_3YR: {
    relatableName: 'Medium-Term Milestone Deposit',
    lifeEvent: 'Vehicle Upgrade / Home Renovation',
  },
  POTD_5YR: {
    relatableName: '5-Year Family Milestone & 80C Deposit',
    lifeEvent: 'Home Downpayment / 5-Yr Goal',
  },
  PORD_5YR: {
    relatableName: 'Monthly Salary Discipline Plan',
    lifeEvent: 'Monthly Savings / Festival & Downpayment',
  },
  PPF: {
    relatableName: 'Tax-Free Retirement & Wealth Foundation',
    lifeEvent: 'Long-Term Retirement / Tax-Free Corpus',
  },
  SSA: {
    relatableName: 'Daughter’s College & Wedding Vault',
    lifeEvent: 'Girl Child Education & Marriage',
  },
  SCSS: {
    relatableName: 'Parents’ Guaranteed Retirement Pension',
    lifeEvent: 'Post-Retirement Quarterly Income (60+)',
  },
  POMIS: {
    relatableName: 'Monthly Household Expense & EMI Cushion',
    lifeEvent: 'Guaranteed Monthly Household Cash',
  },
  NSC: {
    relatableName: 'Fixed 5-Year Tuition & 80C Tax Saver',
    lifeEvent: 'College Tuition / Section 80C Saving',
  },
  KVP: {
    relatableName: '10-Year Lump-Sum Wealth Doubler',
    lifeEvent: 'Doubling Inheritance / Retirement Surplus',
  },
  POSA: {
    relatableName: 'Central Hub for Interest & Standing Instructions',
    lifeEvent: 'Daily Banking & Interest Routing',
  },
  PLI_SANTOSH: {
    relatableName: 'Guaranteed Maturity + Family Protection',
    lifeEvent: 'Family Security + Retirement Lump Sum',
  },
  RPLI_GRAM_SANTOSH: {
    relatableName: 'Rural Family Security + Maturity Fund',
    lifeEvent: 'Family Protection + Fixed Maturity',
  },
  PLI_SURAKSHA: {
    relatableName: 'Lifelong Family Legacy Cover (Up to Age 80)',
    lifeEvent: 'Lifetime Family Legacy',
  },
  RPLI_GRAM_SURAKSHA: {
    relatableName: 'Rural Lifelong Family Legacy Cover',
    lifeEvent: 'Lifetime Family Legacy',
  },
  PLI_SUVIDHA: {
    relatableName: 'Flexible Cover (Convertible to Endowment)',
    lifeEvent: 'Early Career Flexible Protection',
  },
  RPLI_GRAM_SUVIDHA: {
    relatableName: 'Rural Flexible Convertible Cover',
    lifeEvent: 'Flexible Family Protection',
  },
  PLI_SUMANGAL: {
    relatableName: 'Periodic Milestone Money-Back Plan',
    lifeEvent: 'Recurring Family Milestones',
  },
  RPLI_GRAM_SUMANGAL: {
    relatableName: 'Rural Periodic Money-Back Plan',
    lifeEvent: 'Recurring Family Milestones',
  },
  RPLI_GRAM_PRIYA: {
    relatableName: '10-Year Short-Term Money-Back Plan',
    lifeEvent: '4th / 7th / 10th Year Cash Needs',
  },
  PLI_YUGAL_SURAKSHA: {
    relatableName: 'Husband-Wife Joint Life Protection',
    lifeEvent: 'Newly Married / Young Couple Cover',
  },
  PLI_BAL_JEEVAN_BIMA: {
    relatableName: 'Child Education Cover With Parent Waiver',
    lifeEvent: 'Child Future Protection (Age 5–20)',
  },
  RPLI_BAL_JEEVAN_BIMA: {
    relatableName: 'Rural Child Cover With Parent Waiver',
    lifeEvent: 'Child Future Protection (Age 5–20)',
  },
};

export function getSchemeLifeEvent(code) {
  return SCHEME_LIFE_EVENTS[code] || null;
}
