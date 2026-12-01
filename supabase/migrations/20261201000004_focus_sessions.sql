-- Focus sessions table with RLS

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  duration_seconds integer not null,
  actual_duration_seconds integer not null default 0,
  completed boolean not null default false,
  book_id uuid references public.books(id) on delete set null,
  title_id uuid references public.titles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.focus_sessions enable row level security;

create policy "focus_sessions owner select" on public.focus_sessions
  for select to authenticated using (auth.uid() = user_id);

create policy "focus_sessions owner insert" on public.focus_sessions
  for insert to authenticated with check (auth.uid() = user_id);

create policy "focus_sessions owner update" on public.focus_sessions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "focus_sessions owner delete" on public.focus_sessions
  for delete to authenticated using (auth.uid() = user_id);
