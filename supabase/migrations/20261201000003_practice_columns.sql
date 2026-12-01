-- Add detailed fields for the 6 habit types and focus session linking

alter table public.habits
  add column if not exists target_value integer,
  add column if not exists unit text,
  add column if not exists frequency_days jsonb default '[]'::jsonb,
  add column if not exists quit_started_at timestamptz;

alter table public.focus_sessions
  add column if not exists book_id uuid references public.books(id) on delete set null,
  add column if not exists title_id uuid references public.titles(id) on delete set null,
  add column if not exists notes text;
