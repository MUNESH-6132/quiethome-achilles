# M1_PLAN

## 1. Final palette in src/styles/globals.css

Dark Obsidian (default, `:root`):

| token          | value     |
| -------------- | --------- |
| `--bg`         | `#0D0F13` |
| `--surface`    | `#15181E` |
| `--surface-raised` | `#1D2129` |
| `--fg`         | `#EAECEF` |
| `--muted`      | `#8E95A2` |
| `--accent`     | `#C81E2B` |
| `--accent-fg`  | `#FFFFFF` |

Warm Light Paper (`[data-theme='light']`):

| token          | value     |
| -------------- | --------- |
| `--bg`         | `#F6F5F1` |
| `--surface`    | `#FFFFFF` |
| `--surface-raised` | `#ECEAE4` |
| `--fg`         | `#14161A` |
| `--muted`      | `#616773` |
| `--accent`     | `#B91C1C` |
| `--accent-fg`  | `#FFFFFF` |

Measured WCAG ratios (computed, not assumed):

| pair                  | dark  | light |
| --------------------- | ----- | ----- |
| fg on bg              | 16.21 | 16.60 |
| fg on surface         | 15.02 | 18.11 |
| muted on bg           | 6.37  | 5.21  |
| muted on surface      | 5.90  | 5.68  |
| accent on bg          | 3.36  | 5.93  |
| accent on surface     | 3.11  | 6.47  |
| accent-fg on accent   | 5.71  | 6.47  |

Result: all text pairs pass 4.5:1 except dark `accent` on `bg` (3.36) and on
`surface` (3.11). The dark accent is therefore a fill colour only, always
paired with `--accent-fg` (5.71:1). Accent-coloured text on dark is
prohibited. If accent text on dark is required later, the red must be
lightened and re-measured.

## 2. Shared UI in src/shared/ui

- `BrandMark`: enlarged crimson A, `font-display`, uses `text-accent` on a
  filled chip so the pair stays 5.71:1.
- `Button`: `pill` and `outline` variants, min height 44px, token colours only.
- `Card`: 1px `surface` border, `surface` background, `rounded-card`.
- `StateView`: `populated`, `loading`, `empty`, `error` variants with a
  `retry` action on `error`.

## 3. Theme and Label Style contexts

- `ThemeContext`: `dark` | `light`, default `dark`, persisted to
  `localStorage.theme`, applied as `data-theme` on `documentElement`.
- `LabelStyleContext`: `plain` | `greek`, default `plain`, persisted to
  `localStorage.labelStyle`, consumed through `useLabel`.
- Both contexts live in `src/app`, expose typed hooks, and are mounted above the
  router.

## 4. Router and AppShell

Verified exports from react-router 8.5.3 (`node_modules/react-router`):
`createBrowserRouter`, `RouterProvider`, `Route`, `Link`, `NavLink`, `Outlet`,
`Navigate`, `useLocation`, `useNavigate`, `useSearchParams`.

- `src/app/router.tsx`: `createBrowserRouter` with a root layout route rendering
  `AppShell` and an `Outlet`.
- `AppShell`: desktop top nav, mobile bottom nav, `NavLink` active state,
  `main` landmark with id `main`.
- Release 1 routes: `/` Home, `/books`, `/movies`, `/journal`, `/habits`,
  `/focus`, `/letters`, `/settings`, plus `/login`, `/signup`, `/onboarding`,
  `/whats-new` and `*` redirect to `/`.

## 5. New i18n keys

Added to `plain.ts` and mirrored in `greek.ts` (Latin transliteration, no
Sealed, Locked, or em dashes):

- `app.tagline`
- `nav.skip`
- `action.continue`, `action.cancel`, `action.save`, `action.delete`,
  `action.retry`, `action.back`
- `state.loading`, `state.empty`, `state.error`
- `auth.signin`, `auth.signup`, `auth.email`, `auth.password`, `auth.verify`
- `onboarding.welcome`, `onboarding.next`, `onboarding.finish`
- `settings.privacy`, `settings.data`, `settings.about`, `settings.whatsnew`
- `letters.unsent`, `letters.capsule`
- `privacy.private`, `privacy.hidden`

## 6. Split

- M1.2a: tokens in `globals.css`, `src/shared/ui` primitives, Theme and Label
  Style contexts, unit tests for both contexts and `useLabel`.
- M1.2b: `src/app/router.tsx`, `AppShell`, route pages, new i18n keys, then
  `bash scripts/verify.sh`.