# M3 Data Plan

Proposed data layer plan for M3 (Auth, legal, and deploy). Follows SCHEMA.md,
ARCHITECTURE.md, DECISIONS.md, and PRODUCT_SPEC.md.

## 1. Migration structure

File: `supabase/migrations/20261201000001_core_schema.sql`

A single core schema migration defining all Release 1 tables plus the Release 2
partial-unique index skeleton. All tables live in the `public` schema (per
`supabase/config.jsonc` `schemas: ["public", "graphql_public"]`).

### Tables

`profiles` — one row per user (SCHEMA.md):
- `id` uuid references auth.users, primary key
- `user_id` uuid (= auth.uid()), not null, unique
- `display_name` text
- `avatar_url` text
- `created_at` timestamptz default now()

`user_settings` — label style, theme, onboarding flags:
- `id` uuid references auth.users, primary key
- `user_id` uuid (= auth.uid()), not null, unique
- `label_style` text default 'plain' (plain | greek)
- `theme` text default 'dark' (dark | light)
- `onboarding_complete` boolean default false
- `updated_at` timestamptz default now()

`activity` — the single data spine (SCHEMA.md, DECISIONS.md h). No unsent
letters live here:
- `id` uuid primary key default gen_random_uuid()
- `user_id` uuid (= auth.uid()), not null
- `kind` text not null (habit_log | focus_session | journal_entry | letter_sent | ...)
- `title` text
- `body` text
- `occurred_at` timestamptz default now()
- `metadata` jsonb default '{}'::jsonb
- `created_at` timestamptz default now()

`books` — Open Library entries:
- `id` uuid primary key default gen_random_uuid()
- `user_id` uuid (= auth.uid()), not null
- `open_library_key` text not null
- `title` text
- `authors` jsonb default '[]'::jsonb
- `cover_url` text
- `created_at` timestamptz default now()
- `updated_at` timestamptz default now()

`movies_shows` — TMDB entries:
- `id` uuid primary key default gen_random_uuid()
- `user_id` uuid (= auth.uid()), not null
- `tmdb_id` integer not null
- `media_type` text not null (movie | tv)
- `title` text
- `poster_url` text
- `created_at` timestamptz default now()
- `updated_at` timestamptz default now()

`habits` — 6 habit types:
- `id` uuid primary key default gen_random_uuid()
- `user_id` uuid (= auth.uid()), not null
- `name` text not null
- `type` text not null
- `color` text
- `created_at` timestamptz default now()

`habit_logs` — one row per habit per day:
- `id` uuid primary key default gen_random_uuid()
- `user_id` uuid (= auth.uid()), not null
- `habit_id` uuid references habits(id) on delete cascade, not null
- `date` date not null
- `completed` boolean default false
- `created_at` timestamptz default now()
- unique(user_id, habit_id, date)

`focus_sessions` — timer history:
- `id` uuid primary key default gen_random_uuid()
- `user_id` uuid (= auth.uid()), not null
- `duration_seconds` integer not null
- `completed` boolean default false
- `created_at` timestamptz default now()

`journal_entries` — includes `version` for concurrency:
- `id` uuid primary key default gen_random_uuid()
- `user_id` uuid (= auth.uid()), not null
- `title` text
- `body` text
- `version` integer not null default 1
- `created_at` timestamptz default now()
- `updated_at` timestamptz default now()

`letters` — metadata only (SCHEMA.md): `kind`, `title`, `open_at`, `sent_day`,
`recipient_id`:
- `id` uuid primary key default gen_random_uuid()
- `user_id` uuid (= auth.uid()), not null
- `kind` text not null (unsent | capsule)
- `title` text
- `open_at` timestamptz nullable
- `sent_day` date nullable
- `recipient_id` uuid nullable
- `created_at` timestamptz default now()

Constraint: letters with kind='capsule' require open_at.
```sql
alter table letters
  add constraint letters_capsule_require_open_at
  check (kind <> 'capsule' or open_at is not null);
```

`letter_bodies` — `letter_id` references `letters` on delete cascade, plus
`body` (SCHEMA.md):
- `id` uuid primary key default gen_random_uuid()
- `letter_id` uuid references letters(id) on delete cascade, not null, unique
- `body` text not null
- `created_at` timestamptz default now()
- `updated_at` timestamptz default now()

### Release 2 skeleton index

Unique partial index on `(user_id, sent_day)` for friend letters, so one daily
letter per sender holds (SCHEMA.md):
```sql
create unique index letters_one_daily_per_sender
  on letters (user_id, sent_day)
  where kind <> 'capsule' and sent_day is not null;
```

## 2. RLS policy plan

Enable RLS (deny-by-default) on every table. No permissive policy without a
pgTAP test (SCHEMA.md rule 1).

### Base rule (all tables)

```sql
alter table <table> enable row level security;
```

Authenticated user CRUD restricted strictly to `auth.uid() = user_id`:

```sql
create policy "<table> owner read" on <table>
  for select to authenticated
  using (auth.uid() = user_id);

create policy "<table> owner insert" on <table>
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "<table> owner update" on <table>
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "<table> owner delete" on <table>
  for delete to authenticated
  using (auth.uid() = user_id);
```

Owner DELETE is allowed on all tables at any time (incl. capsule bodies before
open_at, per DECISIONS.md n).

### letter_bodies capsule time-lock

SELECT policy blocks capsule content if `now() < open_at`:

```sql
create policy "letter_bodies owner read non-capsule or open" on letter_bodies
  for select to authenticated
  using (
    auth.uid() = (
      select user_id from letters where id = letter_bodies.letter_id
    )
    and (
      select kind from letters where id = letter_bodies.letter_id
    ) <> 'capsule'
    or now() >= (
      select open_at from letters where id = letter_bodies.letter_id
    )
  );
```

Capsule body UPDATE is denied (no update policy granted for capsule bodies — the
owner update policy above must exclude capsules, or a separate restrictive policy
applies). Deny-by-default means absence of a permissive update policy for
capsules suffices, but explicitly:

```sql
-- No permissive update policy for capsule letter_bodies: UPDATE denied.
```

## 3. pgTAP test plan

File: `supabase/tests/01_rls_policies.sql`

Tests (run against a local Supabase stack with pgTAP installed):

1. Owner can select/insert/update/delete their own row on every table.
2. Non-owner (different `auth.uid()`) is denied select/insert/update/delete on
   every table.
3. `letter_bodies` SELECT for a capsule with `open_at` in the future is denied
   even to the owner.
4. `letter_bodies` SELECT for a capsule with `open_at` in the past is allowed to
   the owner.
5. `letter_bodies` UPDATE on a capsule body is denied to the owner.
6. Owner DELETE on a capsule body before `open_at` is allowed.

Outline (pgTAP syntax):

```sql
select plan(<n>);

-- helper: set current user id via auth.uid() override (jwt.role = authenticated)

-- owner access
select is_true(...); -- owner select own profile
...

-- non-owner denial
select is_false(...); -- other user cannot select profile

-- capsule time-lock
...

select * from finish();
```

## 4. Client media pipeline

### src/shared/lib/image.ts

Canvas-based 1600px WebP compressor (0.82 quality), per ARCHITECTURE.md edge
& media section ("Photos are resized to 1600px WebP"):

- `compressImage(file: File, maxWidth: number = 1600, quality: number = 0.82): Promise<Blob>`
- Downscale preserving aspect ratio; render to offscreen canvas; `canvas.toBlob('image/webp', quality)`.

### src/shared/lib/audio.ts

3-minute voice recorder utility, per ARCHITECTURE.md ("Voice notes are capped
at 3 minutes") and PRODUCT_SPEC.md ("3 minute voice"):

- `startRecording(): Promise<MediaStream>`
- `stopRecording(): Blob`
- `MAX_DURATION_SECONDS = 180` enforced client-side; auto-stop at cap.

### src/shared/supabase/storage.ts

Signed URL fetcher + 25MB client-side quota check, per ARCHITECTURE.md
("Media is served through private signed URLs", "Per-user storage quota is 25MB"):

- `getSignedUrl(bucket: string, path: string): Promise<string | null>` — fetches a
  signed URL via Supabase client, returns null when no env/client.
- `checkQuota(bytes: number): Promise<boolean>` — returns true if total user
  storage + bytes <= 25MB; queries existing usage (or tracks client-side).

## 5. M3 split

- **M3.2a (SQL/tests):** `supabase/migrations/20261201000001_core_schema.sql` +
  `supabase/tests/01_rls_policies.sql` (pgTAP).
- **M3.2b (media utils):** `src/shared/lib/image.ts` + `src/shared/lib/audio.ts`.
- **M3.2c (storage/quota):** `src/shared/supabase/storage.ts`.

No commit. Run `bash scripts/verify.sh` to validate.
