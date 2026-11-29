/**
 * Explore National Small Savings Schemes, Post Office Life Insurance (PLI),
 * and Rural Postal Life Insurance (RPLI) searchable & filterable directory.
 */
import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useCatalog } from '@/hooks/useCatalog';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { SeoHead } from '@/components/seo/SeoHead';
import { SchemeCard } from '@/components/schemes/SchemeCard';
import { SchemeDetailModal } from '@/components/schemes/SchemeDetailModal';

const CATEGORIES = ['All', 'Growth', 'Income', 'Tax-saving', 'Child', 'Insurance'];

export function SchemesPage() {
  // Phase 5 connects this to TanStack Query's useCatalog() hook
  const { catalog } = useCatalog();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeScheme, setActiveScheme] = useState(null);

  const filteredSchemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.schemes.filter((scheme) => {
      if (scheme.active === false) return false;
      if (selectedCategory !== 'All' && scheme.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = [
        scheme.name,
        scheme.short_name,
        scheme.category,
        scheme.gazette_ref,
        ...(scheme.highlights || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [catalog.schemes, searchQuery, selectedCategory]);

  const handleSelectScheme = (scheme) => {
    setActiveScheme(scheme);
    trackEvent('scheme_viewed', {
      scheme_code: scheme.code,
      category: scheme.category,
    });
  };

  return (
    <div className="space-y-8">
      <SeoHead
        title="Explore National Small Savings Schemes, PLI & RPLI"
        description="Search and filter official National Small Savings Schemes (1/2/3/5-Yr Time Deposits, PPF, RD, SCSS, MIS, SSA, NSC, KVP), Post Office Life Insurance (PLI), and Rural Postal Life Insurance (RPLI) rules."
        path="/schemes"
      />

      {/* Header Banner */}
      <section className="rounded-3xl bg-[#0B3B34] px-6 py-8 text-[#FAF7EE] shadow-lg sm:px-9">
        <p className="text-xs font-bold uppercase tracking-widest text-[#F2B134]">
          Official Gazette Reference Directory • {catalog.ratePeriod.quarter_label}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
          Explore National Small Savings Schemes &amp; PLI / RPLI
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#CFE0DA]">
          Compare statutory deposit limits, tenure, compounding rules, loan eligibility, premature
          closure terms, and tax caveats across all schemes. Click any card for full rules.
        </p>
      </section>

      {/* Search & Category Filter Bar */}
      <section
        aria-label="Filter schemes"
        className="flex flex-col gap-4 rounded-3xl border border-[#E5DFCE] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3D5C56]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by scheme name, Gazette rule, tax benefit, or keyword (e.g., PPF, SCSS, 5-Year TD, PLI)..."
            aria-label="Search schemes and policies"
            className="w-full rounded-2xl border border-[#E5DFCE] bg-[#FAF7EE]/70 py-3 pl-11 pr-4 text-sm font-medium text-[#0B3B34] placeholder:text-[#3D5C56]/70 focus:border-[#0B3B34] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filter">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3D5C56]">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Category:</span>
            </span>
            {CATEGORIES.map((cat) => {
              const selected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={selected}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                    selected
                      ? 'border-[#0B3B34] bg-[#0B3B34] text-[#FAF7EE]'
                      : 'border-[#E5DFCE] bg-white text-[#3D5C56] hover:bg-[#FAF7EE] hover:text-[#0B3B34]'
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-semibold text-[#3D5C56]" aria-live="polite">
            Showing {filteredSchemes.length} of {catalog.schemes.length} items
          </p>
        </div>
      </section>

      {/* Scheme Grid */}
      {filteredSchemes.length > 0 ? (
        <section
          aria-label="Schemes directory"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {filteredSchemes.map((scheme) => (
            <SchemeCard key={scheme.id} scheme={scheme} onSelect={handleSelectScheme} />
          ))}
        </section>
      ) : (
        <div className="rounded-3xl border border-dashed border-[#D4CCB7] bg-white p-10 text-center">
          <p className="text-sm font-bold text-[#0B3B34]">No schemes matched your filter.</p>
          <p className="mt-1 text-xs text-[#3D5C56]">
            Try clearing your search term or switching back to &ldquo;All&rdquo; categories.
          </p>
        </div>
      )}

      {/* Accessible Detail Modal */}
      <SchemeDetailModal scheme={activeScheme} settings={catalog.settings} onClose={() => setActiveScheme(null)} />
    </div>
  );
}
