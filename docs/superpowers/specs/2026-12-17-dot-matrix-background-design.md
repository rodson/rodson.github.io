# Dot Matrix Background — Short Design

- **Date**: 2026-12-17
- **Branch**: `feat/astro-rebuild`
- **Replaces**: `docs/superpowers/specs/2026-12-17-soft-light-background-design.md` (soft light pool)

## Intent & Why

The human partner supplied a reference screenshot (Motet docs) and asked for "这种点阵效果". Measured from the image: a regular ~22 CSS px grid of ~1px dots, only 7–10/255 brighter than the near-black background, faded out through a soft radial mask toward the bottom and sides. The soft light pool from the previous iteration is replaced by this precise repetition + restrained disappearance — no lines, no glowing orbs, no visual noise crossing type.

## Goals / Non-Goals / Anti-Goals

**Goals**
- Replace `.ambient-bg::before` bloom gradients with a tiled 1px dot grid plus a fading radial mask; keep `#ambient-bg`, its `transition:persist`, `aria-hidden`, stacking, and the static `::after` grain.
- Two theme token pairs (warm paper / warm charcoal) with dot alpha low enough to preserve AA text contrast; ultra-slow 60s transform drift retained so the earlier "background animation" requirement still holds.
- Keep reduced-motion (`animation: none`), print (`display: none`), dark/light parity and zero client JS.

**Non-goals**: no canvas, no three.js/WebGL, no SVG pattern asset, no new lines, no mouse/scroll interaction, no new runtime JS, no changes to routes/content/i18n/search/feeds/OG/CI.

**Anti-goals**: dots visible as a busy texture behind body copy, opaque orbs, harsh edges, jank, motion that competes with type, leftover bloom tokens, stale docs/tests that resurrect old designs.

## Constraints

- `src/styles/global.css` currently defines `--ambient-grain` (0.025 / 0.04), `--ambient-bloom-a/b` per theme, `.ambient-bg::before` bloom + `animation: ambient-drift 48s ...`, `@keyframes ambient-drift`, `.ambient-bg::after` grain, reduced-motion `.ambient-bg::before { animation: none !important }`, and print hiding of `.ambient-bg`.
- `BaseLayout.astro` has only `<div id="ambient-bg" class="ambient-bg" aria-hidden="true" transition:persist="ambient-bg"></div>`; no ambient script exists.
- `tests/visual-system.test.ts` (20 tests) compiles real Tailwind CSS via `compiledCss()` and pins bloom tokens, `radial-gradient`, `@keyframes`, grain, print/reduced-motion guards, and absence of `ambient-canvas`/`initAmbient`.
- Verification baseline: `pnpm run check && pnpm test && pnpm run build` (37 tests). Commit messages must not contain `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Approaches Considered

| # | Approach | Tradeoff | Verdict |
| --- | --- | --- | --- |
| 1 | Tiled CSS `radial-gradient` dots + `mask-image` radial fade, theme tokens, slow transform drift | Very cheap, no assets, crisp at any DPR; mask support needs `-webkit-mask-image` for older Safari | **Chosen** |
| 2 | SVG `<pattern>` data URI | More control over dot shape, but extra asset and fuzzier edges at high DPR | Rejected |
| 3 | Canvas / three.js dot field | Reintroduces rAF or GPU cost with no visual gain | Rejected |

## Design

**CSS** — In `global.css`, replace `--ambient-bloom-a/b` with `--ambient-dot` per theme: light `rgba(25,25,23,0.05)` (faint ink on warm paper), dark `rgba(239,236,228,0.06)` (faint warm light on charcoal). `.ambient-bg::before` becomes:
- `background-image: radial-gradient(circle, var(--ambient-dot) 1px, transparent 1.2px)`,
- `background-size: 22px 22px`,
- `mask-image` / `-webkit-mask-image`: `radial-gradient(80% 70% at 50% 0%, #000 0%, transparent 85%)` so dots fade toward bottom and sides,
- `inset: -20%`, `will-change: transform`, `animation: ambient-drift 60s ease-in-out infinite alternate`.

Keep `@keyframes ambient-drift` (small `translate3d` + `opacity` 0.7→1), reduced-motion and print guards, `::after` grain, and all stacking rules. No `color-mix()` (avoids the compiled `@supports` fallback that previously produced opaque blooms).

**Motion** — Only the very slow dot-layer drift; no component-level motion changes.

**Tests / Verification** — Update `tests/visual-system.test.ts`: replace bloom-token assertions with `--ambient-dot`, `background-size: 22px 22px`, `mask-image` presence, no `--ambient-bloom`, and pin the `animation: ambient-drift` declaration plus dark-theme dot token. Run the full verification baseline; screenshot light/dark/reduced-motion and mobile (accounting for headless Chrome's 500px minimum viewport); compare against the reference's spacing/fade and confirm no dots are visible behind body copy.

## Calibration (approved 2026-12-17)

The human partner judged the first dot grid too faint and supplied a second reference screenshot. Measured: reference dots are ~22 CSS px apart and 7–10/255 per channel brighter than the near-black background, covering roughly the top half of the viewport before fading. The shipped values (0.06 dark / 0.05 light tokens × 0.7 layer opacity × 1px antialiasing) rendered only ~3–5/255, so the treatment was effectively invisible.

**Approved changes (values only, no architecture change):**
- `--ambient-dot`: dark `rgba(239,236,228,0.14)`, light `rgba(25,25,23,0.11)`.
- Dot radius 1px → 1.2px, transparent stop 1.2px → 1.6px; `background-size` stays `22px 22px`.
- Mask fade stop 85% → 95%, keeping `80% 70% at 50% 0%` and the static `::after` grain.
- 60s drift, reduced-motion/print guards, dark/light parity and zero JS unchanged.

Target: rendered dot contrast in the 7–10/255 per channel band, verified by an isolated-layer screenshot and a compiled-CSS test pinning the calibrated values.

## Left to the Builder

- Exact dot radius (1px), spacing (22px), mask ellipse size and fade stop within the stated calm ranges.
- Drift amplitude and the 60s duration (may be removed entirely if the human partner asks for a fully static grid).
