/**
 * Initial published strategy guides for the moneyfollows.com Blog (/blog).
 * Covers all 21 National Small Savings and PLI/RPLI strategies in plain English,
 * bidirectionally linked to planner strategy IDs and calculator presets.
 */

export const BLOG_CATEGORIES = [
  'All',
  'Ladders & Combos',
  'Senior Income',
  'Tax-Free & PPF',
  'Child & Family',
  'Savings + Cover',
];

export const INITIAL_BLOG_POSTS = [
  {
    id: 'post_td_to_rd_combo',
    slug: '5-year-td-to-rd-compounding-combo',
    title: '5-Year TD → 5-Year RD Combo (With 12-Month Advance Discount)',
    subtitle: 'How to stop annual Time Deposit interest from sitting idle and earn extra quarterly compounding.',
    category: 'Ladders & Combos',
    readTime: '5 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['payout_rd_sch_td_5yr_', 'strat_rd_advance_rebate'],
    calculatorPreset: {
      mode: 'lump_sum',
      amount: 500000,
      horizonYears: 5,
      age: 35,
      goal: 'highest_return',
      childType: 'none',
    },
    summary:
      'A 5-Year Time Deposit pays 7.50% p.a. (compounded quarterly), but credits interest once a year into your POSB account where it earns only 4.00%. Routing that yearly interest into a 5-Year RD via Standing Instruction—or a 12-month advance deposit for the ₹40/₹100 rebate—turns simple payouts into a compounding engine.',
    workedExample: {
      headline: '₹5,00,000 Lump Sum over 5 Years',
      deposit: '₹5,00,000 once in 5-Year TD (7.50% p.a.)',
      annualFlow: '₹38,568/year interest lands in POSB → funds ₹3,320/mo 5-Yr RD (12-mo advance cost ₹38,512)',
      outcome: '₹5,00,000 TD principal + ₹2,36,935 RD maturity = ₹7,36,935 total',
    },
    sections: [
      {
        heading: 'Why Standalone Time Deposits Leave Money on the Table',
        body: 'When you open a 5-Year Time Deposit (TD), interest is calculated every quarter but paid out once a year into your linked Post Office Savings Account (POSB). If you do not reinvest that yearly payout, it sits in POSB at 4.00% instead of compounding at 6.70%+.',
        bullets: [
          '5-Year TD earns ₹38,568 per year on ₹5,00,000 (7.71% effective annual yield).',
          'Without reinvesting, your 5-year total is ₹6,92,840.',
          'By sweeping each payout into a 5-Year PORD, your interest starts earning quarterly-compounded interest.',
        ],
      },
      {
        heading: 'How to Do It Step by Step',
        body: 'You can set this up using either a monthly Standing Instruction from POSB or the 12-month advance RD deposit option.',
        bullets: [
          'Step 1: Open a 5-Year Time Deposit of your lump sum (e.g., ₹5,00,000) linked to your POSB account.',
          'Step 2: When the ₹38,568 annual interest credits to POSB, open a 5-Year PORD of ₹3,320/month and pay 12 months in advance (net ₹38,512 after the statutory ₹40 per ₹100 rebate).',
          'Step 3: Repeat once a year for 5 years. If you prefer automatic monthly debits instead, open a ₹3,210/month RD with a Standing Instruction from POSB.',
          'Step 4: Collect your original ₹5,00,000 TD principal at Year 5 (extendable up to 2 times) plus the full 5-Year RD maturity.',
        ],
      },
      {
        heading: 'Important Statutory Rules to Remember',
        body: 'Know the lock-in and extension boundaries before starting so you never face an unexpected penalty.',
        bullets: [
          'RD advance-deposit lock-in: Under National Savings Recurring Deposit Scheme, 2019, premature RD closure is not allowed while an advance-deposit period is still running.',
          'TD extension limit: A Time Deposit account can be extended a maximum of 2 times after initial maturity.',
          'RD denomination must be in multiples of ₹10; interest is taxable as per your income slab.',
        ],
      },
    ],
    requirements: [
      'Active Post Office Savings Account (POSB / POSA) for automatic interest credit and Standing Instruction',
      'KYC documents (Aadhaar, PAN) and Nominee details',
      'Minimum ₹1,000 for TD (multiples of ₹100) and ₹100/month for RD (multiples of ₹10)',
    ],
  },
  {
    id: 'post_td_ladders_snowball',
    slug: '12-month-rolling-td-monthly-income',
    title: '12-Month Rolling TD, 1-Year Snowball & TD Barbell Ladders',
    subtitle: 'Three practical Time Deposit ladders for monthly cashflow, snowball compounding, and penalty-free yearly liquidity.',
    category: 'Ladders & Combos',
    readTime: '6 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['rolling_', 'strat_1yr_td_snowball', 'strat_td_barbell_ladder'],
    calculatorPreset: {
      mode: 'monthly',
      amount: 10000,
      horizonYears: 5,
      age: 35,
      goal: 'monthly_income',
      childType: 'none',
    },
    summary:
      'Time Deposits normally pay interest once a year—not monthly. By staggering 12 TDs across 12 months (Rolling Ladder), reinvesting maturing 1-Yr TDs every month (Snowball Ladder), or splitting a lump sum across 1/2/3/5-Yr TDs (Barbell Ladder), you unlock monthly cashflow and built-in liquidity.',
    workedExample: {
      headline: '₹10,000/month in 1-Year TD Snowball over 5 Years',
      deposit: '₹10,000 every month for 60 months (₹6,00,000 total invested)',
      annualFlow: 'From Month 13, each maturing 1-Yr TD + 6.90% interest + fresh ₹10,000 opens a larger TD',
      outcome: 'Monthly TD grows past ₹58,000; ~₹7,40,000+ total with penalty-free exit every month',
    },
    sections: [
      {
        heading: '1. The 12-Month Rolling 5-Yr TD (DIY Monthly Income)',
        body: 'Open one 5-Year Time Deposit every month for 12 consecutive months. Because each TD pays annual interest 12 months after opening, Deposit #1 pays in Month 13, Deposit #2 in Month 14, and so on—giving you 7.50% (quarterly compounded) paid out monthly into POSB.',
        bullets: [
          'Link all 12 TDs to a single POSB account so payouts land in one place.',
          'Each TD account can be extended up to 2 times (15 years max per account).',
          'Beats MIS (7.40% simple) on effective yield once Month 13 starts.',
        ],
      },
      {
        heading: '2. The 1-Year TD Monthly Snowball Ladder',
        body: 'Ideal if you save monthly and want penalty-free access to a full chunk of cash every single month after Year 1.',
        bullets: [
          'Months 1–12: Open one 1-Year TD (6.90% p.a.) each month.',
          'Month 13 onward: Take the matured principal + interest + your fresh monthly saving, round down to ₹100, and open a bigger 1-Year TD.',
          'Whenever you need money, simply stop adding fresh cash and collect the next maturing TD with zero penalty.',
        ],
      },
      {
        heading: '3. The TD Barbell Ladder (1-Yr + 2-Yr + 3-Yr + 5-Yr)',
        body: 'Instead of locking a lump sum for 5 years, split it equally into four deposits (1, 2, 3, and 5 years). One quarter unlocks naturally every year; roll maturing tranches into 5-Year TDs at 7.50% if you do not need the cash.',
        bullets: [
          'Minimum ₹4,000 total (₹1,000 per deposit).',
          'All four TDs remain pledgeable as bank loan collateral.',
        ],
      },
    ],
    requirements: [
      'Active Post Office Savings Account (POSB / POSA) with e-banking recommended',
      'KYC documents (Aadhaar, PAN) and Nominee details',
      'Each TD account is capped at 2 extensions under National Savings Time Deposit Scheme, 2019',
    ],
  },
  {
    id: 'post_td_endowment_bridge',
    slug: 'td-to-endowment-cover-bridge',
    title: '5-Year TD → PLI/RPLI Endowment Bridge (5 & 10-Year Windows)',
    subtitle: 'Why only Endowment policies—not Whole Life—fit a 5- or 10-year Time Deposit interest bridge, plus age-based maturity rules.',
    category: 'Savings + Cover',
    readTime: '6 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['td_cover_bridge_'],
    calculatorPreset: {
      mode: 'lump_sum',
      amount: 500000,
      horizonYears: 5,
      age: 38,
      goal: 'savings_plus_cover',
      childType: 'none',
    },
    summary:
      'Keep your lump sum safe in a 5-Year Time Deposit and use its yearly interest to pay the premium of an eligible PLI Endowment (Santosh) or RPLI Endowment (Gram Santosh) policy. Your original deposit stays untouched while your family gets life cover from Day 1.',
    workedExample: {
      headline: 'Age 38 · ₹5,00,000 in 5-Yr TD → PLI Santosh',
      deposit: '₹5,00,000 once in 5-Year TD (max 2 extensions = 15 yrs)',
      annualFlow: '₹38,568/year TD interest pays the annual PLI Santosh premium',
      outcome: 'Nearest eligible maturity age: 45 (7 yrs away) · Min Sum Assured ₹20,000 (PLI) / ₹10,000 (RPLI)',
    },
    sections: [
      {
        heading: 'Why Endowment Policies Fit—and Whole Life (Suraksha) Does Not',
        body: 'Whole Life Assurance (Suraksha / Gram Suraksha) runs until age 80, whereas a Time Deposit account can only be extended twice (maximum 15 years on a 5-Yr TD). Pairing a short 5- or 10-year TD with a whole-life policy creates a structural mismatch.',
        bullets: [
          'Endowment Assurance (Santosh / Gram Santosh) matures at pre-selected ages: 35, 40, 45, 50, 55, 58, or 60 (minimum 5-year term).',
          'At age 38, your nearest eligible maturity age is 45 (7 years away), fitting cleanly inside a single 5-Year TD + 1 extension.',
          'Savings returns and insurance bonuses are strictly separate: declared bonuses (e.g., ₹52 per ₹1,000 SA/yr for PLI Santosh) are illustrative and announced annually (not guaranteed).',
        ],
      },
      {
        heading: 'How to Do It Step by Step',
        body: 'Follow these three steps after confirming your eligibility under Post Office Life Insurance Rules, 2011.',
        bullets: [
          'Step 1: Open a 5-Year Time Deposit with your lump sum and link it to your POSB account.',
          'Step 2: Check your eligibility for PLI Santosh (Graduate/Diploma, Govt/PSU, NSE/BSE listed company, recognized professionals) or RPLI Gram Santosh (rural residents).',
          'Step 3: Choose your Sum Assured (minimum ₹20,000 for PLI / ₹10,000 for RPLI) and nearest eligible maturity age, then pay the annual premium using your yearly TD interest.',
        ],
      },
    ],
    requirements: [
      'Active Post Office Savings Account (POSB / POSA)',
      'Entry age 19–55 years; qualifying profile under Post Office Life Insurance Rules, 2011',
      'KYC documents (Aadhaar, PAN), basic health declaration/medical check (if above non-medical limit), and Nominee details',
    ],
  },
  {
    id: 'post_senior_income_blueprint',
    slug: 'zero-tds-senior-income-stack',
    title: 'Senior Income Blueprint: SCSS + MIS + Zero-TDS Sweet Spot & ₹75L Couple Vault',
    subtitle: 'How senior citizens can structure ₹12.15L to ₹75L+ for steady monthly/quarterly cashflow while minimizing TDS friction.',
    category: 'Senior Income',
    readTime: '6 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['senior_stack_', 'strat_zero_tds_senior', 'strat_couple_pension_vault'],
    calculatorPreset: {
      mode: 'lump_sum',
      amount: 4500000,
      horizonYears: 5,
      age: 62,
      goal: 'monthly_income',
      childType: 'none',
    },
    summary:
      'Senior Citizens’ Savings Scheme (8.20% p.a., quarterly payout) is capped at ₹30L per person, and MIS (7.40% p.a., monthly payout) is capped at ₹9L single / ₹15L joint. Layering them smartly—and knowing the ₹1,00,000 senior TDS threshold—maximizes safe retirement cashflow.',
    workedExample: {
      headline: 'Zero-TDS Sweet Spot (₹21.15L) vs. Couple’s ₹75L Vault',
      deposit: '₹12.15L SCSS (₹99,630/yr — under ₹1L TDS) + ₹9L MIS (no TDS)',
      annualFlow: 'Or for a 60+ couple: 2 × ₹30L SCSS + ₹15L Joint MIS = ₹75L deployed',
      outcome: 'Up to ~₹50,250/month equivalent across two PANs with sovereign safety',
    },
    sections: [
      {
        heading: '1. The Zero-TDS Senior Sweet Spot',
        body: 'For senior citizens, TDS on small savings interest triggers above ₹1,00,000 per financial year on SCSS. Putting ₹12,15,000 in SCSS yields ₹99,630/year—just below the automatic TDS cutoff—while MIS (up to ₹9L single) has no TDS deducted at source.',
        bullets: [
          'SCSS pays quarterly (April, July, October, January) directly into POSB.',
          'MIS pays every month into POSB, smoothing household bills.',
          'Any surplus above SCSS + MIS caps goes cleanly into uncapped 5-Year TD (7.50% p.a.).',
        ],
      },
      {
        heading: '2. Couple’s ₹75L Pension Vault',
        body: 'If both spouses independently meet SCSS eligibility (age 60+ or qualifying retirement), each spouse can hold up to ₹30,00,000 in SCSS plus a Joint MIS of ₹15,00,000.',
        bullets: [
          'Remember attribution rules: In a joint SCSS with spouse, the full balance counts toward the first holder’s ₹30L cap—so open two separate SCSS accounts (one with each spouse as first holder).',
          'In Joint MIS, the ₹15L deposit splits equally (₹7.5L each) toward each spouse’s ₹9L individual limit.',
          'Splitting income across two PANs lowers overall household tax liability.',
        ],
      },
    ],
    requirements: [
      'Age 60+ (or 55–60 retired civilian / 50–60 retired defence personnel under SCSS rules)',
      'SCSS can be opened at a Post Office or designated bank; MIS requires an active Post Office Savings Account (POSB / POSA)',
      'KYC documents (Aadhaar, PAN) and Nominee details',
    ],
  },
  {
    id: 'post_ppf_taxfree_pension',
    slug: 'ppf-15-year-tax-free-pension',
    title: 'PPF After 15 Years: Tax-Free Pension Extension & Yearly TD → PPF Feeder',
    subtitle: 'Turn your 15-year PPF corpus into a tax-free annual withdrawal stream—or fund PPF automatically using 5-Year TD interest.',
    category: 'Tax-Free & PPF',
    readTime: '5 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['strat_ppf_taxfree_pension', 'td_eee_sch_td_5yr_sch_ppf', 'retirement_bridge_sch_ppf_'],
    calculatorPreset: {
      mode: 'lump_sum',
      amount: 1500000,
      horizonYears: 15,
      age: 35,
      goal: 'tax_saving',
      childType: 'none',
    },
    summary:
      'Public Provident Fund (7.10% p.a., EEE tax-free) does not have to be closed at Year 15. Extending it in 5-year blocks without fresh deposits lets you withdraw the yearly interest completely tax-free—equivalent to a 10%+ pre-tax bank FD for someone in the 30% tax slab.',
    workedExample: {
      headline: '₹1,50,000/yr PPF for 15 Years → Tax-Free Annual Income',
      deposit: '₹22.5L deposited over 15 yrs (or funded via ₹20L 5-Yr TD annual interest)',
      annualFlow: 'At Year 15, corpus reaches ~₹40.68L; Year 16+ earns ~₹2.89L/yr tax-free',
      outcome: 'Withdraw ~₹2.89L once a year tax-free while your ₹40.68L stays intact',
    },
    sections: [
      {
        heading: 'The April 1–5 Deposit Rule',
        body: 'PPF calculates interest on the lowest balance between the 5th and the end of each month. Depositing your yearly contribution between April 1 and April 5 earns interest for all 12 months of the financial year.',
        bullets: [
          'Maximum combined deposit across your own PPF and any minor PPF you guard is ₹1,50,000 per financial year.',
          'Joint PPF accounts are not permitted.',
        ],
      },
      {
        heading: 'Pairing 5-Year TD → Yearly PPF Feeder',
        body: 'If you have a lump sum (e.g., ₹15L–₹20L), park it in a 5-Year Time Deposit (extendable up to 2 times = 15 years) and transfer the yearly TD interest from POSB into your PPF every April 1–5.',
        bullets: [
          'Your original lump sum remains intact in the TD.',
          'Every rupee moved into PPF compounds completely tax-free (EEE).',
        ],
      },
    ],
    requirements: [
      'Indian Resident individual (no joint accounts for PPF)',
      'Active Post Office Savings Account (POSB / POSA) or linked bank account',
      'KYC documents (Aadhaar, PAN) and Nominee details',
    ],
  },
  {
    id: 'post_nsc_80c_college_ladder',
    slug: 'self-funding-80c-nsc-loop',
    title: 'Self-Funding 80C Loop & College Fee Escalator (5-Year NSC Ladders)',
    subtitle: 'How buying one 5-Year NSC every year creates a self-funding tax-saving loop or matches 4 years of college tuition automatically.',
    category: 'Ladders & Combos',
    readTime: '5 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['strat_nsc_80c_loop', 'strat_college_nsc_escalator'],
    calculatorPreset: {
      mode: 'lump_sum',
      amount: 150000,
      horizonYears: 10,
      age: 35,
      goal: 'tax_saving',
      childType: 'none',
    },
    summary:
      'National Savings Certificate (VIII Issue) pays 7.70% p.a. compounded annually over a fixed 5-year term with no upper deposit limit. Because NSC has no routine premature exit, staggering one certificate per year turns that fixed 5-year lock-in into a precision maturity schedule.',
    workedExample: {
      headline: '₹1,50,000/year NSC Loop (Years 1–5)',
      deposit: 'Invest ₹1,50,000/yr for 5 years only (₹7.5L total fresh salary used)',
      annualFlow: 'From Year 6, each maturing NSC pays ₹2,17,355 → reinvest ₹1.5L, keep ₹67,355 cash',
      outcome: 'Continue claiming Section 80C (Old Regime) from Year 6 onward with zero fresh cash',
    },
    sections: [
      {
        heading: 'How the Self-Funding 80C Loop Works',
        body: 'Buy one 5-Year NSC of ₹1,50,000 every year for 5 consecutive years. Starting Year 6, your Year-1 NSC matures for ₹2,17,355. Roll ₹1,50,000 straight into a new 5-Year NSC and pocket the ₹67,355 profit.',
        bullets: [
          'First 4 years of accrued NSC interest are deemed reinvested and eligible under Section 80C (Old Tax Regime).',
          'Final 5th-year interest is taxable as per your slab.',
          'Works equally well as a College Fee Escalator: buy 4 NSCs when your child is in Classes 7–10 so one matures every year in College Years 1–4.',
        ],
      },
      {
        heading: 'Liquidity Note: Pledging Instead of Early Closure',
        body: 'Unlike TD or KVP, NSC cannot be closed early for ordinary cash needs (only narrow exceptions like death of holder or court order). However, NSC can be pledged to a bank as collateral under Form-3 if you ever need an emergency loan.',
        bullets: [
          'No maximum investment cap; minimum ₹1,000 in multiples of ₹100.',
        ],
      },
    ],
    requirements: [
      'Active Savings Account (Post Office POSB or Designated Bank branch) for automatic maturity credit',
      'KYC documents (Aadhaar, PAN) and Nominee details',
      'Old Tax Regime required if claiming Section 80C deduction',
    ],
  },
  {
    id: 'post_kvp_staggered_core',
    slug: 'kvp-3-tranche-liquidity-ladder',
    title: '3-Tranche KVP Staggered Doubling Ladder & Collateral Guide',
    subtitle: 'Double your lump sum in 115 months while keeping staggered 2.5-year early-exit and bank loan gates open.',
    category: 'Ladders & Combos',
    readTime: '4 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['strat_kvp_staggered_core'],
    calculatorPreset: {
      mode: 'lump_sum',
      amount: 600000,
      horizonYears: 10,
      age: 35,
      goal: 'highest_return',
      childType: 'none',
    },
    summary:
      'Kisan Vikas Patra (7.50% p.a., compounded annually) doubles your money in 115 months (9 years, 7 months) with no maximum limit. Splitting a lump sum into 3 equal KVPs spaced 10 months apart keeps one tranche crossing the 2.5-year early-encashment gate every 10 months.',
    workedExample: {
      headline: '₹6,00,000 Split into 3 × ₹2,00,000 KVPs',
      deposit: '₹2L today, ₹2L in Month 10, ₹2L in Month 20',
      annualFlow: 'Each tranche becomes encashable after 30 months (2.5 yrs) or pledgeable anytime',
      outcome: 'Each ₹2L doubles to ₹4L at 115 months → ₹12,00,000 total',
    },
    sections: [
      {
        heading: 'When KVP Makes Sense',
        body: 'KVP has no Section 80C benefit and interest is taxable per slab, so it shines after your ₹1.5L tax-free caps (PPF/SSA) are full and you want a simple, uncapped doubling instrument.',
        bullets: [
          'Minimum ₹1,000 in multiples of ₹100; no upper limit.',
          'Can be pledged as collateral to a bank for a loan.',
          'Premature encashment is allowed after 2 years and 6 months at notified reduced rates.',
        ],
      },
    ],
    requirements: [
      'Active Savings Account (Post Office POSB or Designated Bank branch)',
      'KYC documents (Aadhaar, PAN) and Nominee details',
      'Minimum ₹3,000 total for 3 equal tranches',
    ],
  },
  {
    id: 'post_child_education_shield',
    slug: 'girl-child-ssa-ppf-protection-shield',
    title: 'Child Education Blueprint: SSA + PPF Stack & Bal Jeevan Bima Waiver Shield',
    subtitle: 'Combine India’s highest tax-free rate (8.20% SSA) with PPF and parent premium-waiver life cover.',
    category: 'Child & Family',
    readTime: '6 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['child_stack_', 'strat_child_waiver_shield_', 'td_eee_sch_td_5yr_sch_ssa'],
    calculatorPreset: {
      mode: 'monthly',
      amount: 15000,
      horizonYears: 15,
      age: 35,
      goal: 'child_milestone',
      childType: 'girl_under_10',
    },
    summary:
      'Sukanya Samriddhi Account (SSA) offers 8.20% p.a. completely tax-free (EEE) for a girl child below age 10. Pairing SSA with parent PPF (7.10% EEE) and Bal Jeevan Bima (which waives future child premiums if the parent passes away) builds a resilient education fund.',
    workedExample: {
      headline: 'Girl Child Under 10 · ₹15,000/month Combined Plan',
      deposit: '₹12,500/mo in SSA (₹1.5L/yr cap) + ₹2,500/mo in PPF or Bal Jeevan Bima',
      annualFlow: 'Deposits run for 15 yrs in SSA; account compounds tax-free until Year 21',
      outcome: 'Up to 50% withdrawable for higher education after age 18 or passing Class 10',
    },
    sections: [
      {
        heading: '1. Dual Tax-Free Cap Stack (SSA + PPF + Overflow)',
        body: 'Because SSA is capped at ₹1,50,000/FY per girl child, families saving more than ₹12,500/month can fill SSA first, then fill the parent’s own PPF (another ₹1,50,000/FY tax-free), and put any overflow into 5-Year RD or TD.',
        bullets: [
          'SSA is strictly for a girl child below 10 years of age (max 2 girls per family, with twin/triplet exceptions).',
          'For a boy child, start with PPF (7.10% EEE) + staggered 5-Year NSCs for college milestones.',
        ],
      },
      {
        heading: '2. Adding Bal Jeevan Bima (Parent Premium-Waiver Safety Net)',
        body: 'Bal Jeevan Bima (under PLI or RPLI) covers children aged 5–20 with no medical exam required for the child. If the parent policyholder passes away, all future child premiums are waived while the child still receives full maturity plus declared bonuses (illustrative, not guaranteed).',
        bullets: [
          'Parent must hold an active PLI/RPLI policy and be ≤ 45 years old at entry.',
          'Maximum child Sum Assured is ₹3,00,000 or the parent’s Sum Assured, whichever is lower.',
        ],
      },
    ],
    requirements: [
      'Girl child below 10 years of age with birth certificate (for SSA)',
      'Child aged 5–20 and parent ≤ 45 with active PLI/RPLI policy (for Bal Jeevan Bima)',
      'Active Savings Account (Post Office POSB or Designated Bank for SSA/PPF; Post Office for Bal Jeevan Bima), Parent KYC (Aadhaar, PAN), and Nominee details',
    ],
  },
  {
    id: 'post_spouse_dual_shield',
    slug: 'spouse-dual-shield-joint-mis-yugal',
    title: 'Spouse Dual-Shield: Joint MIS → PLI Yugal Suraksha Joint Life Cover',
    subtitle: 'Use monthly interest from a Joint MIS account to protect both spouses under a single endowment policy.',
    category: 'Savings + Cover',
    readTime: '5 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['strat_spouse_dual_shield'],
    calculatorPreset: {
      mode: 'lump_sum',
      amount: 1000000,
      horizonYears: 5,
      age: 35,
      goal: 'savings_plus_cover',
      childType: 'none',
    },
    summary:
      'A Joint Monthly Income Account (MIS) allows up to ₹15,00,000 and pays 7.40% p.a. every month into POSB. Routing that monthly payout into PLI Yugal Suraksha (Joint Life Endowment Assurance) covers both spouses under one policy while keeping your MIS deposit intact.',
    workedExample: {
      headline: '₹10,00,000 Joint MIS → PLI Yugal Suraksha',
      deposit: '₹10,00,000 in Joint MIS (7.40% p.a.)',
      annualFlow: '₹6,167/month MIS interest lands in POSB → funds Yugal Suraksha joint premium',
      outcome: 'Original ₹10,00,000 returns at Year 5 + joint life cover (illustrative bonus ₹52/₹1k SA/yr)',
    },
    sections: [
      {
        heading: 'Key Eligibility Rules for Yugal Suraksha',
        body: 'Only one spouse needs to meet PLI eligibility under Post Office Life Insurance Rules, 2011, making this an accessible joint cover for families.',
        bullets: [
          'Both spouses must be aged 21–45 years at entry; minimum term 5 years, maximum 20 years.',
          'Minimum Sum Assured is ₹20,000 (up to ₹50,00,000).',
          'Policy loan is available after 3 years; bonuses are declared annually and are illustrative (not guaranteed).',
        ],
      },
    ],
    requirements: [
      'Active Post Office Savings Account (POSB / POSA)',
      'Both spouses aged 21–45 years; at least one spouse eligible under PLI Rules, 2011',
      'KYC documents (Aadhaar, PAN for both spouses), health details, and Nominee details',
    ],
  },
  {
    id: 'post_cap_overflow_combos',
    slug: 'cap-overflow-multi-scheme-combos',
    title: 'Never Leave Money Idle: Cap-Overflow 2-Scheme & 3-Scheme Combinations',
    subtitle: 'How to pair capped high-yield schemes (PPF, SSA, MIS, SCSS) with uncapped schemes (5-Yr TD, NSC, KVP) cleanly.',
    category: 'Ladders & Combos',
    readTime: '4 min read',
    updatedAt: '2026-11-29',
    published: true,
    linkedStrategyPrefixes: ['combo2_', 'combo3_'],
    calculatorPreset: {
      mode: 'lump_sum',
      amount: 1200000,
      horizonYears: 5,
      age: 35,
      goal: 'highest_return',
      childType: 'none',
    },
    summary:
      'Many savers hit the statutory ceiling on PPF (₹1.5L/FY), MIS (₹9L single), or SCSS (₹30L) and leave the leftover money sitting in a 3% bank savings account. A Cap-Overflow Combo automatically fills your highest-priority capped scheme first and puts every remaining rupee into the best uncapped Government scheme.',
    workedExample: {
      headline: '₹12,00,000 Lump Sum: MIS (₹9L Cap) + 5-Year TD (₹3L Overflow)',
      deposit: '₹9,00,000 in MIS (7.40% monthly) + ₹3,00,000 in 5-Yr TD (7.50% quarterly)',
      annualFlow: '₹5,550/month from MIS + ₹23,141/year from 5-Yr TD into POSB',
      outcome: '100% of ₹12,00,000 deployed at 7.40%–7.71% effective annual yield',
    },
    sections: [
      {
        heading: 'How to Build Your Own Multi-Scheme Mix',
        body: 'Use the Smart Return Maximizer to see automatic Cap-Overflow suggestions, or open Create Own Strategy to test any custom 2-, 3-, or 4-scheme mix with live statutory cap warnings.',
        bullets: [
          'Always check whether a cap is annual (PPF/SSA: ₹1.5L per financial year) or total balance (MIS: ₹9L single / ₹15L joint; SCSS: ₹30L).',
          'Uncapped schemes (1/2/3/5-Yr TD, 5-Yr RD, NSC, KVP) accept any surplus above ₹1,000.',
        ],
      },
    ],
    requirements: [
      'Active Post Office Savings Account (POSB / POSA)',
      'KYC documents (Aadhaar, PAN) and Nominee details',
    ],
  },
];


const PLAYBOOK_ENRICHMENTS = {
  post_td_to_rd_combo: {
    comparisonHook: {
      baselineLabel: 'Normal 5-Yr TD (Interest Idle in POSB)',
      baselineValue: '₹6,92,840',
      strategyLabel: '5-Yr TD → 5-Yr RD Combo (12-Mo Advance)',
      strategyValue: '₹7,36,935',
      extraGainText: '+₹44,095 extra',
      note: 'Same ₹5,00,000 deposit, same Government safety—just stopping yearly interest from sitting idle.',
    },
    fitProfile: {
      bestFor: [
        'You have a lump sum (₹1L+) you will not need for 5 years',
        'You want to beat standalone 5-Yr TD and Bank FDs with zero market risk',
        'You do not need the yearly interest for monthly household expenses',
      ],
      skipIf: [
        'You need regular monthly cashflow right now (use MIS or 12-Month Rolling TD instead)',
        'You might need to break the deposit before 3 years (RD advance lock-in applies)',
      ],
    },
    cashflowNodes: [
      { step: '1. Principal', label: '5-Yr Time Deposit', amount: '₹5,00,000', sub: '7.50% p.a. (quarterly)' },
      { step: '2. Yearly Payout', label: 'POSB Account', amount: '₹38,568 / yr', sub: 'Auto-credited once a year' },
      { step: '3. Compounding', label: '5-Yr PORD (6.70%)', amount: '₹3,320 / mo', sub: '12-mo advance: ₹38,512' },
    ],
    ledgerRows: [
      { year: 'Day 1', action: 'Open 5-Yr TD', inflow: '₹5,00,000 deposited', balance: 'TD Principal: ₹5,00,000' },
      { year: 'Year 1', action: 'TD Interest → 12-Mo RD Advance', inflow: '₹38,568 → ₹38,512 to RD', balance: '12 RD installments paid' },
      { year: 'Year 2', action: 'TD Interest → 12-Mo RD Advance', inflow: '₹38,568 → ₹38,512 to RD', balance: '24 RD installments paid' },
      { year: 'Year 3', action: 'TD Interest → 12-Mo RD Advance', inflow: '₹38,568 → ₹38,512 to RD', balance: '36 RD installments paid' },
      { year: 'Year 4', action: 'TD Interest → 12-Mo RD Advance', inflow: '₹38,568 → ₹38,512 to RD', balance: '48 RD installments paid' },
      { year: 'Year 5–6', action: 'TD + RD Mature', inflow: '₹5,00,000 + ₹2,36,935', balance: 'Total: ₹7,36,935' },
    ],
    executionSteps: [
      {
        timing: 'Day 1',
        title: 'Open 5-Year Time Deposit Linked to POSB',
        detail: 'Deposit ₹5,00,000 into a 5-Year TD and link your Post Office Savings Account (POSB) so yearly interest arrives automatically.',
        counterTip: 'Ask to link your POSB account on the TD form so annual interest never sits unclaimed at 0%.',
      },
      {
        timing: 'End of Year 1',
        title: 'Open 5-Year RD & Pay 12 Months in Advance',
        detail: 'When ₹38,568 lands in POSB, open a ₹3,320/month 5-Year PORD and deposit 12 installments together (net ₹38,512 after the ₹1,328 rebate).',
        counterTip: 'Say: "Please open a 5-Year RD of ₹3,320/month and process a 12-month advance deposit with rebate."',
      },
      {
        timing: 'Years 2 to 5',
        title: 'Repeat Yearly (or Use Monthly Standing Instruction)',
        detail: 'Each year when TD interest credits, pay the next 12 RD installments in advance. Prefer zero effort? Open a ₹3,210/month RD with a monthly Standing Instruction from POSB (maturity ₹7,29,084).',
        counterTip: 'Set a yearly phone reminder 3 days after your TD anniversary date.',
      },
      {
        timing: 'At Maturity',
        title: 'Collect Principal + Grown RD Corpus',
        detail: 'Withdraw your ₹5,00,000 TD at Year 5 (or extend up to 2 times) and collect ₹2,36,935 when your 5-Year RD completes 60 months.',
        counterTip: 'Keep your passbook/e-banking interest certificates for ITR filing.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'RD Advance-Deposit Lock-In',
        detail: 'Under National Savings Recurring Deposit Scheme, 2019, you cannot prematurely close an RD while an advance-deposit period is still running—even after 3 years.',
      },
      {
        title: 'Maximum 2 Extensions on TD',
        detail: 'A single 5-Year Time Deposit account can be extended only twice after initial maturity (15 years max per account).',
      },
      {
        title: 'Interest Is Taxable Per Slab',
        detail: 'Both TD and RD interest are taxable as per your income-tax slab. 5-Yr TD principal qualifies for Section 80C under the Old Tax Regime.',
      },
    ],
    faqs: [
      {
        q: 'Why does the RD finish in Year 6 if the TD is 5 years?',
        a: 'Because a 5-Year TD pays its first annual interest at the end of Year 1. Opening the 5-Year RD with that first payout means 5 yearly advance deposits carry the RD from Year 1 to Year 6.',
      },
      {
        q: 'What if I want automatic monthly debits instead of visiting once a year?',
        a: 'Open a ₹3,210/month 5-Year RD and submit a Standing Instruction from your POSB account. You skip the advance rebate, but still earn ₹7,29,084 (+₹36,244 over standalone TD) completely hands-free.',
      },
      {
        q: 'Is TDS deducted on 5-Year TD or RD interest?',
        a: 'No automatic TDS is deducted on Post Office TD or RD interest for general citizens, though you must still report the interest in your Income Tax Return.',
      },
    ],
  },

  post_td_ladders_snowball: {
    comparisonHook: {
      baselineLabel: 'Idle Bank Savings (3.00% p.a.)',
      baselineValue: '₹6,47,000',
      strategyLabel: '1-Yr TD Monthly Snowball (₹10k/mo × 5 Yrs)',
      strategyValue: '₹7,40,000+',
      extraGainText: '+₹93,000+ extra',
      note: 'Plus one full Time Deposit matures penalty-free every single month after Year 1.',
    },
    fitProfile: {
      bestFor: [
        'Monthly savers who want penalty-free access to cash every month after Year 1',
        'Income seekers who want 7.50% (quarterly) paid monthly via 12 staggered 5-Yr TDs',
        'Emergency fund builders who dislike 5-year lock-ins',
      ],
      skipIf: [
        'You want zero monthly action and prefer a single set-and-forget 5-Year RD',
        'Your monthly slice is below ₹1,000 (minimum TD size is ₹1,000)',
      ],
    },
    cashflowNodes: [
      { step: '1. Months 1–12', label: '12 Monthly TDs', amount: '₹10,000 / mo', sub: 'One new TD every month' },
      { step: '2. Month 13+', label: 'POSB Credit', amount: 'Principal + 6.9%', sub: 'Maturing TD lands monthly' },
      { step: '3. Snowball', label: 'Bigger New TD', amount: 'Up to ₹58k+/mo', sub: 'Round down to ₹100' },
    ],
    ledgerRows: [
      { year: 'Year 1', action: 'Open 12 × ₹10,000 1-Yr TDs', inflow: '₹1,20,000 total invested', balance: '12 active TDs' },
      { year: 'Year 2', action: 'Roll matured TD + ₹10k monthly', inflow: 'Each new TD ~₹20,700', balance: 'Zero-penalty monthly exit' },
      { year: 'Year 3', action: 'Roll matured TD + ₹10k monthly', inflow: 'Each new TD ~₹32,100', balance: 'Compounding accelerates' },
      { year: 'Year 4', action: 'Roll matured TD + ₹10k monthly', inflow: 'Each new TD ~₹44,400', balance: 'High liquidity buffer' },
      { year: 'Year 5', action: 'Roll matured TD + ₹10k monthly', inflow: 'Each new TD ~₹57,500', balance: 'Total ~₹7,40,000+' },
    ],
    executionSteps: [
      {
        timing: 'Months 1–12',
        title: 'Open One 1-Year TD Every Month',
        detail: 'Deposit ₹10,000 (or your chosen monthly amount, min ₹1,000 in multiples of ₹100) into a 1-Year TD on the same date every month.',
        counterTip: 'Activate POSB e-banking so opening and renewing monthly TDs takes 60 seconds from home.',
      },
      {
        timing: 'Month 13 Onward',
        title: 'Combine Matured TD + Fresh Saving',
        detail: 'When Deposit #1 matures into POSB with interest, add your fresh monthly saving, round down to the nearest ₹100, and open a new 1-Year TD.',
        counterTip: 'Any leftover ₹1–₹99 stays safely in POSB and rolls into next month.',
      },
      {
        timing: 'Any Emergency',
        title: 'Pause & Collect Penalty-Free Cash',
        detail: 'Need money? Simply do not reinvest the next maturing TD—you get full principal + full interest with zero premature penalty.',
        counterTip: 'For the 12-Month Rolling 5-Yr TD variant, keep all 12 TDs running so 1 yearly interest payout arrives every month.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'Max 2 Extensions Per TD Account',
        detail: 'Under National Savings Time Deposit Scheme, 2019, an individual TD account can only be extended twice. Opening a fresh TD each cycle resets cleanly.',
      },
      {
        title: 'Multiples of ₹100 Only',
        detail: 'Time Deposits must be in multiples of ₹100 (minimum ₹1,000). Odd rupee interest stays in POSB.',
      },
    ],
    faqs: [
      {
        q: 'Is managing 12 Time Deposits hard?',
        a: 'With POSB e-banking or mobile banking, it takes 1–2 minutes once a month on a fixed calendar date.',
      },
      {
        q: 'Should I use 1-Year TDs (Snowball) or 5-Year TDs (Rolling)?',
        a: 'Use 1-Year TDs if you want penalty-free access to your principal every month. Use 5-Year TDs (7.50% p.a.) if you want higher monthly interest income from Month 13 onward.',
      },
    ],
  },

  post_td_endowment_bridge: {
    comparisonHook: {
      baselineLabel: 'Paying Insurance Premium From Salary',
      baselineValue: 'Monthly Cash Outflow',
      strategyLabel: '5-Yr TD Yearly Interest → PLI/RPLI Endowment',
      strategyValue: 'Principal 100% Intact',
      extraGainText: 'Self-Funded Life Cover',
      note: 'Your ₹5,00,000 TD deposit stays untouched while its ₹38,568/year interest funds your Endowment policy.',
    },
    fitProfile: {
      bestFor: [
        'Savers aged 19–55 eligible for PLI (Santosh) or RPLI (Gram Santosh)',
        'Lump-sum holders who want family life cover without touching monthly salary',
        '5-year or 10-year planning windows matching your nearest endowment maturity age',
      ],
      skipIf: [
        'You want Whole Life cover (Suraksha runs to age 80 and does not match a 5- or 10-year TD)',
        'You are over age 55 (past maximum entry age for Endowment Assurance)',
      ],
    },
    cashflowNodes: [
      { step: '1. Core Asset', label: '5-Yr Time Deposit', amount: '₹5,00,000', sub: 'Max 2 extensions (15 yrs)' },
      { step: '2. Yearly Interest', label: 'POSB Account', amount: '₹38,568 / yr', sub: 'Pays annual policy premium' },
      { step: '3. Protection', label: 'PLI/RPLI Endowment', amount: 'Min ₹20k / ₹10k SA', sub: 'Age 38 → Matures Age 45' },
    ],
    ledgerRows: [
      { year: 'Day 1 (Age 38)', action: 'Open 5-Yr TD + Apply Santosh', inflow: '₹5,00,000 in TD', balance: 'Life cover active on approval' },
      { year: 'Years 1–5', action: 'TD Interest → Annual Premium', inflow: '₹38,568/yr funds policy', balance: 'TD Principal intact; bonus accrues' },
      { year: 'Year 5', action: 'Extend 5-Yr TD Once', inflow: '1 of 2 TD extensions used', balance: 'Continues funding until Age 45' },
      { year: 'Year 7 (Age 45)', action: 'Endowment Matures', inflow: 'Sum Assured + Declared Bonus*', balance: 'Original ₹5L TD still yours' },
    ],
    executionSteps: [
      {
        timing: 'Step 1 · Day 1',
        title: 'Open 5-Year TD Linked to POSB',
        detail: 'Deposit your lump sum into a 5-Year Time Deposit (7.50% p.a.) linked to POSB so annual interest credits automatically.',
        counterTip: 'Check your TD anniversary date so you can align your annual policy premium due date.',
      },
      {
        timing: 'Step 2 · Eligibility',
        title: 'Confirm PLI / RPLI Endowment Eligibility',
        detail: 'PLI Santosh covers Graduates/Diploma holders, Govt/PSU staff, NSE/BSE listed company employees, and recognized professionals. Rural residents qualify for RPLI Gram Santosh.',
        counterTip: 'Endowment maturity ages are 35, 40, 45, 50, 55, 58, or 60 (minimum 5-year term). At age 38, nearest maturity is age 45.',
      },
      {
        timing: 'Step 3 · Yearly Funding',
        title: 'Pay Annual Premium From Yearly TD Interest',
        detail: 'Use your yearly TD interest from POSB to pay the annual policy premium (paying 12 months in advance earns a statutory rebate).',
        counterTip: 'Keep TD and insurance receipts separate for Section 80C / 10(10D) tax review.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'Bonuses Are Illustrative, Not Guaranteed',
        detail: 'PLI/RPLI reversionary bonuses (e.g., ₹52 per ₹1,000 SA/yr for PLI Santosh) are declared annually and are not fixed like deposit interest.',
      },
      {
        title: 'Why Whole Life (Suraksha) Is Excluded Here',
        detail: 'Suraksha runs until age 80, while a single TD account can only be extended twice (15 yrs max). Only defined-term Endowment policies fit 5- or 10-year TD bridges.',
      },
      {
        title: 'Loan & Surrender Waiting Periods',
        detail: 'Policy loan is allowed after 3 years; surrender is allowed after 3 years, but bonus on reduced paid-up value applies only after 5 years.',
      },
    ],
    faqs: [
      {
        q: 'What is the minimum Sum Assured for PLI and RPLI Endowment?',
        a: 'Minimum Sum Assured is ₹20,000 for PLI (Santosh) up to ₹50,00,000, and ₹10,000 for RPLI (Gram Santosh) up to ₹10,00,000.',
      },
      {
        q: 'Can I pay the policy premium yearly instead of monthly?',
        a: 'Yes. Paying 12 months in advance aligns directly with your annual TD interest payout and earns a small advance-payment rebate.',
      },
    ],
  },

  post_senior_income_blueprint: {
    comparisonHook: {
      baselineLabel: 'Standard Senior Bank FD (~7.00% + TDS)',
      baselineValue: '₹26,250/mo (less TDS)',
      strategyLabel: 'SCSS (8.20%) + MIS (7.40%) Stack',
      strategyValue: '₹30,300/mo+ (Zero-TDS Option)',
      extraGainText: '+₹48,600+/yr extra',
      note: 'Structuring SCSS at ₹12.15L keeps yearly interest at ₹99,630—just under the ₹1,00,000 senior TDS trigger.',
    },
    fitProfile: {
      bestFor: [
        'Senior citizens (age 60+) seeking maximum safe quarterly & monthly income',
        'Retired couples (both 60+) deploying ₹30L to ₹75L across two PANs',
        'Retirees who want to avoid unnecessary TDS deduction and refund delays',
      ],
      skipIf: [
        'You are below age 60 and not in an eligible retired civilian (55–60) or defence (50–60) category',
        'You prefer long-term tax-free compounding over regular cash payouts',
      ],
    },
    cashflowNodes: [
      { step: '1. High Yield', label: 'SCSS (8.20%)', amount: 'Up to ₹30L / person', sub: 'Quarterly payout to POSB' },
      { step: '2. Monthly Bills', label: 'MIS (7.40%)', amount: '₹9L Single / ₹15L Joint', sub: 'Monthly payout, no TDS' },
      { step: '3. Overflow', label: '5-Yr TD (7.50%)', amount: 'Uncapped Surplus', sub: 'Pledgeable for liquidity' },
    ],
    ledgerRows: [
      { year: 'Zero-TDS Tier', action: '₹12.15L SCSS + ₹9L MIS', inflow: '₹99,630/yr + ₹5,550/mo', balance: '₹13,853/mo eq. · ₹0 TDS' },
      { year: 'Single Max', action: '₹30L SCSS + ₹9L MIS', inflow: '₹61,500/qtr + ₹5,550/mo', balance: '₹26,050/mo eq.' },
      { year: 'Couple Vault', action: '2 × ₹30L SCSS + ₹15L Joint MIS', inflow: '₹1,23,000/qtr + ₹9,250/mo', balance: '₹50,250/mo eq. (2 PANs)' },
    ],
    executionSteps: [
      {
        timing: 'Step 1 · SCSS',
        title: 'Open SCSS First (Watch the ₹12.15L TDS Line)',
        detail: 'If avoiding automatic TDS matters, cap SCSS at ₹12,15,000 (earns ₹99,630/yr). For maximum income, fill up to ₹30,00,000 per eligible spouse.',
        counterTip: 'For couples, open two separate SCSS accounts—one with each spouse as the first holder—because joint SCSS counts 100% toward the first holder’s ₹30L cap.',
      },
      {
        timing: 'Step 2 · MIS',
        title: 'Layer MIS for Monthly Household Cash',
        detail: 'Put up to ₹9,00,000 (single) or ₹15,00,000 (joint) into MIS for automatic monthly credits to POSB with zero TDS deducted at source.',
        counterTip: 'Submit Form 15H (or Form 121 under applicable rules) in April if your total taxable income is below the exemption limit.',
      },
      {
        timing: 'Step 3 · Overflow',
        title: 'Park Surplus in 5-Year TD',
        detail: 'Any retirement corpus above ₹39L (single) or ₹75L (couple) goes into uncapped 5-Year TD at 7.50% p.a.',
        counterTip: 'Link all accounts to your POSB account so every quarterly and monthly credit lands cleanly.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'SCSS Joint Attribution Rule',
        detail: 'In a joint SCSS account with a spouse, 100% of the deposit counts toward the first holder’s ₹30L limit. Never put ₹60L under one first holder.',
      },
      {
        title: 'Premature Closure Penalties',
        detail: 'Closing SCSS before 1 year forfeits all interest; between 1–2 years deducts 1.5% of deposit; after 2 years deducts 1%.',
      },
    ],
    faqs: [
      {
        q: 'Can I extend SCSS after 5 years?',
        a: 'Yes, SCSS can be extended in 3-year blocks after maturity by submitting the extension application within 1 year of maturity.',
      },
      {
        q: 'Does MIS split the ₹15L joint limit between spouses?',
        a: 'Yes. In a Joint MIS of ₹15,00,000, ₹7,50,000 counts toward each spouse’s ₹9,00,000 personal limit.',
      },
    ],
  },

  post_ppf_taxfree_pension: {
    comparisonHook: {
      baselineLabel: 'Taxable Bank FD (7.00% in 30% Slab)',
      baselineValue: '4.90% Post-Tax',
      strategyLabel: 'PPF Post-15-Yr Extension (7.10% EEE)',
      strategyValue: '7.10% Tax-Free (10.14% Pre-Tax Eq.)',
      extraGainText: 'Zero Tax Forever',
      note: 'Extending PPF after Year 15 lets you withdraw ~₹2.89L/year completely tax-free while your ₹40.68L corpus stays intact.',
    },
    fitProfile: {
      bestFor: [
        'Salaried and self-employed savers in the 20% or 30% tax bracket',
        'Long-term planners with a 15-year+ horizon building a tax-free retirement floor',
        'Lump-sum holders who want 5-Yr TD interest to auto-fund PPF every April',
      ],
      skipIf: [
        'You need full liquidity within 5 years (PPF has a 15-year initial maturity)',
        'You already contribute ₹1,50,000/FY across your own and minor PPF accounts',
      ],
    },
    cashflowNodes: [
      { step: '1. Years 1–15', label: 'PPF (April 1–5)', amount: '₹1,50,000 / yr', sub: 'Or funded by ₹20L 5-Yr TD' },
      { step: '2. Year 15', label: 'Extend 5 Yrs', amount: '~₹40.68 Lakh', sub: 'Without fresh deposits' },
      { step: '3. Year 16+', label: 'Tax-Free Income', amount: '~₹2.89L / yr', sub: '1 withdrawal per FY, 0% tax' },
    ],
    ledgerRows: [
      { year: 'Years 1–5', action: 'Deposit ₹1.5L every April 1–5', inflow: '₹7.50L invested', balance: '~₹9.25L tax-free' },
      { year: 'Years 6–10', action: 'Continue ₹1.5L/yr', inflow: '₹15.00L invested', balance: '~₹22.25L tax-free' },
      { year: 'Years 11–15', action: 'Complete 15-Yr term', inflow: '₹22.50L invested', balance: '~₹40.68L tax-free' },
      { year: 'Year 16+', action: 'Extend without contribution', inflow: '₹0 new money needed', balance: 'Withdraw ~₹2.89L/yr tax-free' },
    ],
    executionSteps: [
      {
        timing: 'Every April 1–5',
        title: 'Deposit Before the 5th of April',
        detail: 'PPF calculates monthly interest on the lowest balance between the 5th and end of the month. Depositing between April 1 and April 5 earns full-year interest.',
        counterTip: 'If using the 5-Yr TD → PPF Feeder, transfer your annual TD interest from POSB into PPF every April 1–5.',
      },
      {
        timing: 'Year 15 Maturity',
        title: 'Extend in 5-Year Blocks Without Fresh Deposits',
        detail: 'Do not close the account at Year 15. Leave it open under the "extension without contribution" option.',
        counterTip: 'You can make one withdrawal of any amount per financial year completely tax-free.',
      },
      {
        timing: 'Year 16 Onward',
        title: 'Withdraw Yearly Interest Tax-Free',
        detail: 'Withdraw only the ~7.10% yearly interest (~₹2.89L on a ₹40.68L corpus) once a year so your base corpus stays intact.',
        counterTip: 'Keep PPF passbook/statement records cleanly separated from taxable FDs.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'Strict ₹1,50,000 Combined FY Cap',
        detail: 'The ₹1,50,000/FY limit is shared across your own PPF account and any minor PPF account where you are guardian. Excess deposits earn 0% interest.',
      },
      {
        title: 'No Joint PPF Accounts',
        detail: 'PPF can only be opened in an individual name (joint accounts are not permitted).',
      },
    ],
    faqs: [
      {
        q: 'Can I withdraw before 15 years in an emergency?',
        a: 'Partial withdrawals are permitted from the 7th financial year onward, and a PPF loan is available between the 3rd and 6th financial year.',
      },
      {
        q: 'Is PPF interest still tax-free under the New Tax Regime?',
        a: 'Yes. While Section 80C deduction on deposits applies only under the Old Tax Regime, PPF interest and maturity remain 100% tax-free under both regimes.',
      },
    ],
  },

  post_nsc_80c_college_ladder: {
    comparisonHook: {
      baselineLabel: 'Investing ₹1.5L Fresh Salary Every Year (10 Yrs)',
      baselineValue: '₹15,00,000 Out of Pocket',
      strategyLabel: 'Self-Funding 5-Yr NSC Loop (Years 1–5 Only)',
      strategyValue: '₹7,50,000 Out of Pocket + ₹67k/yr Cash',
      extraGainText: 'Self-Funds From Year 6',
      note: 'After Year 5, maturing NSCs pay for your new ₹1.5L 80C investment AND hand you ₹67,355 profit every year.',
    },
    fitProfile: {
      bestFor: [
        'Old Tax Regime taxpayers seeking Section 80C without a 15-year PPF lock-in',
        'Parents planning exact 4-year college tuition payouts (Classes 7–10 → College Years 1–4)',
        'Savers who want a higher rate (7.70% compounded annually) than 5-Yr TD (7.50%)',
      ],
      skipIf: [
        'You might need voluntary premature cash withdrawal before 5 years (NSC has no routine early exit)',
      ],
    },
    cashflowNodes: [
      { step: '1. Years 1–5', label: '1 NSC / Year', amount: '₹1,50,000 / yr', sub: '7.70% annual compounding' },
      { step: '2. Year 6+', label: 'NSC Matures', amount: '₹2,17,355 / yr', sub: 'Credits to POSB account' },
      { step: '3. Auto-Loop', label: 'Roll + Profit', amount: '₹1.5L + ₹67,355', sub: 'New 80C + Cash surplus' },
    ],
    ledgerRows: [
      { year: 'Year 1–5', action: 'Buy 1 NSC of ₹1.5L each year', inflow: '₹7,50,000 total out of pocket', balance: '5 active NSCs laddered' },
      { year: 'Year 6', action: 'Year-1 NSC matures at ₹2,17,355', inflow: 'Roll ₹1.5L → New NSC', balance: 'Keep ₹67,355 cash profit' },
      { year: 'Year 7+', action: 'Repeat every year automatically', inflow: '₹0 fresh salary needed', balance: '₹67,355/yr surplus continues' },
    ],
    executionSteps: [
      {
        timing: 'Years 1 to 5',
        title: 'Open One 5-Year NSC Every Year',
        detail: 'Buy a 5-Year NSC (VIII Issue) of ₹1,50,000 (or your college fee slice) once a year for 5 consecutive years.',
        counterTip: 'For the College Fee Escalator, buy 4 NSCs when your child is in Classes 7, 8, 9, and 10.',
      },
      {
        timing: 'Year 6 Onward',
        title: 'Reinvest Principal & Keep the Profit',
        detail: 'When your oldest NSC matures for ₹2,17,355 into POSB, put ₹1,50,000 into a fresh 5-Year NSC and withdraw ₹67,355 as cash profit.',
        counterTip: 'Under the Old Tax Regime, accrued interest in Years 1–4 is also deemed reinvested for Section 80C.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'No Routine Premature Withdrawal',
        detail: 'NSC cannot be encashed early for ordinary cash needs (only death of holder, forfeiture by a Gazetted Officer pledgee, or court order).',
      },
      {
        title: 'Emergency Liquidity via Form-3 Pledge',
        detail: 'If you ever face an emergency, you can pledge NSC certificates to a bank as collateral for a loan under Form-3.',
      },
    ],
    faqs: [
      {
        q: 'Is there any upper limit on NSC?',
        a: 'No. Minimum deposit is ₹1,000 (in multiples of ₹100) with no maximum investment cap.',
      },
    ],
  },

  post_kvp_staggered_core: {
    comparisonHook: {
      baselineLabel: 'Single ₹6L KVP (All Locked Together)',
      baselineValue: '1 Single Exit Gate',
      strategyLabel: '3-Tranche Staggered KVP (Spaced 10 Mos)',
      strategyValue: '₹12,00,000 + 3 Liquidity Gates',
      extraGainText: '2× Money + Flexibility',
      note: 'Same 115-month doubling power, but one tranche crosses the 2.5-year early-exit / loan-pledge gate every 10 months.',
    },
    fitProfile: {
      bestFor: [
        'Savers whose ₹1.5L tax-free caps (PPF/SSA) are already full',
        'Long-horizon lump sums (9–10 years) aiming for a simple guaranteed doubling',
      ],
      skipIf: [
        'You want Section 80C tax deductions (KVP has no 80C benefit and interest is taxable)',
      ],
    },
    cashflowNodes: [
      { step: '1. Month 0', label: 'KVP Tranche 1', amount: '₹2,00,000', sub: 'Doubles at Month 115' },
      { step: '2. Month 10', label: 'KVP Tranche 2', amount: '₹2,00,000', sub: 'Early exit opens Mo. 40' },
      { step: '3. Month 20', label: 'KVP Tranche 3', amount: '₹2,00,000', sub: 'Total doubles to ₹12L' },
    ],
    ledgerRows: [
      { year: 'Month 0', action: 'Open Tranche 1 (₹2L)', inflow: '₹2,00,000', balance: 'Exit/pledge open at Mo. 30' },
      { year: 'Month 10', action: 'Open Tranche 2 (₹2L)', inflow: '₹2,00,000', balance: 'Exit/pledge open at Mo. 40' },
      { year: 'Month 20', action: 'Open Tranche 3 (₹2L)', inflow: '₹2,00,000', balance: 'Exit/pledge open at Mo. 50' },
      { year: 'Year 9.5–11', action: 'All 3 Tranches Double', inflow: '3 × ₹4,00,000', balance: 'Total: ₹12,00,000' },
    ],
    executionSteps: [
      {
        timing: 'Month 0, 10, 20',
        title: 'Split Lump Sum Into 3 Equal KVPs',
        detail: 'Divide your amount into 3 equal deposits (multiples of ₹100) and open them 10 months apart (keep pending tranches in a 1-Yr TD or POSB in the meantime).',
        counterTip: 'Link all 3 KVPs to your POSB account for automatic maturity credit.',
      },
      {
        timing: 'After 2.5 Years',
        title: 'Hold to Double or Pledge Single Tranche',
        detail: 'Let all 3 double in 115 months—or pledge/encash just one tranche if you ever need emergency funds.',
        counterTip: 'Pledging to a bank avoids breaking your 7.50% compounding.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'No Section 80C & Taxable Interest',
        detail: 'KVP does not qualify for Section 80C deduction and accrued interest is taxable per your income slab.',
      },
      {
        title: '2.5-Year Lock-In',
        detail: 'Voluntary premature encashment is permitted only after 2 years and 6 months at notified reduced maturity values.',
      },
    ],
    faqs: [
      {
        q: 'How long does KVP take to double right now?',
        a: 'At the Q3 FY 2026–27 rate of 7.50% p.a. compounded annually, KVP doubles in 115 months (9 years and 7 months).',
      },
    ],
  },

  post_child_education_shield: {
    comparisonHook: {
      baselineLabel: 'Single Child Education RD (6.70% Taxable)',
      baselineValue: 'Taxable + No Waiver Cover',
      strategyLabel: 'SSA (8.20% EEE) + PPF + Bal Jeevan Bima',
      strategyValue: '8.20% Tax-Free + Waiver Shield',
      extraGainText: 'Highest Sovereign Rate',
      note: 'Combines India’s highest tax-free rate with parent premium-waiver life protection.',
    },
    fitProfile: {
      bestFor: [
        'Parents of a girl child below age 10 (unlocks 8.20% EEE Sukanya Samriddhi)',
        'Parents aged ≤ 45 with an active PLI/RPLI policy adding Bal Jeevan Bima child cover',
      ],
      skipIf: [
        'Child is a boy (use Parent PPF + 4-Year College NSC Escalator instead of SSA)',
        'Girl child is already 10 years or older (past SSA entry age)',
      ],
    },
    cashflowNodes: [
      { step: '1. Core Fund', label: 'SSA (8.20% EEE)', amount: 'Up to ₹1.5L / yr', sub: '15 yrs deposit · 21 yrs term' },
      { step: '2. Overflow', label: 'Parent PPF (7.10%)', amount: 'Up to ₹1.5L / yr', sub: 'Second tax-free bucket' },
      { step: '3. Safety Net', label: 'Bal Jeevan Bima', amount: 'Up to ₹3L SA', sub: 'Waives premiums on parent death' },
    ],
    ledgerRows: [
      { year: 'Years 1–15', action: 'Deposit ₹1.5L/yr in SSA (+ PPF/BJB)', inflow: '₹22.5L in SSA', balance: 'Compounds at 8.20% tax-free' },
      { year: 'Age 18 / Class 10', action: 'Higher Education Gate Opens', inflow: 'Up to 50% withdrawable', balance: 'Zero tax on withdrawal' },
      { year: 'Year 21', action: 'Full SSA Maturity', inflow: '~₹69L+ tax-free corpus', balance: '100% EEE exempt' },
    ],
    executionSteps: [
      {
        timing: 'Step 1 · Core',
        title: 'Open SSA Before Daughter Turns 10',
        detail: 'Open Sukanya Samriddhi Account with birth certificate and deposit up to ₹1,50,000/FY (best before April 5 each year).',
        counterTip: 'Set a monthly Standing Instruction of ₹12,500 from POSB if you prefer monthly budgeting.',
      },
      {
        timing: 'Step 2 · Overflow',
        title: 'Fill Parent PPF If Saving Above ₹12,500/mo',
        detail: 'Put extra monthly savings into the parent’s own PPF (up to ₹1,50,000/FY tax-free) so nothing sits idle.',
        counterTip: 'If eligible for PLI/RPLI and age ≤ 45, add Bal Jeevan Bima for children aged 5–20.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'Strict Girl-Child & 2-Account Limit',
        detail: 'SSA is strictly for a girl child below age 10, maximum 2 girls per family (twin/triplet exception applies).',
      },
      {
        title: 'Bal Jeevan Bima Parent Link',
        detail: 'Parent must hold an active PLI/RPLI policy and be ≤ 45 years; child Sum Assured is capped at ₹3,00,000 or parent’s Sum Assured, whichever is lower.',
      },
    ],
    faqs: [
      {
        q: 'Can I withdraw from SSA for my daughter’s college fees?',
        a: 'Yes. Up to 50% of the balance at the end of the preceding financial year can be withdrawn once she turns 18 or passes 10th standard.',
      },
    ],
  },

  post_spouse_dual_shield: {
    comparisonHook: {
      baselineLabel: 'Two Separate Policies From Salary',
      baselineValue: '2 Premiums Out of Pocket',
      strategyLabel: 'Joint MIS (7.40%) → PLI Yugal Suraksha',
      strategyValue: 'Both Spouses Covered · ₹10L Intact',
      extraGainText: 'Self-Funded Joint Cover',
      note: 'Monthly MIS payouts fund joint life cover for both spouses while keeping your ₹10L deposit untouched.',
    },
    fitProfile: {
      bestFor: [
        'Married couples aged 21–45 where at least one spouse meets PLI eligibility',
        'Families with a ₹5L–₹15L lump sum seeking principal safety + dual life cover',
      ],
      skipIf: [
        'Either spouse is over age 45 (past Yugal Suraksha entry limit)',
        'Neither spouse qualifies under PLI Rules, 2011',
      ],
    },
    cashflowNodes: [
      { step: '1. Deposit', label: 'Joint MIS (7.40%)', amount: '₹10,00,000', sub: 'Max ₹15L for Joint MIS' },
      { step: '2. Monthly Flow', label: 'POSB Account', amount: '₹6,167 / mo', sub: 'Credited monthly, no TDS' },
      { step: '3. Joint Cover', label: 'PLI Yugal Suraksha', amount: 'Both Spouses', sub: '5–20 yr term · Min ₹20k SA' },
    ],
    ledgerRows: [
      { year: 'Day 1', action: 'Open Joint MIS + Apply Yugal Suraksha', inflow: '₹10,00,000 in MIS', balance: 'Both spouses covered' },
      { year: 'Months 1–60', action: 'MIS Monthly Payout → Policy Premium', inflow: '₹6,167/mo covers premium', balance: 'Original ₹10L untouched' },
      { year: 'Year 5+', action: 'MIS Matures + Policy Continues/Matures', inflow: '₹10L back + SA + Bonus*', balance: 'Separate savings & cover' },
    ],
    executionSteps: [
      {
        timing: 'Step 1 · Joint MIS',
        title: 'Open Joint MIS Linked to POSB',
        detail: 'Deposit up to ₹15,00,000 in a Joint MIS account (7.40% p.a.) so monthly interest lands automatically in POSB.',
        counterTip: 'Only one spouse needs to meet PLI eligibility for Yugal Suraksha.',
      },
      {
        timing: 'Step 2 · Policy',
        title: 'Apply for PLI Yugal Suraksha & Align Premiums',
        detail: 'Choose a 5 to 20-year term and Sum Assured (₹20,000 to ₹50,00,000), then pay monthly or yearly premiums from your MIS interest.',
        counterTip: 'Bonus (illustrative ₹52/₹1,000 SA/yr) is declared annually and not guaranteed.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'Age Band 21–45 for Both Spouses',
        detail: 'Both spouses must be between 21 and 45 years old at policy entry, and age difference limits apply under PLI rules.',
      },
      {
        title: 'Illustrative Bonus Disclosure',
        detail: 'PLI bonuses are declared annually and are illustrative, not guaranteed. Keep MIS and insurance records separate.',
      },
    ],
    faqs: [
      {
        q: 'What happens if one spouse passes away during Yugal Suraksha?',
        a: 'Under Joint Life Endowment Assurance, the Sum Assured plus accrued bonuses is paid to the surviving spouse (subject to policy terms).',
      },
    ],
  },

  post_cap_overflow_combos: {
    comparisonHook: {
      baselineLabel: 'Surplus Left Idle in Bank Savings (3.00%)',
      baselineValue: '₹3L earns ₹9,000/yr',
      strategyLabel: 'MIS (₹9L Cap) + 5-Yr TD (₹3L Overflow)',
      strategyValue: '₹3L earns ₹23,141/yr',
      extraGainText: '+₹14,141/yr saved',
      note: 'Filling statutory caps first and routing overflow into uncapped 5-Yr TD/NSC keeps 100% of your money working.',
    },
    fitProfile: {
      bestFor: [
        'Savers investing more than ₹1.5L/yr (PPF/SSA cap), ₹9L (Single MIS cap), or ₹30L (SCSS cap)',
        'Anyone wanting 100% of their corpus earning 7.40%–7.71% instead of sitting in 3% savings',
      ],
      skipIf: [
        'Your total investment fits comfortably inside a single scheme’s limit',
      ],
    },
    cashflowNodes: [
      { step: '1. Capped Tier', label: 'Fill Cap First', amount: 'e.g. ₹9L in MIS', sub: '₹5,550/mo to POSB' },
      { step: '2. Overflow', label: 'Uncapped 5-Yr TD', amount: '₹3L Surplus', sub: '₹23,141/yr to POSB' },
      { step: '3. Unified Hub', label: 'Single POSB', amount: '100% Deployed', sub: 'Zero idle rupees' },
    ],
    ledgerRows: [
      { year: 'Tier 1 (Capped)', action: 'Fill MIS / SCSS / PPF / SSA', inflow: 'Up to statutory limit', balance: 'Captures top rate / tax perks' },
      { year: 'Tier 2 (Uncapped)', action: 'Route surplus to 5-Yr TD / NSC / KVP', inflow: 'No upper limit', balance: '7.50%–7.70% sovereign yield' },
    ],
    executionSteps: [
      {
        timing: 'Step 1 · Priority',
        title: 'Fill Your Highest-Benefit Capped Scheme First',
        detail: 'Always max out your eligible capped bucket first: SSA (8.20% EEE), SCSS (8.20%), PPF (7.10% EEE), or MIS (7.40% monthly).',
        counterTip: 'Check whether the cap is per financial year (PPF/SSA: ₹1.5L/FY) or total balance (MIS: ₹9L/₹15L; SCSS: ₹30L).',
      },
      {
        timing: 'Step 2 · Overflow',
        title: 'Move Every Leftover Rupee Into an Uncapped Scheme',
        detail: 'Put the remaining amount into 5-Year TD (7.50%), 5-Year NSC (7.70%), or KVP (7.50%) linked to the same POSB account.',
        counterTip: 'Use "Create Own Strategy" to test any custom 2-, 3-, or 4-scheme split with live cap checks.',
      },
    ],
    statutoryWarnings: [
      {
        title: 'Excess Deposits Above Statutory Caps Earn 0%',
        detail: 'Depositing above the statutory ceiling in PPF, SSA, MIS, or SCSS violates scheme rules and excess amounts do not earn scheme interest.',
      },
    ],
    faqs: [
      {
        q: 'Can I hold multiple 5-Year Time Deposits or NSCs?',
        a: 'Yes. There is no limit on the number of Time Deposit, NSC, KVP, or RD accounts an individual can open.',
      },
    ],
  },
};

for (const post of INITIAL_BLOG_POSTS) {
  const extra = PLAYBOOK_ENRICHMENTS[post.id];
  if (extra) {
    Object.assign(post, extra);
  }
}


const BLOG_LIFE_EVENTS = {
  post_td_to_rd_combo: {
    relatableName: '5-Year Goal Booster (Home Downpayment / Car Upgrade)',
    lifeEvents: [
      'Home Downpayment in 5 Years',
      'Car Upgrade / Home Renovation',
      'Deploying Annual Bonus or Maturity Money',
    ],
  },
  post_td_ladders_snowball: {
    relatableName: 'Second Salary & Monthly Emergency Buffer',
    lifeEvents: [
      'Building a Penalty-Free Emergency Fund',
      'Monthly School Fees & EMI Cushion',
      'Creating a Second Monthly Income Stream',
    ],
  },
  post_td_endowment_bridge: {
    relatableName: 'Family Protection Without Touching Monthly Salary',
    lifeEvents: [
      'Securing Young Family After Marriage or First Child',
      'Mid-Career Life Cover Using Lump-Sum Interest',
      '5-Year or 10-Year Protected Milestone Planning',
    ],
  },
  post_senior_income_blueprint: {
    relatableName: 'Parents’ Retirement Pension & Zero-TDS Cushion',
    lifeEvents: [
      'Retiring at Age 60 (Deploying PF / Gratuity)',
      'Monthly & Quarterly Household Pension for Parents',
      'Retired Couple Splitting Income Across Two PANs',
    ],
  },
  post_ppf_taxfree_pension: {
    relatableName: 'Tax-Free Retirement Pension (PPF After Year 15)',
    lifeEvents: [
      'Salaried Employee in 20%–30% Tax Slab',
      'Early Retirement Tax-Free Annual Income',
      'Converting a Lump Sum Into Tax-Free Wealth',
    ],
  },
  post_nsc_80c_college_ladder: {
    relatableName: 'Self-Funding Tax Saver & 4-Year College Tuition Plan',
    lifeEvents: [
      'Annual Section 80C Tax Planning (Old Regime)',
      'Child’s 4-Year Engineering / College Tuition Fees',
      'Fixed 5-Year Milestone Without Premature Temptation',
    ],
  },
  post_kvp_staggered_core: {
    relatableName: '10-Year Lump-Sum Wealth Doubler',
    lifeEvents: [
      'Doubling Inheritance, Land Sale, or Maturity Surplus',
      'Long-Term Uncapped Growth After Filling PPF/SSA',
      'Keeping Bank Loan Collateral Ready',
    ],
  },
  post_child_education_shield: {
    relatableName: 'Daughter’s Higher Education & Wedding Vault',
    lifeEvents: [
      'Birth of a Girl Child (Age 0–9)',
      'Daughter’s College & Higher Studies Fund',
      'Protecting Child’s Education With Parent Waiver Cover',
    ],
  },
  post_spouse_dual_shield: {
    relatableName: 'Husband-Wife Joint Life Protection Plan',
    lifeEvents: [
      'Newly Married Couples (Age 21–45)',
      'Single-Earner Household Protecting Both Spouses',
      'Using Joint Lump Sum to Self-Fund Insurance',
    ],
  },
  post_cap_overflow_combos: {
    relatableName: 'Zero-Idle Surplus Maximizer',
    lifeEvents: [
      'Investing Above ₹1.5L/FY (PPF/SSA) or ₹9L (MIS) Caps',
      'Deploying Property Sale, VRS, or Large Bonus Safely',
      'Avoiding 3% Idle Bank Savings Interest',
    ],
  },
};

for (const post of INITIAL_BLOG_POSTS) {
  const le = BLOG_LIFE_EVENTS[post.id];
  if (le) {
    post.relatableName = le.relatableName;
    post.lifeEvents = le.lifeEvents;
  }
}


const BLOG_WHERE_TO_OPEN = {
  post_td_to_rd_combo: { channel: 'post_office', label: 'Post Office Only' },
  post_td_ladders_snowball: { channel: 'post_office', label: 'Post Office Only' },
  post_td_endowment_bridge: { channel: 'post_office', label: 'Post Office Only' },
  post_senior_income_blueprint: { channel: 'mixed', label: 'Post Office + Bank (SCSS)' },
  post_ppf_taxfree_pension: { channel: 'both', label: 'Post Office & Designated Banks' },
  post_nsc_80c_college_ladder: { channel: 'both', label: 'Post Office & Designated Banks' },
  post_kvp_staggered_core: { channel: 'both', label: 'Post Office & Designated Banks' },
  post_child_education_shield: { channel: 'mixed', label: 'Post Office & Banks (SSA/PPF)' },
  post_spouse_dual_shield: { channel: 'post_office', label: 'Post Office Only' },
  post_cap_overflow_combos: { channel: 'mixed', label: 'Post Office + Bank Option' },
};

for (const post of INITIAL_BLOG_POSTS) {
  const wto = BLOG_WHERE_TO_OPEN[post.id];
  if (wto) {
    post.whereToOpen = wto;
  }
}

function isBlogGuideValidForPlan(plan, post) {
  if (!plan || !post) return false;
  const planId = String(plan.id || '');
  const slug = String(post.slug || '');
  const schemeCodes = new Set(
    (Array.isArray(plan.schemes) ? plan.schemes : []).map((s) => String(s?.code || '').toUpperCase())
  );

  // Never attach a multi-scheme combo guide to standalone single schemes
  if (planId.startsWith('single_') && slug === 'cap-overflow-multi-scheme-combos') {
    return false;
  }

  // PPF pension/feeder guide must ONLY attach to plans that actually include PPF
  if (slug === 'ppf-15-year-tax-free-pension') {
    const hasPpf = schemeCodes.has('PPF') || planId.includes('sch_ppf') || planId === 'strat_ppf_taxfree_pension';
    if (!hasPpf) return false;
  }

  // 5-Yr TD -> 5-Yr RD guide must ONLY attach to 5-Yr TD -> RD or RD advance rebate (not MIS/SCSS -> RD)
  if (slug === '5-year-td-to-rd-compounding-combo' && planId.startsWith('payout_rd_')) {
    const hasTd5 = schemeCodes.has('POTD_5YR') || planId.startsWith('payout_rd_sch_td_5yr_');
    if (!hasTd5) return false;
  }

  // 5-Yr TD -> Endowment Bridge guide must ONLY attach to td_cover_bridge_ (not standalone insurance or non-TD cover_)
  if (slug === 'td-to-endowment-cover-bridge') {
    if (planId.startsWith('insurance_') || (planId.startsWith('cover_') && !schemeCodes.has('POTD_5YR'))) {
      return false;
    }
  }

  // Child SSA/PPF guide for td_eee_ must only attach when target is SSA
  if (slug === 'girl-child-ssa-ppf-protection-shield' && planId.startsWith('td_eee_')) {
    const hasSsa = schemeCodes.has('SSA') || planId.includes('sch_ssa');
    if (!hasSsa) return false;
  }

  return true;
}

export function findBlogPostForPlan(plan, posts = INITIAL_BLOG_POSTS) {
  if (!plan || !plan.id || !Array.isArray(posts)) return null;
  const published = posts.filter((p) => p.published !== false);

  if (plan.linkedBlogSlug) {
    const direct = published.find((p) => p.slug === plan.linkedBlogSlug);
    if (direct) return direct;
  }

  const planId = String(plan.id);

  // Standalone single-scheme plans do not link to multi-scheme strategy guides unless explicitly linked
  if (planId.startsWith('single_')) return null;

  for (const post of published) {
    const prefixes = Array.isArray(post.linkedStrategyPrefixes) ? post.linkedStrategyPrefixes : [];
    for (const prefix of prefixes) {
      if (prefix && (planId === prefix || planId.startsWith(prefix))) {
        if (isBlogGuideValidForPlan(plan, post)) {
          return post;
        }
      }
    }
  }
  return null;
}
