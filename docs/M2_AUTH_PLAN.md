# M2 AUTH PLAN

Status: proposal. No code written yet. Architect mode only.

Scope: M2.1 planning for auth, demo sandbox, and onboarding. Implementation is
split into M2.2a through M2.2d below.

Constraints carried from DECISIONS and PRODUCT_SPEC:

- Supabase from day one, email and Google, verification required (c).
- Minimum age 16, confirmed (j).
- All data private by default (g).
- Privacy copy uses Private or Hidden only, per decision f.
- Tokens only, no hardcoded hex; Stoic minimalist editorial aesthetic (i, o).
- Touch targets at least 44px; four screen states: default, loading, empty, error.
- `localStorage` holds only `theme`, `labelStyle`, `introSeen`, and versioned
  journal drafts (ARCHITECTURE). Auth state is never persisted there.
- Agent never touches production; user runs `supabase link` and `db push` (l).

---

## 1. Environment schema: `src/shared/lib/env.ts`

Zod 4 at the boundary. One schema, one parse, one exported object.

```ts
import { z } from 'zod'

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url().optional(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  VITE_APP_ENV: z.enum(['local', 'staging', 'production']).default('local'),
})

export type AppEnv = z.infer<typeof envSchema>

export const env: AppEnv = envSchema.parse({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_APP_ENV: import.meta.env.VITE_APP_ENV,
})

export const hasSupabaseEnv = Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
```

Rules:

- Both Supabase variables are optional so a fresh clone boots into demo mode.
- If exactly one of the pair is present, that is a misconfiguration: throw a
  readable error naming the missing variable. Never silently degrade.
- `VITE_APP_ENV` defaults to `local`. `production` is only ever set by the
  Vercel production environment, never by an agent.
- `VITE_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `TMDB_API_KEY`, and
  `SUPABASE_SERVICE_ROLE_KEY` stay out of this schema. They are server or
  build-time only and must never reach the browser bundle.
- `.env.example` already lists the keys; no change needed.
- Unit test: parse with both present, both absent, and one present (throws).

## 2. Typed Supabase client factory: `src/shared/supabase/client.ts`

```ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env, hasSupabaseEnv } from '../lib/env'

export type AppSupabaseClient = SupabaseClient

let cached: AppSupabaseClient | null = null

export function getSupabaseClient(): AppSupabaseClient | null {
  if (!hasSupabaseEnv) return null
  if (cached) return cached
  cached = createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_ANON_KEY!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })
  return cached
}

export const isMockMode = !hasSupabaseEnv
```

Rules:

- Single module-level singleton; no client is created per render.
- Returns `null` in mock mode. Callers must branch on `isMockMode` rather than
  receiving a fake client that silently no-ops. A silent fake hides bugs.
- `database.types.ts` is generated later by `npm run db:types` (user runs
  `supabase start` first). Until then the client is untyped; the factory is
  written so the generic can be added without touching call sites.
- No service role key, ever, in this file.

## 3. `AuthContext`: `src/app/AuthContext.tsx`

Shape:

```ts
type ProfileStatus = 'unknown' | 'missing' | 'incomplete' | 'ready'

type AuthValue = {
  session: Session | null
  user: User | null
  profileStatus: ProfileStatus
  isDemo: boolean
  loading: boolean
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  enterDemo: () => void
  exitDemo: () => void
}
```

Behaviour:

- On mount, if a real client exists, read `getSession()` then subscribe to
  `onAuthStateChange`. Unsubscribe on unmount.
- `profileStatus` is derived from a `profiles` row fetch through TanStack Query,
  keyed `['profile', user.id]`. `missing` means no row yet, `incomplete` means
  onboarding not finished, `ready` means the shell may render.
- `isDemo` is true only when the user explicitly entered the sandbox or when
  `isMockMode` is true and the user chose demo. Demo is never implied by a
  missing session.
- `loading` is true until the first session read resolves, so the router can
  hold a neutral state instead of flashing `/login`.
- Provider order in `main.tsx`: `ThemeProvider` > `LabelStyleProvider` >
  `QueryClientProvider` > `AuthProvider` > `RouterProvider`.
- Route guard: a `RequireAuth` wrapper redirects to `/login` when
  `!session && !isDemo`, and to `/onboarding` when `profileStatus` is
  `missing` or `incomplete`.

## 4. Demo sandbox memory model

Goal: let a visitor walk the whole product without a Supabase project, without
writing anything to disk, and without pretending to be a real account.

- Demo session lives in React state only, inside `AuthProvider`. It is a plain
  object `{ kind: 'demo', id: 'demo-user', email: 'demo@local' }`, not a
  Supabase `Session`.
- No network calls: every data hook checks `isDemo` first and returns seeded
  in-memory fixtures. The Supabase client is never constructed in demo mode.
- No persistence: demo state is deliberately excluded from `localStorage` and
  `sessionStorage`. A reload returns to the landing state. This keeps the
  ARCHITECTURE rule intact and makes the sandbox obviously temporary.
- Demo data is read-only in M2. Writes are disabled with a quiet inline note
  ("Demo data is not saved") rather than a modal.
- `exitDemo()` clears the in-memory fixtures and returns to `/login`.
- Demo is reachable from `/login` via a secondary pill action, and is the
  automatic fallback when `isMockMode` is true and the user clicks "Try demo".

## 5. Auth screen layouts: `/login` and `/signup`

Shared shell: centered column, `max-w-md`, `mx-auto`, generous vertical rhythm,
`bg-bg text-fg`, no cards-in-cards.

- Header: `PageTitle` (Bebas Neue, 40px mobile / 56px desktop) with the i18n
  label, then a one-line subtitle in Inter `text-muted`.
- Form surface: flat `border border-divider rounded-card`, no shadow, no
  gradient, no blur. Inputs are 44px tall, `border-divider`, focus ring uses
  `outline-focus`.
- Actions: pill `Button` full width, `min-h-[44px]`. Primary is
  `variant="primary"`; Google is `variant="outline"` with the Google mark.
- Age gate: a single checkbox "I am 16 or older" required before submit. Submit
  stays disabled until checked. Copy is plain, no legalese.
- Legal links: Privacy and Terms as inline `text-muted underline` links to
  `/privacy` and `/terms` (placeholder routes in M2.2b).
- States: default, loading (button shows a spinner and disables), error (inline
  `text-accent-text` message above the form, never a toast), empty is not
  applicable.
- `/signup` adds a confirm-password field and a verification notice after
  submit: "Check your email to verify your account."
- Both screens are reachable while unauthenticated and redirect to `/` when a
  session or demo already exists.
- i18n: reuse `auth.signin`, `auth.signup`, `auth.email`, `auth.password`,
  `auth.verify`; add `auth.ageGate`, `auth.google`, `auth.demo`, `auth.privacy`,
  `auth.terms` in M2.2b.

## 6. Implementation split

### M2.2a: env, client factory, AuthContext, demo switch

- Add `src/shared/lib/env.ts` with the Zod schema and `hasSupabaseEnv`.
- Add `src/shared/supabase/client.ts` with the singleton factory and
  `isMockMode`.
- Add `src/app/AuthContext.tsx` with session, profile status, `isDemo`, and the
  demo enter/exit actions.
- Wire `AuthProvider` and `QueryClientProvider` into `main.tsx`.
- Add `RequireAuth` guard and point `/login`, `/signup`, `/onboarding` at it.
- Unit tests: env parse matrix, factory returns `null` in mock mode, demo
  enter/exit does not touch `localStorage`.

### M2.2b: auth views

- Build `/login` and `/signup` per section 5.
- Age gate checkbox, legal placeholder routes, verification notice.
- Add the new i18n keys to `plain.ts` and `greek.ts` (key shape must match).
- Unit tests: age gate blocks submit, error state renders, redirect when
  already signed in.

### M2.2c: Stoic onboarding

- `/onboarding` multi-step flow: name, intent, first habit seed, finish.
- Writes the `profiles` row and flips `profileStatus` to `ready`.
- Skippable in demo mode; demo onboarding writes to memory only.
- Unit tests: step advance, finish sets status, demo path stays in memory.

### M2.2d: E2E and state docs

- Playwright specs: signup with age gate, login error, demo entry and exit,
  onboarding completion, guard redirects.
- Update `docs/STATE.md` (Done, Next, Open) and record any new decisions in
  `docs/DECISIONS.md` (user-approved only).
- Run `bash scripts/verify.sh` and `npm run test:e2e`.

## Open questions for the user

- Should `/privacy` and `/terms` be real pages in M2.2b or external links?
- Does demo mode need seeded books and movies, or only empty states in M2?
- Google auth requires a Supabase OAuth client; confirm it is configured in
  staging before M2.2b.
