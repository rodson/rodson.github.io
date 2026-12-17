# Soft Light Background Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the messy contour-line canvas with a calm CSS-only drifting light-pool background, removing all ambient runtime JS.

**Architecture:** One static `#ambient-bg` layer kept from the previous implementation; `::before` carries two soft radial blooms with slow compositor-friendly keyframes, `::after` keeps the static grain. No canvas, no script, no rAF, no new dependencies.

**Tech Stack:** Astro 5 static, Tailwind CSS v4 tokens + plain CSS, TypeScript strict, Vitest, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-17-soft-light-background-design.md`

## Global Constraints

- Verification baseline for every task: `pnpm run check && pnpm test` must pass; Task 2 also runs `pnpm run build`.
- No new dependencies, no runtime JS for the background, no three.js/WebGL/particles/lines. Commit messages must not contain `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
- Keep `#ambient-bg` with `aria-hidden="true"` and `transition:persist="ambient-bg"`, `.ambient-canvas` CSS may be removed, grain on `.ambient-bg::after` stays static with `--ambient-grain` 0.025 light / 0.04 dark.
- Blooms on `.ambient-bg::before`: two `radial-gradient()` layers at ~60–90% viewport size, light palette from `color-mix(in srgb, var(--accent) 8%, var(--bg))` and `color-mix(in srgb, var(--text) 4%, var(--bg))`, dark equivalents under `:root.dark`; no `filter: blur`, no shadows, no borders, no shapes crossing text.
- Motion: `@keyframes` animating `transform: translate3d(...)` + `opacity` over 48s / 72s `ease-in-out infinite alternate`; `will-change: transform` on `::before` only; `prefers-reduced-motion` sets `animation: none`; `@media print` keeps hiding `.ambient-bg`.
- Existing `ClientRouter` + `transition:animate="fade"`, zero-FOUC theme script, reduced-motion view-transition guards, print palette overrides, all routes/content/i18n/search/feeds/OG/CI unchanged.

## Review Focus

1. **Reduced motion** — no bloom animation at all, grain and static background remain; pinned by Task 2's reduced-motion CSS test.
2. **Dark/light parity** — both themes get their own bloom colors with no stale light-mode glow in dark; pinned by Task 2's dark-palette test.
3. **No residual runtime** — no canvas, no `initAmbient`, no rAF script anywhere in `src/`; pinned by Task 1's removal test.
4. **Print** — layer hidden, no bloom leaking into PDF; pinned by Task 2's print test.
5. **Client-side navigation** — persisted layer survives `ClientRouter` swaps without re-creating animations; checked in Task 2's preview smoke test.

---

### Task 1: Remove the flow field, add the light pool

**Files:**
- Modify: `src/layouts/BaseLayout.astro` (remove canvas + processed script)
- Modify: `src/styles/global.css` (remove `.ambient-canvas` rules, add `::before` blooms)
- Delete: `src/scripts/ambient.ts`, `tests/ambient.test.ts`
- Modify: `tests/visual-system.test.ts` (replace ambient assertions)

**Interfaces:**
- Consumes: `#ambient-bg` layer, `--ambient-grain`, reduced-motion/print blocks, `compiledCss()` test helper.
- Produces: a JS-free background layer; `.ambient-bg::before` bloom rules and keyframes; no `ambient-canvas`/`initAmbient` symbols in `src/`.

- [ ] **Step 1: Write the failing test**

Replace the two ambient `it()` blocks in `tests/visual-system.test.ts` with:
```ts
it('uses a JS-free soft light pool instead of contour lines', async () => {
  const layout = read('src/layouts/BaseLayout.astro');
  expect(layout).toContain('id="ambient-bg"');
  expect(layout).toContain('transition:persist="ambient-bg"');
  expect(layout).not.toContain('ambient-canvas');
  expect(layout).not.toContain('initAmbient');
  for (const file of walk(resolve(process.cwd(), 'src'))) {
    expect(readFileSync(file, 'utf8')).not.toContain('ambient-canvas');
    expect(readFileSync(file, 'utf8')).not.toContain('requestAnimationFrame');
  }
  const css = await compiledCss();
  expect(css).toMatch(/\.ambient-bg::before\s*\{[^}]*radial-gradient/);
  expect(css).toMatch(/@keyframes ambient-drift/);
  expect(css).toMatch(/\.ambient-bg::after\s*\{[^}]*feTurbulence/);
  expect(css).toMatch(/@media print\s*\{[\s\S]*?\.ambient-bg\s*\{[^}]*display:\s*none/);
  for (const opacity of css.match(/--ambient-grain:\s*([\d.]+)/g) ?? []) {
    expect(Number(opacity.split(':')[1].trim())).toBeLessThanOrEqual(0.04);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts`
Expected: FAIL (canvas/script still present, no bloom CSS).

- [ ] **Step 3: Remove canvas, script and tests**

In `BaseLayout.astro`, reduce the first `<body>` child to `<div id="ambient-bg" class="ambient-bg" aria-hidden="true" transition:persist="ambient-bg"></div>` and delete the processed `<script>` block at the end (including `stopAmbient`, `motion` listener, `astro:page-load` / `astro:before-swap` hooks). Delete `src/scripts/ambient.ts` and `tests/ambient.test.ts`. Do not touch `<head>`, the inline zero-FOUC theme script, `ClientRouter`, `<main>`, `CommandPalette` or the overlays slot.

- [ ] **Step 4: Add the light-pool CSS**

In `global.css`, delete `.ambient-canvas` and the reduced-motion `.ambient-canvas { display: none }` rule. Add `.ambient-bg::before` with `content: ""; position: absolute; inset: -20%; will-change: transform; pointer-events: none;` and two large `radial-gradient()` layers using the token color mixes from Global Constraints; `animation: ambient-drift 48s ease-in-out infinite alternate`. Add `@keyframes ambient-drift` translating a few percent and easing `opacity` 0.7→1, and a `:root.dark .ambient-bg::before` override with dark-appropriate gradients. Keep `.ambient-bg::after` grain untouched and static.

- [ ] **Step 5: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add -A src tests/visual-system.test.ts && git commit -m "feat: replace contour canvas with a soft drifting light pool"`

---

### Task 2: Pin motion/theme guards, verify rendering, commit docs

**Files:**
- Modify: `tests/visual-system.test.ts`, `src/styles/global.css` (guard fixes only)
- Commit: `docs/superpowers/specs/2026-12-17-soft-light-background-design.md`, `docs/superpowers/plans/2026-12-17-soft-light-background.md`

**Interfaces:**
- Consumes: the light-pool CSS from Task 1.
- Produces: reduced-motion and dark-mode guards pinned in compiled CSS, visual evidence that no lines cross the type.

- [ ] **Step 1: Write the failing test**

Append to `tests/visual-system.test.ts`:
```ts
it('disables the light-pool animation under reduced motion and tunes dark mode', async () => {
  const css = await compiledCss();
  const reduced = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
  expect(reduced).toMatch(/\.ambient-bg::before\s*\{[^}]*animation:\s*none/);
  expect(css).toMatch(/:root\.dark\s+\.ambient-bg::before/);
  expect(css).toMatch(/::view-transition-old\(\*\)/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL (no reduced-motion bloom guard / dark override).

- [ ] **Step 3: Implement the guards**

Add `.ambient-bg::before { animation: none !important }` inside the existing `@media (prefers-reduced-motion: reduce)` block and ensure `:root.dark .ambient-bg::before` provides dark gradients. Keep view-transition guards and print block unchanged.

- [ ] **Step 4: Full verification and visual evidence**

Run: `pnpm run check && pnpm test && pnpm run build` → all pass. Start `pnpm preview` and smoke-check `/`, `/zh/`, `/projects/`, `/blog/` for HTTP 200. Headless Chrome at 1440×800 and 390×844: screenshot light and dark (toggle `.dark` via `data-theme` if needed or use `--force-dark-mode`), plus `--force-prefers-reduced-motion`; compare screenshots to confirm a soft glow with no contour lines crossing text, and that reduced-motion differs only in animation (static bloom remains). Confirm computed text colors and grain opacity unchanged.

- [ ] **Step 5: Commit**

`git add tests/visual-system.test.ts src/styles/global.css docs/superpowers/specs/2026-12-17-soft-light-background-design.md docs/superpowers/plans/2026-12-17-soft-light-background.md && git commit -m "chore: pin soft-light guards and finish visual verification"`
