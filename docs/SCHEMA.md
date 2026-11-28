# SCHEMA

## Rules

- Deny by default: RLS is enabled on every table and no permissive policy is
  added without a test.
- Every migration needs pgTAP tests in `supabase/tests`.

## Tables

- `profiles`: one row per user.
- `user_settings`: label style, theme, onboarding flags.
- `activity`: the spine. No unsent letters live here.
- `books`: Open Library entries.
- `movies_shows`: TMDB entries.
- `habits`: 6 habit types.
- `habit_logs`: one row per habit per day.
- `focus_sessions`: timer history.
- `journal_entries`: includes `version` for concurrency.
- `letters`: metadata only: `kind`, `title`, `open_at`, `sent_day`,
  `recipient_id`.
- `letter_bodies`: `letter_id` references `letters` on delete cascade, plus
  `body`.

## Policies

- `letter_bodies` SELECT is denied for time capsules until
  `now() >= open_at`.
- Capsule body UPDATE is denied.
- Owner DELETE is allowed at any time.
- Unique partial index on `(user_id, sent_day)` for friend letters, so one
  daily letter per sender holds.
- Release 2 adds `friendships`, `blocks`, `reports`, `recommendations`.