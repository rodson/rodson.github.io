# Quiet Editorial Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the existing Astro 5 personal site into the "Quiet Editorial" design system from the spec without changing any routing, content, i18n, search, or CI behavior.

**Architecture:** One CSS foundation (`src/styles/global.css`) owns palette, type scale, grid, and a small set of shared editorial component classes; every Astro/JSX surface consumes those classes so the two idioms never mix. `wide` dual-container layout is replaced by one universal 1120px shell; prose pages opt out of the left rail via different column spans in the same grid. Static Vitest assertions pin tokens, contrast, key UI strings, and the absence of the old template vocabulary.

**Tech Stack:** Astro 5 (static), Tailwind CSS v4 `@theme` + plain CSS component classes, React 19 islands, TypeScript strict, Vitest, pnpm, `@fontsource/instrument-serif`, `satori` + `@resvg/resvg-js`.

**Spec:** `docs/superpowers/specs/2026-12-17-quiet-editorial-redesign-design.md`

## Global Constraints

- Verification baseline for every task: `pnpm run check && pnpm test` must pass; Tasks 1 and 9 additionally run `pnpm run build`.
- Palette (verbatim from spec §5.1): light `--bg #F7F5F0`, `--surface #FCFBF8`, `--text #191917`, `--text-secondary #57564F`, `--text-muted #6E6B63`, `--border #E2DED4`, `--accent #A6482F`; dark `--bg #151512`, `--surface #1D1D19`, `--text #EFECE4`, `--text-secondary #A9A69C`, `--text-muted #8B887E`, `--border #2C2C26`, `--accent #D98A6A`.
- Keep existing Tailwind token names in `@theme` (`bg`, `surface`, `ink`, `ink-secondary`, `ink-muted`, `line`, `accent`) so existing class names compile. Add `--font-display` pointing at Instrument Serif.
- Universal shell: `max-width: 1120px`, padding `24px` mobile / `40px` desktop; 12-column grid, gap `24px` mobile / `32px` desktop. `.rail-3` = cols 1–3, `.content-9` = cols 4–12, `.prose-8` = cols 1–8, `.toc-3` = cols 10–12; all collapse to `grid-column: 1 / -1` below `640px`.
- New typed UI keys (add to **both** `en` and `zh` in `src/i18n/ui.ts`): `'hero.overline'`, `'section.index'`, `'footer.signoff'`, `'footer.getInTouch'`. Reuse existing keys for localized overline labels: `section.focusAreas`, `section.featuredProjects`, `section.latestWriting`, `projects.title`, `blog.title`, `about.title`. Numeric indexes (`02 /`) are `aria-hidden` mono literals, not i18n strings.
- `SITE.email` stays `rodson@example.com`; footer focal link is `Get in touch` → `SITE.github`, email demoted to a quiet mono line; `⌘K` copy-email action unchanged.
- Forbidden anywhere in `src/**/*.{astro,tsx,ts,css}` after Task 9: `#2563EB`, `#60A5FA`, `#0A0A0B`, `rounded-full`, `backdrop-blur`, `bg-ink` as a filled CTA. Corner radii `0` for rows/rules, `≤4px` only for code blocks, buttons, dialogs.
- No new runtime JS, no animation library, no scroll listeners, no rewritten MDX content, no changes to `src/pages/` routing/data logic (only `404.astro` presentation), no changes to `astro.config.mjs`, `src/lib/{content,reading-time,search}.ts`, `src/i18n/utils.ts`, feeds, sitemap, search indexes, JSON-LD, or CI.
- Every commit message ends with `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Review Focus

1. **Chinese overlines/display text** — under `:lang(zh)` the display serif and overline must not inherit uppercase transform or Latin tracking; pinned by the `:lang(zh)` assertion in Task 1 and checked again in Task 3.
2. **Zero-FOUC theme + view transitions** — `astro:after-swap` re-application and `ClientRouter` must survive the BaseLayout rewrite; pinned by the shell assertions in Task 2.
3. **Keyboard focus & reduced motion** — new `.link-underline`/`.editorial-row` transitions must honor `prefers-reduced-motion` and `:focus-visible`; pinned by the guards assertion in Task 1 and the palette assertions in Task 7.
4. **`?category=` deep links on `/projects/`** — filter tabs lose their pills but keep `role="tab"`, `aria-selected`, and `history.replaceState`; pinned by the filter assertions in Task 4.
5. **CJK OG cards & command-palette keyboard flows** — Chinese PNG generation and `Escape`/`⌘K` handling must not regress while visuals change; pinned by Task 8's EN/ZH PNG tests and Task 7's palette assertions.

---

### Task 1: Design foundation — font, tokens, editorial CSS, UI keys

**Files:**
- Modify: `package.json`, `pnpm-lock.yaml`
- Modify: `src/styles/global.css` (whole file)
- Modify: `src/i18n/ui.ts` (both dictionaries)
- Modify: `src/layouts/BaseLayout.astro` (font imports only, lines 1–8)
- Create: `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: spec §5.1 palette, §5.2 type scale, §5.3 grid.
- Produces: CSS classes used by every later task — `.shell`, `.grid-12`, `.rail-3`, `.content-9`, `.prose-8`, `.toc-3`, `.overline`, `.display`, `.editorial-row`, `.editorial-row__arrow`, `.link-underline`, `.section-rule`, `.tab-underline`, `.signoff`; token `--font-display`; UI keys above. Editable tests in `tests/visual-system.test.ts` (each later task appends assertions to this file).

- [ ] **Step 1: Write the failing test**

Create `tests/visual-system.test.ts` with helpers `read(rel)` (`readFileSync` from `process.cwd()`) and `contrast(hexA, hexB)` (WCAG relative luminance), then these assertions:
```ts
const css = read('src/styles/global.css');
// parse :root and :root.dark blocks into Record<string,string>
expect(light['--accent']).toBe('#A6482F'); expect(dark['--text-muted']).toBe('#8B887E');
expect(Math.min(...mutedAndAccentContrasts)).toBeGreaterThanOrEqual(4.5);
for (const cls of ['.shell','.grid-12','.rail-3','.content-9','.prose-8','.toc-3','.overline','.display','.editorial-row','.link-underline','.section-rule','.tab-underline','.signoff']) expect(css).toContain(cls);
expect(css).toContain('--font-display');
expect(css).toMatch(/:lang\(zh\)[^}]*text-transform:\s*none/);
expect(css).toContain(':focus-visible'); expect(css).toContain('prefers-reduced-motion');
for (const k of ['hero.overline','section.index','footer.signoff','footer.getInTouch']) { expect(ui.en[k]).toBeTruthy(); expect(ui.zh[k]).toBeTruthy(); }
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts`
Expected: FAIL (tokens/classes/keys absent).

- [ ] **Step 3: Add the display font**

Run `pnpm add @fontsource/instrument-serif@5.3.1`; in `BaseLayout.astro` add imports for `@fontsource/instrument-serif/400.css` and `@fontsource/instrument-serif/400-italic.css` next to the existing Geist imports. Add `--font-display: "Instrument Serif", "Iowan Old Style", "Songti SC", serif` to `@theme`. Check `node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff` exists for Task 8; if absent, OG keeps Geist Sans (spec §8).

- [ ] **Step 4: Rewrite `src/styles/global.css`**

Apply the exact token values from Global Constraints to `:root`/`:root.dark`; keep `@custom-variant dark`, `@import "tailwindcss"`, `@theme` token aliases, `::selection`, `:focus-visible`, Shiki dual-theme rules, `@media print`, and `@media (prefers-reduced-motion: reduce)`. Define the produced classes in `@layer components`: `.shell`, `.grid-12` (with mobile collapse for the four span classes), `.overline` (mono `0.6875rem`, uppercase, `letter-spacing: .16em`, `--text-muted`; `:lang(zh)` override `text-transform: none; letter-spacing: .07em; font-family: var(--font-sans)`), `.display` (`font-family: var(--font-display)`, `clamp(2.75rem,6vw,4.5rem)`, `line-height: 1.06`, `letter-spacing: -0.02em`; `:lang(zh)` `font-family: "Songti SC","Noto Serif CJK SC",serif; line-height: 1.25`), `.section-rule` (`border-top: 1px solid var(--border)`, `padding-block: clamp(3.5rem,7vw,6rem)`), `.editorial-row` (flex/grid row, `border-bottom: 1px solid var(--border)`, `padding-block`, `transition: transform 180ms ease`; `:hover`/`:focus-within` translate 3px), `.editorial-row__arrow` (`opacity: 0` → `1` on row hover/focus-within), `.link-underline` (`position: relative`, `::after` 1px `var(--accent)` underline `scaleX(0)`→`scaleX(1)`, `180ms ease`), `.tab-underline` (mono text tab, `[aria-selected="true"]` gets accent 1px underline), `.signoff` (`.display` plus `1.2` line-height). Extend reduced-motion block to cover these transitions. Retune `.prose-editorial` to body `1.0625rem/1.75`, `:lang(zh)` `1.9`, headings in grotesk, code blocks `border-radius: 4px`, hairline-only separators.

- [ ] **Step 5: Add the four UI keys**

Add exact values: `hero.overline` = `FULL-STACK & AI AGENT ENGINEER` / `WEB 全栈与 AI AGENT 工程师`; `section.index` = `Index` / `索引`; `footer.signoff` = `Let's build something reliable.` / `一起做点可靠的东西。`; `footer.getInTouch` = `Get in touch` / `联系我`. Keep the `satisfies Record<Locale, Record<string, string>>` constraint.

- [ ] **Step 6: Run test and full verification**

Run: `pnpm test tests/visual-system.test.ts` → PASS; then `pnpm run check && pnpm test && pnpm run build` → all pass.

- [ ] **Step 7: Commit**

`git add package.json pnpm-lock.yaml src/styles/global.css src/i18n/ui.ts src/layouts/BaseLayout.astro tests/visual-system.test.ts && git commit -m "feat: establish quiet editorial design tokens and utilities"`

---

### Task 2: Universal shell — BaseLayout, Header, Footer, toggles, 404

**Files:**
- Modify: `src/layouts/BaseLayout.astro`, `src/layouts/ProseLayout.astro:62`
- Modify: `src/components/astro/Header.astro`, `Footer.astro`, `ThemeToggle.astro`, `LanguageSwitcher.astro`
- Modify: `src/pages/404.astro` (presentation only)
- Modify: `src/components/views/HomeView.astro:62`, `ProjectsIndexView.astro:34` (drop `wide` prop)
- Test: `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: `.shell`, `.grid-12`, `.link-underline`, `.signoff`, `footer.signoff`, `footer.getInTouch`.
- Produces: `BaseLayout` no longer declares or accepts `wide`; `Header`/`Footer` no longer declare or accept `wide`; all `wide` call sites removed. BaseLayout `<main>` uses `.shell` with no `max-w-*` / `pt-*` classes and no `px-*`; `<header>`/`<footer>` use `.shell` so hairlines align. `ClientRouter`, inline zero-FOUC theme script, skip link, SEO/hreflang/OG/JSON-LD, `CommandPalette` props all unchanged.

- [ ] **Step 1: Write the failing test**

Append to `tests/visual-system.test.ts`:
```ts
expect(read('src/layouts/BaseLayout.astro')).toContain('astro:after-swap');
expect(read('src/layouts/BaseLayout.astro')).toContain('ClientRouter');
for (const f of ['src/layouts/BaseLayout.astro','src/components/astro/Header.astro','src/components/astro/Footer.astro','src/components/views/HomeView.astro','src/components/views/ProjectsIndexView.astro','src/layouts/ProseLayout.astro']) expect(read(f)).not.toContain('wide');
const footer = read('src/components/astro/Footer.astro');
expect(footer).toContain('.shell'); expect(footer).toContain("t('footer.signoff')"); expect(footer).toContain("t('footer.getInTouch')");
expect(read('src/pages/404.astro')).not.toContain('rounded-lg bg-ink');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL (existing `wide` uses and old footer).

- [ ] **Step 3: Implement the shell**

Remove `wide` prop/type/default from `BaseLayout.astro`, `Header.astro`, `Footer.astro`; remove `wide={...}` from the four call sites. Apply `.shell` to header inner div, `<main>`, footer inner div. Add a restrained `ClientRouter` `<main>` crossfade via `transition:animate="fade"` (Astro built-in; no new JS) if supported by the existing `<ClientRouter />` setup, otherwise skip — no custom scroll JS.

- [ ] **Step 4: Restyle header, utility cluster, footer, 404**

Header: non-sticky, no border/blur, solid `--bg`, ~64px; wordmark plain tracked text (no accent dot); nav links `.link-underline` with active item's underline persistent (`scaleX(1)` + accent); utility cluster plain mono text separated by one hairline. `ThemeToggle`/`LanguageSwitcher`: remove `rounded-md border border-transparent` and hover background; use mono/text with color transition only; keep `data-theme-toggle`, SVGs, and their scripts exactly. Footer: `.signoff` display line, `Get in touch` → `SITE.github` as the large `.link-underline`, email as quiet mono line using `SITE.email`, one hairline, then mono `© {year} {SITE.name}` with GitHub / X / RSS text links; drop `footer.rights` tech-stack credit. 404: mono `404` overline, `.display` bilingual `<h1>`, plain underlined text links instead of filled/bordered buttons; keep `noindex`, `alternateHref`, `alternateIsFallback`, and both locale dictionaries intact.

- [ ] **Step 5: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add src/layouts src/components/astro/Header.astro src/components/astro/Footer.astro src/components/astro/ThemeToggle.astro src/components/astro/LanguageSwitcher.astro src/pages/404.astro src/components/views/HomeView.astro src/components/views/ProjectsIndexView.astro tests/visual-system.test.ts && git commit -m "feat: replace dual containers with universal editorial shell"`

---

### Task 3: Home view and editorial rows

**Files:**
- Modify: `src/components/views/HomeView.astro`, `src/components/astro/ProjectCard.astro`, `src/components/astro/PostRow.astro`
- Modify: `src/i18n/ui.ts` (shorten `hero.headline`, `hero.bio`, `hero.ctaProjects`, `hero.ctaAbout` in both locales)
- Test: `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: `.shell`, `.grid-12`, `.rail-3`, `.content-9`, `.overline`, `.display`, `.section-rule`, `.editorial-row`, `.editorial-row__arrow`, `.link-underline`, `hero.overline`, `section.index`.
- Produces: `ProjectCard.astro` keeps its filename and existing props plus one new optional `index?: number` (passed by `HomeView.astro` from the featured array order, default `1`) but renders `.editorial-row` markup; `PostRow.astro` keeps its props (`title, href, publishedAt, locale, readingMinutes?, fallbackLocale?`) and adopts the same row grammar. Later tasks consume those row components / class names.

- [ ] **Step 1: Write the failing test**

Append assertions: `HomeView.astro` contains `.display`, `.overline`, `.section-rule`, `.rail-3`, `.content-9`, `"t('hero.overline')"`, `"t('section.index')"`; neither `HomeView.astro`, `ProjectCard.astro` nor `PostRow.astro` contains `rounded`, `bg-accent`, `text-bg`; both row components contain `.editorial-row`; `ui.en['hero.bio'].length < 160` and `ui.zh['hero.bio'].length < 100` (short-thesis rule, spec §5.6).

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL.

- [ ] **Step 3: Rewrite `HomeView.astro` markup**

Keep all imports, data queries (`getCollection`, `sortProjects`, `mergeBilingualPosts`), `featuredProjects`, `latestPosts`, `pillars` array, and `personJsonLd` unchanged. Replace markup: `.section-rule` sections inside `.grid-12` with `.rail-3` overline (`aria-hidden` index + localized `<h2>` label from `section.index` / `section.focusAreas` / `section.featuredProjects` / `section.latestWriting`) and `.content-9` content. Hero: `hero.overline` mono line with `01 /` at the right edge, `.display` headline (`hero.headline`) on two lines, `hero.bio`, then `hero.ctaProjects` / `hero.ctaAbout` / `SITE.github` / `mailto:` as `.link-underline` plain text (no buttons). Focus areas: three hairline-separated lines (number, `pillars.*.title`, `pillars.*.desc`), no cards. Featured projects: `ProjectCard` rows; writing: `PostRow` rows; section headers keep a quiet `viewAll*` text link.

- [ ] **Step 4: Restyle the two row components**

`ProjectCard`: `.editorial-row` anchor with mono `index` (pass a new optional `index?: number` prop, default from call site order — do **not** add an i18n key), title, one-line `summary` in secondary, right-aligned year/category in mono, `.editorial-row__arrow` `↗`; drop stack tag cloud and category pill. `PostRow`: `.editorial-row` anchor, title, then `readingMinutes` + `formatDate` in mono separated by `·`; language-only marker becomes a quiet mono suffix, no bordered badge. Keep all hrefs, `aria`/`time datetime`, and fallback locale logic.

- [ ] **Step 5: Shorten hero copy**

Edit `hero.headline` / `hero.bio` / CTA labels in both locales to the short-thesis rule; keep key names and typed dictionary intact.

- [ ] **Step 6: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add src/components/views/HomeView.astro src/components/astro/ProjectCard.astro src/components/astro/PostRow.astro src/i18n/ui.ts tests/visual-system.test.ts && git commit -m "feat: rebuild home as editorial rows with numbered rail"`

---

### Task 4: Index views and project filter

**Files:**
- Modify: `src/components/views/ProjectsIndexView.astro`, `src/components/views/BlogIndexView.astro`, `src/components/islands/ProjectFilter.tsx`
- Test: `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: `.editorial-row`, `.tab-underline`, `.overline`, `.section-rule`, `.grid-12`, `.rail-3`, `.content-9`.
- Produces: `ProjectFilter` props unchanged (`items: FilterableProject[]`, `labels` object with six keys); filtered rows render the same `.editorial-row` grammar as `ProjectCard.astro`; `?category=` sync and `role="tab"` behavior unchanged.

- [ ] **Step 1: Write the failing test**

Append: `ProjectFilter.tsx` contains `.tab-underline`, `.editorial-row`, `history.replaceState`, `role="tab"`, `aria-selected`, and does **not** contain `rounded-full` or `rounded-xl`; `ProjectsIndexView.astro` and `BlogIndexView.astro` contain `.overline` and `.section-rule`; `BlogIndexView.astro` still contains `groupPostsByYear`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL.

- [ ] **Step 3: Restyle `ProjectFilter.tsx`**

Keep `useState`/`useEffect`, `CATEGORIES`, `selectCategory`, `visible`, and `labels` exactly. Replace the tab container's `flex flex-wrap gap-2` pills with mono `.tab-underline` buttons; replace the `sm:grid-cols-2` card grid with a single stack of `.editorial-row` anchors (mono index, title, summary, category label in mono, `.editorial-row__arrow`), so it matches `ProjectCard.astro`. Empty state stays a quiet muted line.

- [ ] **Step 4: Restyle the two index views**

Both headers: `projects.title` / `blog.title` in `.display`, `projects.subtitle` / `blog.subtitle` in secondary, mono overline with localized label. Blog index keeps `groupPostsByYear` and its `aria-labelledby` sections, but year headings become mono overlines and the list uses `PostRow`. Projects index keeps `ProjectFilter client:load` with unchanged `items`/`labels` mapping. Apply `.grid-12`/`.rail-3`/`.content-9` consistently with Task 3.

- [ ] **Step 5: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add src/components/views/ProjectsIndexView.astro src/components/views/BlogIndexView.astro src/components/islands/ProjectFilter.tsx tests/visual-system.test.ts && git commit -m "feat: align index views and filter with editorial rows"`

---

### Task 5: Prose pages — layout, TOC, detail views, callout

**Files:**
- Modify: `src/layouts/ProseLayout.astro`, `src/components/astro/TableOfContents.astro`, `src/components/astro/Callout.astro`
- Modify: `src/components/views/ProjectDetailView.astro`, `src/components/views/BlogPostView.astro`
- Test: `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: `.grid-12`, `.prose-8`, `.toc-3`, `.overline`, `.display`, `.link-underline`, `.editorial-row`.
- Produces: `ProseLayout` props unchanged (`title, description, locale, headings, backHref, backLabel, ogImage?, alternateHref?, alternateIsFallback?, jsonLd?, notice?, prev?, next?`); its grid becomes `.grid-12` with `article.prose-8` and `TableOfContents.toc-3`; `bindCodeCopyButtons` script retained.

- [ ] **Step 1: Write the failing test**

Append: `ProseLayout.astro` contains `.grid-12`, `.prose-8`, `bindCodeCopyButtons`, `astro:page-load`, and does not contain `rounded-lg`, `xl:grid-cols-[`, `backdrop-blur`; `TableOfContents.astro` contains `.toc-3`, `aria-label`, `xl:block`, `sticky`; `Callout.astro` contains no `bg-accent`, `bg-amber`, `rounded-lg` and uses `--border`; neither detail view contains `rounded-full`, `rounded-xl`, `text-bg`, `bg-accent`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL.

- [ ] **Step 3: Rebuild `ProseLayout.astro` grid and chrome**

Replace `mx-auto grid max-w-[960px] ... xl:grid-cols-[minmax(0,720px)_192px]` with `.grid-12`; `article` gets `.prose-8`; `<TableOfContents>` wrapper/`aside` gets `.toc-3`. Header becomes `.display` title + mono metadata line + hairline; `notice` and prev/next become hairline-bordered plain text bands (no fills, no radii); back link `.link-underline`. Keep all slots, named slot `header`, `notice`, `prev`/`next` logic, copy-button script (update only the button's `className` to square corners / no backdrop blur), and `astro:page-load` binding.

- [ ] **Step 4: Restyle TOC, Callout, and detail views**

`TableOfContents`: mono overline label, hairline-left list, accent marker on active/hover item, no uppercase under `:lang(zh)` (handled by `.overline`), keep `aria-label`, `xl:block`, `sticky`, `no-print`. `Callout`: 2px `--border` left rule, mono label, muted text, no colored backgrounds, no radius; keep `type`/`title` props and `defaultTitles`. `ProjectDetailView` / `BlogPostView`: `.display` `<h1>`, mono metadata, tags as plain text (no `rounded-full` pills), stack/highlights as hairline-separated definition lists, prose content via `ProseLayout` slots, keep all data queries, `jsonLd`, `alternateHref`, `notice`, prev/next and i18n keys.

- [ ] **Step 5: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add src/layouts/ProseLayout.astro src/components/astro/TableOfContents.astro src/components/astro/Callout.astro src/components/views/ProjectDetailView.astro src/components/views/BlogPostView.astro tests/visual-system.test.ts && git commit -m "feat: rebuild article and case-study layouts on the editorial grid"`

---

### Task 6: About view

**Files:**
- Modify: `src/components/views/AboutView.astro`
- Test: `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: `.grid-12`, `.rail-3`, `.content-9`, `.section-rule`, `.overline`, `.display`, `.link-underline`.
- Produces: no new props; existing `locale: Locale` prop and all data arrays (`bioParagraphs`, `timeline`, `stackGroups`) unchanged.

- [ ] **Step 1: Write the failing test**

Append: `AboutView.astro` contains `.grid-12`, `.rail-3`, `.section-rule`, `.display`, `bioParagraphs`, `timeline`, `stackGroups` and no `rounded-xl`, `rounded-lg`, `text-accent`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL.

- [ ] **Step 3: Restyle `AboutView.astro`**

Use `.display` `<h1>` + mono overline; bio as two comfortable paragraphs; `timeline` as a definition-style list with mono periods in `.rail-3` and summaries in `.content-9`; `stackGroups` as plain text columns separated by hairlines; contact links `.link-underline`; keep print button as plain text (`no-print`), all copy arrays, `SITE` links, and JSON-LD/`BaseLayout` props unchanged. Verify `@media print` in `global.css` still hides `header`, `footer`, `.no-print`.

- [ ] **Step 4: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add src/components/views/AboutView.astro tests/visual-system.test.ts && git commit -m "feat: restyle about page as editorial definition lists"`

---

### Task 7: Islands and MDX components

**Files:**
- Modify: `src/components/islands/CommandPalette.tsx`, `src/components/mdx/AgentFlow.tsx`, `src/components/mdx/CodeTabs.tsx`
- Test: `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: `.link-underline`, `.tab-underline`, `.editorial-row`, palette tokens.
- Produces: `CommandPalette` props (`locale`, `alternateHref`, `email`, `labels`) unchanged; `AgentFlow`/`CodeTabs` props unchanged; all keyboard/state logic unchanged.

- [ ] **Step 1: Write the failing test**

Append: `CommandPalette.tsx` still contains `role="dialog"`, `aria-modal`, `data-open-command-palette`, `e.key === 'Escape'`, `ArrowDown`, and no `backdrop-blur`, `rounded-xl`; `CodeTabs.tsx` and `AgentFlow.tsx` contain no `border-accent`, `bg-accent`, `rounded-xl`; `CodeTabs.tsx` contains `role="tab"` (existing ARIA behavior).

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL.

- [ ] **Step 3: Restyle the three components**

Command palette: dialog `--surface` with 1px `--border`, radius `4px`, mono group labels, active row with slim accent bar, no backdrop blur, no rounded-xl; keep backdrop, focus management, key handlers, lazy fetch, and `labels` usage. `CodeTabs`: active tab uses `.tab-underline`, panel uses hairline border with `4px` radius; keep ARIA roles and state. `AgentFlow`: nodes/panels use hairlines and `--surface`, active node marked by 1px accent rule rather than filled accent; keep step/inspection logic and labels.

- [ ] **Step 4: Verify and commit**

Run: `pnpm test tests/visual-system.test.ts` → PASS; `pnpm run check && pnpm test` → PASS.
`git add src/components/islands/CommandPalette.tsx src/components/mdx/AgentFlow.tsx src/components/mdx/CodeTabs.tsx tests/visual-system.test.ts && git commit -m "feat: bring islands and MDX components into the editorial palette"`

---

### Task 8: OG cards

**Files:**
- Modify: `src/lib/og.ts` (`renderOgPng` template only)
- Test: `tests/og.test.ts`, `tests/visual-system.test.ts`

**Interfaces:**
- Consumes: `renderOgPng(opts: OgImageOptions): Promise<Buffer>` — unchanged; `getFonts(includeCjk)` — unchanged (optionally add Instrument Serif `.woff` entry, keeping `FontEntry` type).
- Produces: same PNG contract; `og.test.ts` still asserts `89504e47` header and `>5000` bytes for EN and ZH.

- [ ] **Step 1: Write the failing test**

Append to `tests/visual-system.test.ts`: `read('src/lib/og.ts')` contains `'#F7F5F0'`, `'#191917'`, `'#A6482F'` and does not contain `'#0A0A0B'`, `'#60A5FA'`, `borderRadius: '9999px'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts tests/og.test.ts` → FAIL on the new assertions (PNG tests still pass).

- [ ] **Step 3: Restyle `renderOgPng`'s Satori element**

Warm-paper background `#F7F5F0`, ink `#191917`, secondary `#57564F`, hairline `#E2DED4`, one oxide `#A6482F` accent rule. Top row: mono-style name overline (no blue dot), badge text as mono overline (no pill). Center: large display title (use Instrument Serif `.woff` from Task 1 when available; otherwise Geist Sans 600) and secondary subtitle. Bottom: hairline footer with `new URL(SITE.url).host` + discipline line. Keep `1200×630`, `satori`/`Resvg` calls, `CJK_RE`, `getFonts`, `opts.locale === 'zh' ? 50px : 54px` sizing for CJK parity, and `FontEntry` restrictions.

- [ ] **Step 4: Verify and commit**

Run: `pnpm test tests/og.test.ts tests/visual-system.test.ts` → PASS (including Chinese PNG test); `pnpm run check` → PASS.
`git add src/lib/og.ts tests/og.test.ts tests/visual-system.test.ts && git commit -m "feat: restyle build-time OG cards for the editorial palette"`

---

### Task 9: Whole-site audit and final verification

**Files:**
- Modify: `tests/visual-system.test.ts` (final audit)
- Modify: `README.md` (optional: note display font in the Stack list only)

**Interfaces:**
- Consumes: all earlier tasks.
- Produces: a branch where no old-template vocabulary remains and the full verification baseline passes.

- [ ] **Step 1: Write the failing audit test**

Add a recursive scan of `src/` limited to `.astro`, `.tsx`, `.ts`, `.css` files (exclude `src/content/`) asserting no file contains any of `#2563EB`, `#60A5FA`, `#0A0A0B`, `rounded-full`, `backdrop-blur`, `bg-ink`. Also assert `ui.en`/`ui.zh` key sets remain identical.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/visual-system.test.ts` → FAIL listing remaining offenders.

- [ ] **Step 3: Clean up offenders**

Replace each remaining old-idiom class/color with the Task 1 utilities or palette tokens, without changing behavior. If a hit is functionally required (e.g. a Shiki-generated style), document it in the test's allowlist with a reason rather than silently weakening the assertion.

- [ ] **Step 4: Full verification**

Run: `pnpm run check && pnpm test && pnpm run build` → all pass; confirm `dist/` contains `index.html`, `zh/index.html`, `projects/index.html`, `blog/index.html`, `about/index.html`, `rss.xml`, `zh/rss.xml`, `search-index.en.json`, `search-index.zh.json`, `sitemap-index.xml`, and `/og/*.png` including `zh-home.png`. Start `pnpm preview` and smoke-check `/`, `/zh/`, `/projects/`, `/blog/` via `curl -s` for HTTP 200 and presence of `.shell` / `.display` classes. Manual visual pass by the human partner: desktop 1440px + mobile 390px, light/dark, EN/中文, checking FOUC, CLS, overflow, AA focus rings, `⌘K`, filter, TOC, MDX components.

- [ ] **Step 5: Commit**

`git add tests/visual-system.test.ts README.md src && git commit -m "chore: finish editorial redesign audit and verification"` (include any leftover offender fixes in the same commit).
