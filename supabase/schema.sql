create extension if not exists pgcrypto;

create table if not exists public.cached_news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  source_name text not null,
  source_url text not null,
  category text not null,
  entity_tags text[] not null default '{}',
  published_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists cached_news_published_at_idx
  on public.cached_news (published_at desc);
create index if not exists cached_news_category_idx
  on public.cached_news (category);

create table if not exists public.institutional_moves (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  filing_type text not null,
  title text not null,
  summary text not null,
  filing_date date not null,
  source_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists institutional_moves_filing_date_idx
  on public.institutional_moves (filing_date desc);
create index if not exists institutional_moves_institution_idx
  on public.institutional_moves (institution);

create table if not exists public.macro_snapshots (
  id uuid primary key default gen_random_uuid(),
  indicator_name text not null,
  value numeric not null,
  change_pct numeric,
  data_type_label text not null,
  updated_at timestamptz not null
);

create index if not exists macro_snapshots_updated_at_idx
  on public.macro_snapshots (updated_at desc);

create table if not exists public.daily_briefings (
  id uuid primary key default gen_random_uuid(),
  brief_date date not null unique,
  global_cues jsonb not null default '[]'::jsonb,
  key_catalysts jsonb not null default '[]'::jsonb,
  sector_watch jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.server_cache (
  cache_key text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null,
  expires_at timestamptz not null
);

create index if not exists server_cache_expires_at_idx
  on public.server_cache (expires_at);

alter table public.cached_news enable row level security;
alter table public.institutional_moves enable row level security;
alter table public.macro_snapshots enable row level security;
alter table public.daily_briefings enable row level security;
alter table public.server_cache enable row level security;
