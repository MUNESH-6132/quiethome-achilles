# M5 Practice Plan

Design plan for M5 Habits and Focus. Follows `PRODUCT_SPEC.md`,
`SCHEMA.md`, `ARCHITECTURE.md`, the M4 archive patterns, and the current M3
schema and generated types. This task changes no code. Later code tasks follow
the split in section 6.

Current state:

- `habits` and `habit_logs` exist with owner-only RLS but only carry
  `name`, `type`, `color`, `date`, and `completed`. They cannot express
  targets, schedules, checklists, or quit dates yet.
- `profiles.timezone` exists and is the authority for a user's calendar day.
- `activities` is the real spine table (`type`, `ref_id`, `section`,
  `timestamp`, `summary`, `visibility`). The older `activity` wording in
  `SCHEMA.md` is stale; M5 uses `activities`.
- `focus_sessions` is listed in `SCHEMA.md` but is not in the current
  migration. M5.2b adds it.
- `src/styles/globals.css` already exposes `--font-display` (Bebas Neue).
  `scripts/verify.sh` forbids the `font-display` class outside `BrandMark`,
  `PageTitle`, and `globals.css`, so the timer uses a dedicated
  `.focus-digits` class defined in `globals.css`.
- `localStorage` stays limited to `theme`, `labelStyle`, `introSeen`, and
  versioned journal drafts. Both features reset in Demo Mode.

## 0. Schema additions

Two reviewed migrations, one per code task. Each gets pgTAP coverage and a
generated types refresh before client code uses it. Migrations are authored
only as files in `supabase/migrations`.

### M5.2a: habit fields

`habits` additions:

- `type` constrained to `boolean | counted | timed | frequency | quit |
  checklist`, not null.
- `description text`.
- `target_value numeric` and `unit text` for counted and timed habits.
- `schedule_days smallint[]` for frequency habits, ISO weekdays `1` to `7`
  (Monday to Sunday).
- `checklist jsonb not null default '[]'` with items shaped
  `{ id: string, label: string }`.
- `quit_started_on date` for quit habits.
- `pinned boolean not null default false`, matching the archive pin pattern.
- `archived_at timestamptz` for soft removal.
- `updated_at timestamptz not null default now()`.

`habit_logs` additions:

- `value numeric` for counted and timed logs.
- `details jsonb not null default '{}'`, used by checklist logs as
  `{ checked: string[] }`.
- `note text`.
- `updated_at timestamptz not null default now()`.

The existing unique key `(user_id, habit_id, date)` stays and becomes the
upsert target. No offline queue is added for habits in M5; a failed write
keeps the optimistic UI state and shows a retry action.

### M5.2b: focus sessions

New table `focus_sessions`:

- `id uuid primary key default gen_random_uuid()`.
- `user_id uuid not null references auth.users (id) on delete cascade`.
- `planned_seconds integer not null`, check `> 0`.
- `actual_seconds integer not null default 0`, check `>= 0`.
- `status text not null`, check in `('completed', 'aborted')`.
- `preset text not null default 'custom'`, check in
  `('pomodoro', 'deep', 'custom')`.
- `book_id uuid null references books (id) on delete set null`.
- `title_id uuid null references titles (id) on delete set null`.
- `started_at timestamptz not null`.
- `ended_at timestamptz not null`.
- `created_at timestamptz not null default now()`.

At most one of `book_id` and `title_id` is set; this is enforced by the repo
and a check constraint. Owner CRUD RLS mirrors the existing tables, with a
pgTAP owner and non-owner test.

## 1. Habits data layer

File: `src/features/habits/habitsRepo.ts`.

### Habit types

| Type | Meaning | Log payload | Completed when |
| --- | --- | --- | --- |
| `boolean` | Yes or no observance | `completed` | `completed` is true |
| `counted` | Count toward a target | `value` | `value >= target_value` |
| `timed` | Minutes toward a target | `value` | `value >= target_value` |
| `frequency` | Scheduled weekdays only | `completed` | Observed on a scheduled day |
| `quit` | Abstinence counter | `completed` | `completed` true means abstinent |
| `checklist` | Several items per day | `details.checked` | Every configured item checked |

For counted and timed habits the repo derives `completed` from `value` and
the habit target before writing, so heatmaps and streak queries never need to
re-evaluate targets. For checklist habits the repo derives `completed` from
the number of checked ids against the configured item list and stores the
checked ids in `details`. A quit relapse is a log with `completed: false`; it
resets the abstinent streak. The abstinence day count is the calendar distance
from `max(quit_started_on, last_relapse_date + 1)` to the user's today.

### Zod boundaries

All rows, inputs, and cached demo values are parsed. Proposed schemas:

```ts
const habitTypeSchema = z.enum([
  'boolean', 'counted', 'timed', 'frequency', 'quit', 'checklist',
])

const habitInputSchema = z.object({
  client_id: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  type: habitTypeSchema,
  description: z.string().max(2000).nullable().optional(),
  target_value: z.number().positive().nullable().optional(),
  unit: z.string().max(40).nullable().optional(),
  schedule_days: z.array(z.number().int().min(1).max(7)).max(7).optional(),
  checklist: z.array(z.object({
    id: z.string().min(1),
    label: z.string().trim().min(1).max(200),
  })).max(50).optional(),
  quit_started_on: z.string().date().nullable().optional(),
  pinned: z.boolean().optional(),
})

const habitLogInputSchema = z.object({
  date: z.string().date(),
  completed: z.boolean().optional(),
  value: z.number().min(0).nullable().optional(),
  details: z.object({ checked: z.array(z.string()) }).optional(),
  note: z.string().max(2000).nullable().optional(),
})
```

Records add `id`, `user_id`, `created_at`, and `updated_at`. No `any` reaches
the repository. Unknown Supabase fields are ignored by the record schema.

### Repository contract

```ts
type HabitsRepo = {
  list: () => Promise<HabitRecord[]>
  get: (id: string) => Promise<HabitRecord | null>
  create: (input: HabitInput) => Promise<HabitRecord>
  update: (id: string, patch: Partial<HabitRecord>) => Promise<HabitRecord | null>
  archive: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
  logs: (habitId: string, from: string, to: string) => Promise<HabitLogRecord[]>
  log: (habitId: string, input: HabitLogInput) => Promise<HabitLogRecord>
  clearLog: (habitId: string, date: string) => Promise<void>
}
```

Pure helpers exported from the same file for tests and UI:

- `todayKey(timezone: string, now?: Date): string`.
- `computeStreak(habit, logs, todayKey): number`.
- `heatmapDays(habit, logs, todayKey, weeks): HeatmapDay[]`.

Context: `{ mode: 'demo' | 'authenticated', userId, timezone }` from
`useHabitsRepo()`, mirroring `useBooksRepo()` and `useTitlesRepo()`. The repo
imports no React.

### Timezone and date keys

`profiles.timezone` is read once per repo context in Auth Mode. Demo Mode uses
`Intl.DateTimeFormat().resolvedOptions().timeZone`, then UTC as a last resort.
Calendar keys are produced with `Intl.DateTimeFormat` `formatToParts` using
`year`, `month`, and `day`, not `toISOString().slice(0, 10)`. Day arithmetic
operates on date-only values in UTC, so DST changes never create duplicate or
missing days. A log for "today" in the user's zone is the only row offered as
the current action; backfill is allowed from the heatmap only if a later task
asks for it.

### Streak rules

- Boolean, counted, timed, checklist: consecutive `completed` log days ending
  today, or yesterday when today is not yet logged. A missing day breaks the
  streak.
- Frequency: only scheduled weekdays participate. Unscheduled days are skipped,
  not counted as misses or as completions.
- Quit: consecutive abstinent days. A `completed: false` relapses and resets
  the streak. Missing past days break the streak; today may be pending.
- The current streak is computed from logs on read and never stored, so
  backfills and timezone changes stay correct.

### Demo Mode

- Module-level `Map` keyed by user id, in the style of the books and titles
  repos. No `localStorage`, IndexedDB, or Supabase access.
- Seed one habit of each of the six types so all UI paths are visible.
- Logs live in the same in-memory store, keyed by habit id and date.
- Mutations update the in-memory arrays and push a demo activity row into a
  memory activity `Map`, exposed only for tests.
- A reload resets Demo Mode.

### Auth Mode

- `list`, `get`, and `logs` use `getSupabaseClient()` with explicit
  `user_id` filters. RLS remains the final guard.
- `log` uses upsert on `(user_id, habit_id, date)` with
  `ignoreDuplicates: false`, so repeated taps replace the same day.
- A successful completion inserts one `activities` row:
  `type: 'habit_log'`, `section: 'habits'`, `ref_id` the habit id,
  `summary` with the habit name and date, `visibility: 'private'`.
  Unchecking does not delete the old spine row; the spine records that a
  completion happened.
- `archive` sets `archived_at`; `remove` deletes the habit and cascades logs.
- Errors are typed as Zod failure, network failure, or RLS denial and mapped to
  the four screen states. No silent catch.

## 2. Hold to confirm button

File: `src/features/habits/HoldButton.tsx`.

The legacy `useHoldToConfirm` pattern is not present in this repository; this
plan specifies the interaction that must be salvaged rather than its old code.

### Behaviour

- Native `<button type="button">` with a minimum 44px target.
- Default duration 800ms, passed as `durationMs`.
- `pointerdown` starts; `pointerup`, `pointercancel`, `pointerleave`, window
  blur, and button blur cancel before the threshold.
- Progress runs through `requestAnimationFrame` from 0 to 1. No interval
  timers and no CSS transition for correctness.
- A circular SVG ring uses `strokeDasharray` and `strokeDashoffset`. The ring
  is `aria-hidden`; the text is the accessible label.
- At 100 percent the button fires `onConfirm` exactly once, shows a short
  confirmed state, then resets. Re-entering while firing is ignored.
- Keyboard: holding `Space` or `Enter` starts, keyup cancels, `event.repeat`
  is ignored, and `Space` calls `preventDefault` to stop page scroll. A
  non-held click does nothing beyond starting the hold.
- Haptics: on confirmation call `navigator.vibrate?.(10)` inside a guard.
  Unsupported browsers no-op. This is the only vibration source.
- `prefers-reduced-motion`: the ring still fills, but no decorative animation
  or pulse runs.
- Props: `onConfirm`, `children`, `durationMs`, `disabled`, `aria-label`,
  optional `className`. The visible hint reads "Hold to confirm".

### Accessibility and tests

- A visually hidden `aria-describedby` hint states the hold duration.
- An `aria-live="polite"` status announces "Confirmed" once.
- Unit tests use fake timers or a controlled `requestAnimationFrame` shim:
  confirm fires after 800ms, not before; pointer leave and keyup cancel;
  keyboard hold confirms; `onConfirm` never fires twice; disabled blocks all
  input.

## 3. Heatmap calendar

File: `src/features/habits/HabitHeatmap.tsx`.

- Props: `habit`, `logs`, `todayKey`, `weeks = 12`.
- Renders 12 columns of 7 days, 84 days total, ending on the user's today.
  Monday-first to match `schedule_days`.
- A semantic `<table>` inside `<figure>` with `<caption>` and a short legend.
  Weekday labels are row headers. Each cell carries an accessible label such
  as "Mon 1 Dec: complete" and an `aria-hidden` visual square.
- Intensity levels from log data, using tokens only:
  - 0: no log or unscheduled frequency day.
  - 1: logged but below target or partially checked.
  - 2: target met.
  - 3: above target, where a target exists.
  Boolean and quit habits use 0 or 2 only.
- Scheduled frequency days with no log are "missed" cells. Unscheduled days
  use a quieter divider treatment and are excluded from streak math.
- Future cells in the current week are muted and not interactive.
- No external chart dependency, no SVG chart library, no shadows, no hardcoded
  colours. CSS grid/table layout only.
- Tests cover 84 cells, correct date keys across a timezone boundary, partial
  versus complete intensity, and frequency off-days.

## 4. Focus timer

Files: `src/features/focus/FocusPlayer.tsx` and
`src/features/focus/focusRepo.ts`. M5.2b also adds
`src/features/focus/FocusPage.tsx`.

### focusRepo

Zod schemas for `FocusSessionInput`, `FocusSessionRecord`, and presets. Repo
context `{ mode, userId }`. Contract:

```ts
type FocusRepo = {
  list: (limit?: number) => Promise<FocusSessionRecord[]>
  save: (input: FocusSessionInput) => Promise<FocusSessionRecord>
  remove: (id: string) => Promise<void>
}
```

- Demo Mode keeps an in-memory `Map` per user and writes a demo activity row.
  It starts empty so the history empty state is reachable.
- Auth Mode inserts into `focus_sessions`, owner-filtered, then inserts one
  `activities` row: `type: 'focus_session'`, `section: 'focus'`,
  `ref_id` the session id, summary with completion status and minutes,
  `visibility: 'private'`.
- Input includes `planned_seconds`, `actual_seconds`, `status`, `preset`,
  optional `book_id`, optional `title_id`, `started_at`, and `ended_at`.
  Validation rejects zero plans, negative actual time, both media ids set, and
  `actual_seconds > planned_seconds` unless the status is aborted with an
  explicit extended run.
- Pure helpers exported for unit tests:

```ts
remainingSeconds(plannedSeconds, startedAt, now, pausedMs?): number
actualSeconds(activeMs, plannedSeconds): number
```

### FocusPlayer

- Presets: 25m Pomodoro, 50m Deep Work, custom minutes 1 to 180. Preset changes
  are disabled or confirmed while a session runs.
- Controls: Start, Pause or Resume, Stop, Reset. All controls are at least
  44px and labelled.
- Countdown derives from timestamps, not interval subtraction:
  `remaining = plannedSeconds - floor(activeMs / 1000)`. Pauses accumulate
  active milliseconds. This keeps accuracy when a tab is throttled or hidden.
- Display: split-flap minutes and seconds in monumental Bebas digits using a
  `.focus-digits` class in `src/styles/globals.css`. Each digit is a card with
  top and bottom halves and a short flip keyframe, retriggered by a keyed
  value. No npm animation dependency. `prefers-reduced-motion` switches the
  digits instantly.
- ARIA: `role="timer"` with `aria-live="off"` so screen readers are not
  announced every second, plus a visually hidden minute-level summary. A
  start/pause status is announced through a polite live region.
- Completion: status `completed`, actual duration equals the planned duration,
  chime plays once, session saves once.
- Early stop: status `aborted`, actual duration is the active elapsed time
  rounded down to seconds, session saves once. Reset clears without saving.
- Save failures keep the finished state visible with a retry action; no data is
  silently dropped.
- Linkage: an optional book or title picker loads existing books and titles
  through their repos. Selecting one passes `book_id` or `title_id` into the
  session. The picker is omitted when the shelves are empty. No new join table.

### Web Audio chime

- A local `playChime()` helper inside `FocusPlayer.tsx`, no audio files.
- `AudioContext` is created or resumed only inside the Start gesture, satisfying
  autoplay policies.
- Two or three short oscillator notes with a gain envelope fade out over about
  1.2 seconds, then the nodes disconnect. All calls are wrapped so an
  unsupported or blocked Web Audio API fails silently.
- The context is reused for later sessions and never leaked.

### Session history panel

Part of `FocusPage.tsx` in M5.2b:

- Loads the latest 20 sessions through `focusRepo.list`.
- Each row shows preset, planned versus actual minutes, status badge
  (`Completed` or `Aborted`), linked book or title when present, and the local
  date from the profile timezone.
- Empty state: a quiet line plus a Start action. Loading and error use the
  shared `StateView`, with retry.
- Refreshes after each saved session.

## 5. UI screens

### HabitsPage (M5.2a)

- `PageTitle` label `nav.habits` (Plain "Habits", Greek "Askesis").
- Filter pills All, Today, Done, Archived using `SegmentedControl`.
- Habit cards show name, type, target or schedule summary, current streak,
  today status, and a `HoldButton` to log. Counted and timed cards include the
  value control; checklist cards list items; quit cards show abstinent days.
- Pin to hero follows the archive pattern, one pinned habit per user.
- Empty state with an Add Habit action; loading skeleton; error with retry.
- Add/Edit habit modal with type-specific fields and Zod validation.
- Four states: populated, loading, empty, error.

### FocusPage (M5.2b)

- `PageTitle` label `nav.focus` (Plain "Focus", Greek "Kairos").
- Presets, custom duration, `FocusPlayer`, and the session history panel.
- Four states: populated, loading, empty, error.
- Optional linked book or title shown while running.

## 6. M5 split

### M5.2a: Habits

Files:

- `supabase/migrations/20261201000003_habit_fields.sql`.
- `supabase/tests/...` habit column and RLS pgTAP tests.
- Refreshed `src/shared/supabase/database.types.ts`.
- `src/features/habits/habitsRepo.ts`.
- `src/features/habits/HoldButton.tsx`.
- `src/features/habits/HabitHeatmap.tsx`.
- `src/features/habits/HabitsPage.tsx`.
- `src/app/router.tsx` mapping `/habits`.
- `tests/unit/habits-data.test.ts` and `tests/unit/habits-ui.test.tsx`.
- `docs/STATE.md` close-out.

Acceptance:

- Six habit types round-trip in Demo and Auth adapters.
- Streaks respect profile timezone, schedules, and quit relapses.
- HoldButton reaches 800ms, cancels safely, and supports keyboard hold.
- Heatmap renders 84 days with no chart dependency.
- `/habits` shows shelves or the four screen states.

### M5.2b: Focus

Files:

- `supabase/migrations/20261201000004_focus_sessions.sql`.
- `supabase/tests/...` focus session RLS pgTAP tests.
- Refreshed `src/shared/supabase/database.types.ts`.
- `src/features/focus/focusRepo.ts`.
- `src/features/focus/FocusPlayer.tsx`.
- `src/features/focus/FocusPage.tsx`.
- `src/styles/globals.css` for `.focus-digits` and split-flap keyframes.
- `src/app/router.tsx` mapping `/focus`.
- `tests/unit/focus-data.test.ts` and `tests/unit/focus-ui.test.tsx`.
- `docs/STATE.md` close-out.

Acceptance:

- Presets 25m, 50m, and custom start, pause, resume, stop, and reset.
- Countdown stays accurate across hidden tabs.
- Completion saves `completed` with actual equal to planned and plays the
  synthesized chime; early stop saves `aborted` with the true active duration.
- History shows both statuses and the optional book or title link.
- No mp3, wav, or new dependency; no `font-display` class outside the
  whitelisted files.

## 7. Gates and invariants

- No new dependencies.
- Migrations only as reviewed files plus pgTAP, with generated types refreshed.
- Zod at every boundary; repos stay plain TypeScript and do not import React.
- Warm tokens only, no hardcoded hex, no shadows, no blur.
- Minimum 44px targets; four screen states on every page.
- Activities spine writes stay `visibility: 'private'` with section `habits`
  or `focus`.
- Demo Mode stays in memory and resets on reload; no new localStorage keys.
- Each task ends with `bash scripts/verify.sh`, and migration tasks also run
  `supabase db reset` and `supabase test db` against the local stack only.
- No git operations by the agent.

## 8. Open risks

- `focus_sessions` is absent from the current migration despite `SCHEMA.md`;
  M5.2b must add it before repository work.
- Habit fields require a generated-types refresh before the repo typechecks.
- Split-flap keyframes touch `globals.css`; the verify scan must stay green.
- No offline habit queue is in M5. Network loss leaves the optimistic state
  with a retry action instead of a queued write.
- If a tab closes mid-focus-session, the session is not saved; later work can
  add a best-effort `pagehide` save if required.
