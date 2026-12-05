-- M9.2: QuietHome core schema, updated_at triggers, and owner-only RLS.

create extension if not exists "pgcrypto";

drop table if exists public.books, public.movies, public.journals, public.tasks cascade;

create table public.books (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users (id) on delete cascade not null,
  title text not null,
  author text,
  status text not null check (status in ('reading', 'wishlist', 'read')),
  current_page int default 0,
  total_pages int,
  progress int default 0,
  cover_url text,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

create table public.movies (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users (id) on delete cascade not null,
  title text not null,
  media_type text not null default 'movie' check (media_type in ('movie', 'series')),
  year int,
  director text,
  status text not null check (status in ('watchlist', 'watched')),
  poster_url text,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

create table public.journals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users (id) on delete cascade not null,
  title text,
  content text,
  entry_date date not null,
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  picture_url text,
  prompts jsonb default '{}'::jsonb,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

create table public.tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users (id) on delete cascade not null,
  title text not null,
  is_completed boolean not null default false,
  linked_to text,
  tags text[] default '{}'::text[],
  sort_order int default 0,
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create trigger books_set_updated_at
before update on public.books
for each row execute function public.set_updated_at();

create trigger movies_set_updated_at
before update on public.movies
for each row execute function public.set_updated_at();

create trigger journals_set_updated_at
before update on public.journals
for each row execute function public.set_updated_at();

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

create index books_user_updated_at_idx on public.books (user_id, updated_at desc);
create index movies_user_updated_at_idx on public.movies (user_id, updated_at desc);
create index journals_user_updated_at_idx on public.journals (user_id, updated_at desc);
create index tasks_user_updated_at_idx on public.tasks (user_id, updated_at desc);

alter table public.books enable row level security;
alter table public.movies enable row level security;
alter table public.journals enable row level security;
alter table public.tasks enable row level security;

create policy "books owner select" on public.books
  for select to authenticated using (auth.uid() = user_id);
create policy "books owner insert" on public.books
  for insert to authenticated with check (auth.uid() = user_id);
create policy "books owner update" on public.books
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "books owner delete" on public.books
  for delete to authenticated using (auth.uid() = user_id);

create policy "movies owner select" on public.movies
  for select to authenticated using (auth.uid() = user_id);
create policy "movies owner insert" on public.movies
  for insert to authenticated with check (auth.uid() = user_id);
create policy "movies owner update" on public.movies
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "movies owner delete" on public.movies
  for delete to authenticated using (auth.uid() = user_id);

create policy "journals owner select" on public.journals
  for select to authenticated using (auth.uid() = user_id);
create policy "journals owner insert" on public.journals
  for insert to authenticated with check (auth.uid() = user_id);
create policy "journals owner update" on public.journals
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "journals owner delete" on public.journals
  for delete to authenticated using (auth.uid() = user_id);

create policy "tasks owner select" on public.tasks
  for select to authenticated using (auth.uid() = user_id);
create policy "tasks owner insert" on public.tasks
  for insert to authenticated with check (auth.uid() = user_id);
create policy "tasks owner update" on public.tasks
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tasks owner delete" on public.tasks
  for delete to authenticated using (auth.uid() = user_id);
