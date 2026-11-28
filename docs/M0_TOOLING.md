# M0 — Tooling Baseline

Fresh TypeScript + Vite + React project. No migration. All versions below are
resolved and pinned; do not re-resolve.

## 1. Folder tree

```
.
├── .github/
│   └── workflows/
│       └── ci.yml
├── docs/
│   └── M0_TOOLING.md
├── public/
├── scripts/
│   └── verify.sh
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── router.tsx
│   ├── features/
│   ├── i18n/
│   ├── shared/
│   │   ├── lib/
│   │   ├── supabase/
│   │   └── ui/
│   ├── styles/
│   │   └── globals.css
│   └── vite-env.d.ts
├── supabase/
│   ├── migrations/
│   ├── functions/
│   └── tests/
├── tests/
│   ├── unit/
│   ├── e2e/
│   └── setup.ts
├── .env.example
├── .gitignore
├── .npmrc
├── .nvmrc
├── index.html
├── oxlint.json
├── package.json
├── playwright.config.ts
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vercel.json
├── vite.config.ts
└── vitest.config.ts
```

`.gitignore`:

```
node_modules
dist
.env
.env.*
!.env.example
supabase/.temp
playwright-report
test-results
*.tsbuildinfo
.kilo/
```

`.npmrc`:

```
save-exact=true
```

`.nvmrc`:

```
22
```

## 2. Final package list

### dependencies

| package            | version   |
| ------------------ | --------- |
| react              | 19.3.1    |
| react-dom          | 19.3.1    |
| react-router       | 8.5.3     |
| @tanstack/react-query | 5.108.4 |
| @supabase/supabase-js | 2.119.2 |
| zod                | 4.6.7     |
| @fontsource-variable/inter | 5.3.0 |
| @fontsource/bebas-neue | 5.3.0  |

### devDependencies

| package                 | version  |
| ----------------------- | -------- |
| typescript              | 7.0.2    |
| vite                    | 8.4.0    |
| @vitejs/plugin-react    | 6.3.0    |
| tailwindcss             | 4.3.5    |
| @tailwindcss/vite       | 4.3.5    |
| oxlint                  | 1.95.0   |
| vitest                  | 5.1.2    |
| jsdom                   | 31.0.1   |
| @types/react            | 19.3.3   |
| @types/react-dom        | 19.3.0   |
| @types/node             | 22.20.7  |
| @testing-library/react  | 16.3.3   |
| @testing-library/dom    | 10.4.2   |
| @testing-library/jest-dom | 8.0.0  |
| @testing-library/user-event | 14.6.13 |
| @playwright/test        | 1.65.1   |
| @axe-core/playwright    | 4.14.1   |
| supabase                | 3.4.0    |

### Peer-dependency check

- `vite` peers: no `typescript` entry.
- `vitest` peers: `vite ^6.4.0 || ^7.0.0 || ^8.0.0` (satisfied by 8.4.0); no `typescript` entry.
- `@vitejs/plugin-react` peers: `vite ^8.0.0` (satisfied); no `typescript` entry.

**TypeScript 7.0.2 is accepted** — no tool in the chain constrains it, so no 6.x
fallback is required.

### Raw peer output

`npm view @tailwindcss/vite peerDependencies`:

```
{ vite: '^5.2.0 || ^6 || ^7 || ^8' }
```

`npm view @testing-library/react peerDependencies`:

```
{
  react: '^18.0.0 || ^19.0.0',
  'react-dom': '^18.0.0 || ^19.0.0',
  '@types/react': '^18.0.0 || ^19.0.0',
  '@types/react-dom': '^18.0.0 || ^19.0.0',
  '@testing-library/dom': '^10.0.0'
}
```

`npm view vitest peerDependencies`:

```
{
  vite: '^6.4.0 || ^7.0.0 || ^8.0.0',
  jsdom: '*',
  'happy-dom': '*',
  '@vitest/ui': '5.1.2',
  '@types/node': '^22.0.0 || >=24.0.0',
  '@edge-runtime/vm': '*',
  '@opentelemetry/api': '^1.9.0',
  '@vitest/coverage-v8': '5.1.2',
  '@vitest/browser-preview': '5.1.2',
  '@vitest/coverage-istanbul': '5.1.2',
  '@vitest/browser-playwright': '5.1.2',
  '@vitest/browser-webdriverio': '^5.0.0-beta.5 || >=5.0.0'
}
```

`@types/node` 22.20.7 matches `.nvmrc` 22 and satisfies vitest
(`^22.0.0 || >=24.0.0`) and vite (`^20.19.0 || >=22.12.0`).
`@testing-library/dom` 10.4.2 satisfies the `^10.0.0` peer.

`npm view @testing-library/jest-dom@8.0.0 peerDependencies`:

```
{ vitest: '>=5 <6', '@testing-library/dom': '>=10 <11' }
```

Both satisfied: vitest 5.1.2 and @testing-library/dom 10.4.2.

## 3. Strict tsconfig flags

`tsconfig.json` (solution file, references only):

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

`tsconfig.app.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "moduleDetection": "force",
    "jsx": "react-jsx",
    "useDefineForClassFields": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "skipLibCheck": true,

    "strict": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "forceConsistentCasingInFileNames": true,

    "types": ["vite/client", "vitest/globals"]
  },
  "include": ["src", "tests/unit", "tests/setup.ts"]
}
```

`tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "noEmit": true,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "types": ["node"]
  },
  "include": [
    "vite.config.ts",
    "vitest.config.ts",
    "playwright.config.ts",
    "tests/e2e"
  ]
}
```

## 4. npm scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc -b",
    "lint": "oxlint --config oxlint.json src tests",
    "lint:fix": "oxlint --config oxlint.json --fix src tests",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "db:start": "supabase start",
    "db:stop": "supabase stop",
    "db:types": "supabase gen types typescript --local > src/shared/supabase/database.types.ts"
  }
}
```

## 5. Tailwind 4 setup

`vite.config.ts`:

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

`src/styles/globals.css`:

```css
@import 'tailwindcss';

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-surface-raised: var(--surface-raised);
  --color-fg: var(--fg);
  --color-muted: var(--muted);
  --color-accent: var(--accent);
  --color-accent-fg: var(--accent-fg);
  --color-danger: var(--danger);
  --color-focus: var(--focus);

  --radius-card: 0.75rem;
  --font-sans: 'Inter Variable', system-ui, sans-serif;
  --font-display: 'Bebas Neue', 'Inter Variable', sans-serif;
}

@custom-variant theme-light ([data-theme='light'] &);

:root {
  --bg: #0f1115;
  --surface: #171a21;
  --surface-raised: #1f232c;
  --fg: #e8eaed;
  --muted: #9aa0aa;
  --accent: #ff0000; /* placeholder, final value in M1 */
  --accent-fg: #ffffff;
  --danger: #ff5c5c;
  --focus: #4f8cff;
}

[data-theme='light'] {
  --bg: #f7f8fa;
  --surface: #ffffff;
  --surface-raised: #eef0f4;
  --fg: #14161a;
  --muted: #5b616e;
  --accent: #ff0000; /* placeholder, final value in M1 */
  --accent-fg: #ffffff;
  --danger: #d92d20;
  --focus: #2f6fed;
}
```

`src/app/main.tsx` imports the stylesheet once:

```ts
import '../styles/globals.css'
```

Rules:
- Dark values live on `:root` (default); light values override under
  `[data-theme="light"]`. No `prefers-color-scheme` block.
- `@theme inline` maps raw CSS variables to Tailwind tokens so utilities emit
  `var(--token)` directly and react to the `data-theme` attribute at runtime.
- `@custom-variant theme-light` enables `theme-light:` utilities.
- Tokens: `bg`, `surface`, `surface-raised`, `fg`, `muted`, `accent`,
  `accent-fg`, `danger`, `focus`.
- Use token utilities (`bg-surface`, `bg-surface-raised`, `text-muted`,
  `rounded-card`, `font-display`) in markup; never hardcode hex in components.
- `accent` is a red placeholder; the final accent ships in M1.
- No `tailwind.config.js` — Tailwind 4 is CSS-first.

## 6. index.html

`index.html`:

```html
<!doctype html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark light" />
    <script>
      (function () {
        try {
          var t = localStorage.getItem('theme');
          document.documentElement.dataset.theme = t === 'light' ? 'light' : 'dark';
        } catch (e) {
          document.documentElement.dataset.theme = 'dark';
        }
      })();
    </script>
    <title>Achilles</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/app/main.tsx"></script>
  </body>
</html>
```

The inline script runs before first paint, reads `localStorage.theme`, and
defaults to `dark` when unset or unreadable.

`src/shared/config.ts`:

```ts
export const APP_NAME = 'Achilles'
```

`src/app/main.tsx`:

```ts
import '@fontsource-variable/inter'
import '@fontsource/bebas-neue'
import '../styles/globals.css'
```

The document title is `Achilles` and the only in-code source of the name is
`APP_NAME` in `src/shared/config.ts`.

## 7. Vitest setup

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    passWithNoTests: true,
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
  },
})
```

`tests/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest'
```

## 8. oxlint

`oxlint.json`:

```json
{
  "plugins": ["react", "typescript", "jsx-a11y"],
  "categories": { "correctness": "error" },
  "env": { "browser": true, "es2022": true },
  "ignorePatterns": ["dist", "node_modules", "playwright-report", "test-results"]
}
```

## 9. CI

`.github/workflows/ci.yml` — one job:

```yaml
name: CI
on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
      - run: npm ci
      - run: bash scripts/verify.sh
```

Later jobs, not now:
- e2e job with `npx playwright install --with-deps chromium` arrives in M2.
- `supabase test db` job arrives in M3.

## 10. Notes

- `accent` `#ff0000` on white is about 4.0:1 and fails the 4.5:1 minimum.
  M1 picks the final red by contrast test.
- The inline theme script in `index.html` needs a CSP hash in M9.
- Run `tsc -b` under TypeScript 7 during scaffold; on failure fall back to the
  latest 6.x.