/**
 * Zustand store for UI state and calculator user inputs ONLY.
 * Strictly separated from server catalog state (managed by TanStack Query)
 * and calculation logic (pure functions in src/engine/).
 */
import { create } from 'zustand';
import { AMOUNT_LIMITS, HORIZON_LIMITS, clampAmount, clampHorizonYears } from '@/config/limits';
import { getLifeGoalById } from '@/data/lifeGoals';

const DEFAULT_DOB = '1991-06-15'; // Age 35 in Nov 2026

function dobFromAge(age) {
  const num = Number(age);
  const safeAge = Number.isFinite(num) ? Math.min(90, Math.max(18, Math.round(num))) : 35;
  return `${new Date().getFullYear() - safeAge}-06-15`;
}

export const usePlannerStore = create((set) => ({
  // Calculator front-door view: 'life_event' (19-goal 4-tab flow) | 'classic'
  calculatorView: 'life_event',
  activeLifeGoalTab: 'quick_goals',
  activeLifeGoalId: 'first_gadget',

  // Loan-offset candid comparison helper inputs (UI-only)
  loanRate: 8.75,
  loanTaxSlab: 20,

  // Core planner inputs
  mode: 'monthly', // matches default activeLifeGoalId ('first_gadget')
  lumpSumAmount: AMOUNT_LIMITS.lump_sum.defaultValue,
  monthlyAmount: 5000,
  horizonYears: 1,
  dob: dobFromAge(26),
  profileId: 'prof_grad',
  goal: 'highest_return',
  childType: 'none', // 'none' | 'girl_under_10' | 'boy'
  childAge: 4,

  // Results reveal trigger (revealed only after CTA click)
  hasSubmitted: false,
  submissionCount: 0,

  // Actions
  setCalculatorView: (view) =>
    set({
      calculatorView: view === 'classic' ? 'classic' : 'life_event',
    }),

  setActiveLifeGoalTab: (tabId) => set({ activeLifeGoalTab: tabId }),

  selectLifeGoal: (goalId) =>
    set((state) => {
      const cfg = getLifeGoalById(goalId);
      if (!cfg) return state;
      const d = cfg.defaults || {};
      const nextMode = d.mode === 'monthly' ? 'monthly' : 'lump_sum';
      const nextAmt = clampAmount(nextMode, d.amount || (nextMode === 'monthly' ? 10000 : 500000));
      return {
        calculatorView: 'life_event',
        activeLifeGoalTab: cfg.tabId,
        activeLifeGoalId: cfg.id,
        mode: nextMode,
        lumpSumAmount: nextMode === 'lump_sum' ? nextAmt : state.lumpSumAmount,
        monthlyAmount: nextMode === 'monthly' ? nextAmt : state.monthlyAmount,
        horizonYears: clampHorizonYears(d.horizonYears || 5),
        dob: d.age ? dobFromAge(d.age) : state.dob,
        goal: d.goal || 'highest_return',
        childType: d.childType || 'none',
        childAge: d.childAge !== undefined ? d.childAge : state.childAge,
      };
    }),

  setLoanRate: (rawRate) => {
    const num = Number(rawRate);
    set({ loanRate: Number.isFinite(num) ? Math.min(24, Math.max(4, num)) : 8.75 });
  },

  setLoanTaxSlab: (slab) => set({ loanTaxSlab: Number(slab) || 0 }),

  setMode: (mode) =>
    set({
      mode: mode === 'monthly' ? 'monthly' : 'lump_sum',
    }),

  setAmount: (rawValue) =>
    set((state) => {
      const clamped = clampAmount(state.mode, rawValue);
      return state.mode === 'monthly'
        ? { monthlyAmount: clamped }
        : { lumpSumAmount: clamped };
    }),

  setHorizonYears: (rawYears) =>
    set({
      horizonYears: clampHorizonYears(rawYears),
    }),

  setDob: (dob) => set({ dob }),
  setAgeNumeric: (age) => set({ dob: dobFromAge(age) }),
  setProfileId: (profileId) => set({ profileId }),
  setGoal: (goal) => set({ goal }),

  setChildType: (childType) =>
    set((state) => ({
      childType,
      childAge:
        childType === 'girl_under_10'
          ? Math.min(9, Math.max(0, state.childAge ?? 4))
          : state.childAge ?? 4,
    })),

  setChildAge: (rawAge) => {
    const num = Number(rawAge);
    const safeAge = Number.isFinite(num) ? Math.min(17, Math.max(0, Math.floor(num))) : 0;
    set({ childAge: safeAge });
  },

  submitCalculation: () =>
    set((state) => ({
      hasSubmitted: true,
      submissionCount: state.submissionCount + 1,
    })),

  applyPresetAndRun: (preset = {}) =>
    set((state) => {
      const nextMode = preset.mode === 'monthly' ? 'monthly' : 'lump_sum';
      const nextAmount = preset.amount
        ? clampAmount(nextMode, preset.amount)
        : nextMode === 'monthly'
          ? state.monthlyAmount
          : state.lumpSumAmount;
      const nextAge = Number(preset.age);
      const nextDob =
        Number.isFinite(nextAge) && nextAge >= 18 && nextAge <= 90
          ? dobFromAge(nextAge)
          : state.dob;
      return {
        calculatorView: preset.lifeGoalId ? 'life_event' : 'classic',
        activeLifeGoalId: preset.lifeGoalId || state.activeLifeGoalId,
        mode: nextMode,
        lumpSumAmount: nextMode === 'lump_sum' ? nextAmount : state.lumpSumAmount,
        monthlyAmount: nextMode === 'monthly' ? nextAmount : state.monthlyAmount,
        horizonYears: preset.horizonYears
          ? clampHorizonYears(preset.horizonYears)
          : state.horizonYears,
        dob: nextDob,
        goal: preset.goal || state.goal,
        childType: preset.childType || state.childType,
        hasSubmitted: true,
        submissionCount: state.submissionCount + 1,
      };
    }),

  resetResults: () => set({ hasSubmitted: false }),
}));
