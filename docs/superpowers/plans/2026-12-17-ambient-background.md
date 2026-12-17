# Ambient Paper Background Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a restrained, dependency-free animated background (static paper grain + slowly morphing Canvas 2D contour lines) behind the quiet editorial site without disturbing typography, contrast, or existing motion.

**Architecture:** One CSS layer plus one Astro-bundled native TS script in `BaseLayout.astro`; the canvas persists across `ClientRouter` navigations via `transition:persist`, and all lifecycle guards live in a single testable `initAmbient()` function. No React island, no WebGL, no third-party runtime.

**Tech Stack:** Astro 5 static output, Tailwind CSS v4 tokens + plain CSS, native Canvas 2D, TypeScript strict, Vitest, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-17-ambient-background-design.md`

## Global Constraints

- Verification baseline for every task: `pnpm run check && pnpm test` must pass; Task 3 also runs `pnpm run build`.
- No new dependencies. No three.js, no WebGL, no React island, no new UI copy or i18n keys. Commit messages must not contain `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
- Palette tokens (verbatim from `src/styles/global.css`): light `--bg #F7F5F0`, `--text #191917`, `--border #E2DED4`, `--accent #A6482F`; dark `--bg #151512`, `--text #EFECE4`, `--border #2C2C26`, `--accent #D98A6A`. Text contrast floor 4.5:1 stays untouched.
- Ambient layer: `position: fixed; inset: 0; z-index: 0; pointer-events: none; contain: strict`, `aria-hidden="true"`; `header`, `main`, `footer` sit above it (`position: relative; z-index: 1`).
- Grain: static inline SVG `feTurbulence` data URI on `.ambient-bg::after`, opacity ≤ `.025` light / ≤ `.04` dark, never animated.
- Canvas: 5–7 sine-based contour polylines, stroke alpha `0.02–0.05`, one accent-tinted line at alpha ≤ `0.05`, evolution periods 40–90s; no fills, glow, blur, or per-pixel noise animation.
- Lifecycle: 24fps time gate, `devicePixelRatio` cap `1.5`, pause on `document.hidden`, stop/start on `prefers-reduced-motion` changes, re-read colors on `.dark` class change and `astro:after-swap`, idempotent init, full cleanup on stop.
- Existing `ClientRouter` + `transition:animate="fade"` on `<main>`, zero-FOUC theme script, reduced-motion block (including `::view-transition-old(*)`/`::view-transition-new(*)`), print block, all routes/content/i18n/search/feeds/OG/CI unchanged.

## Review Focus

1. **`prefers-reduced-motion`, including a mid-session change** — the canvas must never draw (or must stop immediately); pinned by Task 2's reduced-motion test.
2. **Hidden tab / background navigation** — no frames scheduled while hidden; pinned by Task 2's visibility test.
3. **`ClientRouter` client-side navigation** — `transition:persist` plus idempotent init means exactly one canvas and one loop; pinned by Task 3's wiring test.
4. **Dark/light theme toggle** — colors re-read from tokens immediately, no stale palette; pinned by Task 2's theme-change test.
5. **Missing 2D context, no-WebGL device, tiny/high-DPR viewport** — static grain only, no crash, DPR capped; pinned by Task 2's graceful-degradation test.

---

### Task 1: Ambient layer markup and CSS

**Files:**
- Modify: `src/layouts/BaseLayout.astro` (body markup only)
- Modify: `src/styles/global.css` (layer, grain, stacking, print/reduced-motion additions)
- Test: `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: existing palette tokens, `ClientRouter`, `@media (prefers-reduced-motion: reduce)` and `@media print` blocks.
- Produces: `<div id="ambient-bg" class="ambient-bg" aria-hidden="true" transition:persist="ambient-bg"><canvas id="ambient-canvas" class="ambient-canvas"></canvas></div>` as the first child of `<body>`; CSS classes `.ambient-bg`, `.ambient-canvas`, grain overlay, and z-index rules for `header`/`main`/`footer`.

- [ ] **Step 1: Write the failing test**

Append to `tests/visual-system.test.ts` (reuse existing `read()`, `hasClass()`, `compiledCss()` helpers):
```ts
it('pins the ambient background layer and its static grain', async () => {
  const layout = read('src/layouts/BaseLayout.astro');
  expect(layout).toContain('id="ambient-bg"');
  expect(layout).toContain('id="ambient-canvas"');
  expect(layout).toContain('transition:persist="ambient-bg"');
  expect(layout).toContain('aria-hidden="true"');
  const css = await compiledCss();
  expect(css).toMatch(/\.ambient-bg\s*\{[^}]*position:\s*fixed/);
  expect(css).toMatch(/\.ambient-bg\s*\{[^}]*pointer-events:\s*none/);
  expect(css).toMatch(/\.ambient-bg::after\s*\{[^}]*feTurbulence/);
  expect(css).toMatch(/@media print\s*\{[\s\S]*?\.ambient-bg\s*\{[^}]*display:\s*none/);
  expect(css).toMatch(/header,\s*main,\s*footer\s*\{[^}]*z-index:\s*1/);
  for (const opacity of css.match(/--ambient-grain:\s*([\d.]+)/g) ?? []) {
    expect(Number(opacity.split(':')[1].trim())).toBeLessThanOrEqual(0.04);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts`
Expected: FAIL (no ambient markup/CSS yet).

- [ ] **Step 3: Add the layer markup**

In `BaseLayout.astro`, insert the produced div/canvas as the first child of `<body>`, before the skip link. Do not change `<head>`, the theme script, `ClientRouter`, `<main>`, `CommandPalette`, or the overlays slot.

- [ ] **Step 4: Add CSS**

In `global.css` (outside layered `@theme`/`@layer components`, so it is not outranked by utilities): define `--ambient-grain: 0.025` on `:root`, `0.04` on `:root.dark`; `.ambient-bg` (fixed, inset 0, z-index 0, pointer-events none, `contain: strict`, overflow hidden, background transparent), `.ambient-canvas` (`display: block; width: 100%; height: 100%`), `.ambient-bg::after` (absolute inset 0, pointer-events none, grain data URI via `url("data:image/svg+xml,...feTurbulence...")`, `opacity: var(--ambient-grain)`), and `header, main, footer { position: relative; z-index: 1 }`. Add `.ambient-bg { display: none !important }` to `@media print` and `.ambient-canvas { display: none }` inside the existing `@media (prefers-reduced-motion: reduce)` block. Do not animate the grain.

- [ ] **Step 5: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add src/layouts/BaseLayout.astro src/styles/global.css tests/visual-system.test.ts && git commit -m "feat: add ambient background layer with static paper grain"`

---

### Task 2: Canvas flow-field script and lifecycle guards

**Files:**
- Create: `src/scripts/ambient.ts`
- Create: `tests/ambient.test.ts`
- Modify: `tests/visual-system.test.ts` (audit marker only, optional)

**Interfaces:**
- Consumes: `#ambient-canvas` from Task 1, palette tokens from `global.css`.
- Produces: `export function initAmbient(doc: Document = document): (() => void) | null` — returns a `stop()` function when started, `null` when reduced motion is active, the canvas/2D context is missing, or the canvas is already bound (`dataset.ambientBound === '1'`). Task 3 imports this to wire the script.

- [ ] **Step 1: Write the failing tests**

Create `tests/ambient.test.ts` with a `stubDom()` helper that installs `vi.stubGlobal` fakes for `document` (with `getElementById`, `documentElement`, `addEventListener`/`removeEventListener`, `hidden`), `window` (`innerWidth`, `innerHeight`, `devicePixelRatio`), `matchMedia`, `requestAnimationFrame`, `cancelAnimationFrame`, `ResizeObserver`, `MutationObserver`, and a fake 2D context recording `beginPath`/`moveTo`/`lineTo`/`stroke`/`clearRect` calls. Import `initAmbient` from `../src/scripts/ambient`. Tests:
```ts
it('returns null and never draws under reduced motion', ...)          // matchMedia matches: true
it('draws contour lines with a 24fps time gate', ...)                // advance frames by 20ms then 42ms; expect stroke calls > 0 and only after >= 1000/24 ms
it('caps device pixel ratio at 1.5', ...)                           // window.devicePixelRatio = 3; expect canvas.width === innerWidth * 1.5
it('pauses on visibilitychange and resumes when visible', ...)
it('stops cleanly and refuses a second loop on the same canvas', ...)
it('re-reads palette tokens on a .dark class mutation', ...)
it('returns null without a 2D context', ...)
```
Each test uses `vi.unstubAllGlobals()` in `afterEach` and calls the returned `stop()` where applicable.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/ambient.test.ts`
Expected: FAIL with module-not-found for `src/scripts/ambient.ts`.

- [ ] **Step 3: Implement `initAmbient()`**

Bounds check in this order: canvas lookup → `dataset.ambientBound` → `matchMedia('(prefers-reduced-motion: reduce)')` → `getContext('2d')`. Set `dataset.ambientBound = '1'`. Resolve colors with `getComputedStyle(doc.documentElement)` (`--border`, `--accent`, `--text`), converting to `rgba(...)` with alpha `0.02–0.05`; cache and refresh on `MutationObserver` of `<html>` class and on `astro:after-swap`. Size the canvas with `Math.min(window.devicePixelRatio || 1, 1.5)`. `frame(now)` returns early unless `now - lastFrame >= 1000/24`; clear and draw 5–7 sine contour polylines with per-line phase and 40–90s periods (time-based, not frame-count-based). Attach `visibilitychange` (skip drawing and `cancelAnimationFrame` when hidden), `ResizeObserver` or `resize`, and reduced-motion `change` listener; `stop()` cancels the frame, disconnects observers, removes listeners, deletes `dataset.ambientBound`, and returns. No mocks or globals beyond the injected `doc` parameter and standard browser APIs.

- [ ] **Step 4: Verify and commit**

Run: `pnpm test tests/ambient.test.ts` → PASS; `pnpm run check && pnpm test` → PASS (including the 16 existing visual-system tests).
`git add src/scripts/ambient.ts tests/ambient.test.ts && git commit -m "feat: add canvas flow-field with reduced-motion and lifecycle guards"`

---

### Task 3: Wire the script, verify in browser, commit docs

**Files:**
- Modify: `src/layouts/BaseLayout.astro` (`<script>` block)
- Modify: `tests/visual-system.test.ts` (wiring assertion)
- Commit: `docs/superpowers/specs/2026-12-17-ambient-background-design.md`, `docs/superpowers/plans/2026-12-17-ambient-background.md`

**Interfaces:**
- Consumes: `initAmbient()` from Task 2, `transition:persist="ambient-bg"` from Task 1.
- Produces: exactly one `<script>` in `BaseLayout.astro` that imports `initAmbient`, calls it on initial load and `astro:page-load`, and stops on `astro:before-swap`; no duplicate loops after client-side navigation.

- [ ] **Step 1: Write the failing test**

Append to `tests/visual-system.test.ts`:
```ts
it('wires one idempotent ambient init across ClientRouter navigations', () => {
  const layout = read('src/layouts/BaseLayout.astro');
  expect(layout).toContain("from '@/scripts/ambient'");
  expect(layout).toContain('astro:page-load');
  expect(layout).toContain('astro:before-swap');
  expect((layout.match(/initAmbient\(/g) ?? []).length).toBeLessThanOrEqual(2);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL (no script wiring).

- [ ] **Step 3: Add the script**

In `BaseLayout.astro`, add a single processed `<script>` importing `initAmbient` from `@/scripts/ambient`. Keep one module-scoped `stop` variable; on script evaluation and on `astro:page-load` call `initAmbient()` only when `stop` is unset, store the returned `stop` function; on `astro:before-swap` call and clear `stop` (the persisted canvas itself survives via `transition:persist`). Do not add listeners to `window` elsewhere.

- [ ] **Step 4: Full verification**

Run: `pnpm run check && pnpm test && pnpm run build` → all pass; confirm `dist/` still contains all routes/feeds/OG PNGs and a bundled `_astro/*.js` asset for the ambient script. Start `pnpm preview` and smoke-check `/`, `/zh/`, `/projects/`, `/blog/` for HTTP 200. Headless Chrome: with `--force-prefers-reduced-motion` confirm no contour strokes were drawn; without it confirm the canvas has non-zero dimensions and contour strokes appear; confirm computed `text-decoration-line`/text colors on the hero are unchanged and the layer is `pointer-events: none` / `aria-hidden`.

- [ ] **Step 5: Commit**

`git add src/layouts/BaseLayout.astro tests/visual-system.test.ts docs/superpowers/specs/2026-12-17-ambient-background-design.md docs/superpowers/plans/2026-12-17-ambient-background.md && git commit -m "feat: wire ambient background across view transitions"`
