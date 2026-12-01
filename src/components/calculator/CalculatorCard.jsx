/**
 * Smart Return Maximizer input card styled in the warm cream, deep forest (#0B3B34),
 * and rupee gold (#F2B134) brand palette.
 * Strictly UI-only: reads and updates user inputs via Zustand (usePlannerStore).
 */
import { useEffect, useState } from 'react';
import { ArrowRight, Calendar, Clock, Sparkles, UserCheck, Baby } from 'lucide-react';
import { usePlannerStore } from '@/store/usePlannerStore';
import { AMOUNT_LIMITS, HORIZON_LIMITS, CHILD_OPTIONS, PRIMARY_GOALS } from '@/config/limits';
import { calculateCompletedAge, formatINR } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function CalculatorCard({ profiles = [], onSubmit }) {
  const mode = usePlannerStore((s) => s.mode);
  const lumpSumAmount = usePlannerStore((s) => s.lumpSumAmount);
  const monthlyAmount = usePlannerStore((s) => s.monthlyAmount);
  const horizonYears = usePlannerStore((s) => s.horizonYears);
  const dob = usePlannerStore((s) => s.dob);
  const profileId = usePlannerStore((s) => s.profileId);
  const goal = usePlannerStore((s) => s.goal);
  const childType = usePlannerStore((s) => s.childType);
  const childAge = usePlannerStore((s) => s.childAge);

  const setMode = usePlannerStore((s) => s.setMode);
  const setAmount = usePlannerStore((s) => s.setAmount);
  const setHorizonYears = usePlannerStore((s) => s.setHorizonYears);
  const setDob = usePlannerStore((s) => s.setDob);
  const setProfileId = usePlannerStore((s) => s.setProfileId);
  const setGoal = usePlannerStore((s) => s.setGoal);
  const setChildType = usePlannerStore((s) => s.setChildType);
  const setChildAge = usePlannerStore((s) => s.setChildAge);

  const activeAmount = mode === 'monthly' ? monthlyAmount : lumpSumAmount;
  const limits = AMOUNT_LIMITS[mode];
  const age = calculateCompletedAge(dob);
  const isInvalidAge = age === null || age < 18;

  const [amountDraft, setAmountDraft] = useState(String(activeAmount));

  useEffect(() => {
    setAmountDraft(String(activeAmount));
  }, [activeAmount, mode]);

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

  const displayAmountNumber = amountDraft === '' ? 0 : Number(amountDraft);

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (isInvalidAge) return;
    commitAmountDraft();
    onSubmit?.();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      aria-label="Smart Return Maximizer Calculator"
      className="mx-auto w-full max-w-[540px] rounded-3xl border border-[#E5DFCE] bg-white p-5 shadow-xl shadow-[#0B3B34]/6 sm:p-7"
    >
      <div className="space-y-6">
        {/* 1. Segmented Toggle: Lump Sum | Monthly Saving */}
        <div>
          <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
            1. Investment Mode
          </span>
          <div
            role="tablist"
            aria-label="Investment mode"
            className="grid grid-cols-2 rounded-2xl bg-[#F2EDE0] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'lump_sum'}
              onClick={() => setMode('lump_sum')}
              className={cn(
                'rounded-xl py-2.5 text-sm font-bold transition-all cursor-pointer',
                mode === 'lump_sum'
                  ? 'bg-[#0B3B34] text-[#FAF7EE] shadow-xs'
                  : 'text-[#3D5C56] hover:text-[#0B3B34]'
              )}
            >
              Lump Sum
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'monthly'}
              onClick={() => setMode('monthly')}
              className={cn(
                'rounded-xl py-2.5 text-sm font-bold transition-all cursor-pointer',
                mode === 'monthly'
                  ? 'bg-[#0B3B34] text-[#FAF7EE] shadow-xs'
                  : 'text-[#3D5C56] hover:text-[#0B3B34]'
              )}
            >
              Monthly Saving
            </button>
          </div>
        </div>

        {/* 2. Amount Input + Quick Chips */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="amount-input"
              className="text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]"
            >
              2. {mode === 'monthly' ? 'Monthly Deposit Amount' : 'One-Time Deposit Amount'}
            </label>
            <span
              className="rounded-full border border-[#F2B134]/40 bg-[#FEF6E4] px-2.5 py-0.5 text-xs font-extrabold text-[#0B3B34]"
              aria-live="polite"
            >
              {formatINR(displayAmountNumber)}
              {mode === 'monthly' ? '/mo' : ''}
            </span>
          </div>

          <div className="relative">
            <span
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-extrabold text-[#3D5C56]"
              aria-hidden="true"
            >
              ₹
            </span>
            <input
              id="amount-input"
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={amountDraft}
              onChange={(e) => handleAmountChange(e.target.value)}
              onBlur={commitAmountDraft}
              className="w-full rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 py-3 pl-9 pr-4 text-lg font-extrabold text-[#0B3B34] transition-colors focus:border-[#0B3B34] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-2.5 grid grid-cols-4 gap-2" role="group" aria-label="Quick amount presets">
            {limits.quickChips.map((chip) => {
              const selected = activeAmount === chip.value;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => { setAmount(chip.value); setAmountDraft(String(chip.value)); }}
                  className={cn(
                    'rounded-xl border px-2 py-2 text-xs font-bold transition-all cursor-pointer',
                    selected
                      ? 'border-[#0B3B34] bg-[#EDF6F3] text-[#0B3B34] ring-1 ring-[#0B3B34]/20'
                      : 'border-[#E5DFCE] bg-white text-[#3D5C56] hover:border-[#0B3B34]/40 hover:bg-[#FAF7EE]'
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Investment Horizon (Years) */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="horizon-input"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]"
            >
              <Clock className="h-3.5 w-3.5 text-[#3D5C56]" aria-hidden="true" />
              <span>3. Investment Horizon (Years)</span>
            </label>
            <span
              className="rounded-full bg-[#0B3B34] px-2.5 py-0.5 text-xs font-extrabold text-[#F2B134]"
              aria-live="polite"
            >
              {horizonYears} {horizonYears === 1 ? 'Year' : 'Years'}
            </span>
          </div>

          <input
            id="horizon-input"
            type="number"
            inputMode="numeric"
            min={HORIZON_LIMITS.min}
            max={HORIZON_LIMITS.max}
            step={1}
            value={horizonYears}
            onChange={(e) => setHorizonYears(e.target.value)}
            className="w-full rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 px-4 py-3 text-base font-extrabold text-[#0B3B34] transition-colors focus:border-[#0B3B34] focus:bg-white focus:outline-none"
          />

          <div
            className="mt-2.5 flex flex-wrap gap-1.5"
            role="group"
            aria-label="Quick investment horizon presets"
          >
            {HORIZON_LIMITS.quickChips.map((chip) => {
              const selected = horizonYears === chip.value;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setHorizonYears(chip.value)}
                  className={cn(
                    'rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer',
                    selected
                      ? 'border-[#0B3B34] bg-[#EDF6F3] text-[#0B3B34] ring-1 ring-[#0B3B34]/20'
                      : 'border-[#E5DFCE] bg-white text-[#3D5C56] hover:border-[#0B3B34]/40 hover:bg-[#FAF7EE]'
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-[#3D5C56]">
            Schemes whose lock-in or maturity exceeds {horizonYears}{' '}
            {horizonYears === 1 ? 'year' : 'years'} are automatically excluded from your ranked list.
          </p>
        </div>

        {/* 4. Date of Birth + Live Age Pill */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="dob-input"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]"
            >
              <Calendar className="h-3.5 w-3.5 text-[#3D5C56]" aria-hidden="true" />
              <span>4. Date of Birth</span>
            </label>

            {age !== null ? (
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-extrabold',
                  age >= 18
                    ? 'bg-[#0B3B34] text-[#FAF7EE]'
                    : 'bg-[#FEF6E4] text-[#8A5A00]'
                )}
              >
                Age {age}
              </span>
            ) : (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                Enter valid date
              </span>
            )}
          </div>

          <input
            id="dob-input"
            type="date"
            required
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="w-full rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 px-4 py-3 text-sm font-semibold text-[#0B3B34] transition-colors focus:border-[#0B3B34] focus:bg-white focus:outline-none"
          />

          {isInvalidAge && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
              Please enter a date of birth for an adult saver (18+ completed years).
            </p>
          )}
        </div>

        {/* 5. Education / Work Profile */}
        <div>
          <label
            htmlFor="profile-select"
            className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#3D5C56]" aria-hidden="true" />
            <span>5. Education / Work Profile</span>
          </label>
          <select
            id="profile-select"
            value={profileId}
            onChange={(e) => setProfileId(e.target.value)}
            className="w-full rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 px-4 py-3 text-sm font-semibold text-[#0B3B34] transition-colors focus:border-[#0B3B34] focus:bg-white focus:outline-none"
          >
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.label}
              </option>
            ))}
          </select>
        </div>

        {/* 6. Primary Goal Chips (Single Select) */}
        <div>
          <span className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
            <Sparkles className="h-3.5 w-3.5 text-[#3D5C56]" aria-hidden="true" />
            <span>6. Primary Financial Goal</span>
          </span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Primary financial goal">
            {PRIMARY_GOALS.map((item) => {
              const selected = goal === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setGoal(item.id)}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-left text-xs font-bold transition-all cursor-pointer',
                    selected
                      ? 'border-[#0B3B34] bg-[#EDF6F3] text-[#0B3B34] ring-1 ring-[#0B3B34]/20'
                      : 'border-[#E5DFCE] bg-white text-[#3D5C56] hover:border-[#0B3B34]/40 hover:bg-[#FAF7EE]'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 7. Planning for a Child (Optional) */}
        <div>
          <span className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
            <Baby className="h-3.5 w-3.5 text-[#3D5C56]" aria-hidden="true" />
            <span>7. Planning for a Child? (Optional)</span>
          </span>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Child planning option">
            {CHILD_OPTIONS.map((opt) => {
              const selected = childType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setChildType(opt.id)}
                  className={cn(
                    'rounded-xl border px-2.5 py-2.5 text-xs font-bold transition-all cursor-pointer',
                    selected
                      ? 'border-[#0B3B34] bg-[#EDF6F3] text-[#0B3B34] ring-1 ring-[#0B3B34]/20'
                      : 'border-[#E5DFCE] bg-white text-[#3D5C56] hover:border-[#0B3B34]/40 hover:bg-[#FAF7EE]'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {childType === 'girl_under_10' && (
            <div className="mt-3 rounded-2xl border border-[#0B3B34]/20 bg-[#EDF6F3] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="child-age-input"
                  className="text-xs font-bold text-[#0B3B34]"
                >
                  Girl Child’s Completed Age (0–10 yrs)
                </label>
                <input
                  id="child-age-input"
                  type="number"
                  min={0}
                  max={10}
                  value={childAge}
                  onChange={(e) => setChildAge(e.target.value)}
                  className="w-20 rounded-xl border border-[#0B3B34]/30 bg-white px-3 py-1.5 text-center text-sm font-extrabold text-[#0B3B34] focus:border-[#0B3B34] focus:outline-none"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#3D5C56]">
                Sukanya Samriddhi Account (SSA) requires the girl child to be strictly under 10 years at opening.
              </p>
            </div>
          )}
        </div>

        {/* 8. Primary CTA */}
        <Button
          type="submit"
          variant="emerald"
          size="lg"
          disabled={isInvalidAge}
          className="h-13 w-full text-base font-extrabold tracking-tight"
        >
          <span>Make My Money Work</span>
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F2B134] text-[#0B3B34]">
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Button>

        <p className="text-center text-[11px] text-[#3D5C56]">
          No phone number or login required. Illustrative educational projections only.
        </p>
      </div>
    </form>
  );
}
