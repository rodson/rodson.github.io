# Dot Matrix Calibration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the dot matrix visible at the reference's contrast (~7–10/255 per channel) by calibrating three CSS values.

**Architecture:** Values-only change in `src/styles/global.css`; the existing `#ambient-bg` layer, `::before` grid/mask/drift, `::after` grain, guards and zero-JS design stay intact.

**Tech Stack:** Astro 5 static, Tailwind CSS v4 tokens + plain CSS, Vitest, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-17-dot-matrix-background-design.md` (Calibration section)

## Global Constraints

- Verification baseline: `pnpm run check && pnpm test && pnpm run build`; preview smoke checks and screenshot evidence.
- Exact new values: light `--ambient-dot: rgba(25,25,23,0.11)`, dark `--ambient-dot: rgba(239,236,228,0.14)`; dot gradient `radial-gradient(circle, var(--ambient-dot) 1.2px, transparent 1.6px)`; `background-size: 22px 22px`; mask `radial-gradient(80% 70% at 50% 0%, #000 0%, transparent 95%)` on both `mask-image` and `-webkit-mask-image`.
- Keep `animation: ambient-drift 60s ease-in-out infinite alternate`, `@keyframes ambient-drift`, reduced-motion `animation: none !important`, print hiding, `--ambient-grain` 0.025/0.04, `transition:persist`, all routes/content/i18n/search/feeds/OG/CI untouched.
- No new dependencies, no runtime JS, no `color-mix()` in ambient rules. Commit messages must not contain `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Review Focus

1. **Rendered contrast** — dots land in the reference's 7–10/255 band, not a noisy texture.
2. **Fade and coverage** — top-half coverage with dots gone by the lower viewport, no harsh edge.
3. **Dark/light parity** — both themes calibrated, no leftover unprefixed/prefixed mask mismatch.
4. **Reduced motion / print** — static grid stays under reduced motion, layer hidden in print.
5. **No regression** — existing 38 tests, compiled CSS guards and 20 built pages remain green.

---

### Task 1: Calibrate dot contrast and pin it with a test

**Files:**
- Modify: `src/styles/global.css` (three values)
- Modify: `tests/visual-system.test.ts` (calibration assertions)
- Commit: `docs/superpowers/specs/2026-12-17-dot-matrix-background-design.md`, `docs/superpowers/plans/2026-12-17-dot-matrix-calibration.md`

**Interfaces:**
- Consumes: `--ambient-dot` tokens, dot gradient, mask, `compiledCss()` helper.
- Produces: calibrated compiled CSS and assertions pinning every changed value.

- [ ] **Step 1: Write the failing test**

Append to `tests/visual-system.test.ts`:
```ts
it('pins the calibrated dot contrast, radius and fade', async () => {
  const css = await compiledCss();
  expect(css).toMatch(/--ambient-dot:\s*rgba\(25,25,23,\.?0?\.11\)|--ambient-dot:\s*#1919171c/);
  expect(css).toMatch(/--ambient-dot:\s*rgba\(239,236,228,\.?0?\.14\)|--ambient-dot:\s*#efece424/);
  expect(css).toMatch(/var\(--ambient-dot\)\s*1\.2px,\s*transparent\s*1\.6px/);
  expect(css).toMatch(/background-size:\s*22px\s+22px/);
  expect(css).toMatch(/#0000\s*95%|transparent\s*95%/);
});
```
(If Lightning CSS normalizes hex/rgba differently, adapt the regex to the observed compiled form without weakening the pinned values.)

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts`
Expected: FAIL (old 0.05/0.06 tokens, 1px radius, 85% fade).

- [ ] **Step 3: Change only the CSS values**

Apply the Global Constraints values. Do not touch `@keyframes`, reduced-motion/print blocks, grain, stacking, `BaseLayout.astro` or any other file.

- [ ] **Step 4: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test && pnpm run build` → PASS.
`git add src/styles/global.css tests/visual-system.test.ts docs/superpowers/specs/2026-12-17-dot-matrix-background-design.md docs/superpowers/plans/2026-12-17-dot-matrix-calibration.md && git commit -m "feat: calibrate dot-grid contrast to the reference"`

---

### Task 2: Visual evidence and guards

**Files:**
- Modify: `tests/visual-system.test.ts` (only if Step 5 finds a guard gap)

- [ ] **Step 1: Add a failing guard assertion only if needed**

Check compiled CSS for reduced-motion `animation: none`, print hiding, and both mask declarations; if any is unpinned, add the assertion and watch it fail before fixing.

- [ ] **Step 2: Render evidence**

Start `pnpm preview`, smoke-check `/`, `/zh/`, `/projects/`, `/blog/` for HTTP 200. Screenshot 1440×900 light, forced-dark and forced-reduced-motion; render an isolated `.ambient-bg::before` harness (grain hidden) in light/dark and measure dot spacing (22px), rendered contrast per channel, and the y-coordinate where dots disappear. Confirm the calibrated result matches the reference's 7–10/255 band and top-half coverage; confirm computed text colors, grain opacity and `pointer-events: none` unchanged.

- [ ] **Step 3: Commit any guard test and report**

If Step 1 added tests, commit them; otherwise report that guards were already pinned. Run `task-done` with `pnpm run check && pnpm test && pnpm run build`.
