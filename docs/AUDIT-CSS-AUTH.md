# AUDIT — CSS pipeline and Supabase clients

Read-only audit. No source files modified. Build was run (writes `dist/` only).

---

## 1. Versions, build target, CSS entry

### Versions

Installed (`npm ls`):

| Package | Installed | Latest (`npm view`) |
|---|---|---|
| tailwindcss | 4.3.5 | 4.3.5 |
| vite | 8.4.0 | 8.4.2 |
| postcss | 8.5.34 | 8.5.34 |
| lightningcss | 1.33.0 | 1.33.0 |

`lightningcss` is not a direct dependency; it arrives through Vite and `@tailwindcss/node`:

```
├─┬ @tailwindcss/vite@4.3.5
│ ├─┬ @tailwindcss/node@4.3.5
│ │ ├── lightningcss@1.33.0 deduped
...
├── postcss@8.5.34
├─┬ vite@8.4.0
│ ├── lightningcss@1.33.0
```

Declared in `package.json`:

```
40:    "@tailwindcss/vite": "4.3.5",
52:    "postcss": "8.5.34",
54:    "tailwindcss": "4.3.5",
56:    "vite": "8.4.0",
```

`autoprefixer` is declared (`package.json:49  "autoprefixer": "10.7.1",`) but **no PostCSS config exists**:

```
$ ls postcss.config.*
no postcss config
```

So Autoprefixer never runs. This is consistent with Tailwind v4, which does its own prefixing (the build output contains `-webkit-hyphens`, `-webkit-appearance`, etc.).

### Build target

- No `browserslist` key in `package.json`.
- No `.browserslistrc`.
- No `build.target` / `cssTarget` / `cssMinify` in `vite.config.ts`.

Vite's default therefore applies. Evidence from the installed Vite CLI:

```
node_modules/vite/dist/node/cli.js:1016
.option("--target <target>", `[string] transpile target (default: 'baseline-widely-available')`)
.option("--minify [minifier]", "[boolean | \"oxc\" | \"terser\" | \"esbuild\"] enable/disable minification, or specify minifier to use (default: oxc)")
```

CSS target follows JS target:

```
node_modules/vite/dist/node/chunks/node.js:35226
cssTarget: merged.cssTarget ?? merged.target,
```

CSS minification uses Lightning CSS when `cssMinify` is truthy (`node_modules/vite/dist/node/chunks/node.js:32170` calls `importLightningCSS().transform(...)`).

Exact browser versions that `baseline-widely-available` expands to: **unknown** (not read from Vite internals).

### CSS entry and Tailwind import

`src/app/main.tsx:1`

```ts
import '../styles/globals.css'
```

`src/styles/globals.css:1`

```css
@import "tailwindcss";
```

Tailwind is wired as a Vite plugin, `vite.config.ts:9`:

```ts
    tailwindcss(),
```

Only one CSS file exists: `src/styles/globals.css` (232 lines).

`tailwind.config.js` exists but is **inert**. Tailwind v4 only loads a JS config through `@config`, and there is no `@config` anywhere:

```
$ grep -rn "@config" src index.html
none
```

The file also has `content: []` (`tailwind.config.js:3`), so its `theme.extend` colors/fonts are not the live tokens. The live tokens are `@theme inline` in `globals.css:3-28`.

---

## 2. Modern CSS that older browsers may not support

### Authored in source

| Feature | Location | Note |
|---|---|---|
| `:has()` | `src/app/AppShell.tsx:340` | `has-[dialog[open]]:[&>nav]:hidden` — compiles to `:has(` (1 occurrence in dist CSS) |
| `dvh` units | `src/app/App.tsx:47`, `src/app/AppShell.tsx:340`, `src/app/router.tsx:55`, `src/features/books/BookDetailModal.tsx:410` | e.g. `min-h-[100dvh]`, `h-[90dvh]` |
| `env(safe-area-inset-*)` | `AppShell.tsx:340`, `router.tsx:55`, `BookDetailModal.tsx:410`, `src/features/shell/WhatsNewModal.tsx:63` | iOS notch support |
| `inset-block` | `src/styles/globals.css:150` | logical property |
| `@theme inline` | `globals.css:3` | Tailwind directive, resolved at build time |
| `@custom-variant` | `globals.css:30` | Tailwind directive, resolved at build time |
| `@apply` | `globals.css:141`, `globals.css:145` | resolved at build time |

Quoted:

```css
src/styles/globals.css:30
@custom-variant theme-light ([data-theme='light'] &);
```

```tsx
src/app/AppShell.tsx:340
<div className="flex min-h-[100dvh] flex-col bg-bg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] font-sans text-fg has-[dialog[open]]:[&>nav]:hidden">
```

### Emitted by Tailwind v4 in the built CSS

Counts from `dist/assets/index-D2n0q6Gv.css`:

| Token | Occurrences |
|---|---|
| `@layer` | 5 |
| `@property` | 70 |
| `color-mix` | 80 |
| `oklch` | 26 |
| `:is(` | 17 |
| `@supports` | 46 |
| `@container` | 5 |
| `:has(` | 1 |

These come from Tailwind itself, not from hand-written CSS. The framework's documented floor is:

> "Chrome 111 (released March 2023), Safari 16.4 (released March 2023), Firefox 128 (released July 2024)"
> — https://tailwindcss.com/docs/compatibility

So on browsers older than that floor, the page will lose styling (especially `@property`, `color-mix()` and cascade layers), not just one selector. Which specific older browsers break in this app: **unknown** (not tested).

---

## 3. Build result

Command: `npm run build` (script: `tsc -b && vite build`). Exit code `0`.

Relevant lines from the build log (verbatim):

```
✓ 2996 modules transformed.
dist/assets/vendor-DigIwBK4.css                               3.43 kB │ gzip:  0.78 kB
dist/assets/index-D2n0q6Gv.css                               70.36 kB │ gzip: 12.82 kB
✓ built in 2.61s
```

CSS output:

| File | Raw | Gzip |
|---|---|---|
| `dist/assets/index-D2n0q6Gv.css` | 70,366 bytes (70.36 kB) | 12,660 bytes with `gzip -9`; Vite reported 12.82 kB |
| `dist/assets/vendor-DigIwBK4.css` | 3,434 bytes (3.43 kB) | 793 bytes with `gzip -9`; Vite reported 0.78 kB |

**Contains `@layer`: yes**, 5 occurrences, in this order:

```
@layer properties
@layer theme
@layer base
@layer components;@layer utilities
```

First bytes of the file:

```
/*! tailwindcss v4.3.5 | MIT License | https://tailwindcss.com */
@layer properties{@supports (((-webkit-hyphens:none)) and (not (margin-trim:block))) or ...
```

The PWA plugin precached 45 entries (1102.06 KiB) and generated `dist/sw.js`.

---

## 4. Files that create a Supabase client

Two independent client factories exist, with duplicated auth options.

### A. `src/shared/supabase/client.ts` — cached singleton

```ts
1: import { createClient } from '@supabase/supabase-js'
...
7: let cached: AppSupabaseClient | null = null
...
11: export function getSupabaseClient(): AppSupabaseClient | null {
...
19:   cached = createClient(url, anonKey, {
20:     auth: {
21:       persistSession: true,
22:       autoRefreshToken: true,
23:       detectSessionInUrl: true,
24:     },
25:   })
```

Importers:

- `src/app/AuthContext.tsx:4`
- `src/pages/SignupPage.tsx:5`
- `src/features/books/booksRepo.ts:4`
- `src/features/books/ReviewMatchesPage.tsx:7`
- `src/features/focus/focusRepo.ts:2`
- `src/features/habits/habitsRepo.ts:2`
- `src/features/home/HomePage.tsx:10`
- `src/features/journal/journalRepo.ts:2`
- `src/features/movies/titlesRepo.ts:4`
- `src/features/settings/SettingsPage.tsx:18`
- `src/features/shell/WelcomeModal.tsx:5`
- `src/features/todo/todoRepo.ts:2`
- `src/shared/supabase/storage.ts:1` (`import { getSupabaseClient } from './client'`)

### B. `src/lib/supabase.ts` — module-level client

```ts
4: const url = import.meta.env.VITE_SUPABASE_URL
5: const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
...
9: export const supabase: SupabaseClient | null =
10:   url && anonKey
11:     ? createClient(url, anonKey, {
12:         auth: {
13:           persistSession: true,
14:           autoRefreshToken: true,
15:           detectSessionInUrl: true,
16:         },
17:       })
18:     : null
```

Importers:

- `src/store/useDataStore.ts:2` — `import { supabase } from '../lib/supabase'`
- `src/store/useSyncQueue.ts:3` — `import { isSupabaseConfigured, supabase } from '../lib/supabase'`

Test that mocks this module:

- `tests/unit/sync-queue.test.ts:17` — `vi.mock('../../src/lib/supabase', () => ({`

### Edge functions

`grep -rn "createClient" supabase/` returns nothing. No Supabase client is created under `supabase/functions/`.

Net effect: two clients exist in the browser when both modules are loaded (both read the same env vars but cache independently), and the stores use a different instance than the feature repos.

---

## 5. Greek navigation labels and the Settings toggle

### Definitions

- English source of truth: `src/i18n/plain.ts:6-18`

```ts
  'nav.home': 'Home',
  'nav.books': 'Books',
  'nav.screen': 'Movies and Series',
  'nav.journal': 'Journal',
  'nav.habits': 'Habits',
  'nav.todo': 'To Do and Timer',
  'nav.signout': 'Sign out',
  'nav.focus': 'Focus',
  'nav.letters': 'Letters',
  'nav.friends': 'Friends',
  'nav.timeline': 'Timeline',
  'nav.settings': 'Settings',
  'nav.skip': 'Skip to content',
```

- Greek overrides: `src/i18n/greek.ts:3-18`

```ts
export const greek: Labels = {
  ...plain,
  'nav.home': 'Agora',
  'nav.books': 'Bibliotheke',
  'nav.screen': 'Theatron',
  'nav.journal': 'Hypomnemata',
  'nav.habits': 'Askesis',
  'nav.todo': 'Ergon and Kairos',
  'nav.signout': 'Sign out',
  'nav.focus': 'Kairos',
  'nav.letters': 'Epistole',
  'nav.friends': 'Philia',
  'nav.timeline': 'Chronos',
  'nav.settings': 'Oikos',
  'nav.skip': 'Parateis',
}
```

- Selection: `src/i18n/useLabel.ts:8`

```ts
  const labels = labelStyle === 'greek' ? greek : plain
```

- The nav items themselves: `src/app/AppShell.tsx:30-36`

```ts
const primaryNavLinks = [
  { to: '/', label: 'nav.home' as const, icon: HomeIcon, end: true },
  { to: '/books', label: 'nav.books' as const, icon: BookOpen },
  { to: '/movies', label: 'nav.screen' as const, icon: Film },
  { to: '/journal', label: 'nav.journal' as const, icon: NotebookPen },
  { to: '/todo', label: 'nav.todo' as const, icon: Timer },
]
```

No Greek string is hardcoded in any component; all Greek text lives in `src/i18n/greek.ts` and `src/i18n/lexicon.ts`.

### Settings toggle

**Yes, it exists.** `src/features/settings/SettingsPage.tsx:339-346`:

```tsx
        <h2 className="mb-4 text-xl font-semibold text-fg">Label style</h2>
        <SettingsSegmentedControl<LabelStyle>
          ariaLabel="Label style"
          groupId="label-style"
          options={labelStyleOptions}
          value={labelStyle}
          onChange={setLabelStyle}
        />
```

with options at `SettingsPage.tsx:115-118`:

```tsx
  const labelStyleOptions: { label: string; value: LabelStyle }[] = [
    { value: 'plain', label: 'Plain' },
    { value: 'greek', label: 'Greek' },
  ]
```

### Default is already English

`src/app/LabelStyleContext.tsx:16-19`:

```ts
function readLabelStyle(): LabelStyle {
  try {
    return localStorage.getItem('labelStyle') === 'greek' ? 'greek' : 'plain'
```

Only an explicit stored `'greek'` produces Greek; everything else falls back to `'plain'`. The onboarding step (`src/features/onboarding/OnboardingPage.tsx:109-115`) and the intro popup (`src/app/IntroPopup.tsx:26`) only change it when the user picks Greek.

This matches `docs/PRODUCT.md:48`:

```
- Settings toggle for Greek navigation labels (default English).
```

So the requirement "Greek labels defaulting to English" is already implemented. No source change is needed. Removing Greek entirely is **not** in the spec.

---

## 6. Exact files to change

### One shared Supabase client

Delete the second factory and repoint its two consumers plus the test mock:

1. `src/lib/supabase.ts` — delete the file (second `createClient`).
2. `src/store/useDataStore.ts` — replace `import { supabase } from '../lib/supabase'` with `getSupabaseClient()` calls from `src/shared/supabase/client.ts`.
3. `src/store/useSyncQueue.ts` — replace `isSupabaseConfigured` with `!isMockMode` (already exported at `src/shared/supabase/client.ts:9`) and `supabase` with `getSupabaseClient()`.
4. `tests/unit/sync-queue.test.ts` — update `vi.mock('../../src/lib/supabase', ...)` to mock `../../src/shared/supabase/client` and export `getSupabaseClient` / `isMockMode`.
5. `src/shared/supabase/client.ts` — no change; it stays the single factory. (Its `getSupabaseClient()` returns `null` in mock mode, which callers already guard.)

### Greek labels defaulting to English

No file change required — `src/app/LabelStyleContext.tsx:18` already defaults to `'plain'`.

If a future task explicitly asks to change the default, the only files that control it are:

1. `src/app/LabelStyleContext.tsx` — default in `readLabelStyle()`.
2. `src/features/settings/SettingsPage.tsx` — the visible toggle (and `src/features/onboarding/OnboardingPage.tsx` + `src/app/IntroPopup.tsx` if the choice should be removed from first-run).

---

## Unknowns

- The concrete browser versions behind Vite's `baseline-widely-available` target were not extracted from Vite source.
- No cross-browser test was run; actual breakage on older browsers is untested.
- `dist/` was regenerated by the required build; hashes matched the pre-existing output (`index-D2n0q6Gv.css`).
