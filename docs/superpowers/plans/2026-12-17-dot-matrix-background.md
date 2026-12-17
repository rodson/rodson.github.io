# Dot Matrix Background Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the soft light-pool background with the reference's regular, softly fading dot matrix, keeping the site's two themes and calm motion.

**Architecture:** One CSS-only `#ambient-bg` layer; `::before` becomes a tiled 1px dot grid with a radial mask and a 60s transform drift, `::after` keeps static paper grain. No JS, no assets, no dependencies.

**Tech Stack:** Astro 5 static, Tailwind CSS v4 tokens + plain CSS, TypeScript strict, Vitest, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-17-dot-matrix-background-design.md`

## Global Constraints

- Verification baseline for every task: `pnpm run check && pnpm test` must pass; Task 2 also runs `pnpm run build`.
- No new dependencies, no runtime JS, no canvas/SVG pattern/three.js, no new lines or orbs. Commit messages must not contain `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
- Dot tokens per theme: light `--ambient-dot: rgba(25,25,23,0.05)`, dark `--ambient-dot: rgba(239,236,228,0.06)`; `--ambient-grain` stays 0.025 / 0.04.
- Grid: `radial-gradient(circle, var(--ambient-dot) 1px, transparent 1.2px)`, `background-size: 22px 22px`; `mask-image` and `-webkit-mask-image` = `radial-gradient(80% 70% at 50% 0%, #000 0%, transparent 85%)`.
- Motion: `animation: ambient-drift 60s ease-in-out infinite alternate` on `::before` only; existing `@keyframes ambient-drift` and `will-change: transform` retained; reduced-motion `animation: none !important`; print hides `.ambient-bg`; no `color-mix()` in ambient rules.
- `BaseLayout.astro`, `ClientRouter`, zero-FOUC theme script, view-transition guards, print palette overrides, all routes/content/i18n/search/feeds/OG/CI unchanged.

## Review Focus

1. **Reduced motion** — dot layer does not drift, grain and static grid remain; pinned by Task 2's compiled-CSS test.
2. **Dark/light parity** — each theme has its own faint dot color, no bloom leftovers; pinned by Task 2's token test.
3. **No busy texture behind body copy** — mask fades dots out toward bottom/sides; checked in Task 2's screenshot comparison.
4. **Print** — layer hidden, no dots in PDF; pinned by existing + Task 2 print assertions.
5. **Client-side navigation** — persisted layer survives `ClientRouter` swaps with no script lifecycle; checked in Task 2's route smoke test.

---

### Task 1: Replace blooms with the dot grid

**Files:**
- Modify: `src/styles/global.css` (tokens + `.ambient-bg::before`)
- Modify: `tests/visual-system.test.ts` (replace bloom assertions)
- Commit: none (Task 2 commits docs)

**Interfaces:**
- Consumes: `#ambient-bg` layer, `--ambient-grain`, `@keyframes ambient-drift`, reduced-motion/print blocks, `compiledCss()` helper.
- Produces: `--ambient-dot` tokens per theme, tiled dot grid with radial mask on `::before`, no `--ambient-bloom` symbols.

- [ ] **Step 1: Write the failing test**

In `tests/visual-system.test.ts`, replace the two bloom-related assertions/tests with:
```ts
it('pins the dot matrix tokens, grid and mask in compiled CSS', async () => {
  const css = await compiledCss();
  expect(css).toContain('--ambient-dot');
  expect(css).not.toContain('--ambient-bloom');
  expect(css).toMatch(/background-size:\s*22px\s+22px/);
  expect(css).toMatch(/mask-image:\s*radial-gradient/);
  expect(css).toMatch(/\.ambient-bg::before\s*\{[^}]*animation:\s*60s|animation:\s*ambient-drift/);
  expect(css).not.toMatch(/radial-gradient\([^)]*var\(--accent\)/);
  expect(css).toMatch(/:root\.dark\s*\{[^}]*--ambient-dot/);
});
```
Keep the existing assertions for `id="ambient-bg"`, `transition:persist`, no `ambient-canvas`/`initAmbient`, `feTurbulence`, grain opacity ≤0.04, print hiding and header/main/footer z-index.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts`
Expected: FAIL (no `--ambient-dot`, no `background-size`/mask, bloom tokens still present).

- [ ] **Step 3: Implement CSS**

Replace `--ambient-bloom-a/b` with `--ambient-dot` in `:root` and `:root.dark` using the exact Global Constraints values. Replace `.ambient-bg::before`'s `background-image` with the dot gradient, add `background-size: 22px 22px`, `mask-image` and `-webkit-mask-image`, change the animation duration to 60s. Remove the `:root.dark .ambient-bg::before` override if present. Keep `@keyframes ambient-drift`, `::after` grain, reduced-motion and print blocks untouched.

- [ ] **Step 4: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add src/styles/global.css tests/visual-system.test.ts && git commit -m "feat: replace light pool with a softly masked dot matrix"`

---

### Task 2: Pin guards, verify rendering, commit docs

**Files:**
- Modify: `tests/visual-system.test.ts`, `src/styles/global.css` (guard fixes only)
- Commit: `docs/superpowers/specs/2026-12-17-dot-matrix-background-design.md`, `docs/superpowers/plans/2026-12-17-dot-matrix-background.md`

**Interfaces:**
- Consumes: dot grid CSS from Task 1.
- Produces: compiled-CSS guards for reduced motion, print and dark tokens; visual evidence at desktop/mobile in both themes.

- [ ] **Step 1: Write the failing test**

Append:
```ts
it('keeps dot-matrix guards for reduced motion, print and dark mode', async () => {
  const css = await compiledCss();
  const reduced = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
  expect(reduced).toMatch(/\.ambient-bg::before\s*\{[^}]*animation:\s*none/);
  expect(css).toMatch(/@media print\s*\{[\s\S]*?\.ambient-bg\s*\{[^}]*display:\s*none/);
  expect(css).toMatch(/--ambient-dot:\s*rgba\(239,236,228/);
  expect(css).toMatch(/::view-transition-old\(\*\)/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL if any guard is missing; if it passes, note in the ledger that Task 1 already satisfied it (no code change) and continue.

- [ ] **Step 3: Implement any missing guards**

Only if Step 2 failed: add the missing reduced-motion/print/dark CSS guard. Do not change other motion.

- [ ] **Step 4: Full verification and visual evidence**

Run: `pnpm run check && pnpm test && pnpm run build` → all pass. Start `pnpm preview`, smoke-check `/`, `/zh/`, `/projects/`, `/blog/` for HTTP 200. Headless Chrome screenshots at 1440×900 light, `--force-dark-mode`, `--force-prefers-reduced-motion`, plus a 500px-minimum-viewport mobile attempt; pixel-inspect the dot spacing (~22px) and verify dots fade out behind body copy and toward the bottom. Confirm computed text colors, grain opacity and `pointer-events: none` unchanged.

- [ ] **Step 5: Commit**

`git add tests/visual-system.test.ts src/styles/global.css docs/superpowers/specs/2026-12-17-dot-matrix-background-design.md docs/superpowers/plans/2026-12-17-dot-matrix-background.md && git commit -m "chore: pin dot-matrix guards and finish visual verification"`
