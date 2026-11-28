# M0 — Data & i18n

## 1. Environment variables

Names only. Values live in `.env` (git-ignored) and `.env.example` (committed,
empty values).

| variable                     | scope         | used by            |
| ---------------------------- | ------------- | ------------------ |
| `VITE_SUPABASE_URL`          | browser safe  | client SDK         |
| `VITE_SUPABASE_ANON_KEY`     | browser safe  | client SDK         |
| `VITE_APP_ENV`               | browser safe  | runtime banner     |
| `VITE_SENTRY_DSN`            | browser safe  | error reporting    |
| `SENTRY_AUTH_TOKEN`          | CI only       | source maps        |
| `TMDB_API_KEY`               | server only   | Edge Functions     |
| `SUPABASE_SERVICE_ROLE_KEY`  | server only   | Edge Functions     |

Rules:
- Browser-safe names are prefixed `VITE_` and are the only ones referenced in
  `src/`.
- `SENTRY_AUTH_TOKEN` is CI only: never in `src/`, never in the browser bundle,
  used solely by the CI source-map step.
- `TMDB_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are never prefixed `VITE_`,
  never imported by client code, and are read only inside
  `supabase/functions/`.
- Local function secrets live in `supabase/functions/.env` (git-ignored).
  Production secrets are set with `supabase secrets set`.
- The service role key bypasses RLS. It must never reach the browser bundle.
- Confirm in the Supabase dashboard whether keys are named `anon` and
  `service_role` or `publishable` and `secret`, then match the variable names
  to what the dashboard shows.

## 2. Supabase workflow (CLI)

Folder layout:

```
supabase/
├── migrations/        # reviewed SQL, the only source of schema truth
├── functions/         # Edge Functions (Deno), server-only secrets
├── tests/             # pgTAP SQL policy tests
└── .temp/             # CLI scratch, git-ignored
```

Migration file naming: `YYYYMMDDHHMMSS_snake_case_description.sql`, e.g.
`20261128010000_create_profiles.sql`. One logical change per file, forward
only, never edited after it has been applied anywhere.

Local stack:

```bash
supabase init            # writes supabase/config.jsonc
supabase migration new <name>
supabase start          # boots the local stack via Docker
supabase db reset       # replays migrations + seeds from scratch
supabase test db        # runs pgTAP policy tests in supabase/tests
supabase stop           # stops the local stack
```

Commit `supabase/config.jsonc` and `supabase/seed.sql`. The test folder layout is
to be confirmed with `supabase test new` at scaffold.

Policy tests are SQL files under `supabase/tests`, run with `supabase test db`
against the local stack. A migration is not done until its policies have a
passing test.

Push target: the dev project only. The user runs both commands; the agent never
runs `supabase link` or `supabase db push`.

```bash
supabase link --project-ref <dev-ref>
supabase db push
```

Production changes are a manual step performed by the user. The agent never
links, pushes, or runs DDL against production, and never holds production
credentials.

## 3. i18n

`src/i18n/plain.ts` defines the key shape and is the single source of truth:

```ts
import { APP_NAME } from '../shared/config'

export const plain = {
  'app.name': APP_NAME,
  'nav.home': 'Home',
  'nav.books': 'Books',
  'nav.screen': 'Movies and Shows',
  'nav.journal': 'Journal',
  'nav.habits': 'Habits',
  'nav.focus': 'Focus',
  'nav.letters': 'Letters',
  'nav.friends': 'Friends',
  'nav.timeline': 'Timeline',
  'nav.settings': 'Settings',
} as const

export type LabelKey = keyof typeof plain
export type Labels = Record<LabelKey, string>
```

`src/i18n/greek.ts` must satisfy the same type, so a missing or extra key fails
`tsc`. Greek mode uses Latin transliterated names, not Greek script:

```ts
import type { Labels } from './plain'
import { APP_NAME } from '../shared/config'

export const greek: Labels = {
  'app.name': APP_NAME,
  'nav.home': 'Agora',
  'nav.books': 'Bibliotheke',
  'nav.screen': 'Theatron',
  'nav.journal': 'Hypomnemata',
  'nav.habits': 'Askesis',
  'nav.focus': 'Kairos',
  'nav.letters': 'Epistole',
  'nav.friends': 'Philia',
  'nav.timeline': 'Chronos',
  'nav.settings': 'Oikos',
}
```

`useLabel` reads the `Label Style` setting (`plain` | `greek`, default
`plain`) and returns the matching dictionary:

```ts
export function useLabel() {
  const style = useLabelStyle() // 'plain' | 'greek', default 'plain'
  return style === 'greek' ? greek : plain
}
```

Label style storage:
- `localStorage` key `labelStyle` for instant load and the login screen.
- After login, mirror the value to `user_settings.label_style`.
- The server value wins at login.

Rules:
- The app name lives only in the `app.name` key, sourced from `APP_NAME` in
  `src/shared/config.ts` (value `Achilles`). It is never hardcoded in
  components, the document title, or the Edge Functions.
- Greek mode renames navigation and section titles only. Body text stays
  `plain`.
- Adding a key means editing `plain.ts` first; `greek.ts` then fails to
  compile until it is filled in.
- No runtime key-miss fallback is needed: the type system guarantees
  completeness at build time.
- Plural and parameter strings are decided in M1.