/**
 * 4-Tab, 19-Goal Life-Event Front Door for moneyfollows.com.
 * Maps everyday Indian household goals to exact statutory National Small Savings
 * and PLI / RPLI strategies without hiding the full calculation engine.
 */

export const LIFE_GOAL_TABS = [
  {
    id: 'quick_goals',
    label: 'Quick Goals (6M–3 Yrs)',
    shortLabel: 'Quick Goals',
    description: 'Short-term purchases, annual renewals & liquid emergency funds (avoids 3-yr RD lock-in).',
  },
  {
    id: 'big_purchases',
    label: 'Big Purchases & Loans',
    shortLabel: 'Purchases & Loans',
    description: '3–7 year milestones, weddings, car upgrades, home downpayment & EMI offset.',
  },
  {
    id: 'children_family',
    label: 'Children, Health & Family',
    shortLabel: 'Family & Health',
    description: 'Daughter & son education vaults, college tuition, medical buffers & couple protection.',
  },
  {
    id: 'income_retirement',
    label: 'Income, Land & Retirement',
    shortLabel: 'Income & Retirement',
    description: 'Second monthly salary, land/house doubling, private-sector retirement & senior pensions.',
  },
];

export const LIFE_GOALS = [
  // ======================== TAB 1: QUICK GOALS (6M–3 YRS) ========================
  {
    id: 'first_gadget',
    tabId: 'quick_goals',
    icon: 'Smartphone',
    title: 'First Phone / Laptop / Gadget',
    subtitle: '6–18 month target with zero lock-in trap',
    horizonBadge: '1–2 Yrs',
    amountLabel: 'Monthly saving or one-time budget',
    allowModeToggle: true,
    fields: ['amount', 'horizon'],
    quickChips: {
      monthly: [
        { label: '₹3k', value: 3000 },
        { label: '₹5k', value: 5000 },
        { label: '₹10k', value: 10000 },
        { label: '₹15k', value: 15000 },
      ],
      lump_sum: [
        { label: '₹25k', value: 25000 },
        { label: '₹50k', value: 50000 },
        { label: '₹1L', value: 100000 },
        { label: '₹2L', value: 200000 },
      ],
    },
    defaults: {
      mode: 'monthly',
      amount: 5000,
      horizonYears: 1,
      age: 26,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: ['single_sch_posa', 'single_sch_td_1yr', 'strat_1yr_td_snowball', 'single_sch_td_2yr'],
    callout:
      'Keeps money strictly out of 5-Year RD (which blocks premature closure for 3 full years). Use POSA for <1 year or 1-Yr TD for 12–18 months.',
  },
  {
    id: 'annual_renewals',
    tabId: 'quick_goals',
    icon: 'ShieldCheck',
    title: 'Car, Bike & Health Renewals',
    subtitle: 'Turn year-end lump-sum premiums into a monthly habit',
    horizonBadge: 'Annual Cycle',
    amountLabel: 'Monthly set-aside (or lump sum to fund forever)',
    allowModeToggle: true,
    modeLabels: { monthly: 'Save Monthly', lump_sum: 'Fund Forever (Lump Sum)' },
    fields: ['amount'],
    quickChips: {
      monthly: [
        { label: '₹2k/mo', value: 2000 },
        { label: '₹3k/mo', value: 3000 },
        { label: '₹5k/mo', value: 5000 },
        { label: '₹8k/mo', value: 8000 },
      ],
      lump_sum: [
        { label: '₹3L', value: 300000 },
        { label: '₹5L', value: 500000 },
        { label: '₹7L', value: 700000 },
        { label: '₹10L', value: 1000000 },
      ],
    },
    defaults: {
      mode: 'monthly',
      amount: 3000,
      horizonYears: 5,
      age: 34,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_annual_renewal_endowment',
      'strat_1yr_td_snowball',
      'single_sch_td_1yr',
      'single_sch_posa',
    ],
    callout:
      'Skip 4%–8% insurer monthly-installment loading charges: save monthly via 1-Yr TD Snowball (7.08% eff.) or fund renewals permanently using 5-Yr TD annual interest.',
  },
  {
    id: 'vacation_trip',
    tabId: 'quick_goals',
    icon: 'Plane',
    title: 'Family Vacation / Foreign Trip',
    subtitle: 'Book trips in cash without credit card EMIs',
    horizonBadge: '1–3 Yrs',
    amountLabel: 'Monthly travel saving or lump-sum budget',
    allowModeToggle: true,
    fields: ['amount', 'horizon'],
    quickChips: {
      monthly: [
        { label: '₹5k', value: 5000 },
        { label: '₹10k', value: 10000 },
        { label: '₹15k', value: 15000 },
        { label: '₹25k', value: 25000 },
      ],
      lump_sum: [
        { label: '₹1L', value: 100000 },
        { label: '₹2L', value: 200000 },
        { label: '₹3L', value: 300000 },
        { label: '₹5L', value: 500000 },
      ],
    },
    defaults: {
      mode: 'monthly',
      amount: 10000,
      horizonYears: 2,
      age: 32,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: ['strat_1yr_td_snowball', 'single_sch_td_2yr', 'single_sch_td_1yr', 'single_sch_posa'],
    callout:
      'Monthly savers earn 7.08% effective yield with 1-Yr TD Snowball (one TD matures every month from Month 13); lump sums fit 2-Yr TD (7.00% p.a.).',
  },
  {
    id: 'first_bike',
    tabId: 'quick_goals',
    icon: 'Bike',
    title: 'First Bike / Scooter',
    subtitle: 'Save for full cash purchase or big downpayment',
    horizonBadge: '1–3 Yrs',
    amountLabel: 'Monthly saving or lump sum',
    allowModeToggle: true,
    fields: ['amount', 'horizon'],
    quickChips: {
      monthly: [
        { label: '₹3k', value: 3000 },
        { label: '₹5k', value: 5000 },
        { label: '₹8k', value: 8000 },
        { label: '₹12k', value: 12000 },
      ],
      lump_sum: [
        { label: '₹75k', value: 75000 },
        { label: '₹1.2L', value: 120000 },
        { label: '₹2L', value: 200000 },
        { label: '₹3L', value: 300000 },
      ],
    },
    defaults: {
      mode: 'monthly',
      amount: 6000,
      horizonYears: 2,
      age: 25,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: ['strat_1yr_td_snowball', 'single_sch_td_2yr', 'single_sch_td_3yr', 'single_sch_td_1yr'],
    callout:
      'Avoids 11%–15% two-wheeler loans and keeps funds free of the 3-year RD lock-in.',
  },
  {
    id: 'emergency_buffer',
    tabId: 'quick_goals',
    icon: 'LifeBuoy',
    title: 'Emergency & Safety Cash Buffer',
    subtitle: '6 months of household expenses earning sovereign yield',
    horizonBadge: 'Anytime Access',
    amountLabel: 'Emergency reserve amount',
    allowModeToggle: true,
    fields: ['amount'],
    quickChips: {
      lump_sum: [
        { label: '₹2L', value: 200000 },
        { label: '₹4L', value: 400000 },
        { label: '₹6L', value: 600000 },
        { label: '₹10L', value: 1000000 },
      ],
      monthly: [
        { label: '₹5k', value: 5000 },
        { label: '₹10k', value: 10000 },
        { label: '₹15k', value: 15000 },
        { label: '₹25k', value: 25000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 400000,
      horizonYears: 5,
      age: 35,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_td_barbell_ladder',
      'strat_medical_buffer',
      'strat_1yr_td_snowball',
      'single_sch_posa',
    ],
    callout:
      'Splits your reserve across 1, 2, 3 & 5-Yr TDs so 25% matures every 12 months while POSA holds immediate cash.',
  },

  // ======================== TAB 2: BIG PURCHASES & LOANS (3–7 YRS) ========================
  {
    id: 'own_marriage',
    tabId: 'big_purchases',
    icon: 'HeartHandshake',
    title: 'Own Marriage / Wedding Fund',
    subtitle: 'Fixed-date corpus with advance-deposit rebate boost',
    horizonBadge: '3–5 Yrs',
    amountLabel: 'Monthly saving or lump-sum budget',
    allowModeToggle: true,
    fields: ['amount', 'horizon'],
    quickChips: {
      monthly: [
        { label: '₹10k', value: 10000 },
        { label: '₹15k', value: 15000 },
        { label: '₹25k', value: 25000 },
        { label: '₹40k', value: 40000 },
      ],
      lump_sum: [
        { label: '₹3L', value: 300000 },
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹15L', value: 1500000 },
      ],
    },
    defaults: {
      mode: 'monthly',
      amount: 15000,
      horizonYears: 5,
      age: 26,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_rd_advance_rebate',
      'single_sch_nsc',
      'payout_rd_sch_td_5yr_',
      'single_sch_rd_5yr',
    ],
    callout:
      'Paying 12 RD installments upfront earns the statutory ₹40 per ₹100 rebate; lump sums compound cleanly at 7.70% in 5-Yr NSC.',
  },
  {
    id: 'first_car',
    tabId: 'big_purchases',
    icon: 'Car',
    title: 'First Car / Car Upgrade (Zero-EMI)',
    subtitle: 'Grow a lump sum or monthly fund to skip 9% car loans',
    horizonBadge: '5 Yrs',
    amountLabel: 'Lump sum or monthly deposit',
    allowModeToggle: true,
    fields: ['amount'],
    quickChips: {
      lump_sum: [
        { label: '₹3L', value: 300000 },
        { label: '₹5L', value: 500000 },
        { label: '₹8L', value: 800000 },
        { label: '₹12L', value: 1200000 },
      ],
      monthly: [
        { label: '₹10k', value: 10000 },
        { label: '₹15k', value: 15000 },
        { label: '₹20k', value: 20000 },
        { label: '₹30k', value: 30000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 500000,
      horizonYears: 5,
      age: 34,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'payout_rd_sch_td_5yr_',
      'single_sch_nsc',
      'strat_rd_advance_rebate',
      'strat_1yr_td_snowball',
    ],
    callout:
      '5-Yr TD → 5-Yr RD sweeps yearly interest into compounding RD deposits, growing ₹5L to ~₹7.29L in 5 years while keeping principal intact.',
  },
  {
    id: 'home_downpayment',
    tabId: 'big_purchases',
    icon: 'Home',
    title: 'Home Downpayment / Renovation',
    subtitle: 'Build a guaranteed 20% downpayment with 80C benefit',
    horizonBadge: '5 Yrs',
    amountLabel: 'Available lump sum or monthly saving',
    allowModeToggle: true,
    fields: ['amount'],
    quickChips: {
      lump_sum: [
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹15L', value: 1500000 },
        { label: '₹25L', value: 2500000 },
      ],
      monthly: [
        { label: '₹15k', value: 15000 },
        { label: '₹25k', value: 25000 },
        { label: '₹40k', value: 40000 },
        { label: '₹60k', value: 60000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 1000000,
      horizonYears: 5,
      age: 35,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'payout_rd_sch_td_5yr_',
      'combo3_',
      'single_sch_nsc',
      'strat_rd_advance_rebate',
    ],
    callout:
      'Combines sovereign principal safety with Old Regime Section 123 (formerly 80C) tax deductions on 5-Yr TD & NSC up to ₹1.5L/FY.',
  },
  {
    id: 'loan_offset',
    tabId: 'big_purchases',
    icon: 'Scale',
    title: 'Offset a Loan EMI / Prepayment Fund',
    subtitle: 'Ease monthly EMI pressure or build a 5-yr prepayment bullet',
    horizonBadge: '5 Yrs',
    amountLabel: 'Lump sum available alongside your loan',
    allowModeToggle: false,
    fields: ['amount', 'loanContext'],
    quickChips: {
      lump_sum: [
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹15L', value: 1500000 },
        { label: '₹25L', value: 2500000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 1500000,
      horizonYears: 5,
      age: 36,
      goal: 'monthly_income',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_loan_emi_offset',
      'payout_rd_sch_td_5yr_',
      'single_sch_nsc',
      'rolling_sch_td_5yr',
    ],
    callout:
      'Routes MIS + 5-Yr TD payouts directly into your EMI bank account via ECS (Form ECS-I) while keeping your emergency liquidity intact.',
  },
  {
    id: 'small_business',
    tabId: 'big_purchases',
    icon: 'Store',
    title: 'Small Business / Shop Seed Fund',
    subtitle: 'Pledgeable sovereign collateral + annual liquidity',
    horizonBadge: '3–5 Yrs',
    amountLabel: 'Capital available to park',
    allowModeToggle: false,
    fields: ['amount'],
    quickChips: {
      lump_sum: [
        { label: '₹3L', value: 300000 },
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹20L', value: 2000000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 500000,
      horizonYears: 5,
      age: 35,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'single_sch_nsc',
      'strat_td_barbell_ladder',
      'strat_nsc_80c_loop',
      'single_sch_td_5yr',
    ],
    callout:
      '5-Yr NSC (Form-3 pledge) and Time Deposits can be pledged to scheduled banks for working-capital overdrafts without breaking compounding.',
  },

  // ======================== TAB 3: CHILDREN, HEALTH & FAMILY ========================
  {
    id: 'daughter_future',
    tabId: 'children_family',
    icon: 'GraduationCap',
    title: 'Daughter’s Education & Marriage',
    subtitle: '8.20% EEE tax-free Sukanya Samriddhi + PPF vault',
    horizonBadge: '15–21 Yrs',
    amountLabel: 'Monthly or lump-sum allocation',
    allowModeToggle: true,
    fields: ['amount', 'childAge', 'profile'],
    quickChips: {
      monthly: [
        { label: '₹5k', value: 5000 },
        { label: '₹12.5k', value: 12500 },
        { label: '₹25k', value: 25000 },
        { label: '₹35k', value: 35000 },
      ],
      lump_sum: [
        { label: '₹1.5L', value: 150000 },
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹20L', value: 2000000 },
      ],
    },
    defaults: {
      mode: 'monthly',
      amount: 12500,
      horizonYears: 21,
      age: 34,
      goal: 'child_milestone',
      childType: 'girl_under_10',
      childAge: 3,
    },
    recommendedPrefixes: [
      'child_stack_',
      'td_eee_sch_td_5yr_sch_ssa',
      'single_sch_ssa',
      'strat_child_waiver_shield_',
    ],
    callout:
      'SSA accepts deposits for 15 years (max ₹1.5L/FY) and compounds completely tax-free up to Year 21; pairs with Bal Jeevan Bima parent-waiver cover.',
  },
  {
    id: 'boy_future',
    tabId: 'children_family',
    icon: 'Backpack',
    title: 'Boy’s Higher Education & Marriage',
    subtitle: 'Tax-free PPF + 115-month KVP doubler + child cover',
    horizonBadge: '10–20 Yrs',
    amountLabel: 'Monthly saving or lump-sum investment',
    allowModeToggle: true,
    fields: ['amount', 'horizon', 'profile'],
    quickChips: {
      monthly: [
        { label: '₹5k', value: 5000 },
        { label: '₹12.5k', value: 12500 },
        { label: '₹20k', value: 20000 },
        { label: '₹30k', value: 30000 },
      ],
      lump_sum: [
        { label: '₹3L', value: 300000 },
        { label: '₹6L', value: 600000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹15L', value: 1500000 },
      ],
    },
    defaults: {
      mode: 'monthly',
      amount: 12500,
      horizonYears: 15,
      age: 34,
      goal: 'child_milestone',
      childType: 'boy',
      childAge: 5,
    },
    recommendedPrefixes: [
      'strat_child_waiver_shield_',
      'td_eee_sch_td_5yr_sch_ppf',
      'strat_kvp_staggered_core',
      'single_sch_ppf',
    ],
    callout:
      'Since SSA is exclusively for a girl child under 10, parents of a son get the highest sovereign growth via PPF (7.1% EEE) + KVP (doubles in 115 months).',
  },
  {
    id: 'college_fees',
    tabId: 'children_family',
    icon: 'BookOpen',
    title: 'Child’s College / Coaching Fees',
    subtitle: '4 staggered NSCs maturing in College Years 1, 2, 3 & 4',
    horizonBadge: '5–8 Yrs',
    amountLabel: 'Total 4-year tuition budget (lump sum) or monthly saving',
    allowModeToggle: true,
    fields: ['amount'],
    quickChips: {
      lump_sum: [
        { label: '₹4L', value: 400000 },
        { label: '₹8L', value: 800000 },
        { label: '₹12L', value: 1200000 },
        { label: '₹20L', value: 2000000 },
      ],
      monthly: [
        { label: '₹10k', value: 10000 },
        { label: '₹15k', value: 15000 },
        { label: '₹25k', value: 25000 },
        { label: '₹40k', value: 40000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 800000,
      horizonYears: 8,
      age: 40,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_college_nsc_escalator',
      'payout_rd_sch_td_5yr_',
      'single_sch_nsc',
      'strat_rd_advance_rebate',
    ],
    callout:
      'Ideal when your child is in Classes 7–10: one 5-Yr NSC matures every year across all 4 years of college tuition.',
  },
  {
    id: 'medical_buffer',
    tabId: 'children_family',
    icon: 'HeartPulse',
    title: 'Healthcare Buffer (Beyond Insurance)',
    subtitle: 'Cover consumables, 10%–30% co-pays, OPD & deductibles',
    horizonBadge: 'Liquid / 5 Yrs',
    amountLabel: 'Dedicated medical reserve amount',
    allowModeToggle: false,
    fields: ['amount', 'age'],
    quickChips: {
      lump_sum: [
        { label: '₹3L', value: 300000 },
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹15L', value: 1500000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 300000,
      horizonYears: 5,
      age: 38,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_medical_buffer',
      'strat_td_barbell_ladder',
      'strat_zero_tds_senior',
      'single_sch_posa',
    ],
    callout:
      'Under Age 60: combines instant POSA liquidity + 1-Yr TD (exitable after 6 mos) for hospital discharge bills & super top-up deductibles. Age 60+: SCSS + MIS funds monthly medicines & co-pays.',
  },
  {
    id: 'newly_married',
    tabId: 'children_family',
    icon: 'Users',
    title: 'Newly Married Couple Protection',
    subtitle: 'Joint life cover for both spouses funded by MIS interest',
    horizonBadge: '5–10 Yrs',
    amountLabel: 'Couple’s lump sum or monthly budget',
    allowModeToggle: true,
    fields: ['amount', 'age', 'profile'],
    quickChips: {
      lump_sum: [
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹15L', value: 1500000 },
        { label: '₹20L', value: 2000000 },
      ],
      monthly: [
        { label: '₹5k', value: 5000 },
        { label: '₹10k', value: 10000 },
        { label: '₹15k', value: 15000 },
        { label: '₹25k', value: 25000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 1000000,
      horizonYears: 10,
      age: 30,
      goal: 'savings_plus_cover',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_spouse_dual_shield',
      'td_cover_bridge_',
      'cover_',
      'insurance_',
    ],
    callout:
      'Joint MIS (up to ₹15L) pays monthly interest that funds PLI Yugal Suraksha covering both spouses while keeping your deposit intact.',
  },

  // ======================== TAB 4: INCOME, LAND & RETIREMENT ========================
  {
    id: 'second_income',
    tabId: 'income_retirement',
    icon: 'Wallet',
    title: 'Second Monthly Income (Any Age)',
    subtitle: 'Guaranteed monthly cashflow from sovereign deposits',
    horizonBadge: '5 Yrs',
    amountLabel: 'One-time corpus to generate monthly income',
    allowModeToggle: false,
    fields: ['amount', 'age'],
    quickChips: {
      lump_sum: [
        { label: '₹6L', value: 600000 },
        { label: '₹9L', value: 900000 },
        { label: '₹12L', value: 1200000 },
        { label: '₹24L', value: 2400000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 1200000,
      horizonYears: 5,
      age: 40,
      goal: 'monthly_income',
      childType: 'none',
    },
    recommendedPrefixes: ['rolling_sch_td_5yr', 'single_sch_mis', 'combo2_sch_mis_', 'strat_loan_emi_offset'],
    callout:
      '12-Month Rolling 5-Yr TD delivers 7.71% effective annual yield paid out every month from Month 13 onward (beats MIS 7.40% with zero ₹9L cap).',
  },
  {
    id: 'land_house',
    tabId: 'income_retirement',
    icon: 'Landmark',
    title: 'Buying Land / Building a House',
    subtitle: 'Double lump-sum capital in 115 months or feed tax-free PPF',
    horizonBadge: '10–15 Yrs',
    amountLabel: 'Lump sum to compound long-term',
    allowModeToggle: false,
    fields: ['amount', 'horizon'],
    quickChips: {
      lump_sum: [
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹15L', value: 1500000 },
        { label: '₹25L', value: 2500000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 1000000,
      horizonYears: 10,
      age: 36,
      goal: 'highest_return',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_kvp_staggered_core',
      'td_eee_sch_td_5yr_sch_ppf',
      'single_sch_kvp',
      'payout_rd_sch_td_5yr_',
    ],
    callout:
      '3-Tranche KVP doubles your corpus in 115 months (~9.5 yrs) while staggering 3 tranches 10 months apart for periodic early-exit or pledge access.',
  },
  {
    id: 'private_retirement',
    tabId: 'income_retirement',
    icon: 'Sunrise',
    title: 'Private-Sector Retirement (No Pension)',
    subtitle: 'Build tax-free PPF corpus, then activate Age-60 waterfall',
    horizonBadge: '15–30 Yrs',
    amountLabel: 'Monthly saving or lump sum',
    allowModeToggle: true,
    fields: ['amount', 'age'],
    quickChips: {
      monthly: [
        { label: '₹5k', value: 5000 },
        { label: '₹10k', value: 10000 },
        { label: '₹12.5k', value: 12500 },
        { label: '₹25k', value: 25000 },
      ],
      lump_sum: [
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹15L', value: 1500000 },
        { label: '₹25L', value: 2500000 },
      ],
    },
    defaults: {
      mode: 'monthly',
      amount: 12500,
      horizonYears: 20,
      age: 35,
      goal: 'retirement_pension',
      childType: 'none',
    },
    recommendedPrefixes: [
      'retirement_bridge_',
      'strat_ppf_taxfree_pension',
      'td_eee_sch_td_5yr_sch_ppf',
      'single_sch_ppf',
    ],
    callout:
      'Grows tax-free in PPF up to age 60, then deploys strictly within statutory caps: first ₹30L → SCSS (8.2%), next ₹9L → MIS (7.4%), overflow → 5-Yr TD.',
  },
  {
    id: 'parents_pension',
    tabId: 'income_retirement',
    icon: 'Award',
    title: 'Parents’ Monthly Pension (Age 60+)',
    subtitle: 'Zero-TDS sweet spot (₹12.15L SCSS) up to ₹75L+ couple shield',
    horizonBadge: '5 Yrs (Extendable)',
    amountLabel: 'Retirement corpus to deploy',
    allowModeToggle: false,
    fields: ['amount', 'age'],
    quickChips: {
      lump_sum: [
        { label: '₹15L', value: 1500000 },
        { label: '₹30L', value: 3000000 },
        { label: '₹45L', value: 4500000 },
        { label: '₹75L', value: 7500000 },
      ],
    },
    defaults: {
      mode: 'lump_sum',
      amount: 3000000,
      horizonYears: 5,
      age: 62,
      goal: 'monthly_income',
      childType: 'none',
    },
    recommendedPrefixes: [
      'strat_zero_tds_senior',
      'senior_stack_',
      'strat_couple_pension_vault',
      'single_sch_scss',
    ],
    callout:
      'Keeps single-senior SCSS under ₹12.15L for zero automatic TDS (< ₹1,00,000/FY) or scales to ₹75L+ across two separate spouse SCSS accounts + Joint MIS.',
  },
];

export function getLifeGoalById(id) {
  return LIFE_GOALS.find((g) => g.id === id) || null;
}

export function getLifeGoalMatchPriority(planId, lifeGoalId) {
  const goal = getLifeGoalById(lifeGoalId);
  if (!goal || !Array.isArray(goal.recommendedPrefixes) || !planId) return -1;
  const pid = String(planId);
  for (let i = 0; i < goal.recommendedPrefixes.length; i += 1) {
    const prefix = goal.recommendedPrefixes[i];
    if (pid === prefix || pid.startsWith(prefix)) {
      return i;
    }
  }
  return -1;
}
