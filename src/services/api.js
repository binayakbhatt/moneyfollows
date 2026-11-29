/**
 * Centralized API service layer for Cloudflare Worker + D1 communication
 * with automatic static-site fallback (localStorage preview when VITE_API_BASE_URL is unset).
 */
import { FALLBACK_CATALOG } from '@/config/fallbackCatalog';
import { INITIAL_BLOG_POSTS } from '@/data/blogPosts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const LOCAL_SCHEMES_KEY = 'mf_local_schemes_v1';
const LOCAL_POSTS_KEY = 'mf_local_posts_v1';
const LOCAL_SETTINGS_KEY = 'mf_local_settings_v1';
const LOCAL_STRATEGIES_KEY = 'mf_local_custom_strategies_v1';
const ADMIN_TOKEN_KEY = 'mf_admin_token_v1';

export const DEFAULT_SITE_SETTINGS = {
  ads: {
    enabled: false,
    adsenseClient: (import.meta.env.VITE_ADSENSE_CLIENT || '').trim(),
    inArticleSlotId: (import.meta.env.VITE_ADSENSE_SLOT_INARTICLE || '').trim(),
    bottomSlotId: (import.meta.env.VITE_ADSENSE_SLOT_BOTTOM || '').trim(),
  },
  social: {
    youtube: '',
    instagram: '',
    facebook: '',
    twitter: '',
    telegram: '',
    whatsapp: '',
  },
};

export function isRemoteApiConfigured() {
  return Boolean(API_BASE);
}

function buildUrl(path) {
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function getAdminToken() {
  if (typeof window === 'undefined') return '';
  return window.sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    window.sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

function readLocalJson(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, data) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(data));
}

export async function fetchPublishedCatalog() {
  if (API_BASE) {
    try {
      const response = await fetch(buildUrl('/api/catalog'), {
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const remote = await response.json();
        return {
          ...FALLBACK_CATALOG,
          ratePeriod: remote.ratePeriod || FALLBACK_CATALOG.ratePeriod,
          schemes:
            Array.isArray(remote.schemes) && remote.schemes.length > 0
              ? remote.schemes
              : FALLBACK_CATALOG.schemes,
        };
      }
    } catch {
      // Fallback to local/bundled catalog
    }
  }

  const localSchemes = readLocalJson(LOCAL_SCHEMES_KEY, null);
  return {
    ...FALLBACK_CATALOG,
    schemes: localSchemes || FALLBACK_CATALOG.schemes,
  };
}

export async function fetchBlogPosts(includeDrafts = false) {
  if (API_BASE) {
    try {
      const path = includeDrafts ? '/api/admin/posts' : '/api/posts';
      const headers = { Accept: 'application/json' };
      if (includeDrafts) headers.Authorization = `Bearer ${getAdminToken()}`;
      const response = await fetch(buildUrl(path), { headers });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.posts)) return data.posts;
      }
    } catch {
      // Fallback to local posts
    }
  }

  const posts = readLocalJson(LOCAL_POSTS_KEY, INITIAL_BLOG_POSTS);
  return includeDrafts ? posts : posts.filter((p) => p.published !== false);
}

export async function fetchBlogPostBySlug(slug) {
  const posts = await fetchBlogPosts(false);
  return posts.find((p) => p.slug === slug) || null;
}

export async function authenticateAdmin(operatorId, passcode) {
  if (!operatorId.trim() || !passcode.trim()) {
    throw new Error('Please enter both Operator ID and Passcode.');
  }

  if (API_BASE) {
    const response = await fetch(buildUrl('/api/admin/auth'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operatorId, passcode }),
    });
    if (!response.ok) {
      throw new Error('Invalid operator credentials.');
    }
    const data = await response.json();
    setAdminToken(data.token || passcode);
    return { mode: 'remote', ok: true };
  }

  const expectedLocal = import.meta.env.VITE_ADMIN_PASSCODE || 'moneyfollows-admin';
  if (passcode !== expectedLocal) {
    throw new Error('Invalid passcode for local preview mode.');
  }
  setAdminToken('local-preview-session');
  return { mode: 'local', ok: true };
}

export async function saveSchemeAdmin(scheme, isNew = false) {
  if (API_BASE) {
    const url = isNew
      ? buildUrl('/api/admin/schemes')
      : buildUrl(`/api/admin/schemes/${encodeURIComponent(scheme.id)}`);
    const response = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getAdminToken()}`,
      },
      body: JSON.stringify(scheme),
    });
    if (!response.ok) throw new Error(`Failed to save scheme (${response.status})`);
    return response.json();
  }

  const current = readLocalJson(LOCAL_SCHEMES_KEY, FALLBACK_CATALOG.schemes);
  const next = isNew
    ? [...current, { ...scheme, id: scheme.id || `sch_${Date.now()}` }]
    : current.map((s) => (s.id === scheme.id ? { ...s, ...scheme } : s));
  writeLocalJson(LOCAL_SCHEMES_KEY, next);
  return { ok: true, schemes: next };
}

export async function deleteSchemeAdmin(schemeId) {
  if (API_BASE) {
    const response = await fetch(buildUrl(`/api/admin/schemes/${encodeURIComponent(schemeId)}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getAdminToken()}` },
    });
    if (!response.ok) throw new Error(`Failed to delete scheme (${response.status})`);
    return response.json();
  }

  const current = readLocalJson(LOCAL_SCHEMES_KEY, FALLBACK_CATALOG.schemes);
  const next = current.filter((s) => s.id !== schemeId);
  writeLocalJson(LOCAL_SCHEMES_KEY, next);
  return { ok: true, schemes: next };
}

export async function saveBlogPostAdmin(post, isNew = false) {
  const normalized = {
    ...post,
    id: post.id || `post_${Date.now()}`,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  if (API_BASE) {
    const url = isNew
      ? buildUrl('/api/admin/posts')
      : buildUrl(`/api/admin/posts/${encodeURIComponent(normalized.id)}`);
    const response = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getAdminToken()}`,
      },
      body: JSON.stringify(normalized),
    });
    if (!response.ok) throw new Error(`Failed to save post (${response.status})`);
    return response.json();
  }

  const current = readLocalJson(LOCAL_POSTS_KEY, INITIAL_BLOG_POSTS);
  const next = isNew
    ? [normalized, ...current]
    : current.map((p) => (p.id === normalized.id ? normalized : p));
  writeLocalJson(LOCAL_POSTS_KEY, next);
  return { ok: true, posts: next };
}

export async function deleteBlogPostAdmin(postId) {
  if (API_BASE) {
    const response = await fetch(buildUrl(`/api/admin/posts/${encodeURIComponent(postId)}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getAdminToken()}` },
    });
    if (!response.ok) throw new Error(`Failed to delete post (${response.status})`);
    return response.json();
  }

  const current = readLocalJson(LOCAL_POSTS_KEY, INITIAL_BLOG_POSTS);
  const next = current.filter((p) => p.id !== postId);
  writeLocalJson(LOCAL_POSTS_KEY, next);
  return { ok: true, posts: next };
}

function readLocalObject(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function mergeSiteSettings(raw) {
  const safe = raw && typeof raw === 'object' ? raw : {};
  return {
    ads: {
      ...DEFAULT_SITE_SETTINGS.ads,
      ...(safe.ads || {}),
      enabled: Boolean(safe.ads?.enabled),
    },
    social: {
      ...DEFAULT_SITE_SETTINGS.social,
      ...(safe.social || {}),
    },
  };
}

export async function fetchSiteSettings() {
  if (API_BASE) {
    try {
      const response = await fetch(buildUrl('/api/settings'), {
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const data = await response.json();
        return mergeSiteSettings(data.settings || data);
      }
    } catch {
      // Fallback to local settings
    }
  }

  return mergeSiteSettings(readLocalObject(LOCAL_SETTINGS_KEY, DEFAULT_SITE_SETTINGS));
}

export async function saveSiteSettingsAdmin(settings) {
  const normalized = mergeSiteSettings(settings);

  if (API_BASE) {
    const response = await fetch(buildUrl('/api/admin/settings'), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getAdminToken()}`,
      },
      body: JSON.stringify(normalized),
    });
    if (!response.ok) throw new Error(`Failed to save site settings (${response.status})`);
    return response.json();
  }

  writeLocalJson(LOCAL_SETTINGS_KEY, normalized);
  return { ok: true, settings: normalized };
}

export function resetLocalAdminOverrides() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(LOCAL_SCHEMES_KEY);
  window.localStorage.removeItem(LOCAL_POSTS_KEY);
  window.localStorage.removeItem(LOCAL_SETTINGS_KEY);
  window.localStorage.removeItem(LOCAL_STRATEGIES_KEY);
}


export async function fetchCustomStrategies(includeInactive = false) {
  if (API_BASE) {
    try {
      const path = includeInactive ? '/api/admin/strategies' : '/api/strategies';
      const headers = { Accept: 'application/json' };
      if (includeInactive) headers.Authorization = `Bearer ${getAdminToken()}`;
      const response = await fetch(buildUrl(path), { headers });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.strategies)) return data.strategies;
      }
    } catch {
      // Fallback to local custom strategies
    }
  }

  const list = readLocalJson(LOCAL_STRATEGIES_KEY, []);
  return includeInactive ? list : list.filter((s) => s.active !== false);
}

export async function saveCustomStrategyAdmin(strategy, isNew = false) {
  const normalized = {
    ...strategy,
    id: strategy.id || `cstrat_${Date.now()}`,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  if (API_BASE) {
    const url = isNew
      ? buildUrl('/api/admin/strategies')
      : buildUrl(`/api/admin/strategies/${encodeURIComponent(normalized.id)}`);
    const response = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getAdminToken()}`,
      },
      body: JSON.stringify(normalized),
    });
    if (!response.ok) throw new Error(`Failed to save strategy (${response.status})`);
    return response.json();
  }

  const current = readLocalJson(LOCAL_STRATEGIES_KEY, []);
  const next = isNew
    ? [normalized, ...current]
    : current.map((s) => (s.id === normalized.id ? normalized : s));
  writeLocalJson(LOCAL_STRATEGIES_KEY, next);
  return { ok: true, strategies: next };
}

export async function deleteCustomStrategyAdmin(strategyId) {
  if (API_BASE) {
    const response = await fetch(
      buildUrl(`/api/admin/strategies/${encodeURIComponent(strategyId)}`),
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getAdminToken()}` },
      }
    );
    if (!response.ok) throw new Error(`Failed to delete strategy (${response.status})`);
    return response.json();
  }

  const current = readLocalJson(LOCAL_STRATEGIES_KEY, []);
  const next = current.filter((s) => s.id !== strategyId);
  writeLocalJson(LOCAL_STRATEGIES_KEY, next);
  return { ok: true, strategies: next };
}
