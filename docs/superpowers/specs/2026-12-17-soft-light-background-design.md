# Soft Light Background — Short Design

- **Date**: 2026-12-17
- **Branch**: `feat/astro-rebuild`
- **Replaces**: `docs/superpowers/specs/2026-12-17-ambient-background-design.md` (contour-line flow field)

## Intent & Why

The human partner found the contour-line background ugly: six full-width drifting lines crossed the title, body copy and the editorial grid's own hairlines, adding unrelated horizontal structure to a line-based layout. The fix is to change the visual language, not to tune opacity: motion should come from **light and depth**, never from extra lines. Approved after three approaches were compared (soft CSS light pool / canvas light blobs / fully static grain); the soft light pool was chosen.

## Goals / Non-Goals / Anti-Goals

**Goals**
- Remove the canvas, its script, its wiring and its tests; keep the fixed `#ambient-bg` layer and the static `feTurbulence` paper grain.
- Add two very large, very soft radial blooms (warm paper light palette; dark warm charcoal with a restrained oxide tint) that drift slowly via compositor-friendly CSS `transform`/`opacity` keyframes (30–60s cycles, opposite directions).
- Honor `prefers-reduced-motion` (no animation), print (hidden), and light/dark token parity; keep AA text contrast unchanged.

**Non-goals**: no three.js/WebGL, no particles, no new lines, no mouse/scroll interaction, no new runtime JS, no changes to routes, content, i18n, search, feeds, OG or CI.

**Anti-goals**: glowing orbs or template gradients, any blob that reads as a shape on the page, jank/battery cost, motion that competes with type, a hidden-but-still-running animation, and any leftover canvas/rAF code.

## Constraints

- Astro 5 static, `ClientRouter` + `transition:persist` on `#ambient-bg`; zero-FOUC theme script adds `.dark` to `<html>`.
- `src/styles/global.css` already defines `--ambient-grain: 0.025` / `0.04`, `.ambient-bg` (fixed, z-index 0, `contain: strict`, pointer-events none, aria-hidden), `.ambient-bg::after` grain, `header/main/footer` z-index 1, reduced-motion block (including view-transition guards) and print block hiding `.ambient-bg`.
- `BaseLayout.astro` contains the layer markup plus a processed `<script>` importing `initAmbient` and a `matchMedia` change listener; `src/scripts/ambient.ts` and `tests/ambient.test.ts` exist; `tests/visual-system.test.ts` has ambient wiring/CSS assertions.
- Verification baseline: `pnpm run check && pnpm test && pnpm run build` (52 tests). Commit messages must not include `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Approaches Considered

| # | Approach | Tradeoff | Verdict |
| --- | --- | --- | --- |
| 1 | CSS-only soft light pool + static grain, 30–60s drift | Motion is subtle (light changes rather than objects moving); no JS, no GPU loop, no new lines | **Chosen** |
| 2 | Keep canvas, replace lines with soft light blobs | Fine control but retains rAF/DPR/lifecycle complexity and battery cost, risks "glowing orb" template look | Rejected |
| 3 | Fully static grain + fixed vignette | Calmest and safest, but loses the animation the user asked for | Rejected |
| — | three.js shader / particles / more lines | More visual noise, directly against the complaint and the original anti-goals | Dropped |

## Design

**Layer** — `BaseLayout.astro`: keep
```html
<div id="ambient-bg" class="ambient-bg" aria-hidden="true" transition:persist="ambient-bg"></div>
```
Remove the `<canvas>`, the processed `<script>`, the `matchMedia` listener, and the `stopAmbient` state. Delete `src/scripts/ambient.ts` and `tests/ambient.test.ts`.

**CSS** — In `global.css`, `.ambient-bg::before` holds two layered `radial-gradient()` blooms at ~60–90% viewport size, positioned top-right and bottom-left, using `color-mix(in srgb, var(--accent) 8%, var(--bg))` and a warm neutral `color-mix(in srgb, var(--text) 4%, var(--bg))` for light, with darker equivalents under `:root.dark`; no `filter: blur`, no shadows, no borders. `@keyframes ambient-drift-a` / `ambient-drift-b` animate `transform: translate3d(...)` and `opacity` between `0.7` and `1` over 48s / 72s, `ease-in-out infinite alternate`, applied to `::before` and `::after`? — grain must stay static, so put both blooms on `::before` (two background layers, one animation) and keep `::after` grain untouched. Use `will-change: transform` on `::before` only, and `prefers-reduced-motion` sets `animation: none`.

**Motion** — No component-level motion changes. Existing link underlines, row hover, `ClientRouter` fade and reduced-motion block remain authoritative.

**Tests / Verification** — Replace the two ambient assertions in `tests/visual-system.test.ts` with: no `ambient-canvas` or `initAmbient` in `src/`, `.ambient-bg::before` has gradient blooms and a keyframe animation in compiled CSS, reduced-motion block disables the animation, print hides the layer, grain opacity ≤0.04. Run `pnpm run check && pnpm test && pnpm run build`, then screenshot comparison (normal vs `--force-prefers-reduced-motion`) to confirm the bloom is visible but no lines cross the text, and a visual check in light/dark at 1440px and 390px.

## Left to the Builder

- Exact gradient stops, drift distances and cycle durations within the stated 30–60s (two cycles 48s and 72s as the starting point) calm range.
- Whether both blooms live on `::before` as two background layers or one bloom on `::before` plus a static vignette on the layer itself, as long as grain stays static and no element crosses the text.
