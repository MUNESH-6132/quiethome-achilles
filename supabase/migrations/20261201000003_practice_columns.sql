-- Add detailed fields for the 6 habit types

alter table public.habits
  add column if not exists target_value integer,
  add column if not exists unit text,
  add column if not exists frequency_days jsonb default '[]'::jsonb,
  add column if not exists quit_started_at timestamptz;
