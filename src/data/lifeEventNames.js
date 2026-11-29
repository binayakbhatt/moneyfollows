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


/**
 * Schemes authorized by the Ministry of Finance to be opened at BOTH
 * Post Offices and designated PSU / private banks (at identical sovereign rates).
 */
export const BANK_AVAILABLE_SCHEME_CODES = new Set(['PPF', 'SSA', 'SCSS', 'KVP', 'NSC']);

export function isBankAvailableScheme(code) {
  return BANK_AVAILABLE_SCHEME_CODES.has(String(code || '').toUpperCase());
}

/**
 * Returns the "Where to Open" channel metadata for a single scheme or policy.
 */
export function getSchemeWhereToOpen(schemeOrCode) {
  const code =
    typeof schemeOrCode === 'string'
      ? schemeOrCode
      : schemeOrCode?.code || '';
  const isInsurance =
    typeof schemeOrCode === 'object' && schemeOrCode
      ? Boolean(schemeOrCode.is_insurance)
      : String(code).startsWith('PLI_') || String(code).startsWith('RPLI_');

  if (isInsurance) {
    return {
      channel: 'post_office',
      label: 'Post Office Only',
      shortLabel: 'Post Office Only',
      detail:
        'Administered under Post Office Life Insurance Rules, 2011 through Post Office counters and the official online portal.',
    };
  }

  if (code === 'PPF' || code === 'SSA' || code === 'SCSS') {
    return {
      channel: 'both',
      label: 'Post Office & Designated Banks',
      shortLabel: 'Post Office / Bank',
      detail:
        'Open at any Post Office or designated PSU / private bank branch (SBI, HDFC, ICICI, Axis, PNB, BoB, Canara, etc.) at the exact same Government-notified sovereign rate.',
    };
  }

  if (code === 'KVP' || code === 'NSC') {
    return {
      channel: 'both',
      label: 'Post Office & Designated Banks',
      shortLabel: 'Post Office / Bank',
      detail:
        'Open at any Post Office or authorized PSU / select private bank branches at the exact same Government-notified sovereign rate.',
    };
  }

  return {
    channel: 'post_office',
    label: 'Post Office Only',
    shortLabel: 'Post Office Only',
    detail:
      'Government-notified small savings account available exclusively through Post Offices (commercial banks offer their own separate FDs/RDs at bank-set rates).',
  };
}

/**
 * Returns the aggregated "Where to Open" channel metadata for any multi-scheme or single plan.
 */
export function getPlanWhereToOpen(plan) {
  if (!plan) return getSchemeWhereToOpen('');
  const schemes = Array.isArray(plan.schemes) ? plan.schemes : [];
  if (schemes.length === 0) return getSchemeWhereToOpen('');

  const statuses = schemes.map((s) => getSchemeWhereToOpen(s));
  const allBoth = statuses.every((st) => st.channel === 'both');
  const allPostOffice = statuses.every((st) => st.channel === 'post_office');

  if (allBoth) {
    return {
      channel: 'both',
      label: 'Post Office & Designated Banks',
      shortLabel: 'Post Office / Bank',
      detail:
        'Every scheme in this plan can be opened at a Post Office or a designated PSU / private bank branch at identical Government-notified rates.',
    };
  }

  if (allPostOffice) {
    return {
      channel: 'post_office',
      label: 'Post Office Only',
      shortLabel: 'Post Office Only',
      detail:
        'Uses Government-notified Post Office schemes (such as TD, RD, MIS, or PLI/RPLI) that are not offered under sovereign rules at commercial banks.',
    };
  }

  const bankSchemes = schemes
    .filter((s) => isBankAvailableScheme(s.code))
    .map((s) => s.short_name || s.code);

  return {
    channel: 'mixed',
    label: 'Post Office + Bank Option',
    shortLabel: 'Post Office + Bank Option',
    detail: `${bankSchemes.join(' & ')} can be opened at a Post Office or designated bank branch; the remaining leg(s) are Post Office-only sovereign schemes.`,
  };
}
