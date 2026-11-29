/**
 * Redesigned Admin Console (/desk/catalog).
 * Clean 4-tab management dashboard:
 *  1. Schemes & Rates (Searchable CRUD with sectioned form)
 *  2. Strategy Blog (Searchable CRUD with YouTube Video Link & Strategy ID chips)
 *  3. Ads Configuration (Toggle + AdSense Publisher & Slot IDs; hidden until enabled)
 *  4. Social Media Links (YouTube, Instagram, Facebook, X, Telegram, WhatsApp + live Footer preview)
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Globe,
  LogOut,
  Megaphone,
  Pencil,
  PlayCircle,
  Plus,
  RotateCcw,
  Save,
  Search,
  Share2,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteBlogPostAdmin,
  deleteCustomStrategyAdmin,
  deleteSchemeAdmin,
  getAdminToken,
  isRemoteApiConfigured,
  resetLocalAdminOverrides,
  saveBlogPostAdmin,
  saveCustomStrategyAdmin,
  saveSchemeAdmin,
  saveSiteSettingsAdmin,
  setAdminToken,
} from '@/services/api';
import { useCatalog } from '@/hooks/useCatalog';
import { useBlogPosts } from '@/hooks/useBlogPosts';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { useCustomStrategies } from '@/hooks/useCustomStrategies';
import { BLOG_CATEGORIES } from '@/data/blogPosts';
import { getYouTubeEmbedUrl } from '@/lib/youtube';
import { SeoHead } from '@/components/seo/SeoHead';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const INPUT_CLASS =
  'w-full rounded-lg border border-[#D6CEB8] bg-white px-3.5 py-2.5 text-sm text-[#0B3B34] placeholder:text-[#7A8F89] transition-colors focus:border-[#0B3B34] focus:outline-none focus:ring-2 focus:ring-[#0B3B34]/15';

const LABEL_CLASS = 'block text-xs font-bold text-[#2C4A43] mb-1.5';

const STRATEGY_PREFIX_PRESETS = [
  { label: 'TD/MIS → RD', value: 'payout_rd_' },
  { label: 'Rolling TD', value: 'rolling_' },
  { label: '1-Yr Snowball', value: 'strat_1yr_td_snowball' },
  { label: 'TD → Endowment', value: 'td_cover_bridge_' },
  { label: 'Senior Stack', value: 'senior_stack_' },
  { label: 'Zero-TDS Senior', value: 'strat_zero_tds_senior' },
  { label: 'PPF Pension', value: 'strat_ppf_taxfree_pension' },
  { label: 'NSC 80C Loop', value: 'strat_nsc_80c_loop' },
  { label: 'Child Stack', value: 'child_stack_' },
  { label: 'KVP Ladder', value: 'strat_kvp_staggered_core' },
];

const SOCIAL_FIELDS = [
  { key: 'youtube', label: 'YouTube Channel', placeholder: 'https://www.youtube.com/@moneyfollows' },
  { key: 'instagram', label: 'Instagram Profile', placeholder: 'https://www.instagram.com/moneyfollows' },
  { key: 'facebook', label: 'Facebook Page', placeholder: 'https://www.facebook.com/moneyfollows' },
  { key: 'twitter', label: 'X (Twitter) Profile', placeholder: 'https://x.com/moneyfollows' },
  { key: 'telegram', label: 'Telegram Channel', placeholder: 'https://t.me/moneyfollows' },
  { key: 'whatsapp', label: 'WhatsApp Channel', placeholder: 'https://whatsapp.com/channel/...' },
];

const EMPTY_SCHEME = {
  id: '',
  code: '',
  name: '',
  short_name: '',
  category: 'Growth',
  mode: 'lump_sum',
  nominal_rate: 7.0,
  compounding: 'QUARTERLY',
  payout_freq: 'NONE',
  tenure_months: 60,
  lock_in_months: 60,
  min_amount: 1000,
  max_amount: '',
  is_annual_cap: false,
  min_age: 18,
  max_age: 100,
  is_insurance: false,
  bonus_per_1000_sa: '',
  active: true,
};

const EMPTY_POST = {
  id: '',
  slug: '',
  title: '',
  subtitle: '',
  category: 'Ladders & Combos',
  readTime: '5 min read',
  youtubeUrl: '',
  lifeEventsText: '',
  summary: '',
  linkedStrategyPrefixesText: '',
  workedHeadline: '',
  workedDeposit: '',
  workedFlow: '',
  workedOutcome: '',
  bodyHeading: 'How This Strategy Works',
  bodyParagraph: '',
  bodyBulletsText: '',
  requirementsText:
    'Active Post Office Savings Account (POSB / POSA)\nKYC documents (Aadhaar, PAN) and Nominee details',
  published: true,
};


const EMPTY_CUSTOM_STRATEGY = {
  id: '',
  title: '',
  lifeEvent: 'Home Downpayment / 5-Yr Goal',
  mode: 'lump_sum',
  horizonYears: 5,
  minAge: 18,
  maxAge: 65,
  category: 'Growth',
  linkedBlogSlug: '',
  allocations: [
    { schemeCode: 'POTD_5YR', sharePct: 60 },
    { schemeCode: 'NSC', sharePct: 40 },
  ],
  summary: '',
  howToStepsText: '',
  requirementsText:
    'Active Post Office Savings Account (POSB / POSA)\nKYC documents (Aadhaar, PAN) and Nominee details',
  active: true,
};

function slugifyTitle(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function DeskCatalogPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { catalog } = useCatalog();
  const { posts } = useBlogPosts(true);
  const { settings: siteSettings } = useSiteSettings();
  const { customStrategies } = useCustomStrategies(true);

  const [activeTab, setActiveTab] = useState('schemes');
  const [statusBanner, setStatusBanner] = useState('');
  const [schemeQuery, setSchemeQuery] = useState('');
  const [blogQuery, setBlogQuery] = useState('');

  const [settingsForm, setSettingsForm] = useState(siteSettings);
  const [editingScheme, setEditingScheme] = useState(null);
  const [isNewScheme, setIsNewScheme] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [isNewPost, setIsNewPost] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState(null);
  const [isNewStrategy, setIsNewStrategy] = useState(false);

  const remoteConfigured = isRemoteApiConfigured();

  useEffect(() => {
    setSettingsForm(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate('/desk-login', { replace: true });
    }
  }, [navigate]);

  const filteredSchemes = useMemo(() => {
    const q = schemeQuery.trim().toLowerCase();
    if (!q) return catalog.schemes;
    return catalog.schemes.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.short_name || '').toLowerCase().includes(q) ||
        (s.code || '').toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q)
    );
  }, [catalog.schemes, schemeQuery]);

  const filteredPosts = useMemo(() => {
    const q = blogQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.slug || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [posts, blogQuery]);

  const activeSchemesCount = useMemo(
    () => catalog.schemes.filter((s) => s.active !== false).length,
    [catalog.schemes]
  );
  const publishedPostsCount = useMemo(
    () => posts.filter((p) => p.published !== false).length,
    [posts]
  );
  const connectedSocialsCount = useMemo(() => {
    const social = siteSettings?.social || {};
    return SOCIAL_FIELDS.filter(
      (f) => typeof social[f.key] === 'string' && social[f.key].trim().startsWith('http')
    ).length;
  }, [siteSettings]);

  const adsLive = Boolean(
    siteSettings?.ads?.enabled &&
      siteSettings?.ads?.adsenseClient &&
      (siteSettings?.ads?.inArticleSlotId || siteSettings?.ads?.bottomSlotId)
  );

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['published-catalog'] });
    await queryClient.invalidateQueries({ queryKey: ['blog-posts'] });
    await queryClient.invalidateQueries({ queryKey: ['site-settings'] });
    await queryClient.invalidateQueries({ queryKey: ['custom-strategies'] });
  };

  const handleSignOut = () => {
    setAdminToken('');
    navigate('/desk-login', { replace: true });
  };

  const handleResetLocal = async () => {
    if (!window.confirm('Reset local scheme, blog, ad, and social edits back to defaults?')) return;
    resetLocalAdminOverrides();
    await invalidateAll();
    setStatusBanner('Local overrides reset to bundled defaults.');
  };

  const openNewScheme = () => {
    setIsNewScheme(true);
    setEditingScheme({ ...EMPTY_SCHEME });
  };

  const openEditScheme = (s) => {
    setIsNewScheme(false);
    setEditingScheme({
      ...EMPTY_SCHEME,
      ...s,
      max_amount: s.max_amount == null ? '' : s.max_amount,
      bonus_per_1000_sa: s.bonus_per_1000_sa == null ? '' : s.bonus_per_1000_sa,
    });
  };

  const handleSaveScheme = async (e) => {
    e.preventDefault();
    const payload = {
      ...editingScheme,
      nominal_rate: Number(editingScheme.nominal_rate) || 0,
      tenure_months: Number(editingScheme.tenure_months) || 60,
      lock_in_months: Number(editingScheme.lock_in_months) || 0,
      min_amount: Number(editingScheme.min_amount) || 1000,
      max_amount: editingScheme.max_amount === '' ? null : Number(editingScheme.max_amount),
      min_age: Number(editingScheme.min_age) || 18,
      max_age: Number(editingScheme.max_age) || 100,
      bonus_per_1000_sa:
        editingScheme.bonus_per_1000_sa === '' ? null : Number(editingScheme.bonus_per_1000_sa),
    };
    await saveSchemeAdmin(payload, isNewScheme);
    await invalidateAll();
    setEditingScheme(null);
    setStatusBanner(`Saved scheme "${payload.short_name || payload.name}".`);
  };

  const handleDeleteScheme = async (s) => {
    if (!window.confirm(`Delete "${s.name}"?`)) return;
    await deleteSchemeAdmin(s.id);
    await invalidateAll();
    setStatusBanner(`Deleted scheme "${s.name}".`);
  };

  const openNewPost = () => {
    setIsNewPost(true);
    setEditingPost({ ...EMPTY_POST });
  };

  const openEditPost = (p) => {
    setIsNewPost(false);
    const firstSection = (p.sections && p.sections[0]) || {};
    setEditingPost({
      ...EMPTY_POST,
      id: p.id,
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle || '',
      category: p.category || 'Ladders & Combos',
      readTime: p.readTime || '5 min read',
      youtubeUrl: p.youtubeUrl || '',
      lifeEventsText: (p.lifeEvents || []).join(', '),
      summary: p.summary || '',
      linkedStrategyPrefixesText: (p.linkedStrategyPrefixes || []).join(', '),
      workedHeadline: p.workedExample?.headline || '',
      workedDeposit: p.workedExample?.deposit || '',
      workedFlow: p.workedExample?.annualFlow || '',
      workedOutcome: p.workedExample?.outcome || '',
      bodyHeading: firstSection.heading || 'How This Strategy Works',
      bodyParagraph: firstSection.body || '',
      bodyBulletsText: (firstSection.bullets || []).join('\n'),
      requirementsText: (p.requirements || []).join('\n'),
      published: p.published !== false,
      _existingSections: p.sections || [],
      _existingPreset: p.calculatorPreset || {},
      _existingPlaybook: {
        comparisonHook: p.comparisonHook || null,
        fitProfile: p.fitProfile || null,
        cashflowNodes: p.cashflowNodes || null,
        ledgerRows: p.ledgerRows || null,
        executionSteps: p.executionSteps || null,
        statutoryWarnings: p.statutoryWarnings || null,
        faqs: p.faqs || null,
      },
    });
  };

  const toggleStrategyPrefixChip = (prefixVal) => {
    if (!editingPost) return;
    const currentList = (editingPost.linkedStrategyPrefixesText || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = currentList.includes(prefixVal);
    const nextList = exists
      ? currentList.filter((v) => v !== prefixVal)
      : [...currentList, prefixVal];
    setEditingPost({
      ...editingPost,
      linkedStrategyPrefixesText: nextList.join(', '),
    });
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    const slug = editingPost.slug.trim() || slugifyTitle(editingPost.title);

    const updatedFirstSection = {
      heading: editingPost.bodyHeading.trim() || 'How This Strategy Works',
      body: editingPost.bodyParagraph.trim(),
      bullets: editingPost.bodyBulletsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };

    const remainingSections = Array.isArray(editingPost._existingSections)
      ? editingPost._existingSections.slice(1)
      : [];

    const payload = {
      id: editingPost.id || `post_${Date.now()}`,
      slug,
      title: editingPost.title.trim(),
      subtitle: editingPost.subtitle.trim(),
      category: editingPost.category,
      readTime: editingPost.readTime.trim() || '5 min read',
      youtubeUrl: (editingPost.youtubeUrl || '').trim(),
      lifeEvents: (editingPost.lifeEventsText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      summary: editingPost.summary.trim(),
      linkedStrategyPrefixes: editingPost.linkedStrategyPrefixesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      calculatorPreset: editingPost._existingPreset || {
        mode: 'lump_sum',
        amount: 500000,
        horizonYears: 5,
        age: 35,
        goal: 'highest_return',
        childType: 'none',
      },
      workedExample: {
        headline: editingPost.workedHeadline.trim(),
        deposit: editingPost.workedDeposit.trim(),
        annualFlow: editingPost.workedFlow.trim(),
        outcome: editingPost.workedOutcome.trim(),
      },
      sections: [updatedFirstSection, ...remainingSections],
      requirements: editingPost.requirementsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      ...(editingPost._existingPlaybook || {}),
      published: Boolean(editingPost.published),
    };

    await saveBlogPostAdmin(payload, isNewPost);
    await invalidateAll();
    setEditingPost(null);
    setStatusBanner(`Saved blog guide "${payload.title}".`);
  };

  const handleDeletePost = async (p) => {
    if (!window.confirm(`Delete blog guide "${p.title}"?`)) return;
    await deleteBlogPostAdmin(p.id);
    await invalidateAll();
    setStatusBanner(`Deleted blog guide "${p.title}".`);
  };

  const handleSaveSettings = async (e, message) => {
    e.preventDefault();
    await saveSiteSettingsAdmin(settingsForm);
    await invalidateAll();
    setStatusBanner(message || 'Saved settings successfully.');
  };


  const savingsOptions = useMemo(
    () => catalog.schemes.filter((s) => !s.is_insurance && s.active !== false),
    [catalog.schemes]
  );

  const openNewStrategy = () => {
    setIsNewStrategy(true);
    setEditingStrategy({
      ...EMPTY_CUSTOM_STRATEGY,
      allocations: EMPTY_CUSTOM_STRATEGY.allocations.map((a) => ({ ...a })),
    });
  };

  const openEditStrategy = (cs) => {
    setIsNewStrategy(false);
    setEditingStrategy({
      ...EMPTY_CUSTOM_STRATEGY,
      ...cs,
      allocations:
        Array.isArray(cs.allocations) && cs.allocations.length > 0
          ? cs.allocations.map((a) => ({ ...a }))
          : [{ schemeCode: 'POTD_5YR', sharePct: 100 }],
      howToStepsText: (cs.howToSteps || []).join('\n'),
      requirementsText: (cs.requirements || []).join('\n'),
    });
  };

  const updateStrategyLeg = (idx, field, value) => {
    setEditingStrategy((prev) => {
      const nextLegs = prev.allocations.map((leg, i) =>
        i === idx ? { ...leg, [field]: field === 'sharePct' ? Number(value) || 0 : value } : leg
      );
      return { ...prev, allocations: nextLegs };
    });
  };

  const addStrategyLeg = () => {
    setEditingStrategy((prev) => {
      if (prev.allocations.length >= 4) return prev;
      return {
        ...prev,
        allocations: [...prev.allocations, { schemeCode: savingsOptions[0]?.code || 'POTD_5YR', sharePct: 0 }],
      };
    });
  };

  const removeStrategyLeg = (idx) => {
    setEditingStrategy((prev) => {
      if (prev.allocations.length <= 1) return prev;
      return {
        ...prev,
        allocations: prev.allocations.filter((_, i) => i !== idx),
      };
    });
  };

  const handleSaveStrategy = async (e) => {
    e.preventDefault();
    const payload = {
      id: editingStrategy.id || `cstrat_${Date.now()}`,
      title: editingStrategy.title.trim(),
      lifeEvent: editingStrategy.lifeEvent.trim(),
      mode: editingStrategy.mode,
      horizonYears: Number(editingStrategy.horizonYears) || 5,
      minAge: Number(editingStrategy.minAge) || 18,
      maxAge: Number(editingStrategy.maxAge) || 100,
      category: editingStrategy.category || 'Growth',
      linkedBlogSlug: editingStrategy.linkedBlogSlug || '',
      allocations: editingStrategy.allocations.filter((a) => a.schemeCode && Number(a.sharePct) > 0),
      summary: editingStrategy.summary.trim(),
      howToSteps: (editingStrategy.howToStepsText || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      requirements: (editingStrategy.requirementsText || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      active: Boolean(editingStrategy.active),
    };
    await saveCustomStrategyAdmin(payload, isNewStrategy);
    await invalidateAll();
    setEditingStrategy(null);
    setStatusBanner(`Saved custom strategy "${payload.title}".`);
  };

  const handleDeleteStrategy = async (cs) => {
    if (!window.confirm(`Delete custom strategy "${cs.title}"?`)) return;
    await deleteCustomStrategyAdmin(cs.id);
    await invalidateAll();
    setStatusBanner(`Deleted custom strategy "${cs.title}".`);
  };

  const navTabs = [
    { id: 'schemes', label: 'Schemes & Rates', icon: Database, count: catalog.schemes.length },
    { id: 'strategies', label: 'Strategy Builder', icon: Sliders, count: customStrategies.length },
    { id: 'blog', label: 'Strategy Blog', icon: FileText, count: posts.length },
    { id: 'ads', label: 'Ad Config', icon: Megaphone, badge: adsLive ? 'Live' : 'Hidden' },
    { id: 'social', label: 'Social Links', icon: Share2, count: connectedSocialsCount },
  ];

  const validPostYoutube = editingPost?.youtubeUrl
    ? Boolean(getYouTubeEmbedUrl(editingPost.youtubeUrl))
    : false;

  return (
    <div className="min-h-screen bg-[#F5F2E9] pb-16">
      <SeoHead title="Admin Console" path="/desk/catalog" noIndex />

      <header className="sticky top-0 z-30 border-b border-[#184B42] bg-[#0B3B34] text-[#FAF7EE] shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2B134] text-sm font-black text-[#0B3B34]">
              MF
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#F2B134]">
                moneyfollows.com • Admin Workspace
              </p>
              <h1 className="text-base font-extrabold sm:text-lg">
                Catalog, Blog, Ads &amp; Social Manager
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden rounded-lg border border-[#FAF7EE]/15 bg-[#082B26] px-2.5 py-1.5 text-[11px] font-semibold text-[#CFE0DA] md:inline-flex">
              {remoteConfigured ? 'Cloudflare D1 Live' : 'Local Preview Mode'}
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FAF7EE]/20 bg-[#0F4A41] px-3 py-1.5 text-xs font-bold text-[#FAF7EE] hover:bg-[#145e53]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Live Site
            </Link>
            {!remoteConfigured && (
              <button
                type="button"
                onClick={handleResetLocal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2B134]/35 bg-[#F2B134]/15 px-3 py-1.5 text-xs font-bold text-[#FDE6B1] hover:bg-[#F2B134]/25 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Local
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-6xl space-y-6 px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setActiveTab('schemes')}
            className="rounded-2xl border border-[#E5DFCE] bg-white p-4 text-left shadow-xs transition-colors hover:border-[#0B3B34] cursor-pointer"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A756E]">
              Active Schemes
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B3B34]">
              {activeSchemesCount}
              <span className="ml-1 text-xs font-semibold text-[#5A756E]">
                / {catalog.schemes.length}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#5A756E]">{catalog.ratePeriod?.quarter_label}</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('blog')}
            className="rounded-2xl border border-[#E5DFCE] bg-white p-4 text-left shadow-xs transition-colors hover:border-[#0B3B34] cursor-pointer"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A756E]">
              Blog Playbooks
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B3B34]">
              {publishedPostsCount}
              <span className="ml-1 text-xs font-semibold text-[#5A756E]">published</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#5A756E]">
              {posts.filter((p) => Boolean(getYouTubeEmbedUrl(p.youtubeUrl))).length} with YouTube video
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ads')}
            className="rounded-2xl border border-[#E5DFCE] bg-white p-4 text-left shadow-xs transition-colors hover:border-[#0B3B34] cursor-pointer"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A756E]">
              Display Ads
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B3B34]">
              {adsLive ? 'Active' : 'Hidden'}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5A756E]">
              {adsLive ? 'Rendering on /blog' : 'Zero empty placeholders'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('social')}
            className="rounded-2xl border border-[#E5DFCE] bg-white p-4 text-left shadow-xs transition-colors hover:border-[#0B3B34] cursor-pointer"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A756E]">
              Social Channels
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B3B34]">
              {connectedSocialsCount}
              <span className="ml-1 text-xs font-semibold text-[#5A756E]">linked</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#5A756E]">Displayed in site footer</p>
          </button>
        </div>

        {statusBanner && (
          <div
            role="status"
            className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              {statusBanner}
            </span>
            <button
              type="button"
              onClick={() => setStatusBanner('')}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
              aria-label="Dismiss status message"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD8C5] pb-3">
          <div className="flex flex-wrap gap-1.5">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer',
                    isActive
                      ? 'bg-[#0B3B34] text-[#FAF7EE] shadow-xs'
                      : 'border border-[#E5DFCE] bg-white text-[#3D5C56] hover:bg-[#FAF7EE] hover:text-[#0B3B34]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[10px] font-extrabold',
                        isActive ? 'bg-[#0F4A41] text-[#F2B134]' : 'bg-[#F2EDE0] text-[#3D5C56]'
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                  {tab.badge && (
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[10px] font-extrabold',
                        isActive ? 'bg-[#0F4A41] text-[#F2B134]' : 'bg-[#F2EDE0] text-[#3D5C56]'
                      )}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === 'schemes' && (
            <Button type="button" onClick={openNewScheme} variant="emerald" size="sm">
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Add Scheme / Policy
            </Button>
          )}
          {activeTab === 'strategies' && (
            <Button type="button" onClick={openNewStrategy} variant="emerald" size="sm">
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Build New Strategy
            </Button>
          )}
          {activeTab === 'strategies' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#E5DFCE] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#0B3B34]">
                    Admin Strategy Builder
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5A756E]">
                    Combine 1 to 4 schemes with custom percentage splits, give it a relatable Indian
                    life-event name, and link it to a blog guide. Active strategies appear live in
                    the Smart Return Maximizer.
                  </p>
                </div>
                <Badge variant="emerald">{customStrategies.length} Custom Strategies</Badge>
              </div>
            </div>

            {customStrategies.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6CEB8] bg-white p-10 text-center">
                <p className="text-sm font-extrabold text-[#0B3B34]">
                  No custom strategies built yet
                </p>
                <p className="mt-1 text-xs text-[#5A756E]">
                  Click “Build New Strategy” to create a life-event plan (for example: Daughter’s
                  Engineering Fund or Parents’ Medical Buffer).
                </p>
                <Button
                  type="button"
                  onClick={openNewStrategy}
                  variant="emerald"
                  size="sm"
                  className="mt-4"
                >
                  <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Build First Strategy
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[#E5DFCE] bg-white shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5DFCE] bg-[#FAF7EE] text-[11px] font-extrabold uppercase tracking-wider text-[#3D5C56]">
                    <tr>
                      <th className="px-4 py-3">Strategy &amp; Life Event</th>
                      <th className="px-4 py-3">Mix</th>
                      <th className="px-4 py-3">Mode / Horizon</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFCE]/70">
                    {customStrategies.map((cs) => (
                      <tr key={cs.id} className="hover:bg-[#FAF7EE]/50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#0B3B34]">{cs.title}</div>
                          {cs.lifeEvent && (
                            <div className="text-[11px] font-semibold text-[#8A5A00]">
                              Best for: {cs.lifeEvent}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-[#3D5C56]">
                          {(cs.allocations || [])
                            .map((a) => `${a.schemeCode} (${a.sharePct}%)`)
                            .join(' + ')}
                        </td>
                        <td className="px-4 py-3 text-[#3D5C56]">
                          {cs.mode === 'monthly' ? 'Monthly' : 'Lump Sum'} · {cs.horizonYears} yrs ·
                          Age {cs.minAge}–{cs.maxAge}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={cs.active === false ? 'slate' : 'emerald'}>
                            {cs.active === false ? 'Paused' : 'Live'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditStrategy(cs)}
                              className="rounded-lg border border-[#E5DFCE] bg-white p-1.5 text-[#0B3B34] hover:bg-[#FAF7EE] cursor-pointer"
                              aria-label={`Edit ${cs.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStrategy(cs)}
                              className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                              aria-label={`Delete ${cs.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'blog' && (
            <Button type="button" onClick={openNewPost} variant="emerald" size="sm">
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              New Strategy Post
            </Button>
          )}
        </div>

        {activeTab === 'schemes' && (
          <div className="space-y-4">
            <div className="relative max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A756E]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={schemeQuery}
                onChange={(e) => setSchemeQuery(e.target.value)}
                placeholder="Filter schemes by name, code, or category..."
                className="w-full rounded-lg border border-[#D6CEB8] bg-white py-2 pl-10 pr-3.5 text-xs text-[#0B3B34] focus:border-[#0B3B34] focus:outline-none focus:ring-2 focus:ring-[#0B3B34]/15"
              />
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#E5DFCE] bg-white shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5DFCE] bg-[#FAF7EE] text-[11px] font-extrabold uppercase tracking-wider text-[#3D5C56]">
                  <tr>
                    <th className="px-4 py-3">Scheme / Policy</th>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Rate / Bonus</th>
                    <th className="px-4 py-3">Tenure</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFCE]/70">
                  {filteredSchemes.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF7EE]/50">
                      <td className="px-4 py-3 font-bold text-[#0B3B34]">
                        <div>{s.short_name || s.name}</div>
                        <div className="text-[11px] font-normal text-[#5A756E]">{s.category}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#3D5C56]">{s.code}</td>
                      <td className="px-4 py-3 font-extrabold text-[#0B3B34]">
                        {s.is_insurance
                          ? `₹${s.bonus_per_1000_sa || 0}/₹1k SA*`
                          : `${Number(s.nominal_rate).toFixed(2)}% p.a.`}
                      </td>
                      <td className="px-4 py-3 text-[#3D5C56]">
                        {Math.round((s.tenure_months || 0) / 12)} yrs
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={s.active === false ? 'slate' : 'emerald'}>
                          {s.active === false ? 'Inactive' : 'Active'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditScheme(s)}
                            className="rounded-lg border border-[#E5DFCE] bg-white p-1.5 text-[#0B3B34] hover:bg-[#FAF7EE] cursor-pointer"
                            aria-label={`Edit ${s.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteScheme(s)}
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                            aria-label={`Delete ${s.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'blog' && (
          <div className="space-y-4">
            <div className="relative max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A756E]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={blogQuery}
                onChange={(e) => setBlogQuery(e.target.value)}
                placeholder="Search blog posts by title, slug, or category..."
                className="w-full rounded-lg border border-[#D6CEB8] bg-white py-2 pl-10 pr-3.5 text-xs text-[#0B3B34] focus:border-[#0B3B34] focus:outline-none focus:ring-2 focus:ring-[#0B3B34]/15"
              />
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#E5DFCE] bg-white shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5DFCE] bg-[#FAF7EE] text-[11px] font-extrabold uppercase tracking-wider text-[#3D5C56]">
                  <tr>
                    <th className="px-4 py-3">Post Title &amp; Route</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Video</th>
                    <th className="px-4 py-3">Linked Strategies</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFCE]/70">
                  {filteredPosts.map((p) => {
                    const hasVideo = Boolean(getYouTubeEmbedUrl(p.youtubeUrl));
                    return (
                      <tr key={p.id} className="hover:bg-[#FAF7EE]/50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#0B3B34]">{p.title}</div>
                          <div className="font-mono text-[11px] text-[#5A756E]">/blog/{p.slug}</div>
                        </td>
                        <td className="px-4 py-3 text-[#3D5C56]">{p.category}</td>
                        <td className="px-4 py-3">
                          {hasVideo ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200">
                              <PlayCircle className="h-3 w-3" aria-hidden="true" />
                              YouTube
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#8FA39D]">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-[#3D5C56]">
                          {(p.linkedStrategyPrefixes || []).join(', ') || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={p.published === false ? 'slate' : 'emerald'}>
                            {p.published === false ? 'Draft' : 'Published'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/blog/${p.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-lg border border-[#E5DFCE] bg-white p-1.5 text-[#0F766E] hover:bg-[#FAF7EE]"
                              aria-label={`View ${p.title}`}
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditPost(p)}
                              className="rounded-lg border border-[#E5DFCE] bg-white p-1.5 text-[#0B3B34] hover:bg-[#FAF7EE] cursor-pointer"
                              aria-label={`Edit ${p.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePost(p)}
                              className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                              aria-label={`Delete ${p.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'ads' && (
          <form
            onSubmit={(e) => handleSaveSettings(e, 'Display Ad configuration saved.')}
            className="mx-auto max-w-3xl space-y-5"
          >
            <section className="space-y-5 rounded-2xl border border-[#E5DFCE] bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5DFCE] pb-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#0B3B34]">
                    Google AdSense &amp; Placement Controls
                  </h2>
                  <p className="mt-1 text-xs text-[#5A756E]">
                    Ad containers remain 100% hidden on your live blog until you switch ads ON and
                    enter your Publisher ID and Slot IDs below.
                  </p>
                </div>
                <Badge
                  variant={
                    settingsForm?.ads?.enabled && settingsForm?.ads?.adsenseClient
                      ? 'emerald'
                      : 'slate'
                  }
                >
                  {settingsForm?.ads?.enabled && settingsForm?.ads?.adsenseClient
                    ? 'Enabled'
                    : 'Hidden'}
                </Badge>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#E5DFCE] bg-[#FAF7EE] px-4 py-3.5">
                <div>
                  <p className="text-sm font-extrabold text-[#0B3B34]">
                    Show Display Ads on Strategy Blog
                  </p>
                  <p className="text-xs text-[#5A756E]">
                    Turn off anytime to hide all ad blocks instantaneously without code changes.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={Boolean(settingsForm?.ads?.enabled)}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        ads: { ...(settingsForm?.ads || {}), enabled: e.target.checked },
                      })
                    }
                  />
                  <div className="h-6 w-11 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#0F766E] peer-checked:after:translate-x-5" />
                </label>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={LABEL_CLASS} htmlFor="ad-client">
                    AdSense Publisher ID (Client ID)
                  </label>
                  <input
                    id="ad-client"
                    value={settingsForm?.ads?.adsenseClient || ''}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        ads: { ...(settingsForm?.ads || {}), adsenseClient: e.target.value },
                      })
                    }
                    placeholder="ca-pub-1234567890123456"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                  <p className="mt-1 text-[11px] text-[#5A756E]">
                    Found in Google AdSense → Account → Settings → Account Information.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS} htmlFor="ad-slot-inarticle">
                      In-Article Ad Slot ID (Mid-Page)
                    </label>
                    <input
                      id="ad-slot-inarticle"
                      value={settingsForm?.ads?.inArticleSlotId || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          ads: { ...(settingsForm?.ads || {}), inArticleSlotId: e.target.value },
                        })
                      }
                      placeholder="1234567890"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                    <p className="mt-1 text-[11px] text-[#5A756E]">
                      Renders right after the Cashflow Map &amp; Ledger Table. Leave blank to hide.
                    </p>
                  </div>

                  <div>
                    <label className={LABEL_CLASS} htmlFor="ad-slot-bottom">
                      Bottom Banner Ad Slot ID (Optional)
                    </label>
                    <input
                      id="ad-slot-bottom"
                      value={settingsForm?.ads?.bottomSlotId || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          ads: { ...(settingsForm?.ads || {}), bottomSlotId: e.target.value },
                        })
                      }
                      placeholder="0987654321"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                    <p className="mt-1 text-[11px] text-[#5A756E]">
                      Renders below Related Guides at the bottom of each blog post.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-[#E5DFCE] pt-4">
                <Button type="submit" variant="emerald">
                  <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Save Ad Configuration
                </Button>
              </div>
            </section>
          </form>
        )}

        {activeTab === 'social' && (
          <form
            onSubmit={(e) => handleSaveSettings(e, 'Social Media links saved.')}
            className="mx-auto max-w-3xl space-y-5"
          >
            <section className="space-y-5 rounded-2xl border border-[#E5DFCE] bg-white p-6 shadow-xs">
              <div className="border-b border-[#E5DFCE] pb-4">
                <h2 className="text-base font-extrabold text-[#0B3B34]">
                  Official Social Media Channels
                </h2>
                <p className="mt-1 text-xs text-[#5A756E]">
                  Add links to your YouTube channel, Instagram, Facebook, X, Telegram, or WhatsApp
                  Channel. Only populated links appear in the site footer.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {SOCIAL_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label className={LABEL_CLASS} htmlFor={`social-${field.key}`}>
                      {field.label}
                    </label>
                    <div className="relative">
                      <Globe
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8F89]"
                        aria-hidden="true"
                      />
                      <input
                        id={`social-${field.key}`}
                        type="url"
                        value={settingsForm?.social?.[field.key] || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            social: {
                              ...(settingsForm?.social || {}),
                              [field.key]: e.target.value,
                            },
                          })
                        }
                        placeholder={field.placeholder}
                        className={`${INPUT_CLASS} pl-9`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#E5DFCE] bg-[#FAF7EE] p-4">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#5A756E]">
                  Live Footer Preview
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {SOCIAL_FIELDS.filter(
                    (f) =>
                      typeof settingsForm?.social?.[f.key] === 'string' &&
                      settingsForm.social[f.key].trim().startsWith('http')
                  ).length === 0 ? (
                    <span className="text-xs text-[#7A8F89]">
                      No social links added yet — the Follow Us strip stays hidden in the footer.
                    </span>
                  ) : (
                    SOCIAL_FIELDS.filter(
                      (f) =>
                        typeof settingsForm?.social?.[f.key] === 'string' &&
                        settingsForm.social[f.key].trim().startsWith('http')
                    ).map((f) => (
                      <span
                        key={f.key}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E5DFCE] bg-white px-3 py-1 text-xs font-bold text-[#0B3B34]"
                      >
                        {f.label.split(' ')[0]}
                        <ExternalLink className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end border-t border-[#E5DFCE] pt-4">
                <Button type="submit" variant="emerald">
                  <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Save Social Media Links
                </Button>
              </div>
            </section>
          </form>
        )}
      </main>

      {editingScheme && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082B26]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveScheme}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E5DFCE] bg-[#F8F6F0] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5DFCE] bg-white px-6 py-4">
              <div>
                <h2 className="text-base font-extrabold text-[#0B3B34]">
                  {isNewScheme ? 'Add New Scheme / Policy' : `Edit ${editingScheme.short_name}`}
                </h2>
                <p className="text-xs text-[#5A756E]">
                  Updates reflect immediately in the calculator and Explore Schemes page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingScheme(null)}
                className="rounded-lg p-1.5 text-[#5A756E] hover:bg-[#FAF7EE] hover:text-[#0B3B34] cursor-pointer"
                aria-label="Close scheme editor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-4">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                  1. Scheme Identity
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Scheme Code</label>
                    <input
                      required
                      value={editingScheme.code}
                      onChange={(e) => setEditingScheme({ ...editingScheme, code: e.target.value })}
                      placeholder="POTD_5YR"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Short Name</label>
                    <input
                      required
                      value={editingScheme.short_name}
                      onChange={(e) =>
                        setEditingScheme({ ...editingScheme, short_name: e.target.value })
                      }
                      placeholder="5-Yr TD"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Official Full Name</label>
                    <input
                      required
                      value={editingScheme.name}
                      onChange={(e) => setEditingScheme({ ...editingScheme, name: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-4">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                  2. Rates, Tenure &amp; Limits
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Interest Rate (% p.a.)</label>
                    <input
                      type="number"
                      step="0.05"
                      value={editingScheme.nominal_rate}
                      onChange={(e) =>
                        setEditingScheme({ ...editingScheme, nominal_rate: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>PLI/RPLI Bonus (₹ per ₹1k SA)</label>
                    <input
                      type="number"
                      value={editingScheme.bonus_per_1000_sa}
                      onChange={(e) =>
                        setEditingScheme({ ...editingScheme, bonus_per_1000_sa: e.target.value })
                      }
                      placeholder="Leave blank for deposits"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Tenure (Months)</label>
                    <input
                      type="number"
                      value={editingScheme.tenure_months}
                      onChange={(e) =>
                        setEditingScheme({ ...editingScheme, tenure_months: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Max Amount (₹, blank = uncapped)</label>
                    <input
                      type="number"
                      value={editingScheme.max_amount}
                      onChange={(e) =>
                        setEditingScheme({ ...editingScheme, max_amount: e.target.value })
                      }
                      placeholder="Uncapped"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 rounded-xl border border-[#E5DFCE] bg-white p-4 text-xs font-bold text-[#0B3B34]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingScheme.active !== false}
                    onChange={(e) =>
                      setEditingScheme({ ...editingScheme, active: e.target.checked })
                    }
                  />
                  Active in Calculator
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingScheme.is_insurance)}
                    onChange={(e) =>
                      setEditingScheme({ ...editingScheme, is_insurance: e.target.checked })
                    }
                  />
                  Insurance Policy (PLI / RPLI)
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#E5DFCE] bg-white px-6 py-3.5">
              <Button type="button" variant="outline" onClick={() => setEditingScheme(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="emerald">
                <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Save Scheme
              </Button>
            </div>
          </form>
        </div>
      )}

      {editingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082B26]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSavePost}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E5DFCE] bg-[#F8F6F0] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5DFCE] bg-white px-6 py-4">
              <div>
                <h2 className="text-base font-extrabold text-[#0B3B34]">
                  {isNewPost ? 'Create Strategy Blog Guide' : 'Edit Strategy Blog Guide'}
                </h2>
                <p className="text-xs text-[#5A756E]">
                  Configure title, YouTube walkthrough video, strategy links, and step-by-step copy.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="rounded-lg p-1.5 text-[#5A756E] hover:bg-[#FAF7EE] hover:text-[#0B3B34] cursor-pointer"
                aria-label="Close blog editor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                  1. Post Details &amp; Publishing
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Post Title</label>
                    <input
                      required
                      value={editingPost.title}
                      onChange={(e) => {
                        const nextTitle = e.target.value;
                        setEditingPost({
                          ...editingPost,
                          title: nextTitle,
                          slug: isNewPost && !editingPost.slug ? slugifyTitle(nextTitle) : editingPost.slug,
                        });
                      }}
                      placeholder="e.g. 5-Year TD → 5-Year RD Compounding Combo"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-[#2C4A43]">URL Slug</label>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPost({ ...editingPost, slug: slugifyTitle(editingPost.title) })
                        }
                        className="text-[11px] font-bold text-[#0F766E] hover:underline cursor-pointer"
                      >
                        Auto-generate
                      </button>
                    </div>
                    <input
                      required
                      value={editingPost.slug}
                      onChange={(e) => setEditingPost({ ...editingPost, slug: e.target.value })}
                      placeholder="5-year-td-to-rd-combo"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Category</label>
                    <select
                      value={editingPost.category}
                      onChange={(e) => setEditingPost({ ...editingPost, category: e.target.value })}
                      className={INPUT_CLASS}
                    >
                      {BLOG_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>
                      Best Life Events (comma-separated, e.g. Home Downpayment, Daughter’s College, Parents’ Pension)
                    </label>
                    <input
                      value={editingPost.lifeEventsText || ''}
                      onChange={(e) =>
                        setEditingPost({ ...editingPost, lifeEventsText: e.target.value })
                      }
                      placeholder="Home Downpayment in 5 Years, Deploying Annual Bonus"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>Subtitle (Optional one-liner under title)</label>
                    <input
                      value={editingPost.subtitle}
                      onChange={(e) => setEditingPost({ ...editingPost, subtitle: e.target.value })}
                      placeholder="Short hook explaining why this strategy matters"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                  2. Video Walkthrough &amp; Strategy Linking
                </p>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2C4A43]">
                      <PlayCircle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                      <span>YouTube Video Link (Optional)</span>
                    </label>
                    {editingPost.youtubeUrl && (
                      <span
                        className={cn(
                          'text-[11px] font-bold',
                          validPostYoutube ? 'text-emerald-700' : 'text-rose-600'
                        )}
                      >
                        {validPostYoutube ? 'Valid YouTube link detected' : 'Unrecognized YouTube URL'}
                      </span>
                    )}
                  </div>
                  <input
                    type="url"
                    value={editingPost.youtubeUrl || ''}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, youtubeUrl: e.target.value })
                    }
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    className={INPUT_CLASS}
                  />
                  <p className="mt-1 text-[11px] text-[#5A756E]">
                    Supports standard YouTube videos, Shorts, and youtu.be links. Leave blank to
                    hide the video block.
                  </p>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Linked Calculator Strategy Prefixes</label>
                  <input
                    value={editingPost.linkedStrategyPrefixesText}
                    onChange={(e) =>
                      setEditingPost({
                        ...editingPost,
                        linkedStrategyPrefixesText: e.target.value,
                      })
                    }
                    placeholder="payout_rd_, strat_rd_advance_rebate"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {STRATEGY_PREFIX_PRESETS.map((preset) => {
                      const active = (editingPost.linkedStrategyPrefixesText || '')
                        .split(',')
                        .map((s) => s.trim())
                        .includes(preset.value);
                      return (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => toggleStrategyPrefixChip(preset.value)}
                          className={cn(
                            'rounded-md border px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer',
                            active
                              ? 'border-[#0B3B34] bg-[#0B3B34] text-[#FAF7EE]'
                              : 'border-[#E5DFCE] bg-[#FAF7EE] text-[#3D5C56] hover:border-[#0B3B34]'
                          )}
                        >
                          {active ? '✓ ' : '+ '}
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                  3. Content &amp; Step-by-Step Instructions
                </p>

                <div>
                  <label className={LABEL_CLASS}>Plain-English Summary</label>
                  <textarea
                    rows={3}
                    value={editingPost.summary}
                    onChange={(e) => setEditingPost({ ...editingPost, summary: e.target.value })}
                    placeholder="Explain how the strategy works in 2–3 clear sentences."
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Main Section Heading</label>
                  <input
                    value={editingPost.bodyHeading}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, bodyHeading: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Main Explanation</label>
                  <textarea
                    rows={3}
                    value={editingPost.bodyParagraph}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, bodyParagraph: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Step-by-Step Points (one per line)</label>
                  <textarea
                    rows={4}
                    value={editingPost.bodyBulletsText}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, bodyBulletsText: e.target.value })
                    }
                    placeholder={'Step 1: Open 5-Year TD...\nStep 2: Link POSB account...'}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                  4. Worked Example &amp; Requirements
                </p>

                <div>
                  <label className={LABEL_CLASS}>Worked Example Outcome</label>
                  <input
                    value={editingPost.workedOutcome}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, workedOutcome: e.target.value })
                    }
                    placeholder="₹5,00,000 TD + ₹2,36,935 RD = ₹7,36,935 total"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Requirements Checklist (one per line)</label>
                  <textarea
                    rows={3}
                    value={editingPost.requirementsText}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, requirementsText: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFCE] bg-white px-6 py-3.5">
              <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0B3B34] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingPost.published)}
                  onChange={(e) => setEditingPost({ ...editingPost, published: e.target.checked })}
                />
                Published on /blog
              </label>

              <div className="flex items-center gap-2.5">
                <Button type="button" variant="outline" onClick={() => setEditingPost(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="emerald">
                  <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Save Blog Guide
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {editingStrategy && (() => {
        const totalPct = (editingStrategy.allocations || []).reduce(
          (sum, a) => sum + (Number(a.sharePct) || 0),
          0
        );
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082B26]/60 p-4 backdrop-blur-xs">
            <form
              onSubmit={handleSaveStrategy}
              className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E5DFCE] bg-[#F8F6F0] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E5DFCE] bg-white px-6 py-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#0B3B34]">
                    {isNewStrategy ? 'Build New Life-Event Strategy' : 'Edit Custom Strategy'}
                  </h2>
                  <p className="text-xs text-[#5A756E]">
                    Design a multi-scheme plan and publish it directly to the calculator.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingStrategy(null)}
                  className="rounded-lg p-1.5 text-[#5A756E] hover:bg-[#FAF7EE] hover:text-[#0B3B34] cursor-pointer"
                  aria-label="Close strategy builder"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                    1. Relatable Name &amp; Eligibility Rules
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className={LABEL_CLASS}>Strategy Display Name</label>
                      <input
                        required
                        value={editingStrategy.title}
                        onChange={(e) =>
                          setEditingStrategy({ ...editingStrategy, title: e.target.value })
                        }
                        placeholder="e.g. Daughter’s Engineering Fee Plan (5-Yr TD + NSC)"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Best Life Event Tag</label>
                      <input
                        required
                        value={editingStrategy.lifeEvent}
                        onChange={(e) =>
                          setEditingStrategy({ ...editingStrategy, lifeEvent: e.target.value })
                        }
                        placeholder="e.g. Child Higher Education"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Investment Mode</label>
                      <select
                        value={editingStrategy.mode}
                        onChange={(e) =>
                          setEditingStrategy({ ...editingStrategy, mode: e.target.value })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="lump_sum">One-Time Lump Sum</option>
                        <option value="monthly">Monthly Deposit</option>
                      </select>
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Target Horizon (Years)</label>
                      <input
                        type="number"
                        min={1}
                        max={25}
                        value={editingStrategy.horizonYears}
                        onChange={(e) =>
                          setEditingStrategy({ ...editingStrategy, horizonYears: e.target.value })
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={LABEL_CLASS}>Min Age</label>
                        <input
                          type="number"
                          min={18}
                          max={100}
                          value={editingStrategy.minAge}
                          onChange={(e) =>
                            setEditingStrategy({ ...editingStrategy, minAge: e.target.value })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Max Age</label>
                        <input
                          type="number"
                          min={18}
                          max={100}
                          value={editingStrategy.maxAge}
                          onChange={(e) =>
                            setEditingStrategy({ ...editingStrategy, maxAge: e.target.value })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                      2. Scheme Allocation Mix (Up to 4 Schemes)
                    </p>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-extrabold',
                        totalPct === 100
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                      )}
                    >
                      Total: {totalPct}% {totalPct === 100 ? '✓' : '(auto-normalized)'}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {(editingStrategy.allocations || []).map((leg, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                        <select
                          value={leg.schemeCode}
                          onChange={(e) => updateStrategyLeg(idx, 'schemeCode', e.target.value)}
                          className={`${INPUT_CLASS} flex-1`}
                        >
                          {savingsOptions.map((s) => (
                            <option key={s.id} value={s.code}>
                              {s.short_name || s.name} ({Number(s.nominal_rate).toFixed(2)}%)
                            </option>
                          ))}
                        </select>
                        <div className="flex w-28 items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={leg.sharePct}
                            onChange={(e) => updateStrategyLeg(idx, 'sharePct', e.target.value)}
                            className={`${INPUT_CLASS} text-right`}
                          />
                          <span className="text-xs font-bold text-[#5A756E]">%</span>
                        </div>
                        {editingStrategy.allocations.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeStrategyLeg(idx)}
                            className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 cursor-pointer"
                            aria-label="Remove scheme"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {editingStrategy.allocations.length < 4 && (
                    <button
                      type="button"
                      onClick={addStrategyLeg}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Another Scheme
                    </button>
                  )}
                </div>

                <div className="space-y-4 rounded-xl border border-[#E5DFCE] bg-white p-5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                    3. How to Do It, Requirements &amp; Linked Blog Guide
                  </p>
                  <div>
                    <label className={LABEL_CLASS}>Linked Strategy Blog Guide (Optional)</label>
                    <select
                      value={editingStrategy.linkedBlogSlug || ''}
                      onChange={(e) =>
                        setEditingStrategy({ ...editingStrategy, linkedBlogSlug: e.target.value })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="">Auto-match based on scheme</option>
                      {posts.map((p) => (
                        <option key={p.id} value={p.slug}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Plain-English Summary</label>
                    <textarea
                      rows={2}
                      value={editingStrategy.summary}
                      onChange={(e) =>
                        setEditingStrategy({ ...editingStrategy, summary: e.target.value })
                      }
                      placeholder="Explain in 1–2 sentences why this mix works for this life event."
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>How to Do It Steps (one per line)</label>
                    <textarea
                      rows={3}
                      value={editingStrategy.howToStepsText}
                      onChange={(e) =>
                        setEditingStrategy({ ...editingStrategy, howToStepsText: e.target.value })
                      }
                      placeholder={'Step 1: Open 5-Year TD...\nStep 2: Open 5-Year NSC...'}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Requirements (one per line)</label>
                    <textarea
                      rows={2}
                      value={editingStrategy.requirementsText}
                      onChange={(e) =>
                        setEditingStrategy({
                          ...editingStrategy,
                          requirementsText: e.target.value,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFCE] bg-white px-6 py-3.5">
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0B3B34] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingStrategy.active)}
                    onChange={(e) =>
                      setEditingStrategy({ ...editingStrategy, active: e.target.checked })
                    }
                  />
                  Live in Calculator
                </label>
                <div className="flex items-center gap-2.5">
                  <Button type="button" variant="outline" onClick={() => setEditingStrategy(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="emerald">
                    <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Save Custom Strategy
                  </Button>
                </div>
              </div>
            </form>
          </div>
        );
      })()}
    </div>
  );
}
