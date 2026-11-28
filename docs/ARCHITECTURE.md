# ARCHITECTURE

## Stack

- React 19.
- Vite 8.
- TypeScript 7, strict.
- Tailwind 4 with design tokens only.
- TanStack Query 5 for server state.
- Zod 4 at every boundary (API responses, imports, URL params).
- React Router 8.

## Modules

- `src/app`: routing, providers, shell.
- `src/features`: one folder per product area (books, movies_shows, habits,
  focus, journal, letters, settings).
- `src/shared/ui`: token-based presentational components.
- `src/shared/lib`: pure helpers, Zod schemas, formatters.
- `src/shared/supabase`: typed client and generated database types.
- `src/i18n`: `plain.ts` key shape, `greek.ts` labels, `useLabel`.

## Spine

- Server first: queries go to Supabase through TanStack Query; the cache is the
  source of truth for rendered state.
- The `activity` table is the single spine. It feeds Home and Timeline.
- `localStorage` holds only: `theme`, `labelStyle`, `introSeen`, and versioned
  journal drafts. Nothing else is cached client side.

## Edge and Media

- TMDB and Open Library are called only from `supabase/functions`, using server
  keys. The browser never sees those keys.
- Photos are resized to 1600px WebP.
- Voice notes are capped at 3 minutes.
- Media is served through private signed URLs.
- Per-user storage quota is 25MB.