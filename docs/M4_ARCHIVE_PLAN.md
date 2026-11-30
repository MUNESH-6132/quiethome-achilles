# M4 Archive Plan

Release 1 Books and Movies & Shows. This plan follows `PRODUCT_SPEC.md`,
`SCHEMA.md`, `ARCHITECTURE.md`, and the M3 core migration
(`20261201000001_core_schema.sql`). It is a design document only. No code is
changed in this task.

Schema note: `SCHEMA.md` names the media table `movies_shows`, while the M3
migration implements `titles`. M4 code follows the migration. `SCHEMA.md` will
be reconciled during M4.2a.

## 0. Schema baseline and M4 additions

Existing tables used by this plan: `books`, `titles`, `activities`,
`episode_progress`. All have owner-only RLS from M3.

The media tables already carry `client_id`, `source`, `match_state`,
`external_id`, `cover_id`, and `import_batch_id`. The archive UI needs a few
more columns, added in the first M4.2a migration:

- `books.status` text not null default `'want'`, check in
  (`'want'`, `'reading'`, `'finished'`).
- `books.progress` integer not null default 0, check 0 to 100.
- `books.pinned` boolean not null default false.
- `books.notes` text.
- `books.candidates` jsonb not null default `'[]'::jsonb`, check
  `jsonb_array_length(candidates) <= 3`.
- `titles.status` text not null default `'watchlist'`, check in
  (`'watchlist'`, `'watching'`, `'watched'`).
- `titles.pinned` boolean not null default false.
- `titles.notes` text.
- `titles.candidates` jsonb not null default `'[]'::jsonb`, check
  `jsonb_array_length(candidates) <= 3`.
- Unique indexes `books (user_id, client_id)` and `titles (user_id, client_id)`
  so offline upserts are idempotent. NULL `client_id` values remain distinct.
- Insert-only trigger on `books` and `titles` that writes one `book_added` or
  `title_added` row to `activities`. Upserts that only update an existing row
  do not fire the trigger, so offline retries cannot duplicate the spine entry.

`episode_progress` already has the unique key
`(user_id, title_id, season_number, episode_number)`, which supports an
idempotent episode upsert.

## 1. Zod schemas and repository layer

Files: `src/features/books/booksRepo.ts` and
`src/features/movies/titlesRepo.ts`.

### Shared enums

```ts
source:      'manual' | 'search' | 'import'
match_state: 'none' | 'pending' | 'suggested' | 'confirmed' | 'kept'
```

Meaning:

- `none`: manual entry, no external lookup attempted.
- `pending`: queued or imported and awaiting review.
- `suggested`: candidates exist but the user has not chosen.
- `confirmed`: the user selected an external match.
- `kept`: the user chose Keep as entered.

### Zod boundaries

Every input, imported row, search response, and stored candidate is parsed with
Zod. No `any` reaches the repository.

```ts
const candidate = z.object({
  external_id: z.string().min(1),
  title: z.string().min(1),
  author: z.string().optional(),
  year: z.number().int().optional(),
  cover_id: z.string().nullable(),
  source: z.enum(['search', 'import']),
})

const bookInput = z.object({
  client_id: z.string().uuid(),
  title: z.string().trim().min(1).max(300),
  author: z.string().trim().max(300).nullable().optional(),
  source: z.enum(['manual', 'search', 'import']),
  match_state: z
    .enum(['none', 'pending', 'suggested', 'confirmed', 'kept'])
    .default('none'),
  external_id: z.string().max(200).nullable().optional(),
  cover_id: z.string().max(200).nullable().optional(),
  status: z.enum(['want', 'reading', 'finished']).default('want'),
  progress: z.number().int().min(0).max(100).default(0),
  pinned: z.boolean().default(false),
  notes: z.string().max(20000).nullable().optional(),
  candidates: z.array(candidate).max(3).default([]),
})
```

`titlesRepo` mirrors this shape with `media_type: 'movie' | 'tv'` and status
`'watchlist' | 'watching' | 'watched'`.

### Repository contract

Both repos expose the same shape:

- `list()` and `get(id)` for queries.
- `add(input)` and `update(id, patch)` for mutations.
- `remove(id)`.
- `setStatus(id, status)`, `setProgress(id, progress)`, `setPinned(id, pinned)`,
  `setNotes(id, notes)` for narrow updates.
- `resolveMatch(id, choice, candidate?)` for Review Matches.

Each function takes a context `{ mode: 'demo' | 'live', queryClient, userId }`
from a small `useBooksRepo()` / `useTitlesRepo()` hook. Repositories stay plain
functions and do not import React.

### Demo Mode

- Data lives only in the TanStack Query cache, under
  `['books', 'demo']`, `['titles', 'demo']`, `['episodes', 'demo']`.
- Mutations read and write with `queryClient.getQueryData` and
  `queryClient.setQueryData`. No Supabase call, no localStorage, no IndexedDB.
- A reload starts empty. Demo resets on sign out.
- Activity rows are synthesized in `['activities', 'demo']` only, so Home can
  show the spine without persistence.
- The offline queue is skipped in Demo Mode; queued additions stay in memory
  and vanish on reload.

### Authenticated Mode

- Reads and writes use `getSupabaseClient()` and the generated database types.
- `user_id` is taken from the current session. RLS remains the final guard.
- `add()` uses upsert with `onConflict: 'user_id,client_id'` and
  `ignoreDuplicates: false`, so a replayed offline add updates the same row.
- Inserts into `books` or `titles` fire the activity trigger. Status changes,
  progress changes, and watched episodes also write explicit activity rows:
  `book_status`, `book_finished`, `title_status`, `episode_watched`.
- Activity fields: `type`, `ref_id` (media or episode id), `section` (`books`
  or `screen`), `timestamp`, `summary`, `visibility: 'private'`.
- Query invalidation is scoped to the user id. No global invalidation.

### Errors and states

Repos return typed errors for Zod failures, RLS denials, quota problems, and
network loss. UI maps them to the four states: populated, loading, empty, error.
Offline adds go to the queue instead of surfacing a hard error.

## 2. Offline Add Queue

File: `src/shared/lib/offlineQueue.ts`.

Storage: IndexedDB database `achilles-offline`, object store `adds`, no
dependency. `localStorage` is not used, per `ARCHITECTURE.md`.

Key: `${user_id}:${client_id}`. The queue is keyed by both so switching users
never flushes another user's additions.

Queue item:

```ts
type QueuedAdd = {
  queue_key: string
  user_id: string
  client_id: string
  section: 'books' | 'titles'
  payload: unknown
  queued_at: string
  attempts: number
  last_error: string | null
}
```

API:

- `enqueueAdd(userId, section, payload)` validates the payload with the matching
  Zod schema before writing.
- `listAdds(userId)`.
- `removeAdd(userId, clientId)`.
- `flushAdds(userId, repo)`.
- `startQueueSync(userId, repo)` attaches the `online` listener and flushes
  once on mount. It returns a cleanup function.

Sync rules:

- Flush only when `navigator.onLine` is true and a session exists.
- Send items oldest first. Upsert by `(user_id, client_id)`.
- On success, delete the queue entry. On failure, increment `attempts`, store
  `last_error`, and retry with backoff on the next online event or app start.
- A replay is safe: the media upsert is idempotent and the add activity comes
  from an insert-only trigger.
- Never queue blobs. Photos and voice are handled by the storage pipeline, not
  this queue.
- Clear listeners on sign out and on user change.

## 3. Edge Function design

File: `supabase/functions/media-search/index.ts` (Deno).

Request:

```json
{ "section": "books" | "titles", "query": "string", "page": 1 }
```

Validate with Zod. Reject empty or overlong queries.

Upstreams:

- Books: Open Library `search.json`, fields `key,title,author_name,cover_i`.
  Map `external_id` to `key` and `cover_id` to `cover_i`.
- Movies and Shows: TMDB search endpoints. Map `external_id` to the TMDB id,
  `cover_id` to `poster_path`, and keep `media_type`.
- `TMDB_API_KEY` is read with `Deno.env.get` inside the function. It is never
  returned, logged, or exposed through a `VITE_` variable.
- Open Library needs no key.

Response:

```json
{
  "candidates": [
    {
      "external_id": "string",
      "title": "string",
      "author": "string | null",
      "year": 2001,
      "cover_id": "string | null",
      "source": "search"
    }
  ],
  "cached_at": "ISO timestamp"
}
```

Cache and concurrency:

- 24-hour in-memory cache keyed by `section`, normalized query, and page.
  TTL is `86_400_000` ms. Cache is best effort per isolate; the client also
  keeps TanStack Query results for 24 hours.
- Upstream concurrency is capped at 2 with a small promise semaphore. Extra
  requests wait, they do not fail.
- 8 second upstream timeout.

Security and errors:

- Require a Supabase JWT. Reject missing or invalid tokens with 401.
- CORS allows the configured app origin only.
- 400 invalid body, 401 unauthenticated, 404 no results, 502 upstream failure.
- Logs contain no query secrets, tokens, or keys.

## 4. UI screens

Shared rules: warm charcoal and paper tokens only (`bg`, `surface`,
`surface-raised`, `fg`, `muted`, `accent`, `accent-text`, `focus`, `divider`,
`border-strong`), `rounded-card`, no hardcoded hex, no shadows, no blur.
Minimum 44px targets. Page titles use `PageTitle`. Every screen implements
populated, loading, empty, and error.

### BooksPage (`/books`)

- `PageTitle` Books.
- Filter pills: All, Reading, Want, Finished. Buttons with `aria-pressed`,
  min 44px, horizontal scroll on mobile.
- Shelves: horizontal snap rows on mobile, grid on desktop. Each card shows
  cover, title, author, progress, and a pin marker.
- Search/Add trigger opens `AddMediaModal`.
- Empty state: editorial copy plus the Add trigger.
- Loading: skeleton cards. Error: retry.

### BookDetailModal/Page

- Dialog on desktop, full page route `/books/:id` on mobile. One shared
  `BookDetail` component.
- Cover specimen: remote cover from `cover_id`, or a generated monochrome cover
  built from the title initials when missing. `onError` swaps to the generated
  cover, so no broken image ever renders.
- Progress scrubber: range control 0 to 100, 44px thumb target. Reaching 100
  offers Finished.
- Pin to Hero toggle: `aria-pressed` button. Setting it clears the previous
  pin for that section.
- Notes editor: textarea with 800ms debounced autosave through the repo.
- Delete with confirmation. All actions write the activity spine.

### AddMediaModal

Tabs: Search, Manual Entry, Paste List.

- Search: 300ms debounced call to `media-search`, up to 10 candidates, choose
  one to add as `confirmed`, or add without a match as `kept`.
- Manual Entry: title, author or year, optional notes. Saves with `source:
  'manual'` and `match_state: 'none'`.
- Paste List: one item per line, optional author after a tab or " by ". Parse
  with Zod, preview, then enqueue. Unresolved rows save as `pending` with
  `source: 'import'`.
- Offline: search is disabled with a clear notice. Manual and paste list
  additions go to the offline queue.

### ReviewMatchesPage (`/books/review`)

- Lists items with `match_state` `pending` or `suggested`.
- Shows up to 3 candidates per item, with cover, title, author, and year.
- Actions per candidate: Use this match, Keep as entered, Dismiss.
  - Use this match: set `external_id` and `cover_id`, `match_state: 'confirmed'`.
  - Keep as entered: `match_state: 'kept'`, candidates cleared.
  - Dismiss: `match_state: 'none'`, candidates cleared, row kept.
- Bulk actions are not in scope for M4.

### Movies and Shows (M4.2c)

`/movies` reuses the shelf and Add components with statuses Watchlist, Watching,
Watched. Detail adds a season and episode stepper backed by `episode_progress`.
Watching an episode upserts one row and writes `episode_watched` to the spine.

## 5. M4 split

### M4.2a: Edge Function, repositories, offline queue

- Migration: status, progress, pinned, notes, candidates, unique client indexes,
  activity trigger. Generated database types refreshed.
- Zod schemas, `booksRepo.ts`, `titlesRepo.ts`, demo and live adapters.
- `offlineQueue.ts` with keying, flush, retry, and online sync.
- `supabase/functions/media-search/index.ts`, config, and function tests.
- Unit tests: schema rejection, demo isolation, upsert idempotency, queue
  keying and replay. pgTAP for new columns, indexes, and trigger.
- Gate: `supabase db reset`, `supabase test db`, `bash scripts/verify.sh`.

### M4.2b: Books UI, Detail, Add and Review

- BooksPage with filter pills, shelves, four states.
- BookDetailModal/Page with cover specimen, progress scrubber, Pin to Hero,
  notes autosave.
- AddMediaModal with Search, Manual Entry, Paste List.
- ReviewMatchesPage with the three actions.
- Routes, i18n keys, keyboard and focus checks.
- Playwright: 390px and 1440px, add via search, manual, paste, offline replay,
  review actions, empty and error states.
- Gate: `bash scripts/verify.sh`.

### M4.2c: Movies and Shows UI, Episode Stepper

- MoviesPage shelves and filters.
- Title detail with season and episode stepper.
- Episode progress upsert and activity write.
- Playwright for stepper, watched state, and four screen states.
- Gate: `bash scripts/verify.sh`.

## Open items

- TMDB key is not configured yet; the Edge Function must fail closed without it.
- Open Library rate limits may require a small retry and backoff in M4.2a.
- `SCHEMA.md` naming drift (`movies_shows` vs `titles`) needs a docs fix in
  M4.2a.
- Pin to Hero assumes one pinned item per section; confirm in M4.2b.
