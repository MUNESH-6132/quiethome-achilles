# AUDIT — Firefox renders the built app with no styles

Read-only diagnosis. No source, config or dependency changed. Build wrote `dist/`; all other artifacts are in `/tmp/audit-firefox*`. No `.env` file was read.

---

## 1. Build and local server

`npm run build` (script `tsc -b && vite build`), exit code `0`:

```
> betaachilles@1.1.0 build
> tsc -b && vite build

vite v8.4.0 building client environment for production...
transforming...
✓ 2996 modules transformed.
rendering chunks...
dist/assets/vendor-DigIwBK4.css                               3.43 kB │ gzip:  0.78 kB
dist/assets/index-D2n0q6Gv.css                               70.36 kB │ gzip: 12.82 kB
✓ built in 3.60s
```

`npm run preview -- --port 4173 --strictPort`:

```
> betaachilles@1.1.0 preview
> vite preview --port 4173 --strictPort

  ➜  Local:   http://localhost:4173/
```

`dist/index.html` loads both sheets:

```html
<link rel="stylesheet" crossorigin href="/assets/index-D2n0q6Gv.css">
<link rel="stylesheet" crossorigin href="/assets/vendor-DigIwBK4.css">
```

HTTP headers for both sheets:

```
$ curl -sI http://localhost:4173/assets/index-D2n0q6Gv.css
HTTP/1.1 200 OK
Content-Length: 70366
Content-Type: text/css

$ curl -sI http://localhost:4173/assets/vendor-DigIwBK4.css
HTTP/1.1 200 OK
Content-Length: 3434
Content-Type: text/css
```

---

## 2. Playwright run: Chromium and Firefox

Firefox was downloaded with `npx playwright install firefox`:

```
Firefox 159.0 (playwright firefox v1572) downloaded to /home/munesh/.cache/ms-playwright/firefox-1572
```

Each browser loaded `http://localhost:4173/`, waited for `networkidle` plus 4.5 s, then `/login` was on screen. Raw results from `/tmp/audit-firefox/settled.json`:

| | Chromium | Firefox |
|---|---|---|
| UA | `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.8154.6 Safari/537.36` | `Mozilla/5.0 (X11; Linux x86_64; rv:159.0) Gecko/20100101 Firefox/159.0` |
| Screenshot | `/tmp/audit-firefox-settled-chromium.png` | `/tmp/audit-firefox-settled-firefox.png` |
| `document.styleSheets.length` | 2 | 2 |
| index CSS `cssRules.length` | 101 | 104 |
| vendor CSS `cssRules.length` | 12 | 12 |
| Console messages | `[]` | `[]` |
| Page errors | `[]` | `[]` |
| Failed requests | `[]` | `[]` |
| CSS responses | both `200`, `text/css` | both `200`, `text/css` |

Computed styles (identical in both browsers):

```
body      background-color rgba(0, 0, 0, 0)
          font-family      "Inter Variable", system-ui, sans-serif
          display          block
          padding          0px

#root > * background-color rgb(239, 235, 227)
          font-family      "Inter Variable", system-ui, sans-serif
          display          block
          padding          0px

main      background-color rgb(239, 235, 227)
          font-family      "Inter Variable", system-ui, sans-serif
          display          flex
          padding          48px 20px
```

Both screenshots show the fully styled Sign In card. **The local build does not reproduce the Firefox no-styles report.**

---

## 3. Invalid-selector test in Firefox

`dist/assets/index-D2n0q6Gv.css` was parsed with the installed `postcss`, then every rule selector was passed to `document.querySelector` inside Firefox 159, catching `SyntaxError`.

Raw result:

```
Firefox 159 invalid non-keyframe selectors: 0

Chromium 159 invalid non-keyframe selectors: 5
  assets/index-D2n0q6Gv.css | @layer base | :-moz-focusring:where(:not(iframe)) | SyntaxError: ... not a valid selector.
  assets/index-D2n0q6Gv.css | @layer base | :-moz-ui-invalid | SyntaxError: ... not a valid selector.
  assets/index-D2n0q6Gv.css |  | progress::-moz-progress-bar | SyntaxError: ... not a valid selector.
  assets/index-D2n0q6Gv.css |  | input[type=range]::-moz-range-track | SyntaxError: ... not a valid selector.
  assets/index-D2n0q6Gv.css |  | input[type=range]::-moz-range-thumb | SyntaxError: ... not a valid selector.
```

The five Chromium failures are Firefox-only selectors and are expected. The only Firefox "failures" were keyframe steps, which are not selectors:

```
@keyframes page-enter 0%
@keyframes label-swap 0%
@keyframes strip-drift 0%
@keyframes pulse 50%
```

So in Firefox 159 **no selector in the built CSS is invalid**. The warning the user sees is version-dependent.

### Candidate selectors for the user's warning

1. `:has()` — exactly one rule, from `src/app/AppShell.tsx:340`:

```tsx
<div className="flex min-h-[100dvh] ... has-[dialog[open]]:[&>nav]:hidden">
```

compiled to:

```css
.has-\[dialog\[open\]\]\:\[\&\>nav\]\:hidden:has(:is(dialog[open]))>nav{display:none}
```

`:has()` is unsupported by Firefox before 121 (MDN BCD: `"firefox": {"version_added": "121"}`), so Firefox 97–120 would log one “Ruleset ignored due to bad selector” for this rule. It removes only the “hide nav when a dialog is open” behaviour; it cannot make the page unstyled.

2. `::-webkit-*` pseudo-elements in the hand-written rules, which sit **outside** `@layer`:

```
src/styles/globals.css:174  progress::-webkit-progress-bar
src/styles/globals.css:179  progress::-webkit-progress-value
src/styles/globals.css:197  input[type="range"]::-webkit-slider-thumb
src/styles/globals.css:228  input[type="range"].reading-progress-slider::-webkit-slider-runnable-track
```

MDN BCD reports Firefox support `false` for `-webkit-inner-spin-button`, `-webkit-progress-bar`, `-webkit-progress-value`, `-webkit-slider-thumb` and `-webkit-slider-runnable-track`. Older Gecko may drop these rules with the same warning; Firefox 159 parses and keeps them (observed: 0 invalid selectors).

3. `@property` and `color-mix()` are declaration-level features, not selectors; they do not produce this warning.

---

## 4. cssRules comparison

Per-sheet top-level counts: index 101 (Chromium) vs 104 (Firefox), vendor 12 vs 12.

The 3-rule difference is exactly the three top-level `::-moz-*` rules Chromium rejects (`progress::-moz-progress-bar`, `input[type=range]::-moz-range-track`, `input[type=range]::-moz-range-thumb`). The other two `:-moz-*` rules are inside `@layer base`, so they do not change the top-level count.

Full selector sets from the parsed stylesheets:

```
Chromium selectors: 824
Firefox selectors:  829
Only in Chromium:   0
Only in Firefox:    5
  :focus-visible:where(:not(iframe))
  :user-invalid
  progress::-moz-progress-bar
  input[type="range"]::-moz-range-track
  input[type="range"]::-moz-range-thumb
```

**Firefox dropped nothing.** Chromium dropped the five Firefox-only selectors. This is the opposite of the reported symptom.

---

## 5. Modern CSS features in the output

Counts from `dist/assets/index-D2n0q6Gv.css` (70,366 bytes):

| Feature | Count | Notes |
|---|---|---|
| `@layer` | 5 | `properties`, `theme`, `base`, `components`, `utilities` |
| `@property` | 70 | all inside `@layer properties` |
| `color-mix(` | 80 | |
| `:has(` | 1 | `AppShell.tsx:340` |
| `oklch(` | 18 | |
| `@container` | 5 | |
| `@supports` | 46 | |
| Native nesting (`&`) | 0 | the 4 `&` are escaped class names, not nesting |

Rule distribution (postcss):

```
non-keyframe rules 829
inside @layer       805
outside @layer       24

declarations 1498
inside @layer 1221
```

So **97% of rules and 81% of declarations live inside `@layer`**.

### Minimum browser versions

Tailwind's own compatibility page (https://tailwindcss.com/docs/compatibility) states:

> Chrome 111 (released March 2023)
> Safari 16.4 (released March 2023)
> Firefox 128 (released July 2024)

MDN browser-compat-data (`mdn/browser-compat-data`, fetched 2026-12-09) for the features in this output:

```
@layer            Firefox 97   Chrome 99   Safari 15.4
@property          Firefox 128  Chrome 85   Safari 16.4
:has()            Firefox 121  Chrome 105  Safari 15.4
color-mix()       Firefox 113  Chrome 111  Safari 16.2
native nesting    Firefox 117  Chrome 120  Safari 17.2
```

Consequences by Firefox version:

| Firefox | Result |
|---|---|
| < 97 | `@layer` ignored → 805 layered rules dropped → raw HTML |
| 97–112 | styled, but `color-mix()` declarations dropped |
| 113–116 | styled, `color-mix()` works |
| 117–120 | styled, nesting works (not used in output) |
| 121–127 | styled, `:has()` works, `@property` missing (partial transform/shadow defaults) |
| ≥ 128 | fully supported (tested: Firefox 159) |

---

## 6. color-scheme and forced theme

- `index.html:6`: `<meta name="color-scheme" content="dark light" />`
- `index.html:2`: `<html lang="en" data-theme="dark">`
- `index.html:14-23`: inline script forces `document.documentElement.dataset.theme` to `light` or `dark`.
- `src/app/ThemeContext.tsx:29-31` writes `document.documentElement.dataset.theme = theme`.
- `src/pages/Login.tsx:24` and `src/pages/SignupPage.tsx:68` force `data-theme="light"` on their `<main>`.

No CSS `color-scheme` property is set. Computed `color-scheme` is `normal` on `html` and `body` in both browsers. The app therefore forces theme through the `data-theme` attribute, not through `color-scheme`. This is unrelated to the missing styles.

---

## 7. Root cause

**Not reproducible on Firefox 159.** Both browsers render the styled Sign In page, load both CSS files as `200 text/css`, and Firefox drops zero rules.

**Mechanism with evidence:** the only way this build can produce the reported raw-HTML page is if `@layer` is not applied. 805 of 829 rules are inside layers; a Gecko engine that ignores `@layer` keeps only the 24 hand-written rules. A simulation that renames `@layer` to an unknown at-rule in the same Firefox 159 build reproduces the symptom exactly:

```
mode no-layer:
  body      font-family serif, background rgba(0,0,0,0), display block
  #root > * font-family serif, background rgba(0,0,0,0), display block
  form      display block
  screenshot /tmp/audit-firefox-sim-no-layer.png
```

The screenshot shows unstyled “A PRACTICE OF ATTENTION / SIGN IN / Email / Password / Sign In” on a white page — the user's description.

Firefox gained `@layer` in version 97 (MDN BCD). Therefore the user's browser is either a Firefox/Gecko older than 97 (for example 78 ESR, 91 ESR, or a fork based on that engine), or a build with cascade layers disabled. The exact version was not supplied, so the precise trigger is **unknown**.

The console warning is a second, older issue: `::-webkit-*` rules outside layers (MDN BCD: Firefox unsupported) and/or the single `:has()` rule (Firefox < 121). In Firefox 159 none of them is dropped. Neither can remove all styles, so the warning is not the cause of the raw-HTML page.

**Conclusion: root cause unknown for the exact environment; the evidence identifies `@layer` being unsupported/ignored as the only mechanism that matches the symptom, which means Firefox < 97 (or a Gecko fork below that).** To confirm: `about:support` → Firefox version.

---

## 8. Exact files to change

No source file needs changing for a supported Firefox (≥ 128): the local build is correct.

If the product must support Firefox < 97, the fix is to stop emitting cascade layers, which means downgrading Tailwind v4 to v3:

1. `package.json` — replace `tailwindcss@4.3.5` and `@tailwindcss/vite@4.3.5` with Tailwind 3.4.x; add `postcss` + `autoprefixer` to the build.
2. `vite.config.ts` — remove `import tailwindcss from '@tailwindcss/vite'` and `tailwindcss(),`; rely on PostCSS.
3. `src/styles/globals.css` — replace `@import "tailwindcss";` with `@tailwind base; @tailwind components; @tailwind utilities;`; move `@theme inline` tokens and `@custom-variant` to `tailwind.config.js`/v3 syntax.
4. `tailwind.config.js` — set `content` globs and port the `@theme` tokens/fonts.

If the goal is only to silence the warning in Firefox 97–120 (without fixing < 97):

1. `src/app/AppShell.tsx:340` — replace the `has-[dialog[open]]` arbitrary variant with a JS-driven class/state.
2. `src/styles/globals.css:174-187, 197-206, 228-232` — wrap the `::-webkit-*` rules in `@supports selector(...)` or move them behind a Chrome/Safari-only guard.

These do **not** make Firefox < 97 render; they only remove console noise.

If the issue is a stale production asset (CSS hash mismatch/404), the fix is a redeploy of `dist/`, not a source change. This could not be checked: production was out of scope.

---

## 9. What could not be tested

- Firefox versions below 159. Playwright 1.65.1 only ships Firefox 159; no Firefox 78/91/96/102/115/128 was available. The < 97 hypothesis is derived from MDN BCD plus the layer-removal simulation, not from an actual old Firefox run.
- WebKit. It was not installed; owner approval covered Firefox and Chromium only.
- The exact Firefox console message. Playwright does not surface CSS parser warnings: injecting a deliberately invalid selector (`.audit-x:audit-unknown-pseudo`) produced zero `console` events in Firefox 159, so absence of the warning in this run is not evidence that the user's browser is clean.
- Production/staging. No production URL was requested; only `vite preview` on localhost.
- The user's Firefox version, extensions, enterprise policy, or `layout.css.*` prefs. None was provided.
- Chromium/Firefox on Windows or macOS. Only Linux headless builds were run.

---

changed: `docs/AUDIT-FIREFOX-CSS.md` (new); `dist/` regenerated by the required build
passed: `npm run build` (exit 0); Playwright Chromium 159 + Firefox 159 loaded `/login` with styles; 0 invalid Firefox selectors; 0 rules dropped by Firefox
failed: none of the requested commands failed; the Firefox no-styles symptom was not reproduced locally
remaining: user's Firefox version unknown; Firefox < 159 and WebKit untested; production asset path/MIME unchecked
