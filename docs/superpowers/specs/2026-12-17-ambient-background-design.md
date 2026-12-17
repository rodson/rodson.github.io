# Ambient Paper Background — Short Design

- **Date**: 2026-12-17
- **Branch**: `feat/astro-rebuild`
- **Size**: small, self-contained subsystem (one background layer + one script)

## Intent & Why

The quiet editorial redesign is intentionally still; the human partner wants more "高级感" from background motion. Since they delegated the aesthetic judgment, the professional call is **ambient, near-imperceptible motion behind the type** — depth and craft, never a visual subject. Background motion must not compete with the editorial hierarchy, bilingual long-form reading, or the "no framework-default look" success criterion.

## Goals / Non-Goals / Anti-Goals

**Goals**
- Add a fixed full-viewport ambient layer: static paper grain + slowly morphing, extremely low-opacity contour/flow lines.
- Two separately tuned palettes (light warm paper / dark warm charcoal), accent used only in one tinted bloom at <1% surface coverage.
- Zero third-party runtime: no three.js, no WebGL, no React island. A small native TS `<script>` bundled by Astro.
- Honor `prefers-reduced-motion`, pause when hidden, cap fps and DPR, survive `ClientRouter` navigation without duplicate loops.

**Non-goals**: no mouse/scroll interaction, no parallax, no scroll-jacking, no reveal-on-scroll, no changes to routes, content, i18n, search, feeds, OG cards, or CI. No rewrite of existing CSS motion.

**Anti-goals (failure even if it "works")**: glowing orbs, particle rain, gradients that read as a template; any perceptible drop in text contrast (AA must hold); visible repaint/jank or battery drain on mobile; a second animation loop after client-side navigation; animation continuing under reduced-motion or in a hidden tab.

## Constraints

- Astro 5 static output, zero JS by default for content; existing `ClientRouter` + `transition:animate="fade"` on `<main>`; existing `@media (prefers-reduced-motion: reduce)` block in `src/styles/global.css` (includes `::view-transition-old(*)` / `::view-transition-new(*)` guards).
- Palette tokens from `src/styles/global.css`: light `--bg #F7F5F0`, `--text #191917`, `--border #E2DED4`, `--accent #A6482F`; dark `--bg #151512`, `--text #EFECE4`, `--border #2C2C26`, `--accent #D98A6A`; AA contrast floor 4.5:1 for text.
- `BaseLayout.astro` already has an inline zero-FOUC theme script with `astro:after-swap`; theme is toggled by `ThemeToggle.astro` which writes `localStorage` and toggles `.dark` on `<html>`.
- `tests/visual-system.test.ts` has static/compiled-CSS guards and an audit banning old-template vocabulary; `pnpm run check && pnpm test && pnpm run build` is the verification baseline (33 tests currently).
- All UI copy stays in the typed `src/i18n/ui.ts` dictionary; the background adds no visible copy.
- Commit messages must not include `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Approaches Considered

| # | Approach | Tradeoff | Verdict |
| --- | --- | --- | --- |
| 1 | CSS-only slow radial drift + SVG grain | Zero JS and safest, but too uniform to read as "designed motion"; kept as the static grain layer | Rejected as primary, adopted as base |
| 2 | Tiny native Canvas 2D flow field (~3–5KB), 24fps cap, DPR cap, visibility/reduced-motion guards | Small JS bundle on every page, needs theme-aware repaint and loop lifecycle care; no dependency, no WebGL | **Chosen** |
| 3 | three.js full-screen fragment shader | Highest ceiling, but ~150KB WebGL runtime, persistent GPU, mobile battery, no-WebGL fallback, and directly against the spec's "no client-side animation library" anti-goal | Rejected for this site |

The human partner suggested three.js as an option ("可以考虑"); approach 2 was chosen on professional judgment. A hero-only WebGL showpiece remains a separate future request.

## Design

**Layer** — In `BaseLayout.astro`, inside `<body>` before `<header>`:
```html
<div id="ambient-bg" class="ambient-bg" aria-hidden="true" transition:persist="ambient-bg">
  <canvas id="ambient-canvas" class="ambient-canvas"></canvas>
</div>
```
`aria-hidden`, `pointer-events: none`, `position: fixed; inset: 0; z-index: 0` (behind content; header/main/footer get `position: relative; z-index: 1`), `contain: strict`, no layout impact. CSS in `global.css` adds a static grain overlay via an inline SVG `feTurbulence` data URI on `::after` with `opacity: .025` (light) / `.04` (dark), plus `.ambient-bg` opacity tokens per theme.

**Script** — `src/scripts/ambient.ts` (new), imported by a `<script>` in `BaseLayout.astro`:
- `initAmbient()` is idempotent: reads `canvas.dataset.bound`, guards duplicate calls on `astro:page-load`.
- Early return if `matchMedia('(prefers-reduced-motion: reduce)').matches`; listen for changes and stop/start cleanly.
- Colors resolved from `getComputedStyle(document.documentElement)` tokens (`--border`, `--accent`, `--text`), re-read on theme change (`astro:after-swap` + a `MutationObserver` on `<html>` class, or the existing theme toggle's `click` event) so dark/light swap immediately.
- Draw 5–7 sine-based contour polylines across the viewport with per-line phase offsets, evolving on 40–90s periods; stroke `alpha` between `0.02` and `0.05`, one accent-tinted line at `alpha ≤ 0.05`; no fills, no glow, no blur, no per-pixel noise animation (grain is static CSS).
- `requestAnimationFrame` with a 24fps time gate, `devicePixelRatio` capped at `1.5`, resize via `ResizeObserver`, `visibilitychange` pauses/resumes, and a full `cancelAnimationFrame` + listener cleanup on stop.
- Canvas 2D only (`getContext('2d')`); if unavailable, leave the static grain layer.

**Motion** — No new component-level motion. Existing `ClientRouter` fade, link underlines, row hover and reduced-motion block stay authoritative; the ambient layer is explicitly included under reduced motion (canvas not started) and under print (`display: none` in `@media print`).

**Verification** — `pnpm run check && pnpm test && pnpm run build`; preview smoke check that `/`, `/zh/`, `/projects/`, `/blog/` still return 200 and that the layer sits behind content (`z-index`, `aria-hidden`, `pointer-events`); headless-Chrome check that reduced-motion leaves the canvas blank, that hidden-tab stop and client-side navigation do not spawn a second loop, and that computed text contrast is unchanged. Add tests to `tests/visual-system.test.ts` pinning the layer markup, CSS guards, and script lifecycle markers.

## Left to the Builder

- Exact number of contour lines and phase constants within the stated alpha/period ranges.
- Whether theme changes are observed via `MutationObserver` or the toggle's event (default: `MutationObserver` on `<html>` class plus `astro:after-swap`).
- Exact grain SVG turbulence parameters, as long as opacity stays ≤0.04 and no animation is attached to it.
