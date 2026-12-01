/**
 * 4-Tab, 19-Goal Life-Event First Calculator front door for moneyfollows.com.
 * Keeps everything on one screen: pick a tab -> tap your household goal ->
 * fill only 2–3 tailored inputs -> click CTA to run the full calculation engine.
 */
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Backpack,
  Bike,
  BookOpen,
  Car,
  CheckCircle2,
  Clock,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Home,
  Info,
  Landmark,
  LifeBuoy,
  Plane,
  Scale,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Sunrise,
  Users,
  Wallet,
} from 'lucide-react';
import { usePlannerStore } from '@/store/usePlannerStore';
import { LIFE_GOAL_TABS, LIFE_GOALS, getLifeGoalById } from '@/data/lifeGoals';
import { AMOUNT_LIMITS, HORIZON_LIMITS } from '@/config/limits';
import { calculateCompletedAge, formatINR } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const GOAL_ICONS = {
  Smartphone,
  ShieldCheck,
  Plane,
  Bike,
  LifeBuoy,
  HeartHandshake,
  Car,
  Home,
  Scale,
  Store,
  GraduationCap,
  Backpack,
  BookOpen,
  HeartPulse,
  Users,
  Wallet,
  Landmark,
  Sunrise,
  Award,
};

export function LifeEventCalculator({ profiles = [], onSubmit }) {
  const activeTab = usePlannerStore((s) => s.activeLifeGoalTab);
  const activeGoalId = usePlannerStore((s) => s.activeLifeGoalId);
  const mode = usePlannerStore((s) => s.mode);
  const lumpSumAmount = usePlannerStore((s) => s.lumpSumAmount);
  const monthlyAmount = usePlannerStore((s) => s.monthlyAmount);
  const horizonYears = usePlannerStore((s) => s.horizonYears);
  const dob = usePlannerStore((s) => s.dob);
  const profileId = usePlannerStore((s) => s.profileId);
  const childAge = usePlannerStore((s) => s.childAge);
  const loanRate = usePlannerStore((s) => s.loanRate);
  const loanTaxSlab = usePlannerStore((s) => s.loanTaxSlab);

  const setActiveTab = usePlannerStore((s) => s.setActiveLifeGoalTab);
  const selectLifeGoal = usePlannerStore((s) => s.selectLifeGoal);
  const setMode = usePlannerStore((s) => s.setMode);
  const setAmount = usePlannerStore((s) => s.setAmount);
  const setHorizonYears = usePlannerStore((s) => s.setHorizonYears);
  const setAgeNumeric = usePlannerStore((s) => s.setAgeNumeric);
  const setProfileId = usePlannerStore((s) => s.setProfileId);
  const setChildAge = usePlannerStore((s) => s.setChildAge);
  const setLoanRate = usePlannerStore((s) => s.setLoanRate);
  const setLoanTaxSlab = usePlannerStore((s) => s.setLoanTaxSlab);

  const activeGoal = getLifeGoalById(activeGoalId) || LIFE_GOALS[0];
  const tabGoals = LIFE_GOALS.filter((g) => g.tabId === activeTab);
  const activeAmount = mode === 'monthly' ? monthlyAmount : lumpSumAmount;
  const limits = AMOUNT_LIMITS[mode];
  const age = calculateCompletedAge(dob) || 35;

  const chips =
    activeGoal.quickChips?.[mode] ||
    activeGoal.quickChips?.lump_sum ||
    limits.quickChips;

  const showHorizon = activeGoal.fields.includes('horizon');
  const showAge = activeGoal.fields.includes('age');
  const showChildAge = activeGoal.fields.includes('childAge');
  const showProfile = activeGoal.fields.includes('profile');
  const showLoanContext = activeGoal.fields.includes('loanContext');

  // Local text state so users can backspace completely to empty / 0 before typing their desired amount
  const [amountDraft, setAmountDraft] = useState(String(activeAmount));
  const [ageDraft, setAgeDraft] = useState(String(age));

  useEffect(() => {
    setAmountDraft(String(activeAmount));
  }, [activeAmount, mode, activeGoalId]);

  useEffect(() => {
    setAgeDraft(String(age));
  }, [age, activeGoalId]);

  const handleAmountChange = (raw) => {
    const cleaned = raw.replace(/[^0-9]/g, '');
    setAmountDraft(cleaned);
    if (cleaned === '') return;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= limits.min) {
      setAmount(parsed);
    }
  };

  const commitAmountDraft = () => {
    const parsed = Number(amountDraft);
    if (!amountDraft || !Number.isFinite(parsed) || parsed < limits.min) {
      setAmount(limits.min);
      setAmountDraft(String(limits.min));
      return;
    }
    const clamped = Math.min(limits.max, Math.round(parsed));
    setAmount(clamped);
    setAmountDraft(String(clamped));
  };

  const handleAgeChange = (raw) => {
    const cleaned = raw.replace(/[^0-9]/g, '').slice(0, 2);
    setAgeDraft(cleaned);
    const parsed = Number(cleaned);
    if (cleaned !== '' && Number.isFinite(parsed) && parsed >= 18 && parsed <= 85) {
      setAgeNumeric(parsed);
    }
  };

  const commitAgeDraft = () => {
    const parsed = Number(ageDraft);
    const safeAge = Number.isFinite(parsed) ? Math.min(85, Math.max(18, Math.round(parsed))) : 35;
    setAgeNumeric(safeAge);
    setAgeDraft(String(safeAge));
  };

  const displayAmountNumber = amountDraft === '' ? 0 : Number(amountDraft);

  const postTaxDepositYield = 7.5 * (1 - loanTaxSlab / 100);
  const prepaySavesMore = loanRate > postTaxDepositYield + 0.5;

  const handleFormSubmit = (event) => {
    event.preventDefault();
    commitAmountDraft();
    commitAgeDraft();
    onSubmit?.();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      aria-label="Life-Event National Small Savings Calculator"
      className="mx-auto w-full max-w-4xl rounded-3xl border border-[#E5DFCE] bg-white p-5 shadow-xl shadow-[#0B3B34]/6 sm:p-7"
    >
      <div className="space-y-6">
        {/* Step 1: 4 Category Tabs */}
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
              1. Pick your goal category
            </span>
            <span className="text-xs font-semibold text-[#0F766E]">
              19 real-life situations
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Life goal categories"
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {LIFE_GOAL_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    const firstInTab = LIFE_GOALS.find((g) => g.tabId === tab.id);
                    if (firstInTab && activeGoal.tabId !== tab.id) {
                      selectLifeGoal(firstInTab.id);
                    }
                  }}
                  className={cn(
                    'cursor-pointer rounded-2xl border px-3 py-2.5 text-left text-xs font-extrabold transition-all sm:text-center',
                    isSelected
                      ? 'border-[#0B3B34] bg-[#0B3B34] text-[#FAF7EE] shadow-sm'
                      : 'border-[#E5DFCE] bg-[#FAF7EE]/70 text-[#3D5C56] hover:border-[#0B3B34]/40 hover:text-[#0B3B34]'
                  )}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Life-Goal Cards inside active tab (4–5 cards max) */}
        <div>
          <span className="mb-2.5 block text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
            2. What are you saving for?
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {tabGoals.map((goalItem) => {
              const Icon = GOAL_ICONS[goalItem.icon] || Sparkles;
              const isSelected = activeGoal.id === goalItem.id;
              return (
                <button
                  key={goalItem.id}
                  type="button"
                  onClick={() => selectLifeGoal(goalItem.id)}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left transition-all',
                    isSelected
                      ? 'border-2 border-[#0B3B34] bg-[#EDF6F3] shadow-sm'
                      : 'border-[#E5DFCE] bg-white hover:border-[#0B3B34]/40 hover:bg-[#FAF7EE]/60'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                      isSelected
                        ? 'bg-[#0B3B34] text-[#F2B134]'
                        : 'bg-[#FAF7EE] text-[#0B3B34]'
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[#0B3B34] sm:text-sm">
                      {goalItem.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-[#3D5C56]">
                      {goalItem.subtitle}
                    </p>
                    <span className="mt-1.5 inline-block rounded-full border border-[#E5DFCE] bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#0F766E]">
                      {goalItem.horizonBadge}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Tailored 2–3 Inputs for the Selected Goal */}
        <div className="space-y-4 rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 p-4 sm:p-5">
          <div>
            <p className="text-xs font-extrabold text-[#0B3B34]">
              3. Customize for: {activeGoal.title}
            </p>
            <p className="mt-0.5 text-xs text-[#3D5C56]">{activeGoal.callout}</p>
          </div>

          {activeGoal.allowModeToggle && (
            <div
              role="tablist"
              aria-label="Funding mode"
              className="grid max-w-sm grid-cols-2 rounded-xl border border-[#E5DFCE] bg-white p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'monthly'}
                onClick={() => setMode('monthly')}
                className={cn(
                  'cursor-pointer rounded-lg py-2 text-xs font-bold transition-all',
                  mode === 'monthly'
                    ? 'bg-[#0B3B34] text-[#FAF7EE]'
                    : 'text-[#3D5C56] hover:text-[#0B3B34]'
                )}
              >
                {activeGoal.modeLabels?.monthly || 'Monthly Saving'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'lump_sum'}
                onClick={() => setMode('lump_sum')}
                className={cn(
                  'cursor-pointer rounded-lg py-2 text-xs font-bold transition-all',
                  mode === 'lump_sum'
                    ? 'bg-[#0B3B34] text-[#FAF7EE]'
                    : 'text-[#3D5C56] hover:text-[#0B3B34]'
                )}
              >
                {activeGoal.modeLabels?.lump_sum || 'One-Time Lump Sum'}
              </button>
            </div>
          )}

          {/* Amount Input + Quick Chips */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="life-goal-amount"
                className="text-xs font-bold text-[#0B3B34]"
              >
                {activeGoal.amountLabel}
              </label>
              <span className="rounded-full border border-[#F2B134]/50 bg-[#FEF6E4] px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-[#0B3B34]">
                {formatINR(displayAmountNumber)}
                {mode === 'monthly' ? '/mo' : ''}
              </span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-extrabold text-[#3D5C56]">
                  ₹
                </span>
                <input
                  id="life-goal-amount"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={amountDraft}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  onBlur={commitAmountDraft}
                  className="w-full rounded-xl border border-[#D8D0BC] bg-white py-2.5 pl-8 pr-4 text-sm font-extrabold tabular-nums text-[#0B3B34] focus:border-[#0B3B34] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {chips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => { setAmount(chip.value); setAmountDraft(String(chip.value)); }}
                    className={cn(
                      'cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-bold transition-all',
                      activeAmount === chip.value
                        ? 'border-[#0B3B34] bg-[#0B3B34] text-[#FAF7EE]'
                        : 'border-[#D8D0BC] bg-white text-[#3D5C56] hover:border-[#0B3B34]'
                    )}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {(showHorizon || showAge || showChildAge || showProfile) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {showHorizon && (
                <div>
                  <label
                    htmlFor="life-goal-horizon"
                    className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#0B3B34]"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                    <span>
                      Time until goal: {horizonYears} {horizonYears === 1 ? 'Year' : 'Years'}
                    </span>
                  </label>
                  <input
                    id="life-goal-horizon"
                    type="range"
                    min={HORIZON_LIMITS.min}
                    max={25}
                    value={Math.min(25, horizonYears)}
                    onChange={(e) => setHorizonYears(Number(e.target.value))}
                    className="w-full accent-[#0B3B34]"
                  />
                </div>
              )}

              {showAge && (
                <div>
                  <label
                    htmlFor="life-goal-age"
                    className="mb-1 block text-xs font-bold text-[#0B3B34]"
                  >
                    {activeGoal.id === 'parents_pension'
                      ? 'Parent’s age (60+ unlocks SCSS)'
                      : activeGoal.id === 'medical_buffer'
                        ? 'Account holder’s age (60+ unlocks SCSS + MIS)'
                        : 'Your current age'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="life-goal-age"
                      type="text"
                      inputMode="numeric"
                      placeholder="35"
                      value={ageDraft}
                      onChange={(e) => handleAgeChange(e.target.value)}
                      onBlur={commitAgeDraft}
                      className="w-24 rounded-xl border border-[#D8D0BC] bg-white px-3 py-2 text-sm font-extrabold tabular-nums text-[#0B3B34]"
                    />
                    {activeGoal.id === 'medical_buffer' && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAgeNumeric(35)}
                          className={cn(
                            'cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold',
                            age < 60
                              ? 'border-[#0B3B34] bg-[#0B3B34] text-[#FAF7EE]'
                              : 'border-[#D8D0BC] bg-white text-[#3D5C56]'
                          )}
                        >
                          Self (&lt;60)
                        </button>
                        <button
                          type="button"
                          onClick={() => setAgeNumeric(64)}
                          className={cn(
                            'cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold',
                            age >= 60
                              ? 'border-[#0B3B34] bg-[#0B3B34] text-[#FAF7EE]'
                              : 'border-[#D8D0BC] bg-white text-[#3D5C56]'
                          )}
                        >
                          Parents (60+)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {showChildAge && (
                <div>
                  <label
                    htmlFor="life-goal-child-age"
                    className="mb-1 block text-xs font-bold text-[#0B3B34]"
                  >
                    Daughter’s age (must be under 10 for SSA)
                  </label>
                  <input
                    id="life-goal-child-age"
                    type="number"
                    min={0}
                    max={9}
                    value={Math.min(9, childAge)}
                    onChange={(e) => setChildAge(e.target.value)}
                    className="w-24 rounded-xl border border-[#D8D0BC] bg-white px-3 py-2 text-sm font-extrabold tabular-nums text-[#0B3B34]"
                  />
                </div>
              )}

              {showProfile && profiles.length > 0 && (
                <div>
                  <label
                    htmlFor="life-goal-profile"
                    className="mb-1 block text-xs font-bold text-[#0B3B34]"
                  >
                    Occupation / Eligibility (unlocks PLI / RPLI)
                  </label>
                  <select
                    id="life-goal-profile"
                    value={profileId}
                    onChange={(e) => setProfileId(e.target.value)}
                    className="w-full rounded-xl border border-[#D8D0BC] bg-white px-3 py-2 text-xs font-bold text-[#0B3B34]"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {showLoanContext && (
            <div className="space-y-3 rounded-xl border border-[#D8D0BC] bg-white p-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="loan-rate-input"
                    className="mb-1 block text-xs font-bold text-[#0B3B34]"
                  >
                    Your current loan interest rate (% p.a.)
                  </label>
                  <input
                    id="loan-rate-input"
                    type="number"
                    step="0.25"
                    min={4}
                    max={24}
                    value={loanRate}
                    onChange={(e) => setLoanRate(e.target.value)}
                    className="w-28 rounded-lg border border-[#D8D0BC] px-3 py-1.5 text-sm font-extrabold tabular-nums text-[#0B3B34]"
                  />
                </div>
                <div>
                  <span className="mb-1 block text-xs font-bold text-[#0B3B34]">
                    Your income tax slab
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 10, 20, 30].map((slab) => (
                      <button
                        key={slab}
                        type="button"
                        onClick={() => setLoanTaxSlab(slab)}
                        className={cn(
                          'cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold',
                          loanTaxSlab === slab
                            ? 'border-[#0B3B34] bg-[#0B3B34] text-[#FAF7EE]'
                            : 'border-[#D8D0BC] bg-[#FAF7EE] text-[#3D5C56]'
                        )}
                      >
                        {slab}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div
                className={cn(
                  'flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs leading-relaxed',
                  prepaySavesMore
                    ? 'border border-amber-200 bg-amber-50 text-amber-950'
                    : 'border border-emerald-200 bg-emerald-50 text-emerald-950'
                )}
              >
                {prepaySavesMore ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                )}
                <p>
                  <strong>Candid Prepay vs. Offset Check:</strong> At the {loanTaxSlab}% slab, a 7.5%
                  sovereign deposit nets <strong>~{postTaxDepositYield.toFixed(2)}% post-tax</strong> vs. your{' '}
                  <strong>{loanRate.toFixed(2)}% loan</strong>.{' '}
                  {prepaySavesMore
                    ? 'If you already hold a separate 6-month emergency fund, prepaying the loan directly saves more interest; use the Offset Shield only if you need to preserve cash liquidity.'
                    : 'Because your post-tax deposit return is close to (or beats) your concessional loan rate, offsetting via MIS + 5-Yr TD preserves liquidity while easing monthly EMIs.'}
                </p>
              </div>
            </div>
          )}

          {activeAmount > 1000000 && (
            <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-sky-900">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden="true" />
              <span>
                Deposits above ₹10,00,000 fall under High-Risk KYC (CBS Manual 2026): carry Proof of
                Source of Funds (bank statement, last 3 yrs ITR, or sale/gift deed).
              </span>
            </div>
          )}
        </div>

        {/* Primary CTA */}
        <Button
          type="submit"
          size="lg"
          className="w-full cursor-pointer rounded-2xl bg-[#0B3B34] py-6 text-base font-extrabold text-[#FAF7EE] shadow-lg shadow-[#0B3B34]/20 hover:bg-[#0F4A41]"
        >
          <span>Make My Money Work</span>
          <ArrowRight className="ml-2 h-5 w-5 text-[#F2B134]" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
