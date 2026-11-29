/**
 * Strategy Guides & Blog Index Page (/blog).
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Search } from 'lucide-react';
import { BLOG_CATEGORIES } from '@/data/blogPosts';
import { useBlogPosts } from '@/hooks/useBlogPosts';
import { SeoHead } from '@/components/seo/SeoHead';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function BlogPage() {
  const { posts } = useBlogPosts(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch = selectedCategory === 'All' || post.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        (post.subtitle || '').toLowerCase().includes(q) ||
        (post.summary || '').toLowerCase().includes(q)
      );
    });
  }, [posts, selectedCategory, searchQuery]);

  return (
    <div className="space-y-8">
      <SeoHead
        title="Strategy Guides & Blog — National Small Savings & PLI/RPLI"
        description="In-depth, plain-English guides explaining all 21 National Small Savings ladders, 5-Year TD to RD combos, senior income stacks, PPF extensions, and PLI/RPLI endowment bridges."
        path="/blog"
      />

      <section className="rounded-3xl bg-[#0B3B34] px-6 py-8 text-[#FAF7EE] shadow-lg sm:px-9">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
          How Every Savings Strategy Actually Works
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#CFE0DA]">
          Detailed walkthroughs with worked ₹ examples, exact POSB Standing Instruction steps,
          extension limits, and one-click calculator presets for every strategy in the planner.
        </p>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer',
                selectedCategory === cat
                  ? 'bg-[#0B3B34] text-[#FAF7EE]'
                  : 'border border-[#E5DFCE] bg-white text-[#3D5C56] hover:bg-[#EFEAD8] hover:text-[#0B3B34]'
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3D5C56]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search strategies..."
            aria-label="Search strategy guides"
            className="w-full rounded-xl border border-[#E5DFCE] bg-white py-2 pl-9 pr-3 text-xs font-medium text-[#0B3B34] placeholder:text-[#3D5C56]/60 focus:border-[#0B3B34] focus:outline-none"
          />
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DFCE] bg-white p-8 text-center">
          <p className="text-sm font-bold text-[#0B3B34]">No strategy guides matched your search.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-3 text-xs font-bold text-[#0F766E] underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col justify-between rounded-3xl border border-[#E5DFCE] bg-white p-6 shadow-xs transition-all hover:border-[#0B3B34]/40 hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="emerald">{post.category}</Badge>
                    {post.whereToOpen?.label && (
                      <Badge variant={post.whereToOpen.channel === 'both' ? 'blue' : 'slate'}>
                        {post.whereToOpen.label}
                      </Badge>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3D5C56]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {post.readTime}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-extrabold leading-snug text-[#0B3B34] group-hover:text-[#0F766E]">
                  <Link to={`/blog/${post.slug}`} className="focus:outline-none">
                    {post.title}
                  </Link>
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-[#3D5C56]">{post.summary}</p>

                {Array.isArray(post.lifeEvents) && post.lifeEvents.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A5A00]">
                      Best for:
                    </span>
                    {post.lifeEvents.slice(0, 2).map((ev, eIdx) => (
                      <span
                        key={eIdx}
                        className="rounded-md bg-[#FEF6E4] px-2 py-0.5 text-[11px] font-bold text-[#8A5A00]"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>
                )}

                {post.workedExample?.outcome && (
                  <div className="mt-4 rounded-xl border border-[#E5DFCE] bg-[#FAF7EE]/80 px-3.5 py-2.5 text-xs">
                    <span className="font-extrabold text-[#0B3B34]">Worked Example: </span>
                    <span className="text-[#3D5C56]">{post.workedExample.outcome}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E5DFCE]/70 pt-4">
                <span className="text-[11px] font-medium text-[#3D5C56]">
                  Updated {post.updatedAt}
                </span>
                <Link
                  to={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0B3B34] hover:text-[#0F766E]"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Read Full Guide</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
