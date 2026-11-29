/**
 * moneyfollows.com Cloudflare Worker API (Phase 5)
 * Public Read-Only: GET /api/catalog, GET /api/posts, GET /api/posts/:slug
 * Protected Admin:  POST /api/admin/auth, CRUD /api/admin/schemes, CRUD /api/admin/posts
 */

function corsHeaders(env, request) {
  const origin = request.headers.get('Origin') || '';
  const allowed = env.ALLOWED_ORIGIN || '*';
  const allowOrigin =
    allowed === '*' || origin === allowed || origin.startsWith('http://localhost:')
      ? origin || allowed
      : allowed;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
}

function jsonResponse(data, status, env, request, cacheControl = 'no-store') {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      ...corsHeaders(env, request),
    },
  });
}

function isAuthorized(request, env) {
  const expected = env.ADMIN_API_TOKEN || '';
  if (!expected) return false;
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (token.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i += 1) {
    diff |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

function hydrateSchemeRow(row) {
  const meta = JSON.parse(row.metadata_json || '{}');
  return {
    ...meta,
    id: row.id,
    code: row.code,
    name: row.name,
    short_name: row.short_name,
    category: row.category,
    mode: row.mode,
    nominal_rate: row.nominal_rate,
    compounding: row.compounding,
    payout_freq: row.payout_freq,
    tenure_months: row.tenure_months,
    lock_in_months: row.lock_in_months,
    min_amount: row.min_amount,
    max_amount: row.max_amount,
    is_annual_cap: Boolean(row.is_annual_cap),
    min_age: row.min_age,
    max_age: row.max_age,
    is_insurance: Boolean(row.is_insurance),
    bonus_per_1000_sa: row.bonus_per_1000_sa,
    active: Boolean(row.active),
  };
}

function hydratePostRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    readTime: row.read_time,
    youtubeUrl: row.youtube_url || '',
    summary: row.summary,
    linkedStrategyPrefixes: JSON.parse(row.linked_strategy_prefixes || '[]'),
    calculatorPreset: JSON.parse(row.calculator_preset_json || '{}'),
    sections: JSON.parse(row.sections_json || '[]'),
    requirements: JSON.parse(row.requirements_json || '[]'),
    workedExample: JSON.parse(row.worked_example_json || '{}'),
    published: Boolean(row.published),
    updatedAt: row.updated_at,
  };
}

function hydrateCustomStrategyRow(row) {
  return {
    id: row.id,
    title: row.title,
    lifeEvent: row.life_event || '',
    mode: row.mode || 'lump_sum',
    horizonYears: row.horizon_years || 5,
    minAge: row.min_age || 18,
    maxAge: row.max_age || 100,
    category: row.category || 'Growth',
    linkedBlogSlug: row.linked_blog_slug || '',
    allocations: JSON.parse(row.allocations_json || '[]'),
    summary: row.summary || '',
    howToSteps: JSON.parse(row.how_to_steps_json || '[]'),
    requirements: JSON.parse(row.requirements_json || '[]'),
    active: Boolean(row.active),
    updatedAt: row.updated_at,
  };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env, request) });
    }

    const url = new URL(request.url);
    const { pathname } = url;

    try {
      if (request.method === 'GET' && pathname === '/api/catalog') {
        const period = await env.DB.prepare(
          'SELECT * FROM rate_periods WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1'
        ).first();
        const { results: schemeRows } = await env.DB.prepare(
          'SELECT * FROM schemes WHERE active = 1 ORDER BY id ASC'
        ).all();
        return jsonResponse(
          {
            ratePeriod: period || null,
            schemes: (schemeRows || []).map(hydrateSchemeRow),
          },
          200,
          env,
          request,
          'public, max-age=300'
        );
      }

      if (request.method === 'GET' && pathname === '/api/strategies') {
        const { results } = await env.DB.prepare(
          'SELECT * FROM custom_strategies WHERE active = 1 ORDER BY updated_at DESC'
        ).all();
        return jsonResponse(
          { strategies: (results || []).map(hydrateCustomStrategyRow) },
          200,
          env,
          request,
          'public, max-age=120'
        );
      }

      if (request.method === 'GET' && pathname === '/api/settings') {
        const row = await env.DB.prepare(
          "SELECT value_json FROM site_settings WHERE key = 'global' LIMIT 1"
        ).first();
        return jsonResponse(
          { settings: row ? JSON.parse(row.value_json || '{}') : {} },
          200,
          env,
          request,
          'public, max-age=120'
        );
      }

      if (request.method === 'GET' && pathname === '/api/posts') {
        const { results } = await env.DB.prepare(
          'SELECT * FROM blog_posts WHERE published = 1 ORDER BY updated_at DESC'
        ).all();
        return jsonResponse(
          { posts: (results || []).map(hydratePostRow) },
          200,
          env,
          request,
          'public, max-age=300'
        );
      }

      if (request.method === 'GET' && pathname.startsWith('/api/posts/')) {
        const slug = decodeURIComponent(pathname.slice('/api/posts/'.length));
        const row = await env.DB.prepare(
          'SELECT * FROM blog_posts WHERE slug = ? AND published = 1 LIMIT 1'
        )
          .bind(slug)
          .first();
        if (!row) return jsonResponse({ error: 'Post not found' }, 404, env, request);
        return jsonResponse({ post: hydratePostRow(row) }, 200, env, request, 'public, max-age=300');
      }

      if (request.method === 'POST' && pathname === '/api/admin/auth') {
        const body = await request.json().catch(() => ({}));
        const expected = env.ADMIN_API_TOKEN || '';
        const provided = String(body.passcode || '');
        if (!expected || provided !== expected) {
          return jsonResponse({ error: 'Invalid credentials' }, 401, env, request);
        }
        return jsonResponse({ ok: true, token: expected }, 200, env, request);
      }

      if (pathname.startsWith('/api/admin/')) {
        if (!isAuthorized(request, env)) {
          return jsonResponse({ error: 'Unauthorized' }, 401, env, request);
        }

        if (pathname === '/api/admin/strategies' && request.method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT * FROM custom_strategies ORDER BY updated_at DESC'
          ).all();
          return jsonResponse(
            { strategies: (results || []).map(hydrateCustomStrategyRow) },
            200,
            env,
            request
          );
        }

        if (pathname === '/api/admin/strategies' && request.method === 'POST') {
          const cs = await request.json();
          const id = cs.id || `cstrat_${Date.now()}`;
          await env.DB.prepare(
            `INSERT INTO custom_strategies (id, title, life_event, mode, horizon_years, min_age, max_age, category, linked_blog_slug, allocations_json, summary, how_to_steps_json, requirements_json, active, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
          )
            .bind(
              id,
              cs.title,
              cs.lifeEvent || '',
              cs.mode || 'lump_sum',
              Number(cs.horizonYears) || 5,
              Number(cs.minAge) || 18,
              Number(cs.maxAge) || 100,
              cs.category || 'Growth',
              cs.linkedBlogSlug || '',
              JSON.stringify(cs.allocations || []),
              cs.summary || '',
              JSON.stringify(cs.howToSteps || []),
              JSON.stringify(cs.requirements || []),
              cs.active === false ? 0 : 1
            )
            .run();
          return jsonResponse({ ok: true, id }, 201, env, request);
        }

        if (pathname.startsWith('/api/admin/strategies/') && request.method === 'PUT') {
          const id = decodeURIComponent(pathname.slice('/api/admin/strategies/'.length));
          const cs = await request.json();
          await env.DB.prepare(
            `UPDATE custom_strategies SET title=?, life_event=?, mode=?, horizon_years=?, min_age=?, max_age=?, category=?, linked_blog_slug=?, allocations_json=?, summary=?, how_to_steps_json=?, requirements_json=?, active=?, updated_at=datetime('now') WHERE id=?`
          )
            .bind(
              cs.title,
              cs.lifeEvent || '',
              cs.mode || 'lump_sum',
              Number(cs.horizonYears) || 5,
              Number(cs.minAge) || 18,
              Number(cs.maxAge) || 100,
              cs.category || 'Growth',
              cs.linkedBlogSlug || '',
              JSON.stringify(cs.allocations || []),
              cs.summary || '',
              JSON.stringify(cs.howToSteps || []),
              JSON.stringify(cs.requirements || []),
              cs.active === false ? 0 : 1,
              id
            )
            .run();
          return jsonResponse({ ok: true, id }, 200, env, request);
        }

        if (pathname.startsWith('/api/admin/strategies/') && request.method === 'DELETE') {
          const id = decodeURIComponent(pathname.slice('/api/admin/strategies/'.length));
          await env.DB.prepare('DELETE FROM custom_strategies WHERE id = ?').bind(id).run();
          return jsonResponse({ ok: true, id }, 200, env, request);
        }

        if (pathname === '/api/admin/settings' && request.method === 'PUT') {
          const payload = await request.json();
          await env.DB.prepare(
            `INSERT INTO site_settings (key, value_json, updated_at)
             VALUES ('global', ?, datetime('now'))
             ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
          )
            .bind(JSON.stringify(payload || {}))
            .run();
          return jsonResponse({ ok: true, settings: payload }, 200, env, request);
        }

        if (pathname === '/api/admin/schemes' && request.method === 'GET') {
          const { results } = await env.DB.prepare('SELECT * FROM schemes ORDER BY id ASC').all();
          return jsonResponse({ schemes: (results || []).map(hydrateSchemeRow) }, 200, env, request);
        }

        if (pathname === '/api/admin/schemes' && request.method === 'POST') {
          const s = await request.json();
          const id = s.id || `sch_${Date.now()}`;
          await env.DB.prepare(
            `INSERT INTO schemes (id, code, name, short_name, category, mode, nominal_rate, compounding, payout_freq, tenure_months, lock_in_months, min_amount, max_amount, is_annual_cap, min_age, max_age, is_insurance, bonus_per_1000_sa, active, metadata_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
          )
            .bind(
              id,
              s.code,
              s.name,
              s.short_name || s.name,
              s.category || 'Growth',
              s.mode || 'lump_sum',
              Number(s.nominal_rate) || 0,
              s.compounding || 'ANNUAL',
              s.payout_freq || 'NONE',
              Number(s.tenure_months) || 60,
              Number(s.lock_in_months) || 0,
              Number(s.min_amount) || 1000,
              s.max_amount === '' || s.max_amount == null ? null : Number(s.max_amount),
              s.is_annual_cap ? 1 : 0,
              Number(s.min_age) || 18,
              Number(s.max_age) || 100,
              s.is_insurance ? 1 : 0,
              s.bonus_per_1000_sa == null ? null : Number(s.bonus_per_1000_sa),
              s.active === false ? 0 : 1,
              JSON.stringify(s)
            )
            .run();
          return jsonResponse({ ok: true, id }, 201, env, request);
        }

        if (pathname.startsWith('/api/admin/schemes/') && request.method === 'PUT') {
          const id = decodeURIComponent(pathname.slice('/api/admin/schemes/'.length));
          const s = await request.json();
          await env.DB.prepare(
            `UPDATE schemes SET code=?, name=?, short_name=?, category=?, mode=?, nominal_rate=?, compounding=?, payout_freq=?, tenure_months=?, lock_in_months=?, min_amount=?, max_amount=?, is_annual_cap=?, min_age=?, max_age=?, is_insurance=?, bonus_per_1000_sa=?, active=?, metadata_json=?, updated_at=datetime('now') WHERE id=?`
          )
            .bind(
              s.code,
              s.name,
              s.short_name || s.name,
              s.category || 'Growth',
              s.mode || 'lump_sum',
              Number(s.nominal_rate) || 0,
              s.compounding || 'ANNUAL',
              s.payout_freq || 'NONE',
              Number(s.tenure_months) || 60,
              Number(s.lock_in_months) || 0,
              Number(s.min_amount) || 1000,
              s.max_amount === '' || s.max_amount == null ? null : Number(s.max_amount),
              s.is_annual_cap ? 1 : 0,
              Number(s.min_age) || 18,
              Number(s.max_age) || 100,
              s.is_insurance ? 1 : 0,
              s.bonus_per_1000_sa == null ? null : Number(s.bonus_per_1000_sa),
              s.active === false ? 0 : 1,
              JSON.stringify(s),
              id
            )
            .run();
          return jsonResponse({ ok: true, id }, 200, env, request);
        }

        if (pathname.startsWith('/api/admin/schemes/') && request.method === 'DELETE') {
          const id = decodeURIComponent(pathname.slice('/api/admin/schemes/'.length));
          await env.DB.prepare('DELETE FROM schemes WHERE id = ?').bind(id).run();
          return jsonResponse({ ok: true, id }, 200, env, request);
        }

        if (pathname === '/api/admin/posts' && request.method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT * FROM blog_posts ORDER BY updated_at DESC'
          ).all();
          return jsonResponse({ posts: (results || []).map(hydratePostRow) }, 200, env, request);
        }

        if (pathname === '/api/admin/posts' && request.method === 'POST') {
          const p = await request.json();
          const id = p.id || `post_${Date.now()}`;
          await env.DB.prepare(
            `INSERT INTO blog_posts (id, slug, title, subtitle, category, read_time, youtube_url, summary, linked_strategy_prefixes, calculator_preset_json, sections_json, requirements_json, worked_example_json, published, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
          )
            .bind(
              id,
              p.slug,
              p.title,
              p.subtitle || '',
              p.category || 'Ladders & Combos',
              p.readTime || '5 min read',
              p.youtubeUrl || '',
              p.summary || '',
              JSON.stringify(p.linkedStrategyPrefixes || []),
              JSON.stringify(p.calculatorPreset || {}),
              JSON.stringify(p.sections || []),
              JSON.stringify(p.requirements || []),
              JSON.stringify(p.workedExample || {}),
              p.published === false ? 0 : 1
            )
            .run();
          return jsonResponse({ ok: true, id }, 201, env, request);
        }

        if (pathname.startsWith('/api/admin/posts/') && request.method === 'PUT') {
          const id = decodeURIComponent(pathname.slice('/api/admin/posts/'.length));
          const p = await request.json();
          await env.DB.prepare(
            `UPDATE blog_posts SET slug=?, title=?, subtitle=?, category=?, read_time=?, youtube_url=?, summary=?, linked_strategy_prefixes=?, calculator_preset_json=?, sections_json=?, requirements_json=?, worked_example_json=?, published=?, updated_at=datetime('now') WHERE id=?`
          )
            .bind(
              p.slug,
              p.title,
              p.subtitle || '',
              p.category || 'Ladders & Combos',
              p.readTime || '5 min read',
              p.youtubeUrl || '',
              p.summary || '',
              JSON.stringify(p.linkedStrategyPrefixes || []),
              JSON.stringify(p.calculatorPreset || {}),
              JSON.stringify(p.sections || []),
              JSON.stringify(p.requirements || []),
              JSON.stringify(p.workedExample || {}),
              p.published === false ? 0 : 1,
              id
            )
            .run();
          return jsonResponse({ ok: true, id }, 200, env, request);
        }

        if (pathname.startsWith('/api/admin/posts/') && request.method === 'DELETE') {
          const id = decodeURIComponent(pathname.slice('/api/admin/posts/'.length));
          await env.DB.prepare('DELETE FROM blog_posts WHERE id = ?').bind(id).run();
          return jsonResponse({ ok: true, id }, 200, env, request);
        }
      }

      return jsonResponse({ error: 'Not Found' }, 404, env, request);
    } catch (err) {
      return jsonResponse({ error: err.message || 'Internal Server Error' }, 500, env, request);
    }
  },
};
