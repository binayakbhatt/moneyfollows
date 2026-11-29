-- Phase 5 D1 Schema: Rate Periods, Schemes, Blog Posts, and Audit Logs
CREATE TABLE IF NOT EXISTS rate_periods (
  id TEXT PRIMARY KEY,
  quarter_label TEXT NOT NULL,
  effective_from TEXT NOT NULL,
  effective_to TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS schemes (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  category TEXT NOT NULL,
  mode TEXT NOT NULL,
  nominal_rate REAL NOT NULL DEFAULT 0,
  compounding TEXT NOT NULL DEFAULT 'ANNUAL',
  payout_freq TEXT NOT NULL DEFAULT 'NONE',
  tenure_months INTEGER NOT NULL DEFAULT 60,
  lock_in_months INTEGER NOT NULL DEFAULT 0,
  min_amount REAL NOT NULL DEFAULT 1000,
  max_amount REAL,
  is_annual_cap INTEGER NOT NULL DEFAULT 0,
  min_age INTEGER NOT NULL DEFAULT 18,
  max_age INTEGER NOT NULL DEFAULT 100,
  is_insurance INTEGER NOT NULL DEFAULT 0,
  bonus_per_1000_sa REAL,
  active INTEGER NOT NULL DEFAULT 1,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Ladders & Combos',
  read_time TEXT NOT NULL DEFAULT '5 min read',
  youtube_url TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  linked_strategy_prefixes TEXT NOT NULL DEFAULT '[]',
  calculator_preset_json TEXT NOT NULL DEFAULT '{}',
  sections_json TEXT NOT NULL DEFAULT '[]',
  requirements_json TEXT NOT NULL DEFAULT '[]',
  worked_example_json TEXT NOT NULL DEFAULT '{}',
  published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_schemes_code ON schemes(code);
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON blog_posts(published);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS custom_strategies (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  life_event TEXT NOT NULL DEFAULT '',
  mode TEXT NOT NULL DEFAULT 'lump_sum',
  horizon_years INTEGER NOT NULL DEFAULT 5,
  min_age INTEGER NOT NULL DEFAULT 18,
  max_age INTEGER NOT NULL DEFAULT 100,
  category TEXT NOT NULL DEFAULT 'Growth',
  linked_blog_slug TEXT NOT NULL DEFAULT '',
  allocations_json TEXT NOT NULL DEFAULT '[]',
  summary TEXT NOT NULL DEFAULT '',
  how_to_steps_json TEXT NOT NULL DEFAULT '[]',
  requirements_json TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
