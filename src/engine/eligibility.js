/**
 * Config-driven eligibility evaluator and statutory cap handler.
 * Zero hardcoded scheme codes: evaluates purely from scheme and profile metadata.
 */

/**
 * Resolves the set of scheme codes unlocked by the user's selected work/education profile.
 */
export function getProfileUnlockInfo(profileId, profiles = []) {
  const profile = profiles.find((p) => p.id === profileId) || null;
  return {
    profile,
    unlockedCodes: new Set(profile?.unlocks_schemes || []),
    sourceNote: profile?.source_note || '',
  };
}

/**
 * Evaluates whether a single scheme is eligible for the given user input.
 * Returns { eligible: boolean, reasons: string[], unlockedByProfile: boolean, unlockSourceNote: string }.
 */
export function evaluateSchemeEligibility(scheme, input, profiles = []) {
  const reasons = [];
  const age = Number(input.age);
  const amount = Number(input.amount);
  const { unlockedCodes, sourceNote } = getProfileUnlockInfo(input.profileId, profiles);

  if (!scheme || scheme.active === false) {
    reasons.push('Scheme is currently inactive in the catalog.');
  }

  if (scheme.needs_verification || !Number.isFinite(scheme.nominal_rate) || scheme.nominal_rate <= 0) {
    reasons.push('Interest or bonus rate is pending verification against the latest official notification.');
  }

  if (Number.isFinite(age)) {
    if (Number.isFinite(scheme.min_age) && age < scheme.min_age) {
      reasons.push(`Requires minimum age of ${scheme.min_age} years (your age: ${age}).`);
    }
    if (Number.isFinite(scheme.max_age) && age > scheme.max_age) {
      reasons.push(`Maximum entry age is ${scheme.max_age} years (your age: ${age}).`);
    }
  }

  // Child rule checks (e.g., Sukanya Samriddhi requires Girl < 10 completed years)
  if (scheme.child_rule === 'GIRL_UNDER_10') {
    const childAge = Number(input.childAge);
    if (input.childType !== 'girl_under_10') {
      reasons.push('Available only for a girl child under 10 years of age.');
    } else if (!Number.isFinite(childAge) || childAge < 0 || childAge >= 10) {
      reasons.push(`Girl child must be strictly under 10 years of age (entered: ${childAge}).`);
    }
  } else if (scheme.child_rule === 'ANY_CHILD') {
    if (!input.childType || input.childType === 'none') {
      reasons.push('Requires selecting a child profile.');
    }
  }

  // Profile-driven unlock check (e.g., PLI / RPLI eligibility via admin-managed profiles)
  let unlockedByProfile = false;
  if (scheme.requires_profile_unlock) {
    if (unlockedCodes.has(scheme.code)) {
      unlockedByProfile = true;
    } else {
      reasons.push(
        'Requires an eligible work, education, or rural residency profile under Post Office Life Insurance rules.'
      );
    }
  }

  // Investment horizon compatibility check (when user specifies horizonYears)
  const horizonYears = Number(input.horizonYears);
  if (Number.isFinite(horizonYears) && horizonYears > 0) {
    const horizonMonths = horizonYears * 12;
    const minRequiredMonths = scheme.is_insurance
      ? Math.max(60, scheme.lock_in_months || 60)
      : scheme.tenure_months || 0;

    // Flexible demand accounts (lock_in_months === 0, e.g., POSA) fit any horizon
    if ((scheme.lock_in_months || 0) > 0 && minRequiredMonths > horizonMonths) {
      const reqYears = Number((minRequiredMonths / 12).toFixed(1));
      reasons.push(
        `Requires a minimum ${reqYears}-year tenure/commitment, which exceeds your ${horizonYears}-year investment horizon.`
      );
    }

    // For insurance endowment plans, vesting age cannot exceed 60 (entry age + term <= 60)
    if (scheme.is_insurance && Number.isFinite(age) && age + horizonYears > 60) {
      const maxTerm = Math.max(0, 60 - age);
      if (maxTerm < 5) {
        reasons.push('Endowment policy vesting age is capped at 60 years (minimum 5-year term required).');
      }
    }
  }

  // Minimum deposit check
  if (Number.isFinite(scheme.min_amount) && Number.isFinite(amount) && amount < scheme.min_amount) {
    reasons.push(`Minimum deposit required is ₹${scheme.min_amount.toLocaleString('en-IN')}.`);
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    unlockedByProfile,
    unlockSourceNote: unlockedByProfile ? sourceNote : '',
  };
}

/**
 * Splits catalog schemes into eligible and ineligible collections with reasons attached.
 */
export function partitionSchemesByEligibility(schemes = [], input, profiles = []) {
  const eligible = [];
  const ineligible = [];

  for (const scheme of schemes) {
    const result = evaluateSchemeEligibility(scheme, input, profiles);
    if (result.eligible) {
      eligible.push({
        ...scheme,
        unlockedByProfile: result.unlockedByProfile,
        unlockSourceNote: result.unlockSourceNote,
      });
    } else {
      ineligible.push({
        scheme,
        reasons: result.reasons,
      });
    }
  }

  return { eligible, ineligible };
}

/**
 * Applies statutory annual or total account caps to a user's requested deposit.
 * Returns invested amount, idle overflow amount, and cap metadata so the planner
 * can either report idle cash or route overflow into an uncapped scheme.
 */
export function applySchemeCap(amount, mode, scheme) {
  const max = scheme?.max_amount;
  if (!Number.isFinite(max) || max <= 0) {
    return {
      investedAmount: amount,
      idleAmount: 0,
      capApplied: false,
      capAmount: null,
      capType: null,
    };
  }

  if (mode === 'monthly') {
    const monthlyCap = scheme.is_annual_cap ? max / 12 : max;
    if (amount > monthlyCap) {
      return {
        investedAmount: monthlyCap,
        idleAmount: amount - monthlyCap,
        capApplied: true,
        capAmount: monthlyCap,
        capType: scheme.is_annual_cap ? 'annual_cap_monthly_equivalent' : 'monthly_cap',
      };
    }
  } else {
    // Lump sum mode: annual-cap schemes cap Year-1 lump deposit at max_amount
    if (amount > max) {
      return {
        investedAmount: max,
        idleAmount: amount - max,
        capApplied: true,
        capAmount: max,
        capType: scheme.is_annual_cap ? 'annual_cap' : 'account_cap',
      };
    }
  }

  return {
    investedAmount: amount,
    idleAmount: 0,
    capApplied: false,
    capAmount: max,
    capType: scheme.is_annual_cap ? 'annual_cap' : 'account_cap',
  };
}
