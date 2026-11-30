/**
 * Pure strategy generator implementing all 21 statutory National Small Savings
 * and PLI/RPLI combination strategies in plain, easy-to-understand English.
 *
 * Every strategy:
 * - Respects user's mode, amount, age, horizonYears, profile unlocks, and child selection.
 * - Uses exact calculators & bank benchmarks (apples-to-apples over identical horizons).
 * - Strictly separates National Small Savings returns from illustrative PLI/RPLI bonuses
 *   (IRDAI & Ministry of Finance compliant).
 */
import {
  lumpSumMaturity,
  recurringMaturity,
  insuranceEndowmentProjection,
} from './calculators';
import { effectiveAnnualRate, effectiveReturn } from './rates';
import { bankBenchmarks, computeSmartBenchmarks } from './benchmarks';

function attachBench(plan, benchmarkInput, settings) {
  const bench = bankBenchmarks(benchmarkInput, plan.horizonMonths, settings);
  const smartBenchmarks = computeSmartBenchmarks(plan, benchmarkInput, settings);
  const deltaVsBankFd = plan.finalMaturityValue - bench.bankFdValue;
  const deltaVsBankSavings = plan.finalMaturityValue - bench.bankSavingsValue;
  const finalReqs = Array.isArray(plan.requirements) ? [...plan.requirements] : [];
  if ((plan.totalInvested || 0) > 1000000 && !finalReqs.some((r) => r.includes('High-Risk KYC'))) {
    finalReqs.push(
      'High-Risk KYC (> ₹10,00,000): Proof of Source of Funds (Bank/PO statement, last 3 yrs ITR, Sale/Gift Deed) mandatory; Re-KYC every 2 years (CBS Manual 2026)'
    );
  }
  return {
    ...plan,
    requirements: finalReqs,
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
 * Pure simulator for the 1-Year TD Monthly Snowball Ladder:
 * Open one 1-Yr TD every month; from Month 13 onward, reinvest matured principal + annual interest
 * + fresh monthly deposit (rounded down to ₹100 multiples, keeping remainder in POSA).
 */
export function simulate1YrTdSnowball(monthlyFresh, years, nominalRate = 6.9) {
  const safeYears = Math.max(2, Math.round(years));
  const totalMonths = safeYears * 12;
  const ear = effectiveAnnualRate(nominalRate, 'QUARTERLY') / 100;
  const tds = new Map();
  let carryover = 0;

  for (let m = 1; m <= totalMonths; m += 1) {
    let maturedP = 0;
    let maturedInt = 0;
    if (tds.has(m - 12)) {
      maturedP = tds.get(m - 12);
      maturedInt = Math.round(maturedP * ear);
      tds.delete(m - 12);
    }
    const available = monthlyFresh + maturedP + maturedInt + carryover;
    const newTd = Math.floor(available / 100) * 100;
    carryover = available - newTd;
    tds.set(m, newTd);
  }

  let finalMaturityValue = carryover;
  const cashflows = [];
  for (let m = 0; m < totalMonths; m += 1) {
    cashflows.push({ month: m, amount: -monthlyFresh });
  }
  for (const [mOpen, principal] of tds.entries()) {
    const payout = principal + Math.round(principal * ear);
    finalMaturityValue += payout;
    cashflows.push({ month: mOpen - 1 + 12, amount: payout });
  }
  if (carryover > 0) {
    cashflows.push({ month: totalMonths, amount: carryover });
  }

  const totalInvested = monthlyFresh * totalMonths;
  return {
    totalInvested,
    finalMaturityValue,
    totalInterest: finalMaturityValue - totalInvested,
    effectiveAnnualReturn: effectiveReturn(cashflows),
    horizonMonths: totalMonths + 11,
    lastTdSize: tds.get(totalMonths) || monthlyFresh,
    carryover,
  };
}

/**
 * Builds all eligible advanced strategies from the 21-strategy catalog.
 */
export function buildAdvancedStrategies(eligibleSavings, eligibleInsurance, input, catalog) {
  const plans = [];
  const { mode, amount, age, goal, childType, lifeGoalId = null } = input;
  const horizonYears = Number(input.horizonYears) > 0 ? Math.round(Number(input.horizonYears)) : 5;
  const horizonMonths = horizonYears * 12;
  const settings = catalog.settings;

  const findByCode = (code) =>
    eligibleSavings.find((s) => s.code === code) ||
    eligibleInsurance.find((s) => s.code === code) ||
    null;

  const td1 = findByCode('POTD_1YR');
  const td2 = findByCode('POTD_2YR');
  const td3 = findByCode('POTD_3YR');
  const td5 = findByCode('POTD_5YR');
  const rd5 = findByCode('PORD_5YR');
  const ppf = findByCode('PPF');
  const ssa = findByCode('SSA');
  const mis = findByCode('POMIS');
  const scss = findByCode('SCSS');
  const nsc = findByCode('NSC');
  const kvp = findByCode('KVP');

  const pliYugal = findByCode('PLI_YUGAL_SURAKSHA');
  const pliBal = findByCode('PLI_BAL_JEEVAN_BIMA');
  const rpliBal = findByCode('RPLI_BAL_JEEVAN_BIMA');

  // 1-Year TD Monthly Snowball Ladder (Monthly, Horizon >= 2 yrs)
  if (mode === 'monthly' && td1 && horizonYears >= 2 && amount >= (td1.min_amount || 1000)) {
    const sim = simulate1YrTdSnowball(amount, horizonYears, td1.nominal_rate);
    plans.push(
      attachBench(
        {
          id: 'strat_1yr_td_snowball',
          planType: 'Snowball Ladder',
          title: 'Emergency & Opportunity Fund (1-Yr TD Monthly Snowball)',
          lifeEvent: 'Monthly Emergency Buffer & Annual Expenses',
          schemeIds: [td1.id],
          schemes: [td1],
          category: 'Growth',
          horizonMonths: sim.horizonMonths,
          lockInMonths: 6,
          totalInvested: sim.totalInvested,
          finalMaturityValue: sim.finalMaturityValue,
          totalInterest: sim.totalInterest,
          effectiveAnnualReturn: sim.effectiveAnnualReturn,
          monthlyPayout: 0,
          monthlyPayoutPerRupee: 0,
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: [],
          taxFlags: td1.tax_flags || {},
          loanRules: td1.loan_rules,
          prematureRules: 'Every month from Month 13, one full deposit matures—so you can take cash with zero penalty anytime.',
          summary: `Open one 1-Year Time Deposit every month. From Month 13, combine each maturing deposit and its interest with your fresh monthly saving (rounded to ₹100) to grow a bigger deposit every year.`,
          timeline: [
            { stage: 'Year 1', title: 'Build 12 Deposits', detail: `Open one 1-Year TD of ₹${amount.toLocaleString('en-IN')} every month for 12 months.` },
            { stage: 'Year 2 Onward', title: 'Snowball Each Month', detail: 'Each month, a deposit matures with interest. Add your fresh saving, round to ₹100, and open a bigger 1-Year TD.' },
            { stage: `End of Yr ${horizonYears}`, title: 'Penalty-Free Exit', detail: `Your monthly deposit grows to ₹${sim.lastTdSize.toLocaleString('en-IN')}. Stop adding cash whenever you want and collect each maturing deposit.` },
          ],
          howToSteps: [
            `Open a 1-Year Time Deposit of ₹${amount.toLocaleString('en-IN')} every month for 12 months linked to your POSB account.`,
            'From Month 13, each maturing 1-Year TD deposits Principal + 6.9% quarterly-compounded interest into your POSB account.',
            `Combine that matured amount + your fresh ₹${amount.toLocaleString('en-IN')} monthly saving, round down to the nearest ₹100, and open a new 1-Year TD (your monthly deposit snowballs to ₹${sim.lastTdSize.toLocaleString('en-IN')} by Year ${horizonYears}).`,
          ],
          steps: [
            `Open a 1-Year Time Deposit of ₹${amount.toLocaleString('en-IN')} every month for 12 months linked to your POSB account.`,
            `From Month 13, reinvest each matured TD + interest + fresh ₹${amount.toLocaleString('en-IN')} (rounded to ₹100) into a new 1-Year TD.`,
          ],
          requirements: [
            'Active Single or Joint \'B\' Post Office Savings Account (Joint \'A\' is not eligible for DOP Internet/Mobile Banking under CBS Manual 2026)',
            'KYC documents (Aadhaar, PAN) and Nominee details',
            'Minimum ₹1,000 per deposit, in multiples of ₹100 (leftover ₹0–₹99 rolls over in POSB)',
          ],
          childRule: 'NONE',
        },
        { mode: 'monthly', amount, age, contributionMonths: horizonYears * 12 },
        settings
      )
    );
  }

  // Self-Funding 80C Loop (5-Year NSC Rolling Ladder)
  if (nsc && horizonYears >= 6) {
    const annualAmt = mode === 'monthly' ? Math.min(150000, amount * 12) : Math.min(150000, amount);
    if (annualAmt >= 1000) {
      const r = nsc.nominal_rate / 100;
      const singleMat = annualAmt * Math.pow(1 + r, 5);
      const yearlyCashSurplus = singleMat - annualAmt;
      const totalInvested = annualAmt * 5;
      const extraYears = horizonYears - 5;
      const finalVal = totalInvested + yearlyCashSurplus * (extraYears + 5);
      const eff = (Math.pow(finalVal / totalInvested, 1 / horizonYears) - 1) * 100;

      plans.push(
        attachBench(
          {
            id: 'strat_nsc_80c_loop',
            planType: 'Rolling Plan',
            title: 'Self-Funding Tax Saver (5-Year NSC Loop)',
            lifeEvent: 'Annual Section 80C Tax Planning',
            schemeIds: [nsc.id],
            schemes: [nsc],
            category: 'Tax-saving',
            horizonMonths,
            lockInMonths: 60,
            totalInvested,
            finalMaturityValue: finalVal,
            totalInterest: finalVal - totalInvested,
            effectiveAnnualReturn: Math.min(nsc.nominal_rate, eff),
            monthlyPayout: 0,
            monthlyPayoutPerRupee: 0,
            hasLifeCover: false,
            hasIllustrativeBonus: false,
            insuranceDetails: null,
            unlockBadges: [],
            taxFlags: nsc.tax_flags || {},
            loanRules: nsc.loan_rules,
            prematureRules: nsc.premature_rules,
            summary: `Put ₹${annualAmt.toLocaleString('en-IN')} into a 5-Year NSC every year for 5 years. From Year 6, each maturing NSC pays for your next NSC automatically and leaves you ~₹${Math.round(yearlyCashSurplus).toLocaleString('en-IN')} extra cash every year.`,
            timeline: [
              { stage: 'Years 1–5', title: 'Invest Once a Year', detail: `Put ₹${annualAmt.toLocaleString('en-IN')} into a 5-Year NSC each year (eligible for Section 80C under Old Tax Regime).` },
              { stage: 'Year 6 Onward', title: 'Loop Pays for Itself', detail: `Each maturing NSC gives ₹${Math.round(singleMat).toLocaleString('en-IN')}. Reinvest ₹${annualAmt.toLocaleString('en-IN')} and keep ~₹${Math.round(yearlyCashSurplus).toLocaleString('en-IN')} cash.` },
              { stage: `Year ${horizonYears}`, title: 'Full Corpus Intact', detail: 'Stop rolling whenever you need the money and collect each maturing certificate.' },
            ],
            howToSteps: [
              `Open a 5-Year NSC of ₹${annualAmt.toLocaleString('en-IN')} once every year for 5 consecutive years (at a Post Office or authorized bank branch).`,
              `From Year 6 onward, your oldest NSC matures at ₹${Math.round(singleMat).toLocaleString('en-IN')} into your linked savings account (POSB or Bank).`,
              `Reinvest ₹${annualAmt.toLocaleString('en-IN')} into a fresh 5-Year NSC (claiming Section 80C under Old Tax Regime without fresh salary) and keep ~₹${Math.round(yearlyCashSurplus).toLocaleString('en-IN')} cash profit every year.`,
            ],
            steps: [
              `Open a 5-Year NSC of ₹${annualAmt.toLocaleString('en-IN')} once a year for 5 years (Post Office or authorized bank).`,
              `From Year 6, roll ₹${annualAmt.toLocaleString('en-IN')} into a new NSC and keep ~₹${Math.round(yearlyCashSurplus).toLocaleString('en-IN')} profit every year.`,
            ],
            requirements: [
              'Active Savings Account (Post Office POSB or Designated Bank branch)',
              'KYC documents (Aadhaar, PAN) and Nominee details',
              'Note: NSC has no routine premature withdrawal (can be pledged as bank loan collateral under Form-3)',
            ],
            childRule: 'NONE',
          },
          { mode: 'lump_sum', amount: totalInvested, age },
          settings
        )
      );
    }
  }

  // TD Barbell Maturity Ladder (1-Yr + 2-Yr + 3-Yr + 5-Yr TDs)
  if (mode === 'lump_sum' && td1 && td2 && td3 && td5 && amount >= 4000 && horizonYears >= 5) {
    const slice = Math.floor(amount / 4 / 100) * 100;
    const totalInv = slice * 4;
    const r5 = effectiveAnnualRate(td5.nominal_rate, 'QUARTERLY') / 100;
    const b1 = slice * (1 + effectiveAnnualRate(td1.nominal_rate, 'QUARTERLY') / 100) + slice * r5 * (horizonYears - 1);
    const b2 = slice * (1 + 2 * effectiveAnnualRate(td2.nominal_rate, 'QUARTERLY') / 100) + slice * r5 * (horizonYears - 2);
    const b3 = slice * (1 + 3 * effectiveAnnualRate(td3.nominal_rate, 'QUARTERLY') / 100) + slice * r5 * (horizonYears - 3);
    const b4 = slice * (1 + horizonYears * r5);
    const finalVal = b1 + b2 + b3 + b4;
    const eff = (Math.pow(finalVal / totalInv, 1 / horizonYears) - 1) * 100;

    plans.push(
      attachBench(
        {
          id: 'strat_td_barbell_ladder',
          planType: 'Multi-Tenure Ladder',
          title: 'Annual Liquidity Safety Ladder (1+2+3+5 Yr TDs)',
          lifeEvent: 'Yearly Family Cash Needs & Safety Reserve',
          schemeIds: [td1.id, td2.id, td3.id, td5.id],
          schemes: [td1, td2, td3, td5],
          category: 'Growth',
          horizonMonths,
          lockInMonths: 12,
          totalInvested: totalInv,
          finalMaturityValue: finalVal,
          totalInterest: finalVal - totalInv,
          effectiveAnnualReturn: eff,
          monthlyPayout: 0,
          monthlyPayoutPerRupee: 0,
          allocation: [
            { schemeName: td1.short_name, amount: slice, sharePct: 25 },
            { schemeName: td2.short_name, amount: slice, sharePct: 25 },
            { schemeName: td3.short_name, amount: slice, sharePct: 25 },
            { schemeName: td5.short_name, amount: slice, sharePct: 25 },
          ],
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: [],
          taxFlags: td5.tax_flags || {},
          loanRules: 'All four Time Deposits can be pledged as security if you ever need a bank loan.',
          prematureRules: 'One quarter of your money unlocks naturally in Year 1, Year 2, Year 3, and Year 5—avoiding premature penalties.',
          summary: 'Instead of locking all your money for 5 years, split it into four equal deposits (1, 2, 3, and 5 years). As each shorter deposit matures, roll it into a 5-Year TD for top interest.',
          timeline: [
            { stage: 'Day 1', title: 'Split into 4 Parts', detail: `Put ₹${slice.toLocaleString('en-IN')} each into 1-Yr, 2-Yr, 3-Yr, and 5-Yr Time Deposits.` },
            { stage: 'Years 1, 2 & 3', title: 'Annual Access', detail: 'One deposit matures each year. Use the cash if needed, or roll it into a 5-Year TD at 7.5%.' },
            { stage: `Year ${horizonYears}`, title: 'High Yield + Flexibility', detail: 'Enjoy top 5-Year TD returns with built-in yearly liquidity.' },
          ],
          howToSteps: [
            `Split ₹${totalInv.toLocaleString('en-IN')} into four Time Deposits of ₹${slice.toLocaleString('en-IN')} each: 1-Year, 2-Year, 3-Year, and 5-Year.`,
            'Link all four TDs to your POSB account so yearly interest credits automatically.',
            'When the 1-Yr, 2-Yr, and 3-Yr TDs mature, either use the cash with zero penalty or open a new 5-Year TD at 7.50% (each TD account can be extended up to 2 times).',
          ],
          steps: [
            `Open four ₹${slice.toLocaleString('en-IN')} Time Deposits (1-Yr, 2-Yr, 3-Yr, and 5-Yr) linked to POSB.`,
            'Roll each maturing deposit into a 5-Year TD if you do not need the cash.',
          ],
          requirements: [
            'Active Post Office Savings Account (POSB / POSA)',
            'KYC documents (Aadhaar, PAN) and Nominee details',
            'Minimum ₹4,000 total (₹1,000 minimum per Time Deposit, in multiples of ₹100)',
          ],
          childRule: 'NONE',
        },
        { mode: 'lump_sum', amount: totalInv, age },
        settings
      )
    );
  }

  // 5-Year RD 12-Month Advance Rebate Booster (Lump Sum / Bonus)
  if (mode === 'lump_sum' && rd5 && horizonYears >= 5 && amount >= 60000) {
    const monthlyDenom = Math.floor((amount / 5 / 116) * 100 / 10) * 10;
    if (monthlyDenom >= 100) {
      const annualPaid = monthlyDenom * 12 - (monthlyDenom / 100) * 40;
      const totalPaid = annualPaid * 5;
      const rdCalc = recurringMaturity(monthlyDenom, rd5, 60, 60);
      const rebateSaved = (monthlyDenom / 100) * 40 * 5;
      const cfs = [0, 12, 24, 36, 48].map((m) => ({ month: m, amount: -annualPaid }));
      cfs.push({ month: 60, amount: rdCalc.maturityValue });

      plans.push(
        attachBench(
          {
            id: 'strat_rd_advance_rebate',
            planType: 'Rebate Booster',
            title: 'Annual Bonus Booster (5-Yr RD With 12-Mo Advance Discount)',
            lifeEvent: 'Deploying Yearly Bonus / Home Downpayment',
            schemeIds: [rd5.id],
            schemes: [rd5],
            category: 'Growth',
            horizonMonths: 60,
            lockInMonths: 36,
            totalInvested: totalPaid,
            finalMaturityValue: rdCalc.maturityValue,
            totalInterest: rdCalc.maturityValue - totalPaid,
            effectiveAnnualReturn: effectiveReturn(cfs),
            monthlyPayout: 0,
            monthlyPayoutPerRupee: 0,
            hasLifeCover: false,
            hasIllustrativeBonus: false,
            insuranceDetails: null,
            unlockBadges: [],
            taxFlags: rd5.tax_flags || {},
            loanRules: rd5.loan_rules,
            prematureRules: rd5.premature_rules,
            summary: `Pay 12 months of your 5-Year RD upfront once a year to get an instant ₹40 discount per ₹100 deposit—saving ₹${Math.round(rebateSaved).toLocaleString('en-IN')} over 5 years while earning full RD maturity.`,
            timeline: [
              { stage: 'Once a Year', title: 'Pay 12 Months Upfront', detail: `Deposit ₹${Math.round(annualPaid).toLocaleString('en-IN')} upfront for a ₹${monthlyDenom.toLocaleString('en-IN')}/mo RD (instant discount included).` },
              { stage: 'Years 1–5', title: 'No Missed Payments', detail: 'Zero risk of monthly late fees while your balance grows quarterly.' },
              { stage: 'Year 5', title: 'Full RD Maturity', detail: `Collect ₹${Math.round(rdCalc.maturityValue).toLocaleString('en-IN')} at maturity.` },
            ],
            howToSteps: [
              `Open a 5-Year PORD of ₹${monthlyDenom.toLocaleString('en-IN')}/month linked to your POSB account.`,
              `Deposit 12 installments in advance once a year: you pay only ₹${Math.round(annualPaid).toLocaleString('en-IN')} (instant ₹40 per ₹100 rebate saves ₹${Math.round(rebateSaved).toLocaleString('en-IN')} over 5 years).`,
              `Repeat once a year for 5 years and collect ₹${Math.round(rdCalc.maturityValue).toLocaleString('en-IN')} at maturity.`,
            ],
            steps: [
              `Open a 5-Year PORD of ₹${monthlyDenom.toLocaleString('en-IN')}/month.`,
              `Pay 12 months in advance once a year (₹${Math.round(annualPaid).toLocaleString('en-IN')}/yr after rebate) and collect ₹${Math.round(rdCalc.maturityValue).toLocaleString('en-IN')} at Year 5.`,
            ],
            requirements: [
              'Active Post Office Savings Account (POSB / POSA)',
              'KYC documents (Aadhaar, PAN) and Nominee details',
              'Note: Premature RD closure is not permitted while an advance-deposit period is still active',
            ],
            childRule: 'NONE',
          },
          { mode: 'lump_sum', amount: totalPaid, age },
          settings
        )
      );
    }
  }

  // PPF Post-15-Year Tax-Free Pension Extension (Monthly mode only; lump-sum users use 5-Yr TD -> PPF Feeder)
  if (mode === 'monthly' && ppf && horizonYears >= 15) {
    const monthlySlice = Math.min(12500, amount);
    const ppf15 = recurringMaturity(monthlySlice, ppf, 180, 180);
    const annualTaxFreeInterest = ppf15.maturityValue * (ppf.nominal_rate / 100);
    const extraYears = Math.max(0, horizonYears - 15);
    const finalVal = ppf15.maturityValue + annualTaxFreeInterest * extraYears;

    plans.push(
      attachBench(
        {
          id: 'strat_ppf_taxfree_pension',
          planType: 'Tax-Free Pension',
          title: 'Tax-Free Retirement Pension (PPF After Year 15)',
          lifeEvent: 'Long-Term Tax-Free Retirement Income',
          schemeIds: [ppf.id],
          schemes: [ppf],
          category: 'Tax-saving',
          horizonMonths,
          lockInMonths: 180,
          totalInvested: ppf15.totalInvested,
          finalMaturityValue: finalVal,
          totalInterest: finalVal - ppf15.totalInvested,
          effectiveAnnualReturn: ppf.nominal_rate,
          monthlyPayout: 0,
          monthlyPayoutPerRupee: 0,
          estimatedRetirementMonthlyPension: annualTaxFreeInterest / 12,
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: [],
          taxFlags: ppf.tax_flags || {},
          loanRules: ppf.loan_rules,
          prematureRules: 'After 15 years, extend in 5-year blocks without adding new money and withdraw interest once a year tax-free.',
          summary: `Build your PPF for 15 years, then extend it in 5-year blocks without depositing another rupee. Withdraw up to ~₹${Math.round(annualTaxFreeInterest).toLocaleString('en-IN')}/year completely tax-free while keeping your corpus intact.`,
          timeline: [
            { stage: 'Years 1–15', title: 'Build Tax-Free Corpus', detail: `Grow your PPF to ~₹${Math.round(ppf15.maturityValue).toLocaleString('en-IN')} with zero tax on interest.` },
            { stage: 'Year 16 Onward', title: 'Extend Without Deposits', detail: 'Keep the account open in 5-year blocks with zero fresh deposits.' },
            { stage: 'Every Year', title: 'Tax-Free Withdrawal', detail: `Withdraw ~₹${Math.round(annualTaxFreeInterest).toLocaleString('en-IN')}/year tax-free (like a 10%+ pre-tax FD for 30% tax-slab earners).` },
          ],
          howToSteps: [
            `Open a Public Provident Fund (PPF) account and deposit ₹${Math.round(monthlySlice * 12).toLocaleString('en-IN')}/year (best deposited between April 1 and April 5) for 15 years to build ~₹${Math.round(ppf15.maturityValue).toLocaleString('en-IN')}.`,
            'At Year 15, leave the account open to auto-extend in 5-year blocks without adding new money (no Form H needed; Form H within 1 year of maturity is required only if you want to keep depositing).',
            `Withdraw up to ~₹${Math.round(annualTaxFreeInterest).toLocaleString('en-IN')} once every financial year into your POSB/bank account completely tax-free while keeping your corpus intact.`,
          ],
          steps: [
            `Deposit into PPF for 15 years to grow ~₹${Math.round(ppf15.maturityValue).toLocaleString('en-IN')}.`,
            `Extend in 5-year blocks without fresh deposits and withdraw ~₹${Math.round(annualTaxFreeInterest).toLocaleString('en-IN')}/year tax-free.`,
          ],
          requirements: [
            'Indian Resident individual (joint PPF accounts are not permitted)',
            'Active Post Office Savings Account (POSB / POSA) or linked bank account',
            'KYC documents (Aadhaar, PAN) and Nominee details; max ₹1,50,000/FY combined cap',
          ],
          childRule: 'NONE',
        },
        { mode: 'monthly', amount: monthlySlice, age, contributionMonths: 180 },
        settings
      )
    );
  }

  // Zero-TDS Senior Sweet Spot (SCSS ₹12.15L + MIS ₹9L + Uncapped 5-Yr TD Overflow)
  if (mode === 'lump_sum' && Number(age) >= 60 && scss && mis && amount >= 1215000 && horizonYears >= 5) {
    const scssAmt = 1215000; // ₹12.15L × 8.20% = ₹99,630/yr < ₹1,00,000 senior TDS threshold (Sec 393(1) / 194A)
    const remaining = Math.max(0, amount - scssAmt);
    const misAmt = Math.floor(Math.min(900000, remaining) / 1000) * 1000;
    const overflowAmt = Math.max(0, remaining - misAmt);
    const thirdScheme = td5 || nsc || kvp; // Strictly uncapped so zero corpus is dropped
    const thirdAmt = thirdScheme && overflowAmt >= 1000 ? Math.floor(overflowAmt / 100) * 100 : 0;

    const rScss = lumpSumMaturity(scssAmt, scss, 60);
    const rMis = misAmt >= 1000 ? lumpSumMaturity(misAmt, mis, 60) : { totalInvested: 0, maturityValue: 0, monthlyPayout: 0 };
    const rThird = thirdScheme && thirdAmt >= 1000 ? lumpSumMaturity(thirdAmt, thirdScheme, 60) : { totalInvested: 0, maturityValue: 0, monthlyPayout: 0 };

    const totalInv = rScss.totalInvested + rMis.totalInvested + rThird.totalInvested;
    const finalVal = rScss.maturityValue + rMis.maturityValue + rThird.maturityValue;
    const monthlyCash = (rScss.monthlyPayout || 0) + (rMis.monthlyPayout || 0);
    const eff = totalInv > 0 ? (Math.pow(finalVal / totalInv, 1 / 5) - 1) * 100 : 0;

    const alloc = [{ schemeName: `${scss.short_name} (Under ₹1L TDS Limit)`, amount: scssAmt, sharePct: (scssAmt / totalInv) * 100 }];
    if (misAmt >= 1000) alloc.push({ schemeName: `${mis.short_name} (No TDS Deducted)`, amount: misAmt, sharePct: (misAmt / totalInv) * 100 });
    if (thirdAmt >= 1000 && thirdScheme) alloc.push({ schemeName: thirdScheme.short_name, amount: thirdAmt, sharePct: (thirdAmt / totalInv) * 100 });

    plans.push(
      attachBench(
        {
          id: 'strat_zero_tds_senior',
          planType: '3-Scheme Combo',
          title: 'Parents’ Zero-TDS Monthly Pension (SCSS ₹12.15L + MIS)',
          lifeEvent: 'Parents’ Retirement Without TDS Hassle',
          schemeIds: [scss.id, mis.id].concat(thirdScheme && thirdAmt >= 1000 ? [thirdScheme.id] : []),
          schemes: [scss, mis].concat(thirdScheme && thirdAmt >= 1000 ? [thirdScheme] : []),
          category: 'Income',
          horizonMonths: 60,
          lockInMonths: 60,
          totalInvested: totalInv,
          finalMaturityValue: finalVal,
          totalInterest: finalVal - totalInv,
          effectiveAnnualReturn: eff,
          monthlyPayout: monthlyCash,
          monthlyPayoutPerRupee: totalInv > 0 ? monthlyCash / totalInv : 0,
          allocation: alloc,
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: [],
          taxFlags: scss.tax_flags || {},
          loanRules: 'SCSS and MIS do not allow loans; keep emergency cash in POSA or TD.',
          prematureRules: 'Each account follows its own premature closure rules.',
          summary: 'Keeps SCSS interest just under the ₹1,00,000 yearly senior TDS limit (so no automatic tax is cut), while putting the rest into MIS (no TDS) and overflow savings.',
          timeline: [
            { stage: 'Day 1', title: 'Split Smartly', detail: 'Put ₹12.15L in SCSS (earns ₹99,630/yr—below ₹1L TDS) and the rest in MIS / 5-Yr TD.' },
            { stage: 'Every Month & Quarter', title: 'Smooth Cashflow', detail: `Get ~₹${Math.round(monthlyCash).toLocaleString('en-IN')}/month equivalent credited to your POSA.` },
            { stage: 'Year 5', title: 'Full Principal Back', detail: 'Renew for another 5 years or withdraw your full deposit.' },
          ],
          howToSteps: [
            'Open an SCSS account of ₹12,15,000 linked to your POSB account. It earns ₹99,630/year—staying just below the ₹1,00,000 senior TDS trigger.',
            `Put the next ₹${misAmt.toLocaleString('en-IN')} into MIS (no TDS deducted at source) for monthly payouts into POSB.`,
            ...(thirdAmt >= 1000 && thirdScheme ? [`Park the remaining ₹${thirdAmt.toLocaleString('en-IN')} into ${thirdScheme.short_name} so every rupee earns strong interest.`] : [`Receive ~₹${Math.round(monthlyCash).toLocaleString('en-IN')}/month equivalent automatically in your POSB account.`]),
          ],
          steps: [
            'Open SCSS with ₹12,15,000 (interest stays under ₹1,00,000 TDS limit).',
            `Put up to ₹9,00,000 in MIS and link all accounts to POSB for ~₹${Math.round(monthlyCash).toLocaleString('en-IN')}/month equivalent cashflow.`,
          ],
          requirements: [
            'Age 60+ (or eligible early-retirement / defence category for SCSS)',
            'SCSS can be opened at a Post Office or designated bank; MIS requires a Post Office Savings Account (POSB / POSA)',
            'KYC documents (Aadhaar, PAN) and Nominee details',
          ],
          childRule: 'NONE',
        },
        { mode: 'lump_sum', amount: totalInv, age },
        settings
      )
    );
  }

  // Couple's ₹75L+ Sovereign Pension Vault (2 Separate SCSS up to ₹60L + Joint MIS up to ₹15L + Uncapped 5-Yr TD Overflow)
  if (mode === 'lump_sum' && Number(age) >= 60 && scss && mis && amount > 3000000 && horizonYears >= 5) {
    const dualScssAmt = Math.floor(Math.min(6000000, amount) / 1000) * 1000;
    const remAfterScss = Math.max(0, amount - dualScssAmt);
    const jointMisAmt = remAfterScss >= 1000 ? Math.floor(Math.min(1500000, remAfterScss) / 1000) * 1000 : 0;
    const overflowAmt = Math.max(0, remAfterScss - jointMisAmt);
    const overflowScheme = td5 || nsc || kvp;
    const overflowDeploy = overflowScheme && overflowAmt >= 1000 ? Math.floor(overflowAmt / 100) * 100 : 0;

    const rScss = lumpSumMaturity(dualScssAmt, scss, 60);
    const rMis = jointMisAmt >= 1000 ? lumpSumMaturity(jointMisAmt, mis, 60) : { totalInvested: 0, maturityValue: 0, monthlyPayout: 0 };
    const rOverflow = overflowDeploy >= 1000 ? lumpSumMaturity(overflowDeploy, overflowScheme, 60) : { totalInvested: 0, maturityValue: 0, monthlyPayout: 0 };

    const totalInv = rScss.totalInvested + rMis.totalInvested + rOverflow.totalInvested;
    const finalVal = rScss.maturityValue + rMis.maturityValue + rOverflow.maturityValue;
    const monthlyCash = (rScss.monthlyPayout || 0) + (rMis.monthlyPayout || 0) + (rOverflow.monthlyPayout || 0);
    const eff = totalInv > 0 ? (Math.pow(finalVal / totalInv, 1 / 5) - 1) * 100 : 0;

    const vaultSchemes = [scss, mis, ...(overflowDeploy >= 1000 ? [overflowScheme] : [])];

    plans.push(
      attachBench(
        {
          id: 'strat_couple_pension_vault',
          planType: 'Couple Strategy',
          title: 'Retired Parents’ ₹75L Pension Shield (Dual SCSS + Joint MIS)',
          lifeEvent: 'Retired Couple Monthly & Quarterly Pension',
          schemeIds: vaultSchemes.map((s) => s.id),
          schemes: vaultSchemes,
          category: 'Income',
          horizonMonths: 60,
          lockInMonths: 60,
          totalInvested: totalInv,
          finalMaturityValue: finalVal,
          totalInterest: finalVal - totalInv,
          effectiveAnnualReturn: eff,
          monthlyPayout: monthlyCash,
          monthlyPayoutPerRupee: totalInv > 0 ? monthlyCash / totalInv : 0,
          allocation: [
            { schemeName: '2 Separate SCSS Accounts (1st Holder Each, up to ₹30L each)', amount: dualScssAmt, sharePct: (dualScssAmt / totalInv) * 100 },
            ...(jointMisAmt >= 1000 ? [{ schemeName: 'Joint MIS (up to ₹15L; ₹7.5L per spouse cap)', amount: jointMisAmt, sharePct: (jointMisAmt / totalInv) * 100 }] : []),
            ...(overflowDeploy >= 1000 ? [{ schemeName: `${overflowScheme.short_name} (Surplus > ₹75L, Uncapped)`, amount: overflowDeploy, sharePct: (overflowDeploy / totalInv) * 100 }] : []),
          ],
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: ['Requires Both Spouses Age 60+'],
          taxFlags: scss.tax_flags || {},
          loanRules: 'No loan facility on SCSS or MIS.',
          prematureRules: 'Standard SCSS (1%–1.5%) and MIS (1%–2%) early-exit rules apply.',
          summary: `If both spouses are 60+, each can invest ₹30L in SCSS plus ₹15L in a Joint MIS—earning ~₹${Math.round(monthlyCash).toLocaleString('en-IN')}/month split across two PANs for lower family tax.`,
          timeline: [
            { stage: 'Day 1', title: 'Use Both Spouses’ Limits', detail: `Deploy ₹${dualScssAmt.toLocaleString('en-IN')} across two SCSS accounts and ₹${jointMisAmt.toLocaleString('en-IN')} in Joint MIS.` },
            { stage: 'Every Month & Quarter', title: 'Steady Household Income', detail: `Receive ~₹${Math.round(monthlyCash).toLocaleString('en-IN')}/month equivalent across two accounts.` },
            { stage: 'Year 5', title: 'Renew Together', detail: 'Extend SCSS once for a 3-year block (per SCSS rules) or reopen MIS for continued income.' },
          ],
          howToSteps: [
            `Open two separate SCSS accounts—one in each spouse’s name (total ₹${dualScssAmt.toLocaleString('en-IN')}, up to ₹30,00,000 each)—linked to each spouse’s POSB account.`,
            ...(jointMisAmt >= 1000 ? [`Open one Joint MIS account of ₹${jointMisAmt.toLocaleString('en-IN')} (max ₹15,00,000) for steady monthly payouts.`] : ['Link both SCSS accounts to your POSB accounts for quarterly payouts.']),
            `Receive ~₹${Math.round(monthlyCash).toLocaleString('en-IN')}/month equivalent split across two PANs for lower family tax.`,
          ],
          steps: [
            'Open separate SCSS accounts for both spouses (up to ₹30L each) plus Joint MIS (up to ₹15L).',
            `Receive ~₹${Math.round(monthlyCash).toLocaleString('en-IN')}/month equivalent into your POSB accounts.`,
          ],
          requirements: [
            'Both spouses must independently meet SCSS eligibility (age 60+ or qualifying retirement)',
            'Active Post Office Savings Accounts (POSB / POSA) for both spouses',
            'KYC documents (Aadhaar, PAN for both spouses) and Nominee details',
          ],
          childRule: 'NONE',
        },
        { mode: 'lump_sum', amount: totalInv, age },
        settings
      )
    );
  }

  // College Fee Escalator (4-Yr Staggered 5-Yr NSC Ladder)
  if ((goal === 'child_milestone' || childType !== 'none') && nsc && horizonYears >= 5) {
    const annualAmt = mode === 'monthly' ? amount * 12 : Math.floor(amount / 4 / 100) * 100;
    if (annualAmt >= 1000) {
      const totalInv = annualAmt * 4;
      const singleMat = annualAmt * Math.pow(1 + nsc.nominal_rate / 100, 5);
      const finalVal = singleMat * 4;

      plans.push(
        attachBench(
          {
            id: 'strat_college_nsc_escalator',
            planType: 'Child Milestone Ladder',
            title: '4-Year College Tuition Escalator (Staggered 5-Yr NSCs)',
            lifeEvent: 'Child’s 4-Year College / Engineering Fees',
            schemeIds: [nsc.id],
            schemes: [nsc],
            category: 'Child',
            horizonMonths: 96,
            lockInMonths: 60,
            totalInvested: totalInv,
            finalMaturityValue: finalVal,
            totalInterest: finalVal - totalInv,
            effectiveAnnualReturn: nsc.nominal_rate,
            monthlyPayout: 0,
            monthlyPayoutPerRupee: 0,
            hasLifeCover: false,
            hasIllustrativeBonus: false,
            insuranceDetails: null,
            unlockBadges: [],
            taxFlags: nsc.tax_flags || {},
            loanRules: nsc.loan_rules,
            prematureRules: nsc.premature_rules,
            summary: `Buy one 5-Year NSC each year for 4 years (e.g., Classes 7 to 10). Each certificate matures automatically right before College Years 1, 2, 3, and 4 at ${nsc.nominal_rate}% p.a.`,
            timeline: [
              { stage: 'Years 1–4', title: 'Buy 1 NSC Per Year', detail: `Invest ₹${annualAmt.toLocaleString('en-IN')} once a year for 4 years.` },
              { stage: 'Years 5–8', title: 'Fees Paid Automatically', detail: `Each year, one NSC matures for ₹${Math.round(singleMat).toLocaleString('en-IN')}—just in time for annual college fees.` },
              { stage: 'Zero Penalty', title: 'Exact Match', detail: 'No premature withdrawal needed because each maturity matches a college year.' },
            ],
            howToSteps: [
              `Open one 5-Year NSC of ₹${annualAmt.toLocaleString('en-IN')} once a year for 4 consecutive years (Classes 7 to 10) at a Post Office or authorized bank branch.`,
              `Link maturity credit to your savings account (POSB or Bank); interest compounds annually at ${nsc.nominal_rate}% p.a.`,
              `From Year 5 to Year 8, one NSC matures every year at ₹${Math.round(singleMat).toLocaleString('en-IN')}—paying College Years 1, 2, 3, and 4 automatically with zero penalty.`,
            ],
            steps: [
              `Open one 5-Year NSC of ₹${annualAmt.toLocaleString('en-IN')} per year for 4 years (Post Office or authorized bank).`,
              `Collect ₹${Math.round(singleMat).toLocaleString('en-IN')} every year from Year 5 to Year 8 for college fees.`,
            ],
            requirements: [
              'Active Savings Account (Post Office POSB or Designated Bank branch)',
              'KYC documents (Aadhaar, PAN) and Nominee details',
              'Note: NSC has no routine premature exit (matches fixed annual tuition dates cleanly)',
            ],
            childRule: 'NONE',
          },
          { mode: 'lump_sum', amount: totalInv, age },
          settings
        )
      );
    }
  }

  // 30-Month Staggered Liquidity Core (3-Tranche KVP Ladder)
  if (mode === 'lump_sum' && kvp && amount >= 3000 && horizonYears >= 10) {
    const calc = lumpSumMaturity(amount, kvp, horizonMonths);
    plans.push(
      attachBench(
        {
          id: 'strat_kvp_staggered_core',
          planType: 'Liquidity Ladder',
          title: '10-Year Wealth Doubler (3-Tranche Staggered KVP)',
          lifeEvent: 'Doubling Lump Sum / Property or Retirement Surplus',
          schemeIds: [kvp.id],
          schemes: [kvp],
          category: 'Growth',
          horizonMonths: calc.horizonMonths,
          lockInMonths: 30,
          totalInvested: calc.totalInvested,
          finalMaturityValue: calc.maturityValue,
          totalInterest: calc.totalInterest,
          effectiveAnnualReturn: calc.effectiveAnnualReturn,
          monthlyPayout: 0,
          monthlyPayoutPerRupee: 0,
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: [],
          taxFlags: kvp.tax_flags || {},
          loanRules: kvp.loan_rules,
          prematureRules: 'Each tranche becomes encashable after 2.5 years, and all tranches can be pledged for a bank loan anytime.',
          summary: 'Split your lump sum into 3 equal Kisan Vikas Patra deposits opened 10 months apart. Your money doubles in ~9.5 years, while one tranche crosses the 2.5-year early-exit gate every 10 months.',
          timeline: [
            { stage: 'Year 1–2', title: 'Open 3 Equal KVPs', detail: `Split ₹${amount.toLocaleString('en-IN')} into 3 certificates spaced 10 months apart.` },
            { stage: 'After 2.5 Yrs', title: 'Staggered Access', detail: 'Each certificate becomes eligible for early encashment or bank loan pledging if emergencies arise.' },
            { stage: '~9.5 Years', title: 'Money Doubles', detail: 'Leave untouched to double your deposit at the notified KVP rate.' },
          ],
          howToSteps: [
            `Split ₹${amount.toLocaleString('en-IN')} into 3 equal Kisan Vikas Patra (KVP) deposits of ~₹${Math.floor(amount / 3 / 100) * 100} each (at a Post Office or authorized bank branch).`,
            'Open Deposit #1 today, Deposit #2 after 10 months, and Deposit #3 after 20 months.',
            'Each KVP doubles in 115 months (~9.5 years) into your linked savings account (POSB or Bank)—while one deposit crosses the 2.5-year early-exit / loan-pledge gate every 10 months.',
          ],
          steps: [
            `Split ₹${amount.toLocaleString('en-IN')} into 3 equal KVPs spaced 10 months apart (Post Office or authorized bank).`,
            'Hold to double your money in ~9.5 years, or pledge/encash a single tranche after 2.5 years if needed.',
          ],
          requirements: [
            'Active Savings Account (Post Office POSB or Designated Bank branch)',
            'KYC documents (Aadhaar, PAN) and Nominee details',
            'Minimum ₹1,000 per KVP, in multiples of ₹100 (interest is taxable per slab)',
          ],
          childRule: 'NONE',
        },
        { mode: 'lump_sum', amount, age },
        settings
      )
    );
  }

  // Spouse Dual-Shield (Joint MIS up to ₹15L -> PLI Yugal Suraksha + Uncapped 5-Yr TD Overflow)
  if (mode === 'lump_sum' && mis && pliYugal && horizonYears >= 5 && Number(age) >= 21 && Number(age) <= 45) {
    const misAmt = Math.floor(Math.min(1500000, amount) / 1000) * 1000;
    const overflowAmt = Math.max(0, amount - misAmt);
    const overflowScheme = td5 || nsc || kvp;
    const overflowDeploy = overflowScheme && overflowAmt >= 1000 ? Math.floor(overflowAmt / 100) * 100 : 0;

    const misCalc = lumpSumMaturity(misAmt, mis, 60);
    const ovCalc = overflowDeploy >= 1000 ? lumpSumMaturity(overflowDeploy, overflowScheme, 60) : { totalInvested: 0, maturityValue: 0, totalInterest: 0 };
    const totalInv = misCalc.totalInvested + ovCalc.totalInvested;
    const totalMat = misCalc.maturityValue + ovCalc.maturityValue;
    const eff = totalInv > 0 ? (Math.pow(totalMat / totalInv, 1 / 5) - 1) * 100 : misCalc.effectiveAnnualReturn;

    const monthlyPrem = Math.min(pliYugal.max_amount || 50000, Math.round(misCalc.monthlyPayout || 0));
    if (monthlyPrem >= (pliYugal.min_amount || 500)) {
      const proj = insuranceEndowmentProjection(monthlyPrem, pliYugal, Math.min(20, horizonYears));
      if (proj) {
        const shieldSchemes = [mis, pliYugal, ...(overflowDeploy >= 1000 ? [overflowScheme] : [])];
        plans.push(
          attachBench(
            {
              id: 'strat_spouse_dual_shield',
              planType: 'Savings + Life Cover',
              title: 'Husband-Wife Joint Protection Plan (Joint MIS → Yugal Suraksha)',
              lifeEvent: 'Newly Married & Young Couple Life Cover',
              schemeIds: shieldSchemes.map((s) => s.id),
              schemes: shieldSchemes,
              category: 'Insurance',
              horizonMonths: 60,
              lockInMonths: 60,
              totalInvested: totalInv,
              finalMaturityValue: totalMat,
              totalInterest: totalMat - totalInv,
              effectiveAnnualReturn: eff,
              allocation: [
                { schemeName: 'Joint MIS (up to ₹15L; ₹7.5L counts per spouse cap)', amount: misAmt, sharePct: (misAmt / totalInv) * 100 },
                ...(overflowDeploy >= 1000 ? [{ schemeName: `${overflowScheme.short_name} (Surplus > ₹15L, Uncapped)`, amount: overflowDeploy, sharePct: (overflowDeploy / totalInv) * 100 }] : []),
              ],
              monthlyPayout: 0,
              monthlyPayoutPerRupee: 0,
              hasLifeCover: true,
              hasIllustrativeBonus: true,
              insuranceDetails: {
                policyName: pliYugal.name,
                monthlyPremium: monthlyPrem,
                estimatedSumAssured: proj.estimatedSumAssured,
                policyTermYears: proj.termYears,
                bonusPer1000: pliYugal.bonus_per_1000_sa,
                bonusDisclaimer: 'Illustrative, bonus is declared annually (not guaranteed).',
                sourceNote: pliYugal.unlockSourceNote || '',
              },
              unlockBadges: ['Covers Both Spouses'],
              taxFlags: pliYugal.tax_flags || {},
              loanRules: 'MIS: No loan | Yugal Suraksha: Policy loan after 3 years.',
              prematureRules: 'MIS: 1%–2% deduction after 1 year | Yugal Suraksha: Surrender after 3 years.',
              summary: 'Use monthly interest from a Joint MIS account to pay for PLI Yugal Suraksha—protecting both spouses under one policy while keeping your MIS deposit intact.',
              timeline: [
                { stage: 'Day 1', title: 'Open Joint MIS', detail: `Deposit ₹${misAmt.toLocaleString('en-IN')} in a Joint MIS (up to ₹15L limit).` },
                { stage: 'Every Month', title: 'Interest Covers Both', detail: `Monthly MIS interest (~₹${monthlyPrem.toLocaleString('en-IN')}) funds Yugal Suraksha covering both spouses.` },
                { stage: 'At Maturity', title: 'Principal + Policy Payout', detail: 'Get your MIS deposit back at Year 5 while joint life cover continues.' },
              ],
              howToSteps: [
                `Open a Joint MIS account of ₹${misAmt.toLocaleString('en-IN')} linked to your POSB account. It deposits ~₹${monthlyPrem.toLocaleString('en-IN')}/month automatically.`,
                'Apply for PLI Yugal Suraksha (Joint Life Assurance) covering both spouses (minimum Sum Assured ₹20,000; up to ₹50,00,000).',
                `Use the ~₹${monthlyPrem.toLocaleString('en-IN')}/month MIS payout from POSB to pay the joint policy premium while keeping your ₹${misAmt.toLocaleString('en-IN')} principal intact.`,
              ],
              steps: [
                `Open a Joint MIS of ₹${misAmt.toLocaleString('en-IN')} linked to POSB.`,
                `Use the ~₹${monthlyPrem.toLocaleString('en-IN')}/month MIS payout to pay PLI Yugal Suraksha covering both spouses.`,
              ],
              requirements: [
                'Active Post Office Savings Account (POSB / POSA)',
                'Both spouses aged 21–45 years; at least one spouse must meet PLI eligibility under Post Office Life Insurance Rules, 2011',
                'KYC documents (Aadhaar, PAN for both spouses), basic health details, and Nominee details',
              ],
              childRule: 'NONE',
            },
            { mode: 'lump_sum', amount: totalInv, age },
            settings
          )
        );
      }
    }
  }

  // Child Protection Shield (SSA/PPF + Bal Jeevan Bima)
  const balPolicy = pliBal || rpliBal;
  const childCore = (childType === 'girl_under_10' && ssa) ? ssa : ppf;
  if (childType !== 'none' && childCore && balPolicy && horizonYears >= 10 && Number(age) >= 19 && Number(age) <= 45) {
    const monthlySave = mode === 'monthly' ? amount : amount / (horizonYears * 12);
    const balPrem = Math.min(2000, Math.max(balPolicy.min_amount || 300, Math.round(monthlySave * 0.15)));
    const coreMonthly = Math.min(12500, Math.max(500, monthlySave - balPrem));
    const coreCalc = recurringMaturity(coreMonthly, childCore, horizonMonths);
    const balProj = insuranceEndowmentProjection(balPrem, balPolicy, Math.min(15, horizonYears));

    if (balProj) {
      plans.push(
        attachBench(
          {
            id: `strat_child_waiver_shield_${childCore.id}_${balPolicy.id}`,
            planType: 'Child Savings + Waiver Shield',
            title: `Child Future & Parent Safety Shield (${childCore.short_name} + ${balPolicy.short_name})`,
            lifeEvent: 'Child Education + Parent Premium-Waiver Cover',
            schemeIds: [childCore.id, balPolicy.id],
            schemes: [childCore, balPolicy],
            category: 'Child',
            horizonMonths: coreCalc.horizonMonths,
            lockInMonths: childCore.lock_in_months || 180,
            totalInvested: coreCalc.totalInvested,
            finalMaturityValue: coreCalc.maturityValue,
            totalInterest: coreCalc.totalInterest,
            effectiveAnnualReturn: coreCalc.effectiveAnnualReturn,
            monthlyPayout: 0,
            monthlyPayoutPerRupee: 0,
            hasLifeCover: true,
            hasIllustrativeBonus: true,
            insuranceDetails: {
              policyName: balPolicy.name,
              monthlyPremium: balPrem,
              estimatedSumAssured: Math.min(300000, balProj.estimatedSumAssured),
              policyTermYears: balProj.termYears,
              bonusPer1000: balPolicy.bonus_per_1000_sa,
              bonusDisclaimer: 'Illustrative, bonus is declared annually (not guaranteed).',
              sourceNote: balPolicy.unlockSourceNote || '',
            },
            unlockBadges: ['Includes Parent Premium-Waiver'],
            taxFlags: childCore.tax_flags || {},
            loanRules: `${childCore.short_name}: ${childCore.loan_rules}`,
            prematureRules: `${balPolicy.short_name}: If the parent policyholder passes away, future premiums are waived while the child still gets full maturity.`,
            summary: `Pairs tax-free ${childCore.short_name} growth with ${balPolicy.short_name}—adding a safety net where future child policy premiums are waived if something happens to the parent.`,
            timeline: [
              { stage: 'Every Month', title: 'Save + Protect', detail: `Put ₹${Math.round(coreMonthly).toLocaleString('en-IN')}/mo in ${childCore.short_name} and ₹${balPrem.toLocaleString('en-IN')}/mo in ${balPolicy.short_name}.` },
              { stage: 'Safety Net', title: 'Premium Waiver', detail: 'No medical test needed for the child; premiums are waived if the parent passes away.' },
              { stage: `Year ${horizonYears}`, title: 'Education Fund Ready', detail: `Collect your tax-free ${childCore.short_name} corpus plus separate child policy maturity.` },
            ],
            howToSteps: [
              `Open ${childCore.short_name} and deposit ~₹${Math.round(coreMonthly).toLocaleString('en-IN')}/month (up to ₹1,50,000/FY) via Standing Instruction from POSB.`,
              `Add ${balPolicy.short_name} (~₹${balPrem.toLocaleString('en-IN')}/month; max Sum Assured ₹3,00,000 or parent’s Sum Assured, whichever is lower).`,
              `Keep both active: ${childCore.short_name} compounds tax-free while ${balPolicy.short_name} waives future child premiums if the parent policyholder passes away.`,
            ],
            steps: [
              `Deposit ~₹${Math.round(coreMonthly).toLocaleString('en-IN')}/month in ${childCore.short_name} for tax-free growth.`,
              `Add ${balPolicy.short_name} (~₹${balPrem.toLocaleString('en-IN')}/month) for parent premium-waiver protection.`,
            ],
            requirements: [
              'Active Post Office Savings Account (POSB / POSA)',
              'Child aged 5–20 years for Bal Jeevan Bima; parent must hold an active PLI/RPLI policy and be ≤ 45 years',
              ...(childCore.code === 'SSA' ? ['Girl child below 10 years of age with birth certificate for SSA'] : []),
              'KYC documents (Aadhaar, PAN) and Nominee details',
            ],
            childRule: childType === 'girl_under_10' ? 'GIRL_UNDER_10' : 'NONE',
          },
          { mode: 'monthly', amount: coreMonthly, age, contributionMonths: coreCalc.contributionMonths },
          settings
        )
      );
    }
  }

  
  // Loan EMI-Offset Cashflow Shield (MIS up to ₹9L + 5-Yr TD Overflow via ECS to EMI Bank Account)
  if (
    mode === 'lump_sum' &&
    mis &&
    td5 &&
    amount >= 100000 &&
    horizonYears >= 5 &&
    (lifeGoalId === 'loan_offset' || goal === 'monthly_income')
  ) {
    const misAmt = Math.floor(Math.min(900000, amount) / 1000) * 1000;
    const tdAmt = Math.floor(Math.max(0, amount - misAmt) / 100) * 100;
    const rMis = lumpSumMaturity(misAmt, mis, 60);
    const rTd = tdAmt >= 1000 ? lumpSumMaturity(tdAmt, td5, 60) : { totalInvested: 0, maturityValue: 0, periodicPayout: 0 };

    const totalInv = rMis.totalInvested + rTd.totalInvested;
    const finalVal = rMis.maturityValue + rTd.maturityValue;
    const monthlyMisCash = rMis.periodicPayout || 0;
    const annualTdCash = rTd.periodicPayout || 0;
    const monthlyEqOffset = monthlyMisCash + annualTdCash / 12;
    const eff = totalInv > 0 ? (Math.pow(finalVal / totalInv, 1 / 5) - 1) * 100 : 0;

    const schemesUsed = tdAmt >= 1000 ? [mis, td5] : [mis];
    plans.push(
      attachBench(
        {
          id: 'strat_loan_emi_offset',
          planType: 'EMI-Offset Shield',
          title:
            tdAmt >= 1000
              ? 'Loan EMI-Offset Cashflow Shield (MIS + 5-Yr TD via ECS)'
              : 'Loan EMI-Offset Cashflow Shield (MIS Direct ECS Credit)',
          lifeEvent: 'Offsetting Monthly Loan EMIs While Preserving Principal',
          schemeIds: schemesUsed.map((s) => s.id),
          schemes: schemesUsed,
          category: 'Income',
          horizonMonths: 60,
          lockInMonths: 60,
          totalInvested: totalInv,
          finalMaturityValue: finalVal,
          totalInterest: finalVal - totalInv,
          effectiveAnnualReturn: eff,
          monthlyPayout: monthlyEqOffset,
          monthlyPayoutPerRupee: totalInv > 0 ? monthlyEqOffset / totalInv : 0,
          allocation: [
            { schemeName: `${mis.short_name} (7.40% Monthly EMI Cushion, Max ₹9L)`, amount: misAmt, sharePct: (misAmt / totalInv) * 100 },
            ...(tdAmt >= 1000
              ? [{ schemeName: `${td5.short_name} (7.50% Annual Prepayment / Offset)`, amount: tdAmt, sharePct: (tdAmt / totalInv) * 100 }]
              : []),
          ],
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: ['ECS Direct Credit to EMI Bank'],
          taxFlags: {
            section_80c: tdAmt >= 1000,
            eee: false,
            tax_note:
              'No automatic TDS on Post Office MIS or 5-Yr TD, though interest is taxable per your slab. Candid check: if you are in the 30% tax slab with a loan above 8.5% and already have an emergency fund, prepaying the loan directly saves more post-tax.',
          },
          loanRules: 'MIS: No loan | 5-Yr TD: Pledgeable as collateral with banks.',
          prematureRules:
            'MIS: Closed after 1 yr (2% cut <3 yrs, 1% cut 3–5 yrs) | 5-Yr TD: Premature closure allowed after 6 months (conditions apply).',
          summary: `Park ₹${misAmt.toLocaleString('en-IN')} in MIS (paying ~₹${Math.round(monthlyMisCash).toLocaleString('en-IN')}/month)${tdAmt >= 1000 ? ` and ₹${tdAmt.toLocaleString('en-IN')} in 5-Yr TD (~₹${Math.round(annualTdCash).toLocaleString('en-IN')}/year)` : ''}. Route payouts straight to your EMI bank account via Form ECS-I to offset ~₹${Math.round(monthlyEqOffset).toLocaleString('en-IN')}/month while keeping 100% of your ₹${totalInv.toLocaleString('en-IN')} liquid principal intact.`,
          timeline: [
            { stage: 'Step 1 · Split Corpus', title: `₹${Math.round(misAmt).toLocaleString('en-IN')} MIS${tdAmt >= 1000 ? ` + ₹${Math.round(tdAmt).toLocaleString('en-IN')} TD` : ''}`, detail: 'Deploy within ₹9L single MIS limit (₹15L joint) and route excess to 5-Yr TD.' },
            { stage: 'Step 2 · ECS Mandate', title: `~₹${Math.round(monthlyEqOffset).toLocaleString('en-IN')}/mo Offset`, detail: 'Submit Form ECS-I with a cancelled cheque of your EMI bank account for automatic D+1 credits.' },
            { stage: 'Step 3 · Year 5', title: `₹${totalInv.toLocaleString('en-IN')} Principal Intact`, detail: 'Reclaim full principal to close the remaining loan balance or renew.' },
          ],
          howToSteps: [
            `Open an MIS account of ₹${misAmt.toLocaleString('en-IN')} (max ₹9,00,000 single; ₹15,00,000 joint)${tdAmt >= 1000 ? ` and a 5-Yr Time Deposit of ₹${tdAmt.toLocaleString('en-IN')}` : ''}.`,
            'Submit Form ECS-I along with a cancelled cheque of the exact bank account from which your Home/Car EMI auto-debits so payouts arrive directly on D+1.',
            `Use the ~₹${Math.round(monthlyMisCash).toLocaleString('en-IN')}/month MIS payout to cushion monthly EMIs${tdAmt >= 1000 ? ` and apply the ~₹${Math.round(annualTdCash).toLocaleString('en-IN')}/year TD payout toward annual loan principal prepayment` : ''}.`,
          ],
          steps: [
            `Deploy ₹${misAmt.toLocaleString('en-IN')} in MIS${tdAmt >= 1000 ? ` + ₹${tdAmt.toLocaleString('en-IN')} in 5-Yr TD` : ''}.`,
            'Attach Form ECS-I to credit payouts straight into your EMI bank account while keeping principal intact.',
          ],
          requirements: [
            'Cancelled cheque of your EMI bank account for Form ECS-I (ECS Outward Credit)',
            'KYC documents (Aadhaar, PAN) and Nominee details; MIS in ₹1,000 multiples, TD in ₹100 multiples',
          ],
          childRule: 'NONE',
        },
        { mode: 'lump_sum', amount: totalInv, age },
        settings
      )
    );
  }

  // Medical & Health Insurance Buffer (Beyond Health Insurance: Consumables, Co-Pays, OPD & Deductibles)
  if (
    mode === 'lump_sum' &&
    amount >= 50000 &&
    (lifeGoalId === 'medical_buffer' || lifeGoalId === 'emergency_buffer')
  ) {
    const posa = findByCode('POSA');
    if (Number(age) >= 60 && scss && mis) {
      const scssAmt = Math.floor(Math.min(3000000, amount * 0.6) / 1000) * 1000;
      const rem1 = Math.max(0, amount - scssAmt);
      const misAmt = Math.floor(Math.min(900000, rem1) / 1000) * 1000;
      const tdAmt = td5 ? Math.floor(Math.max(0, rem1 - misAmt) / 100) * 100 : 0;

      const rScss = lumpSumMaturity(scssAmt, scss, 60);
      const rMis = misAmt >= 1000 ? lumpSumMaturity(misAmt, mis, 60) : { totalInvested: 0, maturityValue: 0, monthlyPayout: 0, periodicPayout: 0 };
      const rTd = tdAmt >= 1000 ? lumpSumMaturity(tdAmt, td5, 60) : { totalInvested: 0, maturityValue: 0, monthlyPayout: 0, periodicPayout: 0 };

      const totalInv = rScss.totalInvested + rMis.totalInvested + rTd.totalInvested;
      const finalVal = rScss.maturityValue + rMis.maturityValue + rTd.maturityValue;
      const monthlyMedicalCash = (rScss.monthlyPayout || 0) + (rMis.monthlyPayout || 0) + (rTd.periodicPayout || 0) / 12;
      const eff = totalInv > 0 ? (Math.pow(finalVal / totalInv, 1 / 5) - 1) * 100 : 0;

      const used = [scss, ...(misAmt >= 1000 ? [mis] : []), ...(tdAmt >= 1000 ? [td5] : [])];
      plans.push(
        attachBench(
          {
            id: 'strat_medical_buffer',
            planType: 'Senior Medical Vault',
            title: 'Parents’ OPD, Medicines & Co-Pay Vault (SCSS + MIS)',
            lifeEvent: 'Covering Senior Healthcare Co-Pays, Medicines & OPD',
            schemeIds: used.map((s) => s.id),
            schemes: used,
            category: 'Income',
            horizonMonths: 60,
            lockInMonths: 60,
            totalInvested: totalInv,
            finalMaturityValue: finalVal,
            totalInterest: finalVal - totalInv,
            effectiveAnnualReturn: eff,
            monthlyPayout: monthlyMedicalCash,
            monthlyPayoutPerRupee: totalInv > 0 ? monthlyMedicalCash / totalInv : 0,
            allocation: [
              { schemeName: `${scss.short_name} (Quarterly Medicine & Lab Buffer)`, amount: scssAmt, sharePct: (scssAmt / totalInv) * 100 },
              ...(misAmt >= 1000 ? [{ schemeName: `${mis.short_name} (Monthly OPD & Co-Pay Cash)`, amount: misAmt, sharePct: (misAmt / totalInv) * 100 }] : []),
              ...(tdAmt >= 1000 ? [{ schemeName: `${td5.short_name} (Reserve Overflow)`, amount: tdAmt, sharePct: (tdAmt / totalInv) * 100 }] : []),
            ],
            hasLifeCover: false,
            hasIllustrativeBonus: false,
            insuranceDetails: null,
            unlockBadges: ['Zero TPA Denial Risk'],
            taxFlags: scss.tax_flags || {},
            loanRules: 'No loan facility on SCSS or MIS.',
            prematureRules: 'SCSS can be closed anytime in a medical emergency (1%–1.5% deduction after 1 yr); MIS after 1 yr.',
            summary: `Generates ~₹${Math.round(monthlyMedicalCash).toLocaleString('en-IN')}/month equivalent cashflow from SCSS + MIS to pay regular medicines, diagnostic tests, and senior insurance co-pays without eroding your ₹${totalInv.toLocaleString('en-IN')} corpus.`,
            timeline: [
              { stage: 'Step 1 · Split Vault', title: `₹${scssAmt.toLocaleString('en-IN')} SCSS + ₹${misAmt.toLocaleString('en-IN')} MIS`, detail: 'Balances highest quarterly senior yield (8.2%) with monthly liquidity (7.4%).' },
              { stage: 'Step 2 · Monthly Cash', title: `~₹${Math.round(monthlyMedicalCash).toLocaleString('en-IN')}/mo Ready`, detail: 'Covers OPD visits, pharmacy bills & 10%–30% insurance co-pays automatically.' },
              { stage: 'Step 3 · Year 5', title: `₹${totalInv.toLocaleString('en-IN')} Intact`, detail: 'Principal remains preserved for major hospitalization or extendable in 3-yr blocks.' },
            ],
            howToSteps: [
              `Deposit ₹${scssAmt.toLocaleString('en-IN')} in SCSS (earns quarterly payouts on Apr/Jul/Oct/Jan) and ₹${misAmt.toLocaleString('en-IN')} in MIS (earns monthly payouts).`,
              'Link both via POSB or Form ECS-I to your senior bank account so recurring payouts cover medicines, diagnostics, and non-payable hospital consumables.',
              'If total annual SCSS interest exceeds ₹1,00,000 and overall income is below the taxable limit, submit Form 121 (formerly Form 15H) in April to avoid TDS.',
            ],
            steps: [
              `Open SCSS (₹${scssAmt.toLocaleString('en-IN')}) + MIS (₹${misAmt.toLocaleString('en-IN')}).`,
              `Use ~₹${Math.round(monthlyMedicalCash).toLocaleString('en-IN')}/mo equivalent payouts for OPD, medicines, and co-pays.`,
            ],
            requirements: [
              'Age 60+ (or eligible early-retirement / defence category for SCSS)',
              'Active Savings Account (POSB or bank account via Form ECS-I) and KYC documents (Aadhaar, PAN)',
            ],
            childRule: 'NONE',
          },
          { mode: 'lump_sum', amount: totalInv, age },
          settings
        )
      );
    } else if (posa && td1) {
      const posaAmt = Math.max(5000, Math.round((amount * 0.2) / 1000) * 1000);
      const tdAmt = Math.floor(Math.max(0, amount - posaAmt) / 100) * 100;
      if (tdAmt >= 1000) {
        const rPosa = lumpSumMaturity(posaAmt, posa, 12);
        const rTd1 = lumpSumMaturity(tdAmt, td1, 12);
        const totalInv = rPosa.totalInvested + rTd1.totalInvested;
        const finalVal = rPosa.maturityValue + rTd1.maturityValue;
        const eff = totalInv > 0 ? ((finalVal - totalInv) / totalInv) * 100 : 0;

        plans.push(
          attachBench(
            {
              id: 'strat_medical_buffer',
              planType: 'Medical Cash Buffer',
              title: 'Hospital Discharge & Deductible Buffer (POSA + 1-Yr TD)',
              lifeEvent: 'Covering Hospital Consumables, Co-Pays & Super Top-Up Deductibles',
              schemeIds: [posa.id, td1.id],
              schemes: [posa, td1],
              category: 'Short-term',
              horizonMonths: 12,
              lockInMonths: 6,
              totalInvested: totalInv,
              finalMaturityValue: finalVal,
              totalInterest: finalVal - totalInv,
              effectiveAnnualReturn: eff,
              monthlyPayout: 0,
              monthlyPayoutPerRupee: 0,
              allocation: [
                { schemeName: `${posa.short_name} (20% Instant Admission / Discharge Cash)`, amount: posaAmt, sharePct: (posaAmt / totalInv) * 100 },
                { schemeName: `${td1.short_name} (80% Super Top-Up Deductible Reserve)`, amount: tdAmt, sharePct: (tdAmt / totalInv) * 100 },
              ],
              hasLifeCover: false,
              hasIllustrativeBonus: false,
              insuranceDetails: null,
              unlockBadges: ['Instant + 6-Mo Liquidity'],
              taxFlags: {
                section_80c: false,
                eee: false,
                tax_note:
                  'POSA interest up to ₹3,500 (single) / ₹7,000 (joint) is exempt under Sec 10(15)(i); 1-Yr TD interest is taxable per slab. Annual interest can pay your health insurance + consumables rider renewal (Sec 126 / formerly 80D).',
              },
              loanRules: '1-Yr TD can be pledged as collateral; POSA is instantly withdrawable.',
              prematureRules: 'POSA: Anytime withdrawal (min ₹500 balance) | 1-Yr TD: Exitable after 6 months at 4.0% POSA rate (no 3-yr lock-in like RD).',
              summary: `Keeps ₹${posaAmt.toLocaleString('en-IN')} instantly accessible in POSA (4.0%) for immediate hospital consumables and admission deposits, while ₹${tdAmt.toLocaleString('en-IN')} earns 7.08% effective yield in 1-Yr TD to back your health insurance co-pay or super top-up deductible.`,
              timeline: [
                { stage: 'Step 1 · Instant Cash', title: `₹${posaAmt.toLocaleString('en-IN')} in POSA`, detail: 'Available 24×7 via ATM/debit card or NEFT for non-payable hospital items at discharge.' },
                { stage: 'Step 2 · Deductible Core', title: `₹${tdAmt.toLocaleString('en-IN')} in 1-Yr TD`, detail: 'Earns 6.90% p.a. (quarterly compounded) and stays exitable after 6 months if a claim arises.' },
                { stage: 'Step 3 · Every Year', title: `~₹${Math.round(finalVal - totalInv).toLocaleString('en-IN')}/yr Interest`, detail: 'Auto-renews each year or funds your annual health insurance consumables rider.' },
              ],
              howToSteps: [
                `Keep ₹${posaAmt.toLocaleString('en-IN')} in a Single or Joint 'B' Post Office Savings Account (POSA) with ATM/e-banking enabled for instant hospital bills.`,
                `Park the remaining ₹${tdAmt.toLocaleString('en-IN')} in 1-Yr Time Deposit(s) (split into 2–4 smaller TDs so you only break what you need during a claim).`,
                `Use the ~₹${Math.round(finalVal - totalInv).toLocaleString('en-IN')}/year earned interest to pay your annual health insurance or super top-up renewal premium.`,
              ],
              steps: [
                `Hold ₹${posaAmt.toLocaleString('en-IN')} in POSA for immediate admission/consumables.`,
                `Park ₹${tdAmt.toLocaleString('en-IN')} in 1-Yr TD(s) for deductible/co-pay backup.`,
              ],
              requirements: [
                "Single or Joint 'B' Post Office Savings Account (POSA) with ATM / DOP Mobile Banking",
                'KYC documents (Aadhaar, PAN) and Nominee details',
              ],
              childRule: 'NONE',
            },
            { mode: 'lump_sum', amount: totalInv, age },
            settings
          )
        );
      }
    }
  }

  // Perpetual Annual Insurance Renewal Fund (Car + Bike + Health Lump-Sum Renewals via 5-Yr TD)
  if (mode === 'lump_sum' && td5 && amount >= 100000 && lifeGoalId === 'annual_renewals') {
    const tdAmt = Math.floor(amount / 100) * 100;
    const rTd = lumpSumMaturity(tdAmt, td5, 60);
    const annualRenewalPayout = rTd.periodicPayout || 0;

    plans.push(
      attachBench(
        {
          id: 'strat_annual_renewal_endowment',
          planType: 'Perpetual Renewal Fund',
          title: 'Perpetual Annual Renewal Fund (5-Yr TD → Yearly Insurance Bills)',
          lifeEvent: 'Funding Annual Car, Bike & Health Insurance Renewals Forever',
          schemeIds: [td5.id],
          schemes: [td5],
          category: 'Income',
          horizonMonths: 60,
          lockInMonths: 60,
          totalInvested: rTd.totalInvested,
          finalMaturityValue: rTd.maturityValue,
          totalInterest: rTd.totalInterest,
          effectiveAnnualReturn: rTd.effectiveAnnualReturn,
          periodicPayout: annualRenewalPayout,
          payoutFrequency: 'ANNUAL',
          monthlyPayout: 0,
          monthlyPayoutPerRupee: 0,
          hasLifeCover: false,
          hasIllustrativeBonus: false,
          insuranceDetails: null,
          unlockBadges: ['Skips 4%–8% Monthly Loading'],
          taxFlags: td5.tax_flags || {},
          loanRules: td5.loan_rules,
          prematureRules: td5.premature_rules,
          summary: `Park ₹${tdAmt.toLocaleString('en-IN')} once in a 5-Yr Time Deposit (7.71% effective annual yield). It pays ~₹${Math.round(annualRenewalPayout).toLocaleString('en-IN')} every single year directly into your bank/POSB account to pay Car, Bike & Health renewals in one lump sum while your ₹${tdAmt.toLocaleString('en-IN')} stays untouched.`,
          timeline: [
            { stage: 'Step 1 · Open 5-Yr TD', title: `₹${tdAmt.toLocaleString('en-IN')} Once`, detail: 'Time the opening month 2–4 weeks before your biggest annual insurance renewal.' },
            { stage: 'Step 2 · Every Year', title: `₹${Math.round(annualRenewalPayout).toLocaleString('en-IN')}/yr Auto Credit`, detail: 'Yearly interest credits to POSB or any bank account via Form ECS-I.' },
            { stage: 'Step 3 · Year 5+', title: 'Extend Up to 2 Times', detail: 'Extend for 15 total years while keeping your full principal intact.' },
          ],
          howToSteps: [
            `Open a 5-Year Time Deposit of ₹${tdAmt.toLocaleString('en-IN')} roughly 1 month before your annual Health / Car / Bike insurance renewal month.`,
            'Link to POSB or submit Form ECS-I to credit the annual payout directly into your primary bank account.',
            `Use the ~₹${Math.round(annualRenewalPayout).toLocaleString('en-IN')}/year interest to pay annual insurance renewals in one lump sum (saving 4%–8% insurer installment loading charges).`,
          ],
          steps: [
            `Deposit ₹${tdAmt.toLocaleString('en-IN')} in a 5-Yr TD timed ahead of your renewal month.`,
            `Use the ~₹${Math.round(annualRenewalPayout).toLocaleString('en-IN')}/year payout for Car, Bike & Health renewals.`,
          ],
          requirements: [
            'Active POSB account or any bank account with Form ECS-I (ECS Outward Credit)',
            'KYC documents (Aadhaar, PAN) and Nominee details; TD in ₹100 multiples',
          ],
          childRule: 'NONE',
        },
        { mode: 'lump_sum', amount: tdAmt, age },
        settings
      )
    );
  }

  return plans;
}
