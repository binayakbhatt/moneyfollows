/**
 * Psychology-Driven Strategy Playbook Page (/blog/:slug).
 * Architecture:
 *  1. Hero Header + Top Calculator CTA
 *  2. Side-by-Side Comparison Bar
 *  3. Quick Fit Box ("Best For" vs. "Skip If")
 *  4. Visual 3-Node Cashflow Map + Year-by-Year Verification Ledger Table
 *  5. Primary In-Content Ad Slot (Reward-Pause Placement, CLS-safe)
 *  6. Numbered Vertical Execution Roadmap (with Counter / E-Banking Tips)
 *  7. Interactive "Ready-to-Go" Requirements Checklist (with Live Progress Bar)
 *  8. Amber "Watch Out" Statutory Rules Box (visually isolated from green steps)
 *  9. Expandable "Common Mistakes & FAQs" Accordion (+ FAQPage JSON-LD)
 * 10. Bottom Calculator Bridge CTA + Related Guides + Bottom Ad Slot
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Info,
  Lightbulb,
  PlayCircle,
  Sliders,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
} from 'lucide-react';
import { useBlogPosts } from '@/hooks/useBlogPosts';
import { usePlannerStore } from '@/store/usePlannerStore';
import { SeoHead } from '@/components/seo/SeoHead';
import { AdSlot } from '@/components/ads/AdSlot';
import { getYouTubeEmbedUrl } from '@/lib/youtube';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function BlogPostPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { posts } = useBlogPosts(false);
  const applyPresetAndRun = usePlannerStore((s) => s.applyPresetAndRun);

  const post = useMemo(() => posts.find((p) => p.slug === slug) || null, [posts, slug]);
  const [checkedReqs, setCheckedReqs] = useState({});
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Reset interactive checklist & FAQ state when switching articles
  useEffect(() => {
    setCheckedReqs({});
    setOpenFaqIdx(0);
  }, [slug]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    return posts.filter((p) => p.slug !== post.slug).slice(0, 3);
  }, [posts, post]);

  if (!post) {
    return (
      <div className="rounded-3xl border border-[#E5DFCE] bg-white p-10 text-center">
        <h1 className="text-xl font-extrabold text-[#0B3B34]">Strategy Guide Not Found</h1>
        <p className="mt-2 text-sm text-[#3D5C56]">
          This guide may have been moved or unpublished.
        </p>
        <Link
          to="/blog"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0B3B34] px-5 py-2.5 text-xs font-bold text-[#FAF7EE]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to All Strategy Guides
        </Link>
      </div>
    );
  }

  const reqItems = Array.isArray(post.requirements) ? post.requirements : [];
  const checkedCount = reqItems.filter((_, idx) => Boolean(checkedReqs[idx])).length;
  const reqProgressPct = reqItems.length > 0 ? Math.round((checkedCount / reqItems.length) * 100) : 0;

  const toggleReq = (idx) => {
    setCheckedReqs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Combine Article + FAQPage JSON-LD for rich search & AI indexing
  const combinedJsonLd = useMemo(() => {
    const graph = [
      {
        '@type': 'Article',
        headline: post.title,
        description: post.summary,
        dateModified: post.updatedAt,
        author: { '@type': 'Organization', name: 'moneyfollows.com' },
      },
    ];
    if (Array.isArray(post.faqs) && post.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: post.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      });
    }
    return { '@context': 'https://schema.org', '@graph': graph };
  }, [post]);

  const handleTryInCalculator = () => {
    if (post.calculatorPreset && typeof applyPresetAndRun === 'function') {
      applyPresetAndRun(post.calculatorPreset);
    }
    navigate('/');
  };

  return (
    <article className="mx-auto max-w-4xl space-y-7">
      <SeoHead
        title={post.title}
        description={post.summary}
        path={`/blog/${post.slug}`}
        jsonLd={combinedJsonLd}
      />

      <Link
        to="/blog"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3D5C56] hover:text-[#0B3B34]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>All Strategy Playbooks</span>
      </Link>

      {/* 1. HERO HEADER */}
      <header className="rounded-3xl bg-[#0B3B34] px-6 py-8 text-[#FAF7EE] shadow-lg sm:px-9">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="gold">{post.category}</Badge>
          {post.whereToOpen?.label && (
            <span className="inline-flex items-center rounded-full border border-[#FAF7EE]/25 bg-[#0F4A41] px-3 py-0.5 text-[11px] font-bold text-[#FAF7EE]">
              Where to open: {post.whereToOpen.label}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#CFE0DA]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {post.readTime}
          </span>
          <span className="text-xs text-[#CFE0DA]">• Updated {post.updatedAt}</span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          {post.title}
        </h1>
        {post.subtitle && (
          <p className="mt-2.5 text-sm leading-relaxed text-[#CFE0DA] sm:text-base">
            {post.subtitle}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={handleTryInCalculator}
            className="bg-[#F2B134] text-[#0B3B34] hover:bg-[#e5a325]"
          >
            <Calculator className="mr-2 h-4 w-4" aria-hidden="true" />
            Test This Strategy in Calculator
          </Button>
          <Link
            to="/create-strategy"
            className="inline-flex items-center gap-2 rounded-xl border border-[#FAF7EE]/25 bg-[#0F4A41] px-4 py-2.5 text-xs font-bold text-[#FAF7EE] hover:bg-[#145e53]"
          >
            <Sliders className="h-4 w-4" aria-hidden="true" />
            Customize in Create Own Strategy
          </Link>
        </div>
      </header>

      {/* 1B. BEST LIFE EVENTS FOR THIS PLAN */}
      {Array.isArray(post.lifeEvents) && post.lifeEvents.length > 0 && (
        <section className="rounded-3xl border border-[#F2B134]/50 bg-[#FEF6E4]/75 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8A5A00]">
              Best Suited For These Life Events
            </p>
            {post.relatableName && (
              <span className="text-xs font-extrabold text-[#0B3B34]">{post.relatableName}</span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {post.lifeEvents.map((ev, eIdx) => (
              <span
                key={eIdx}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B134]/40 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0B3B34] shadow-2xs"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" aria-hidden="true" />
                {ev}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* 2. SIDE-BY-SIDE COMPARISON BAR */}
      {post.comparisonHook && (
        <section className="rounded-3xl border-2 border-[#0B3B34] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              <span>Side-by-Side Comparison</span>
            </div>
            <span className="rounded-full bg-[#FEF6E4] px-3 py-1 text-xs font-extrabold text-[#8A5A00] ring-1 ring-[#F2B134]/40">
              {post.comparisonHook.extraGainText}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {post.comparisonHook.baselineLabel}
              </p>
              <p className="mt-1.5 text-xl font-extrabold text-slate-700">
                {post.comparisonHook.baselineValue}
              </p>
            </div>
            <div className="rounded-2xl border border-[#0F766E]/30 bg-[#EDF6F3] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                {post.comparisonHook.strategyLabel}
              </p>
              <p className="mt-1.5 text-xl font-extrabold text-[#0B3B34]">
                {post.comparisonHook.strategyValue}
              </p>
            </div>
          </div>

          {post.comparisonHook.note && (
            <p className="mt-3 text-xs leading-relaxed text-[#3D5C56]">
              {post.comparisonHook.note}
            </p>
          )}
        </section>
      )}

      {/* 3. QUICK FIT BOX ("IS THIS FOR YOU?") */}
      {post.fitProfile && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-900">
              <ThumbsUp className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Best For You If</span>
            </div>
            <ul className="mt-3 space-y-2">
              {(post.fitProfile.bestFor || []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-emerald-950">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-rose-200 bg-rose-50/45 p-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-900">
              <ThumbsDown className="h-4 w-4 text-rose-600" aria-hidden="true" />
              <span>Skip This Strategy If</span>
            </div>
            <ul className="mt-3 space-y-2">
              {(post.fitProfile.skipIf || []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-rose-950">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 4. VISUAL 3-NODE CASHFLOW MAP + YEAR-BY-YEAR LEDGER TABLE */}
      <section className="space-y-5 rounded-3xl border border-[#E5DFCE] bg-white p-6 shadow-xs sm:p-7">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
            How the Money Flows
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#0B3B34]">{post.summary}</p>
        </div>

        {/* 3-Node Arrow Flow */}
        {Array.isArray(post.cashflowNodes) && post.cashflowNodes.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {post.cashflowNodes.map((node, idx) => (
              <div
                key={idx}
                className={cn(
                  'relative rounded-2xl border p-4',
                  idx === 0
                    ? 'border-[#E5DFCE] bg-[#FAF7EE]'
                    : idx === 1
                      ? 'border-[#0F766E]/25 bg-[#EDF6F3]'
                      : 'border-[#F2B134]/40 bg-[#FEF6E4]'
                )}
              >
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#3D5C56]">
                  {node.step}
                </p>
                <p className="mt-1 text-xs font-bold text-[#0B3B34]">{node.label}</p>
                <p className="mt-1 text-base font-extrabold text-[#0B3B34]">{node.amount}</p>
                <p className="mt-0.5 text-[11px] text-[#3D5C56]">{node.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Year-by-Year Verification Ledger */}
        {Array.isArray(post.ledgerRows) && post.ledgerRows.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B3B34]">
              Year-by-Year Cashflow Breakdown
            </p>
            <div className="overflow-x-auto rounded-2xl border border-[#E5DFCE]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7EE] text-[10px] font-extrabold uppercase tracking-wider text-[#3D5C56]">
                  <tr>
                    <th className="px-3.5 py-2.5">Timeline</th>
                    <th className="px-3.5 py-2.5">Action</th>
                    <th className="px-3.5 py-2.5">Cashflow</th>
                    <th className="px-3.5 py-2.5">Status / Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFCE]/70">
                  {post.ledgerRows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#FAF7EE]/40">
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-extrabold text-[#0B3B34]">
                        {row.year}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#3D5C56]">{row.action}</td>
                      <td className="px-3.5 py-2.5 font-semibold text-[#0F766E]">{row.inflow}</td>
                      <td className="px-3.5 py-2.5 font-bold text-[#0B3B34]">{row.balance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 4B. OPTIONAL YOUTUBE VIDEO WALKTHROUGH (ONLY SHOWN WHEN CONFIGURED IN ADMIN) */}
      {(() => {
        const embedUrl = getYouTubeEmbedUrl(post.youtubeUrl);
        if (!embedUrl) return null;
        return (
          <section className="space-y-3 rounded-3xl border border-[#E5DFCE] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0B3B34]">
                <PlayCircle className="h-4 w-4 text-red-600" aria-hidden="true" />
                <span>Video Walkthrough</span>
              </div>
              <a
                href={post.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] hover:underline"
              >
                <span>Watch on YouTube</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-2xl border border-[#E5DFCE] bg-black">
              <iframe
                src={embedUrl}
                title={`${post.title} — Video Walkthrough`}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>
          </section>
        );
      })()}

      {/* 5. PRIMARY IN-CONTENT AD SLOT (HIDDEN UNTIL ENABLED & CONFIGURED IN ADMIN) */}
      <AdSlot placement="in-article" />

      {/* 6. NUMBERED VERTICAL EXECUTION ROADMAP */}
      {Array.isArray(post.executionSteps) && post.executionSteps.length > 0 ? (
        <section className="space-y-4 rounded-3xl border border-[#E5DFCE] bg-white p-6 shadow-xs sm:p-7">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
              Step-by-Step Execution Roadmap
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[#0B3B34]">
              Exactly How to Set This Up
            </h2>
          </div>

          <ol className="space-y-4">
            {post.executionSteps.map((st, idx) => (
              <li
                key={idx}
                className="relative flex gap-4 rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/55 p-4"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B3B34] text-xs font-extrabold text-[#F2B134]">
                  {idx + 1}
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#EDF6F3] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                      {st.timing}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#0B3B34]">{st.title}</h3>
                  </div>
                  <p className="text-xs leading-relaxed text-[#3D5C56]">{st.detail}</p>
                  {st.counterTip && (
                    <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#0F766E]/20 bg-white px-3 py-2 text-[11px] text-[#0B3B34]">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
                      <span>
                        <strong>Practical Tip:</strong> {st.counterTip}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        /* Fallback for custom posts added in Admin without executionSteps */
        <div className="space-y-6 rounded-3xl border border-[#E5DFCE] bg-white p-6 shadow-xs sm:p-8">
          {(post.sections || []).map((section, idx) => (
            <section key={idx} className="space-y-2.5 border-t border-[#E5DFCE]/70 pt-5 first:border-t-0 first:pt-0">
              <h2 className="text-lg font-extrabold text-[#0B3B34]">{section.heading}</h2>
              {section.body && (
                <p className="text-sm leading-relaxed text-[#3D5C56]">{section.body}</p>
              )}
              {Array.isArray(section.bullets) && section.bullets.length > 0 && (
                <ol className="space-y-2 pt-1">
                  {section.bullets.map((b, bIdx) => (
                    <li
                      key={bIdx}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-[#3D5C56]"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B3B34] text-[10px] font-bold text-[#FAF7EE]">
                        {bIdx + 1}
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}
        </div>
      )}

      {/* 7. INTERACTIVE "READY-TO-GO" REQUIREMENTS CHECKLIST */}
      {reqItems.length > 0 && (
        <section className="space-y-3 rounded-3xl border border-[#E5DFCE] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                Interactive Preparation Checklist
              </p>
              <h2 className="mt-0.5 text-base font-extrabold text-[#0B3B34]">
                Requirements (Tick What You Already Have)
              </h2>
            </div>
            <span
              className={cn(
                'rounded-full px-3 py-1 text-xs font-extrabold',
                reqProgressPct === 100
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-[#FAF7EE] text-[#0B3B34] ring-1 ring-[#E5DFCE]'
              )}
            >
              {checkedCount} / {reqItems.length} Ready
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEAD8]">
            <div
              className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
              style={{ width: `${reqProgressPct}%` }}
            />
          </div>

          <ul className="space-y-2 pt-1">
            {reqItems.map((req, idx) => {
              const isChecked = Boolean(checkedReqs[idx]);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => toggleReq(idx)}
                    aria-pressed={isChecked}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-2xl border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer',
                      isChecked
                        ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                        : 'border-[#E5DFCE] bg-[#FAF7EE]/50 text-[#3D5C56] hover:bg-[#FAF7EE]'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                        isChecked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[#9BB2AC] bg-white'
                      )}
                    >
                      {isChecked && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <span className={cn('leading-relaxed', isChecked && 'line-through opacity-80')}>
                      {req}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 8. AMBER "WATCH OUT" STATUTORY RULES BOX (ISOLATION EFFECT) */}
      {Array.isArray(post.statutoryWarnings) && post.statutoryWarnings.length > 0 && (
        <section className="space-y-3 rounded-3xl border-2 border-amber-300/90 bg-amber-50/75 p-6">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>Watch Out · Important Statutory Rules</span>
          </div>
          <div className="space-y-2.5">
            {post.statutoryWarnings.map((w, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-amber-200 bg-white/80 px-4 py-3 text-xs"
              >
                <p className="font-extrabold text-amber-950">{w.title}</p>
                <p className="mt-0.5 leading-relaxed text-amber-900/90">{w.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 9. COMMON MISTAKES & FAQS ACCORDION */}
      {Array.isArray(post.faqs) && post.faqs.length > 0 && (
        <section className="space-y-3 rounded-3xl border border-[#E5DFCE] bg-white p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-[#0B3B34]">
            Common Questions &amp; Mistakes
          </h2>
          <div className="divide-y divide-[#E5DFCE] rounded-2xl border border-[#E5DFCE]">
            {post.faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx} className="bg-white first:rounded-t-2xl last:rounded-b-2xl">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-extrabold text-[#0B3B34] hover:bg-[#FAF7EE]/60 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-[#3D5C56] transition-transform',
                        isOpen && 'rotate-180'
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#E5DFCE]/60 bg-[#FAF7EE]/40 px-4 py-3 text-xs leading-relaxed text-[#3D5C56]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 10. PEAK-END CALCULATOR BRIDGE CTA + COMPLIANCE DISCLOSURE */}
      <section className="rounded-3xl bg-[#0B3B34] p-6 text-[#FAF7EE] shadow-md sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div className="space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F2B134]">
            Run Your Exact Numbers
          </p>
          <h2 className="text-lg font-extrabold">
            Want to see this strategy with your own deposit &amp; age?
          </h2>
          <p className="text-xs text-[#CFE0DA]">
            Load this preset directly into the Smart Return Maximizer and compare it against bank FDs.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleTryInCalculator}
          className="mt-4 shrink-0 bg-[#F2B134] text-[#0B3B34] hover:bg-[#e5a325] sm:mt-0"
        >
          <span>Open in Calculator</span>
          <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
        </Button>
      </section>

      <div className="flex items-start gap-2 rounded-2xl bg-slate-100/80 px-4 py-3 text-[11px] leading-relaxed text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <p>
          <strong>Educational Disclosure:</strong> National Small Savings rates are notified
          quarterly by the Ministry of Finance. PLI/RPLI bonuses are declared annually and are
          illustrative (not guaranteed). Verify tax treatment under your chosen tax regime.
        </p>
      </div>

      {/* RELATED GUIDES */}
      {relatedPosts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B3B34]">
            More Strategy Playbooks
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {relatedPosts.map((rp) => (
              <Link
                key={rp.id}
                to={`/blog/${rp.slug}`}
                className="rounded-2xl border border-[#E5DFCE] bg-white p-4 transition-colors hover:border-[#0B3B34]"
              >
                <Badge variant="emerald">{rp.category}</Badge>
                <p className="mt-2 text-xs font-extrabold leading-snug text-[#0B3B34]">
                  {rp.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* OPTIONAL BOTTOM AD SLOT */}
      <AdSlot placement="bottom" />
    </article>
  );
}
