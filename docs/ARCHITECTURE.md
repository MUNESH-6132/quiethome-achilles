# ARCHITECTURE

## Stack
- React 19.3.1, Vite 8.4.0, TypeScript 7.0.2 strict.
- Tailwind 4.3.5 via @theme inline CSS variables and data-theme.
- React Router 8.5.3, TanStack Query 5.108.4, Zod 4.6.7 at every boundary.
- Supabase JS 2.119.2, Supabase CLI 3.4.0, Vitest 5.1.2, Playwright 1.65.1, oxlint 1.95.0.
- Deploy on Vercel; errors to Sentry (session replay off or masked, payloads scrubbed); page level SimpleAnalytics at 0.8.

## Modules
- src/app: routing, providers, AppShell.
- src/shared/ui: single reusable component inventory (BrandMark, PageTitle, Button, SegmentedControl, Card, TextInput, StateView, MediaShelfCard, ProgressBar, HoldButton, ModalDialog, OfflineQueueBanner).
- src/shared/lib: Zod schemas, env parser, offline queue, formatters.
- src/shared/supabase: typed client and generated database types.
- src/features: auth, onboarding, legal, home, books, movies, habits, journal, settings, updates.
- src/i18n: plain.ts, greek.ts, useLabel, lexicon.ts.

## Data Flow and Offline Add
- Server first via TanStack Query; activities table feeds Home and later Timeline.
- localStorage holds only theme, labelStyle, introSeen, versioned journal drafts, and offline add queue (keyed by user_id and client_id).
- Demo mode lives strictly in React memory; never writes to localStorage or Supabase.
- Books and titles offline add queue syncs on reconnect via client_id upsert; Review matches offers up to 3 candidates from Edge Function (concurrency 2, backoff, 24h cache) and never auto confirms.

## Edge Functions and Secrets
- TMDB_API_KEY and SUPABASE_SERVICE_ROLE_KEY stay in Supabase Edge Functions and ~/.config/achilles; never in client bundle or repo.
