/**
 * Zustand store for UI state and calculator user inputs ONLY.
 * Strictly separated from server catalog state (managed by TanStack Query)
 * and calculation logic (pure functions in src/engine/).
 */
import { create } from 'zustand';
import { AMOUNT_LIMITS, HORIZON_LIMITS, clampAmount, clampHorizonYears } from '@/config/limits';

const DEFAULT_DOB = '1991-06-15'; // Age 35 in Nov 2026

export const usePlannerStore = create((set) => ({
  // Calculator inputs
  mode: 'lump_sum', // 'lump_sum' | 'monthly'
  lumpSumAmount: AMOUNT_LIMITS.lump_sum.defaultValue,
  monthlyAmount: AMOUNT_LIMITS.monthly.defaultValue,
  horizonYears: HORIZON_LIMITS.defaultValue,
  dob: DEFAULT_DOB,
  profileId: 'prof_grad',
  goal: 'highest_return',
  childType: 'none', // 'none' | 'girl_under_10' | 'boy'
  childAge: 4,

  // Results reveal trigger (revealed only after CTA click)
  hasSubmitted: false,
  submissionCount: 0,

  // Actions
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
          ? `${new Date().getFullYear() - Math.round(nextAge)}-06-15`
          : state.dob;
      return {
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
