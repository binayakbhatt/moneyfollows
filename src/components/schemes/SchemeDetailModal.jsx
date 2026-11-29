/**
 * Accessible scheme & policy detail dialog.
 * Implements full WCAG 2.1 dialog semantics:
 * - role="dialog", aria-modal="true", aria-labelledby
 * - Escape key dismissal & backdrop click dismissal
 * - Keyboard focus trap (Tab / Shift+Tab cycling) & focus restoration on close
 * - Background body scroll lock while open
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Building2,
  Clock,
  CheckCircle2,
  ShieldAlert,
  Info,
  AlertCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buildSchemeProjectionSeries, effectiveAnnualRate, getBenchmarkProfile } from '@/engine';
import { getSchemeWhereToOpen } from '@/data/lifeEventNames';
import { ProjectionGraph } from '@/components/results/ProjectionGraph';
import { formatINR, formatPercent, formatTenure } from '@/lib/formatters';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SchemeDetailModal({ scheme, settings, onClose }) {
  const isMonthlyDefault = scheme?.mode === 'monthly';
  const [sampleAmount, setSampleAmount] = useState(isMonthlyDefault ? 10000 : 500000);

  useEffect(() => {
    if (!scheme) return;
    if (scheme.mode === 'monthly') {
      setSampleAmount(Math.min(scheme.max_amount || 10000, 10000));
    } else if (scheme.is_annual_cap) {
      setSampleAmount(Math.min(scheme.max_amount || 150000, 150000));
    } else {
      setSampleAmount(Math.min(scheme.max_amount || 500000, 500000));
    }
  }, [scheme]);
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!scheme) return undefined;

    const previouslyFocused = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus inside modal on open
    closeBtnRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [scheme, onClose]);

  if (!scheme) return null;

  const isInsurance = Boolean(scheme.is_insurance);
  const hasVerifiedRate = isInsurance
    ? !scheme.needs_verification && Number(scheme.bonus_per_1000_sa) > 0
    : !scheme.needs_verification && scheme.nominal_rate > 0;
  const ear =
    !isInsurance && hasVerifiedRate
      ? effectiveAnnualRate(scheme.nominal_rate, scheme.compounding)
      : null;

  const samplePresets =
    scheme.mode === 'monthly'
      ? [
          { label: '₹2k/mo', value: 2000 },
          { label: '₹5k/mo', value: 5000 },
          { label: '₹10k/mo', value: 10000 },
          { label: '₹25k/mo', value: 25000 },
        ].filter((p) => !scheme.max_amount || p.value <= scheme.max_amount)
      : scheme.is_annual_cap
        ? [
            { label: '₹25k/yr', value: 25000 },
            { label: '₹50k/yr', value: 50000 },
            { label: '₹1L/yr', value: 100000 },
            { label: '₹1.5L/yr', value: 150000 },
          ]
        : [
            { label: '₹1L', value: 100000 },
            { label: '₹5L', value: 500000 },
            { label: '₹9L', value: 900000 },
            { label: '₹15L', value: 1500000 },
          ].filter((p) => !scheme.max_amount || p.value <= scheme.max_amount);

  const schemeProjection = useMemo(() => {
    if (!hasVerifiedRate) return null;
    const mode = scheme.mode === 'monthly' ? 'monthly' : scheme.is_annual_cap ? 'monthly' : 'lump_sum';
    const inputAmt = scheme.is_annual_cap ? sampleAmount / 12 : sampleAmount;
    return buildSchemeProjectionSeries(scheme, inputAmt, mode, settings);
  }, [hasVerifiedRate, scheme, sampleAmount, settings]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="presentation"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0B3B34]/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog Panel */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="scheme-modal-title"
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E5DFCE] bg-white shadow-2xl"
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E5DFCE] bg-[#FAF7EE] px-6 py-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="emerald">{scheme.category}</Badge>
              {hasVerifiedRate ? (
                isInsurance ? (
                  <Badge variant="default">
                    Bonus: ₹{scheme.bonus_per_1000_sa} / ₹1,000 SA/yr (Illustrative)
                  </Badge>
                ) : (
                  <Badge variant="default">
                    {formatPercent(scheme.nominal_rate)} p.a. ({formatPercent(ear)} eff.)
                  </Badge>
                )
              ) : (
                <Badge variant="amber">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  <span>Rate Pending Verification</span>
                </Badge>
              )}
            </div>
            <h2
              id="scheme-modal-title"
              className="text-lg font-extrabold tracking-tight text-[#0B3B34] sm:text-xl"
            >
              {scheme.name}
            </h2>
            {scheme.gazette_ref && (
              <p className="text-xs font-medium text-[#3D5C56]">{scheme.gazette_ref}</p>
            )}
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close scheme details"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E5DFCE] bg-white text-[#0B3B34] hover:bg-[#0B3B34] hover:text-[#FAF7EE] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6">
          {/* Structured Terms Table */}
          {isInsurance ? (
            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Policy Type
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {scheme.policy_type || 'Life Insurance'}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Declared Bonus (Illustrative)
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  ₹{scheme.bonus_per_1000_sa} / ₹1,000 SA/yr
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Maturity / Term
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {scheme.maturity_label || formatTenure(scheme.tenure_months)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Min Sum Assured
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {formatINR(scheme.min_sum_assured || 10000)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Max Sum Assured
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {formatINR(scheme.max_sum_assured || 1000000)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Entry Age
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {scheme.entry_age_label || `${scheme.min_age}–${scheme.max_age} yrs`}
                </dd>
              </div>
            </dl>
          ) : (
            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Tenure / Maturity
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {formatTenure(scheme.tenure_months)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Compounding
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">{scheme.compounding}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Payout Schedule
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {scheme.payout_freq === 'NONE' ? 'At Maturity' : scheme.payout_freq}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Minimum Deposit
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {formatINR(scheme.min_amount)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Maximum Limit
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {scheme.max_amount
                    ? `${formatINR(scheme.max_amount)}${scheme.is_annual_cap ? ' / FY' : ''}`
                    : 'No Upper Cap'}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#3D5C56]">
                  Entry Age Window
                </dt>
                <dd className="mt-0.5 font-extrabold text-[#0B3B34]">
                  {scheme.child_rule === 'GIRL_UNDER_10'
                    ? 'Girl Child < 10 yrs'
                    : `${scheme.min_age}–${scheme.max_age > 100 ? 'No upper limit' : `${scheme.max_age} yrs`}`}
                </dd>
              </div>
            </dl>
          )}

          {/* Interactive Scheme Growth Projection Graph */}
          {schemeProjection && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B3B34]">
                  Illustrative Growth Graph ({schemeProjection.summary?.horizonYears} Yrs)
                </span>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sample deposit presets">
                  {samplePresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setSampleAmount(preset.value)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                        sampleAmount === preset.value
                          ? 'border-[#0B3B34] bg-[#0B3B34] text-[#FAF7EE]'
                          : 'border-[#E5DFCE] bg-white text-[#3D5C56] hover:bg-[#FAF7EE]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <ProjectionGraph
                series={schemeProjection.points}
                schemeName={scheme.short_name || scheme.name}
                isIllustrative={Boolean(scheme.is_insurance)}
              />
            </div>
          )}

          {/* Key Highlights */}
          {Array.isArray(scheme.highlights) && scheme.highlights.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B3B34]">
                Key Features &amp; Statutory Highlights
              </h3>
              <ul className="space-y-2">
                {scheme.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-[#3D5C56]"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Where to Open Channel Clarification */}
          {whereToOpen && (
            <div className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-sky-200/80 bg-sky-50/60 p-4 text-xs">
              <div className="space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-900">
                  Where to Open This {scheme.is_insurance ? 'Policy' : 'Scheme'}
                </p>
                <p className="leading-relaxed text-sky-950/90">{whereToOpen.detail}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold ${
                  whereToOpen.channel === 'both'
                    ? 'bg-sky-700 text-white'
                    : 'bg-[#0B3B34] text-[#FAF7EE]'
                }`}
              >
                {whereToOpen.label}
              </span>
            </div>
          )}

          {/* True Peer Benchmark & Candid Assessment */}
          {peerProfile && (
            <div className="space-y-2.5 rounded-2xl border border-[#0B3B34]/20 bg-[#EDF6F3]/75 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B3B34]">
                  True Peer Benchmark &amp; Candid Verdict
                </p>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#0F766E] ring-1 ring-[#0F766E]/20">
                  vs. {peerProfile.primary.label} ({peerProfile.primary.rate}%)
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A756E]">
                    Primary Peer Benchmark
                  </p>
                  <p className="mt-0.5 font-extrabold text-[#0B3B34]">
                    {peerProfile.primary.label} (~{peerProfile.primary.rate}% p.a.)
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A756E]">
                    Secondary Reality Benchmark
                  </p>
                  <p className="mt-0.5 font-extrabold text-[#0B3B34]">
                    {peerProfile.secondary.label} (~{peerProfile.secondary.rate}% p.a.)
                  </p>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#0B3B34]">
                <strong>Verdict:</strong> {peerProfile.verdict}
              </p>
              <p className="text-[11px] leading-relaxed text-[#3D5C56]">
                <strong>Watch Out:</strong> {peerProfile.caveat}
              </p>
            </div>
          )}

          {/* Loan & Premature Closure Boxes */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-sky-200/90 bg-sky-50/70 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
                <Building2 className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <span>Loan / Pledge Facility</span>
              </div>
              <p className="text-xs leading-relaxed text-sky-950/90">{scheme.loan_rules}</p>
            </div>

            <div className="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span>Premature Closure Rules</span>
              </div>
              <p className="text-xs leading-relaxed text-amber-950/90">{scheme.premature_rules}</p>
            </div>
          </div>

          {/* Tax Caveat */}
          {scheme.tax_flags?.tax_note && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-[#F5F1E6] p-3.5 text-xs leading-relaxed text-[#3D5C56]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0B3B34]" aria-hidden="true" />
              <p>
                <strong className="text-[#0B3B34]">Tax Provision Note:</strong>{' '}
                {scheme.tax_flags.tax_note}
              </p>
            </div>
          )}

          {/* Insurance / Non-Affiliation Notice */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#E5DFCE] bg-white p-3.5 text-[11px] leading-relaxed text-[#3D5C56]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0B3B34]" aria-hidden="true" />
            <p>
              {scheme.is_insurance
                ? 'Educational reference only. Post Office Life Insurance (PLI) and Rural Postal Life Insurance (RPLI) bonuses are illustrative, declared annually, and not guaranteed. moneyfollows.com is not an IRDAI-licensed intermediary and does not solicit or sell insurance policies.'
                : 'Educational reference only based on Government Savings Promotion General Rules, 2018. Interest rates are reviewed quarterly by the Ministry of Finance and are subject to change.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
