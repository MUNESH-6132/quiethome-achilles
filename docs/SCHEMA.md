# SCHEMA

## Rules
- Deny by default RLS enabled on every table.
- Every table includes user_id references auth.users(id) on delete cascade.
- Every migration requires passing pgTAP policy tests in supabase/tests.
- Restore runs as merge only inside one Postgres function with caller rights (RLS enforced).

## Beta 1 Core Tables
- profiles: id uuid pk references auth.users on delete cascade, age_confirmed_at timestamptz not null, policy_version text not null, timezone text not null default 'UTC', created_at timestamptz. (No birth date.)
- user_settings: user_id uuid pk references auth.users on delete cascade, theme text default 'dark', label_style text default 'plain', last_seen_version text, updated_at timestamptz.
- activities: id uuid pk, user_id uuid fk, type text not null, ref_id uuid not null, section text not null, summary text not null, visibility text not null default 'private', occurred_at timestamptz not null.
- books: id uuid pk, user_id uuid fk, client_id text, title text not null, creator text, year int, status text not null, progress_pct int not null default 0, pinned bool default false, notes text, source text not null, match_state text not null, external_id text, cover_id text, import_batch_id uuid, created_at timestamptz, updated_at timestamptz.
- titles: id uuid pk, user_id uuid fk, client_id text, media_type text not null, title text not null, creator text, year int, runtime_min int, genre text, status text not null, notes text, source text not null, match_state text not null, external_id text, cover_id text, import_batch_id uuid, created_at timestamptz, updated_at timestamptz.
- episode_progress: id uuid pk, user_id uuid fk, title_id uuid references titles on delete cascade, season int not null default 1, episode int not null default 0, updated_at timestamptz.
- habits: id uuid pk, user_id uuid fk, name text not null, habit_type text not null, target_value int, unit text, schedule_json jsonb, quit_started_at timestamptz, archived bool default false, created_at timestamptz.
- habit_logs: id uuid pk, user_id uuid fk, habit_id uuid references habits on delete cascade, local_date date not null (derived from profiles.timezone), value int, completed bool not null, created_at timestamptz.
- entries: id uuid pk, user_id uuid fk, title text, body text not null, visibility text not null default 'private', daily_question_key text, version int not null default 1, created_at timestamptz, updated_at timestamptz. (UPDATE requires client version match and increments version.)

## Beta 2 and Beta 3 Tables (Deferred)
- Beta 2: focus_sessions, capsules and capsule_bodies (two table time lock), unsent_letters (private only, never in activities), media_objects (25 MB quota trigger).
- Beta 3: friendships, blocks, reports, daily_letters (unique user_id, sent_day), reading_rooms, tasks.
