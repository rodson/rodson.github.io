# Quiet Editorial Redesign — `rodson.github.io`

- **Date**: 2026-12-17
- **Branch**: `feat/astro-rebuild`
- **Scope**: full-site visual & interaction system redesign (not a rewrite of the application)

---

## 1. Intent & Why

The current site is technically complete but visually reads as a **SaaS starter template**, not as the work of a person with taste. Its distinguishing marks — cobalt blue accent, rounded cards, pill badges, status dot, a border between every section, a sticky blurred header crowded with six controls, uniformly weighted sections — are the vocabulary of a 2024 developer dashboard. Every element competes equally, so nothing feels authored.

The human partner asked for 简洁、高级、有品位 ("simple, premium, tasteful") and delegated the aesthetic judgment to the designer. The professional diagnosis: the fix is **subtraction plus hierarchy**, not new decoration. Premium feel comes from a confident typographic voice, a strict grid, generous and uneven whitespace, hairlines instead of boxes, and interaction that is felt rather than seen.

**Success looks like**: a visitor can tell within two seconds that this is a considered personal site; the work and writing are the loudest things on the page; no element is recognizable as a framework default. It still loads instantly, works in both languages, both themes, on a phone, and with a keyboard.

## 2. Goals, Non-Goals, Anti-Goals

**Goals**
- Establish one coherent design system (color, type scale, spacing rhythm, grid, motion) in `src/styles/global.css`, consumed everywhere via tokens.
- Replace the card/pill/box language with editorial rows, hairlines, mono overlines, and a numbered metadata rail.
- Give display typography real character while keeping long-form bilingual reading comfortable.
- Restyle every surface consistently: header, footer, six views, shared components, React islands, MDX components, 404, and build-time OG cards.
- Keep all existing functionality, content, routes, i18n behavior, SEO metadata, feeds, and CI behavior intact.

**Non-goals**
- No framework, build-tool, or content-model change. No new pages or routes.
- No new client-side animation library, no scroll-jacking, no parallax, no reveal-on-scroll.
- No analytics, no imagery/illustration library, no third-party web fonts at runtime.
- No rewrite of `CommandPalette` / `ProjectFilter` logic — only their presentation.

**Anti-goals (would count as failure even if the site works)**
- Looks like another AI-generated minimal portfolio (glass blur, gradients, glow, neon accent, animated grain).
- Warm-paper palette with visible "cards" still sitting on it (hybrid of the two idioms).
- Decorative color beyond ~1% of pixels; accent used as branding rather than as a state signal.
- Losing WCAG AA text contrast, visible focus, reduced-motion support, or the zero-FOUC theme behavior.
- English looks designed while Chinese looks like a fallback (or vice versa).

## 3. Constraints

- Astro 5 static output, Tailwind CSS v4 `@theme` tokens, React 19 islands, `ClientRouter` view transitions, self-hosted `@fontsource` fonts. Reuse all of this.
- Chinese body text must avoid multi-megabyte webfonts: system CJK stack (`PingFang SC`, `Hiragino Sans GB`, `Microsoft YaHei`, `Noto Sans CJK SC`). OG generation uses `@fontsource/noto-sans-sc` `.woff` in Node only; keep that mechanism.
- `src/i18n/ui.ts` is a strongly typed `Record<Locale, Record<UiKey, string>>`; any new UI string must be added to **both** locales or compilation fails.
- Existing unit tests (`tests/`) and `astro check` must pass unchanged; verification commands are `pnpm run check && pnpm test && pnpm run build`.
- `ProjectFilter.tsx` duplicates card markup in JSX with Tailwind classes — restyling only Astro components would leave a visible seam; treat it as part of the system.
- Satori OG cards need inline styles and only TTF/OTF/WOFF1 fonts; a new display font must have an available `.woff` file in `node_modules` or the OG card keeps Geist Sans.
- No CLS: any newly self-hosted display font uses `font-display: swap` with a size-adjusted fallback stack.

## 4. Approaches Considered

| # | Approach | What it trades off | Verdict |
| --- | --- | --- | --- |
| 1 | **Refine the current minimalism**: keep Geist + blue, remove cards, enlarge type | Smallest diff and lowest risk, but the underlying grid, chrome, and idiom remain; still reads "Vercel template". Does not reach the requested leap in taste. | Rejected |
| 2 | **Cold Swiss / constructivist**: strict black-and-white grid, huge grotesk numerals, rules as structure | Excellent craft and rigor, but institutional and cold; large grotesk numerals with CJK headlines are awkward, and it reads like an agency landing page rather than a person. | Rejected as the primary direction; its grid discipline is adopted |
| 3 | **Quiet editorial**: warm paper + near-black ink + one restrained accent, serif display with neutral grotesk body and mono metadata, asymmetric 12-column grid with a numbered rail, hairline rows instead of cards | Highest taste ceiling, carries bilingual long-form naturally, clearly personal rather than product-like. Costs: most component files touched, both themes must be retuned, OG cards need restyling, CJK display fallback needs care. | **Chosen** |
| — | Terminal-native / black monospace | Strong hacker signaling, but hostile to long-form bilingual reading and to "premium" in the requested sense. | Dropped early |

The user delegated the aesthetic call ("你以专业的角度判断"); approach 3 was selected on that basis, with approach 2's grid discipline folded in.

## 5. The Design

### 5.1 Color — two separately tuned palettes, not an inversion

`global.css` `:root` / `:root.dark` semantic variables, exposed through Tailwind `@theme` under the **existing** token names (`bg`, `surface`, `ink`, `ink-secondary`, `ink-muted`, `line`, `accent`) so component class names keep compiling.

| Token | Light (warm paper) | Dark (warm charcoal) |
| --- | --- | --- |
| `--bg` | `#F7F5F0` | `#151512` |
| `--surface` | `#FCFBF8` (rarely used) | `#1D1D19` |
| `--text` | `#191917` | `#EFECE4` |
| `--text-secondary` | `#57564F` | `#A9A69C` |
| `--text-muted` | `#6E6B63` | `#8B887E` |
| `--border` | `#E2DED4` | `#2C2C26` |
| `--accent` | `#A6482F` (oxide) | `#D98A6A` |

Accent is reserved for link hover/underline, active nav marker, focus ring, and selection — never a filled block, dot, or badge. Contrast for normal text (WCAG AA): light muted `4.9:1` on `--bg` / `5.2:1` on `--surface`; dark muted `5.2:1` on `--bg` / `4.8:1` on `--surface`; light accent `5.4:1`; dark accent `>7:1`. The muted values were deliberately darkened/lightened from an earlier draft (`#8A877E` / `#74736B`, only 3.3–3.8:1) that would have broken the AA anti-goal — a designer call made during the builder check. `::selection` uses a soft accent mix. Shiki dual-theme switching stays as-is; code block chrome moves to `--border` / `--surface` with square-ish corners.

### 5.2 Type — three voices, strict roles

- **Display (Latin)**: self-hosted `@fontsource/instrument-serif` (400 + italic), used only for hero headline, page `<h1>`s, and the footer sign-off. Large, tight, humanist: `clamp(2.75rem, 6vw, 4.5rem)`, `line-height: 1.06`, `letter-spacing: -0.02em`. If the package cannot be installed, fall back to a curated system serif stack — recorded as a builder call in §8.
- **Display (Chinese)**: system serif stack `"Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif` via `:lang(zh)` selector on display elements, slightly looser leading (1.25). No CJK webfont download. Builder must verify acceptable rendering on macOS; if ugly on other platforms, use the grotesk CJK stack with heavier weight and wider tracking instead — an explicitly delegated visual call.
- **Body / UI**: existing self-hosted Geist Sans + CJK system stack. Body `1.0625rem / 1.75`; `:lang(zh)` `1.9` with `letter-spacing: 0.01em`.
- **Metadata**: existing Geist Mono, `0.6875–0.75rem`, uppercase with `letter-spacing: 0.14–0.18em` for overlines; dates, indexes, categories, reading time, TOC labels, section numbers. Uppercase/tracking applies to Latin only; under `:lang(zh)` overlines use the CJK system stack with `letter-spacing: 0.06–0.08em`, no `text-transform`, so Chinese labels look authored rather than like a font fallback.
- Scale for rows/list titles: `1.25rem`, weight 500, slight negative tracking. Section overlines are *not* headings in the visual hierarchy; the semantic `<h2>` holds the **localized** label (new typed keys in both `en` and `zh`), while the numeric index (`02 /`) is an `aria-hidden` mono span in the rail. Overlines are localized UI strings, not English-only decoration.

### 5.3 Grid & rhythm

- **One universal container** for every page: outer `max-width: 1120px`, horizontal padding `24px` mobile / `40px` desktop, 12-column CSS grid, `gap: 24px` mobile / `32px` desktop. The current `wide` prop (`740px` vs `960px` in `BaseLayout.astro`, `Header.astro`, `Footer.astro`, `ProseLayout.astro`) is removed and all four surfaces plus the six views align to the same container and hairlines. Header/footer/main all use this container so section rules line up edge-to-edge — this is the single structural change that makes "one coherent grid" real. At 1120px the column width is ~57px, so a 3-column rail is ~236px and content cols 4–12 are ~772px.
- **Metadata rail** = columns 1–3 (mono section number + localized label, e.g. `02 / SELECTED WORK`); **content** = columns 4–12 on index/home/about views. On mobile they collapse into one column with the overline above the content.
- **Prose pages opt out of the left rail** (`ProseLayout.astro`, and the project-detail/article views that use it): inside the same 1120px outer container, the article spans columns 1–8 (~683px, the intended prose cap) and the sticky TOC spans columns 10–12 (~236px) at `xl` and above, hairline-left, mono, no box. Below `xl` the TOC collapses into the existing mobile treatment. There is no third column and no 720px+192px nested grid.
- Section separator: a single `1px` `--border` hairline at the top, then `padding-block: clamp(3.5rem, 7vw, 6rem)`. Uneven spacing is intentional: hero gets the largest air, writing list the least.
- No shadows, no gradients, no glass blur, no colored fills for chrome. Corner radii: `0` for rows and rules, `≤4px` only for code blocks, buttons, and the command palette dialog.

### 5.4 Components & pages (what the visitor sees)

**Header** (`Header.astro`, `ThemeToggle.astro`, `LanguageSwitcher.astro`): non-sticky, no border, no blur, solid `--bg`, ~64px tall. Wordmark `Rodson` in mono or tracked grotesk (no accent dot). Nav as three plain text links with a hairline underline that grows on hover and a persistent 1px accent underline for the active page. Utility cluster (`EN/中文`, theme icon, `⌘K`) as icon-less text / mono, separated by a single hairline; no bordered buttons or pills. On mobile keep only `⌘K` + language + theme in the cluster and let nav wrap to a second quiet line.

**Hero** (`HomeView.astro`): mono overline with role, e.g. `FULL-STACK & AI AGENT ENGINEER` and `01 / INDEX` at the right edge; display headline on two lines; two sentences of thesis in `--text-secondary`; contact/about links as underlined plain text with `↗` on external. No role pill, no status dot, no filled CTA button.

**Focus areas**: the three pillar cards become a single hairline-separated three-line list in the content column (number, title, one-line description), or one compact sentence — no boxes, no `01/02/03` card badges.

**Featured projects / writing**: numbered editorial rows. `ProjectCard.astro` (keep filename to avoid import churn) becomes a row: `01` mono index, title, one-line summary on a second quiet line, right-aligned year/category in mono, `↗` revealed on hover with a 2–4px translate. `PostRow.astro` adopts the same row grammar: title, then `6 min · 12.06.26` in mono. All rows separated by hairlines; no category pills, no stack tag clouds, no card fills. Section header is the rail overline plus a quiet `All projects →` text link on the right.

**Projects index**: `ProjectsIndexView.astro` header follows the display/overline pattern. `ProjectFilter.tsx` category controls become plain mono text tabs with an accent underline for the active tab (no `rounded-full` pills); filtered results use the same row component markup as the home page so the two views are visually identical. Keep `role="tab"`/`aria-selected`, `?category=` URL sync, and `client:load` unchanged.

**Blog index**: year grouping as a mono overline in the rail, rows below; `EN only` / `仅中文` become a quiet mono suffix rather than a bordered badge.

**Article / project detail** (`ProseLayout.astro`, `ProjectDetailView.astro`, `BlogPostView.astro`, `TableOfContents.astro`, `Callout.astro`): display `<h1>`, mono metadata line (date · reading time · tags as plain text), hairline under the header, comfortable prose. Headings use the grotesk (not display serif) to keep long-form scanning crisp. Notice and prev/next become hairline-bordered plain text bands, not rounded cards. Code blocks keep Shiki + copy button, but with square corners and border token. `Callout` uses a 2px `--accent`-free left rule in `--border` with muted text. TOC becomes a rail list of mono links with an accent marker on the active item.

**About** (`AboutView.astro`): same grid; bio as two large-ish paragraphs, timeline as a definition-style list with mono periods in the rail column, stack groups as plain text columns separated by hairlines; print stylesheet preserved and retuned to the new palette.

**Footer**: a quiet editorial sign-off — one display-serif line (e.g. `Let's build something reliable.`) with the email as a large underlined link, then a single hairline and a mono line with `© 2026 Rodson`, GitHub / X / RSS as text links. No "Built with Astro, React & Tailwind CSS" tech-stack credit (template-smelling); the existing `footer.rights` key may be reused with new copy in both locales or left unused.

**404 / CommandPalette / MDX components**: adopt the same tokens, hairlines, square-ish corners, mono labels, and accent-only-for-states. `CommandPalette.tsx` overlay keeps its backdrop and keyboard behavior; dialog surface becomes `--surface` with a 1px `--border`, mono group labels, active row with a slim accent bar. `AgentFlow.tsx` / `CodeTabs.tsx` keep their interaction but lose rounded boxes and blue accents.

### 5.5 Interaction & motion

- Links: underline grows from left (`transform: scaleX` on a pseudo-element, `180ms ease`), accent on hover. Focus-visible: 2px accent outline, 2px offset — unchanged semantics, new color.
- Rows: `↗` opacity 0→1 and 2–4px horizontal translate on hover/focus-within; no background fill changes.
- Theme/language toggles: color/opacity crossfade only.
- Existing `ClientRouter` view transitions: add one restrained crossfade for `<main>` so navigation feels composed; no slide/zoom.
- `@media (prefers-reduced-motion: reduce)` remains authoritative, extended to the new transitions.
- Header is deliberately non-sticky; no scroll listener, no hide-on-scroll JS.

### 5.6 Copy

Taste extends to words. Shorten the hero thesis and section labels; remove marketing-ish buzzword stacking where it appears in UI strings. Section labels become numbered mono overlines (`01 / INDEX`, `02 / SELECTED WORK`, `03 / WRITING`, etc.), with **localized labels** in Chinese (`01 / 索引`, `02 / 精选项目`, `03 / 文章` as decided in §5.2). Every changed string is edited in **both** `en` and `zh` in `src/i18n/ui.ts`, preserving the typed key set. Markdown/MDX content files are not rewritten.

### 5.7 OG cards

`src/lib/og.ts` restyled to the editorial palette: warm paper background (or warm charcoal for a consistent brand card), near-black ink, mono overline for name/section, large display title, hairline footer with host + discipline, one small oxide accent rule. Remove the blue dot and the pill badge; badge text, when present, becomes a mono overline. Keep `1200×630`, the CJK font-loading mechanism, `getStaticPaths`-driven routes, and the `og.test.ts` expectations (adjust the test only if it asserts exact style values).

## 6. What Does NOT Change

Routing and **page-level data/route logic** (the `getStaticPaths`, collection queries, locale delegation in `src/pages/`) do not change. Presentation markup inside a page file **is** in scope: `src/pages/404.astro` contains inline `rounded-lg bg-ink` / `border-line bg-surface` buttons and must be restyled to the editorial idiom, otherwise §5.4 and §7 step 5 cannot be satisfied. The `wide` prop removal in §5.3 is likewise a layout-only change to `BaseLayout.astro` and its callers, not a route change.

Content collections & schemas, MDX content, `src/lib/content.ts`, `src/lib/reading-time.ts`, `src/lib/search.ts`, `src/i18n/utils.ts`, `astro.config.mjs`, RSS/sitemap/search-index endpoints, `ClientRouter` + zero-FOUC theme script, SEO/JSON-LD/hreflang logic, command palette & filter **behavior**, `AgentFlow`/`CodeTabs` **behavior**, test fixtures, CI workflow, deployment target.

## 7. Verification

1. `pnpm run check` — 0 Astro/TypeScript errors (including the typed i18n dictionary).
2. `pnpm test` — all existing Vitest suites still pass; update `tests/og.test.ts` only if it asserts exact OG style constants.
3. `pnpm run build` — succeeds; all EN/ZH HTML routes, `/rss.xml`, `/zh/rss.xml`, `/search-index.{en,zh}.json`, `sitemap-index.xml`, and valid `/og/*.png` (including Chinese titles) still emitted.
4. Visual pass in local preview: home, projects index, project detail, blog index, article, about, 404 — desktop 1440px and mobile 390px, light & dark, EN & 中文. Check: no FOUC, no CLS from the display font, no horizontal overflow, hairlines align to the grid, all text meets AA contrast, keyboard focus visible, `⌘K`, filter, TOC, and MDX components still work with the new palette.
5. Confirm no blue (`#2563EB` / `#60A5FA`), `rounded-full` pills, or `backdrop-blur` chrome remain in `src/` except where functionally required.

## 8. Left to the Builder (professional calls recorded here)

- Exact package/version for the Latin display serif and whether it can be added offline; fallback stack if not.
- Final Chinese display treatment (system serif vs. weighted grotesk) after checking macOS/Windows rendering.
- Precise per-section spacing values within the stated clamp range and the mobile header wrapping pattern.
- Whether to rename `ProjectCard.astro` to `ProjectRow.astro` (default: keep the filename, change the markup).
- Exact copy edits in `ui.ts`, as long as the numbered-overline and short-thesis rules in §5.6 are honored and both locales stay in sync.
- Whether OG cards use the light or dark palette (default: warm paper, matching the site's default light theme).

## 9. Calls Made During the Builder Check

These were ambiguous in the first draft and are now settled in §5 by the designer, not left to the builder:

1. **One universal 1120px / 12-column container**, `wide` removed; prose pages opt out of the left rail (article cols 1–8, TOC cols 10–12). This resolves the "two grids" and the 680px-prose-plus-192px-TOC conflict without a three-column rebuild.
2. **Muted tokens retuned for AA** (`#6E6B63` / `#8B887E`) — the draft values were a contrast regression.
3. **`src/pages/404.astro` presentation is editable**; §6 protects routing and data logic only.
4. **Overlines are localized typed UI strings**, with CJK-specific tracking and no uppercase transform; the numeric index is `aria-hidden` mono.
5. **Email / footer sign-off — resolved**: no real address was supplied, so `SITE.email` stays untouched (it is a placeholder). The footer keeps the display-serif sign-off, but the focal underlined link is `Get in touch` → GitHub (with About as a secondary text link); the email is demoted to a quiet mono line in the footer metadata, and the `⌘K` copy-email action stays in sync with the same `SITE.email` value. No site-config content change.
