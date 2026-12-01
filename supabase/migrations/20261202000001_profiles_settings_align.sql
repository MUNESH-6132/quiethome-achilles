-- Align profiles and user_settings with SCHEMA.md

alter table public.profiles
  add column if not exists age_confirmed_at timestamptz not null default now(),
  add column if not exists policy_version text not null default '1.0',
  add column if not exists timezone text not null default 'UTC';

alter table public.user_settings
  add column if not exists last_seen_version text;
