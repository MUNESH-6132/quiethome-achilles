-- Add detail and tracking fields to books and titles

alter table public.books
  add column if not exists creator text,
  add column if not exists year integer,
  add column if not exists status text not null default 'want' check (status in ('want', 'reading', 'finished')),
  add column if not exists progress_pct integer not null default 0 check (progress_pct >= 0 and progress_pct <= 100),
  add column if not exists pinned boolean not null default false,
  add column if not exists notes text;

alter table public.titles
  add column if not exists creator text,
  add column if not exists year integer,
  add column if not exists status text not null default 'watchlist' check (status in ('watchlist', 'watching', 'watched')),
  add column if not exists season integer not null default 1,
  add column if not exists episode integer not null default 0,
  add column if not exists runtime_min integer,
  add column if not exists genre text,
  add column if not exists notes text;
