# Personal Homepage Rebuild Design (`rodson.github.io`)

- **Date**: 2026-12-15
- **Repository**: `rodson/rodson.github.io` (default branch: `master`)
- **Deployment Target**: GitHub Pages (`https://rodson.github.io`) via GitHub Actions
- **Persona**: Web Full-Stack Developer & AI Agent / AI Application Developer

---

## 1. Goals & Scope

### 1.1 Objectives
Rebuild `rodson.github.io` from scratch, completely discarding the legacy Jekyll/Gulp codebase and content, into a modern, high-performance **Portfolio + Technical Blog (MDX)** site that effectively communicates engineering depth in **Full-Stack Web Development** and **AI Agent / AI Application Engineering**.

### 1.2 Core Decisions
- **Content Model**: Portfolio + Technical Blog authored in MDX.
- **Language Strategy**: Bilingual with English default (`/`) and Chinese mirror (`/zh/`), with graceful fallback for single-language blog posts.
- **Visual Direction**: Editorial Minimalist (Linear / Vercel aesthetic) — strong typographic hierarchy, crisp light & dark themes, restrained motion, optimal long-form reading comfort.
- **Hosting Model**: 100% static output hosted on GitHub Pages, built and deployed automatically via GitHub Actions.
- **OG Sharing**: Build-time generated Open Graph PNG cards (`satori` + `@resvg/resvg-js`).

### 1.3 Non-Goals
- No migration of legacy Jekyll posts, resume markup, or old styling.
- No server-side runtime, database, or live LLM API backend hosted in this repository.
- No third-party analytics trackers or heavy marketing animations.

---

## 2. Technology Stack

| Layer | Choice | Rationale |
| --- | --- | --- |
| Framework | **Astro 5** (Static output) | Zero JS by default for editorial pages, native Content Layer (MDX + Zod), native i18n routing, ideal fit for GitHub Pages. |
| Interactive UI | **React 19** (`@astrojs/react`) | Selective hydration via React Islands (`client:idle` / `client:visible`) for `⌘K` search, project filtering, and interactive AI Agent diagrams inside MDX. |
| Styling | **Tailwind CSS v4** (`@tailwindcss/vite`) | CSS-first `@theme` design tokens, clean light/dark custom properties, zero runtime overhead. |
| Language & Tooling | **TypeScript (strict)** + **pnpm** | Strict compile-time checks across content schemas, i18n keys, and components. |
| Content & Code | **MDX** (`@astrojs/mdx`) + **Shiki** | Dual-theme syntax highlighting (light/dark) at build time with zero client-side highlighter JS. |
| SEO & Feeds | `@astrojs/sitemap`, `@astrojs/rss`, `satori`, `@resvg/resvg-js` | Automated sitemap, per-locale RSS, and crisp build-time OG PNG generation. |
| Verification | `astro check`, `tsc`, **Vitest** | Build-time schema/type checking plus unit tests for routing, fallback, and index logic. |

---

## 3. Information Architecture & Bilingual Routing

### 3.1 Route Map
English is the default locale at root (`/`), and Chinese mirrors the exact route hierarchy under `/zh/`:

| Purpose | English (Default) | Chinese (`/zh/`) |
| --- | --- | --- |
| Home | `/` | `/zh/` |
| Projects Index | `/projects/` | `/zh/projects/` |
| Project Case Study | `/projects/[slug]/` | `/zh/projects/[slug]/` |
| Blog Index | `/blog/` | `/zh/blog/` |
| Blog Post | `/blog/[slug]/` | `/zh/blog/[slug]/` |
| About & Resume | `/about/` | `/zh/about/` |
| RSS Feed | `/rss.xml` | `/zh/rss.xml` |
| Client Search Index | `/search-index.en.json` | `/search-index.zh.json` |
| Build-time OG Cards | `/og/[...slug].png` | `/og/[...slug].png` |
| Not Found | `/404.html` (`src/pages/404.astro`) | Handled by bilingual `404.astro` |

### 3.2 Page Responsibilities
- **Home (`/`, `/zh/`)**:
  - Concise hero: name, role positioning (Web Full-Stack & AI Agent Developer), 2-sentence engineering thesis, and direct links (GitHub, Email, About/Resume).
  - Focus strip: 3 succinct pillars (`AI Agents & Workflows`, `AI Applications`, `Full-Stack Systems`).
  - Featured Projects (3–4 curated entries) linking to full MDX case studies.
  - Latest Writing (4–5 recent posts) with publication date and reading time.
- **Projects (`/projects/`, `/projects/[slug]/`)**:
  - Filterable by domain (`all`, `ai-agent`, `ai-app`, `fullstack`, `open-source`).
  - Case study MDX layout emphasizing problem statement, system/agent architecture, tech stack, measurable outcomes, and live/source links.
- **Blog (`/blog/`, `/blog/[slug]/`)**:
  - Editorial single-column chronological list grouped by year, with optional tag filtering.
  - Article view includes title, date, reading time, tags, sticky desktop Table of Contents (TOC), language alternate notice, copyable code blocks, and previous/next navigation.
- **About (`/about/`)**:
  - Concise bio, engineering principles, stack overview, career/project timeline, print-friendly layout (`@media print`) or resume link, and contact links.

---

## 4. Content Layer & i18n Strategy

### 4.1 Astro 5 Content Collections (`src/content.config.ts`)
Uses Astro 5's Content Layer (`glob()` loader from `astro/loaders`) with strict Zod schemas.

#### `projects` Collection (`src/content/projects/{en,zh}/*.mdx`)
```ts
z.object({
  title: z.string(),
  summary: z.string(),
  locale: z.enum(['en', 'zh']),
  translationKey: z.string(),
  category: z.enum(['ai-agent', 'ai-app', 'fullstack', 'open-source']),
  role: z.string(),
  stack: z.array(z.string()).min(1),
  featured: z.boolean().default(false),
  order: z.number().default(100),
  publishedAt: z.coerce.date(),
  repoUrl: z.string().url().optional(),
  demoUrl: z.string().url().optional(),
  highlights: z.array(z.string()).default([]),
})
```

#### `blog` Collection (`src/content/blog/{en,zh}/*.mdx`)
```ts
z.object({
  title: z.string(),
  description: z.string(),
  locale: z.enum(['en', 'zh']),
  translationKey: z.string(),
  publishedAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
})
```

### 4.2 Bilingual Fallback & Parity Rules
1. **Core Pages & Projects**: Always authored in both `en` and `zh` so core portfolio navigation is 100% seamless in both languages.
2. **Blog Posts (Low-Friction Writing)**:
   - Translated pairs share the same `translationKey`. Switching language on a translated post navigates directly to its paired URL (`/blog/foo/` <-> `/zh/blog/foo/`).
   - If a post exists only in one language, switching language on that post navigates gracefully to the target locale's `/blog/` index (and the language toggle tooltip/label indicates the alternate language version is unavailable).
   - On `/blog/` and `/zh/blog/`, posts matching the active locale are listed first; single-language posts from the other locale can optionally be excluded or clearly badged (`EN` / `中文`) — **decision**: list active-locale posts by default, and append untranslated posts from the other locale with an explicit language pill (`EN only` / `仅中文`) sorted chronologically so visitors never miss technical writing regardless of locale.
3. **UI Dictionary (`src/i18n/ui.ts`)**:
   - Strongly typed `Record<Locale, Record<UiKey, string>>` where `en` defines the canonical key set (`type UiKey = keyof typeof ui.en`), so TypeScript fails compilation if `zh` misses any UI string.

---

## 5. Visual System & Editorial Design

### 5.1 Design Tokens (`src/styles/global.css`)
Defined via Tailwind CSS v4 `@theme` and semantic CSS variables on `:root` and `:root.dark`:

- **Light Mode**:
  - Background: `#FAFAFA`, Elevated surface: `#FFFFFF`
  - Primary text: `#111113`, Secondary text: `#52525B`, Muted text: `#71717A`
  - Hairline border: `#E4E4E7`
  - Accent: `#2563EB` (subtle cobalt reserved for focus rings, active nav/filter indicators, and links)
- **Dark Mode**:
  - Background: `#0A0A0B`, Elevated surface: `#121215`
  - Primary text: `#F4F4F5`, Secondary text: `#A1A1AA`, Muted text: `#71717A`
  - Hairline border: `#27272A`
  - Accent: `#60A5FA`

### 5.2 Zero-FOUC Theme Management
- An inline `<script is:inline>` in `BaseLayout.astro` `<head>` synchronously resolves `localStorage.getItem('theme')` or `window.matchMedia('(prefers-color-scheme: dark)')` and toggles `document.documentElement.classList` before first paint.
- An `astro:after-swap` listener re-applies the active theme class across Astro `<ClientRouter />` navigations so view transitions never flash.

### 5.3 Typography & CJK Optimization
- **Latin UI & Headings**: Self-hosted `@fontsource/geist-sans` bundled locally — zero external Google Fonts requests, fast and reliable globally including mainland China.
- **Monospace**: Self-hosted `@fontsource/geist-mono` for code blocks, inline code, timestamps, and metadata labels.
- **Chinese Body & Headings**: Curated system font stack (`"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`) avoiding multi-megabyte client CJK webfont downloads. Under `:lang(zh)`, prose uses `line-height: 1.85` and slightly refined paragraph spacing for comfortable Chinese long-form reading.
- **Column Rhythm**: Standard editorial container `max-w-[720px]` for home, blog index, and prose; `max-w-[960px]` for project grids and wide architecture showcases.

---

## 6. Component Architecture & React Islands

### 6.1 Directory Layout
```text
src/
├── content.config.ts
├── content/
│   ├── projects/{en,zh}/*.mdx
│   └── blog/{en,zh}/*.mdx
├── i18n/
│   ├── ui.ts              # Typed EN/ZH UI copy
│   └── utils.ts           # Locale detection, alternate path resolution
├── lib/
│   ├── content.ts         # Collection querying, sorting, bilingual merging
│   ├── reading-time.ts    # Mixed EN/CJK word & character reading time
│   ├── search.ts          # Build-time search index serializer
│   └── og.ts              # Satori + Resvg OG PNG generator
├── layouts/
│   ├── BaseLayout.astro   # HTML shell, SEO/OG, theme script, ClientRouter, Header/Footer
│   └── ProseLayout.astro  # MDX article/project chrome, metadata, sticky TOC, prev/next
├── components/
│   ├── views/             # Shared locale-aware page views used by both EN & ZH routes
│   │   ├── HomeView.astro
│   │   ├── ProjectsIndexView.astro
│   │   ├── ProjectDetailView.astro
│   │   ├── BlogIndexView.astro
│   │   ├── BlogPostView.astro
│   │   └── AboutView.astro
│   ├── astro/             # 0 KB client JS static components
│   │   ├── Header.astro
│   │   ├── Footer.astro
│   │   ├── ThemeToggle.astro
│   │   ├── LanguageSwitcher.astro
│   │   ├── ProjectCard.astro
│   │   ├── PostRow.astro
│   │   ├── TableOfContents.astro
│   │   └── Callout.astro
│   ├── islands/           # Selectively hydrated React components
│   │   ├── CommandPalette.tsx
│   │   └── ProjectFilter.tsx
│   └── mdx/               # Reusable interactive MDX storytelling components
│       ├── AgentFlow.tsx
│       └── CodeTabs.tsx
├── pages/
│   ├── index.astro
│   ├── about.astro
│   ├── 404.astro
│   ├── rss.xml.ts
│   ├── search-index.en.json.ts
│   ├── search-index.zh.json.ts
│   ├── projects/
│   │   ├── index.astro
│   │   └── [slug].astro
│   ├── blog/
│   │   ├── index.astro
│   │   └── [slug].astro
│   ├── og/
│   │   └── [...slug].png.ts
│   └── zh/                # Mirror of EN pages delegating to shared page components
│       ├── index.astro
│       ├── about.astro
│       ├── rss.xml.ts
│       ├── projects/
│       │   ├── index.astro
│       │   └── [slug].astro
│       └── blog/
│           ├── index.astro
│           └── [slug].astro
└── styles/
    └── global.css
```

### 6.2 Island Responsibilities & Hydration Strategy
1. **`CommandPalette.tsx` (`client:idle`)**:
   - Triggered by `⌘K` / `Ctrl+K` or the Header search icon.
   - Lazily fetches `/search-index.{locale}.json` on first open (zero network cost until used).
   - Supports instant keyboard navigation (`↑`, `↓`, `Enter`, `Esc`) across projects, blog posts, and quick commands (toggle theme, switch EN/ZH, copy email).
2. **`ProjectFilter.tsx` (`client:load` on `/projects/` only)**:
   - Interactive category pills (`All`, `AI Agent`, `AI App`, `Full-Stack`, `Open Source`) filtering serialized project summaries and syncing `?category=` in the URL.
3. **`AgentFlow.tsx` (`client:visible` inside MDX)**:
   - Interactive step-by-step AI Agent workflow diagram (e.g., `User Goal` → `Planner` → `Tool Call` → `Observation` → `Synthesis`). Clicking any node inspects its structured input/output/latency trace in a clean panel — ideal for showcasing Agent architecture without screenshots going stale.
4. **`CodeTabs.tsx` (`client:visible` inside MDX)**:
   - Lightweight tabbed code/config switcher (e.g., `TypeScript` / `Python`, or `Before` / `After`) with accessible ARIA tab roles.

*Note on ThemeToggle*: Implemented as a minimal inline script inside `ThemeToggle.astro` (no React hydration needed for a simple button).

---

## 7. Build-Time SEO, OG Images & Feeds

### 7.1 Metadata & Structured Data
- `BaseLayout.astro` renders `<link rel="canonical">`, bilingual `<link rel="alternate" hreflang="en|zh-CN|x-default">`, Open Graph (`og:title`, `og:description`, `og:image`, `og:type`), Twitter Card (`summary_large_image`), and JSON-LD (`Person` on home/about, `BlogPosting` on articles).

### 7.2 Build-Time OG Image Generation (`src/lib/og.ts` & `src/pages/og/[...slug].png.ts`)
- Generates `1200×630` editorial PNG cards at build time using `satori` + `@resvg/resvg-js` for home, projects, and blog posts.
- **CJK Rendering Detail**: Because `satori` runs solely in Node.js during `astro build` (never shipped to the browser) and requires TTF/OTF/WOFF1 (not WOFF2), `src/lib/og.ts` loads `.woff` font files from `@fontsource/geist-sans` (Latin) and `@fontsource/noto-sans-sc` (CJK) directly from `node_modules` via `fs.readFileSync` so both English and Chinese titles render cleanly without missing glyphs.

### 7.3 Feeds & Discovery
- `/rss.xml` (English posts) and `/zh/rss.xml` (Chinese posts) generated via `@astrojs/rss`.
- `@astrojs/sitemap` configured with `site: 'https://rodson.github.io'` and i18n locale mapping.
- `public/robots.txt` pointing to `https://rodson.github.io/sitemap-index.xml`.

---

## 8. Repository Cleanup, Starter Content & CI/CD

### 8.1 Legacy Cleanup
Remove all legacy Jekyll/Gulp files from the workspace (`_config.yml`, `_includes/`, `_layouts/`, `_posts/`, `_sass/`, `assets/`, `css/`, `resume/`, `about.md`, `feed.xml`, `index.html`, old `favicon.ico` replaced by clean SVG/ICO favicon). Legacy history remains intact in Git history.

### 8.2 Starter Showcase Content
Provide clean, realistic, ready-to-customize template MDX files (no legacy content carried over):
- **3 bilingual project templates** (`en` + `zh`):
  1. Multi-Agent Research & Coding Orchestrator (`ai-agent`, featured)
  2. Full-Stack AI Knowledge Copilot (`ai-app`, featured)
  3. High-Throughput Real-Time Collaborative Web Platform (`fullstack`, featured)
- **2 bilingual technical blog templates** (`en` + `zh`) demonstrating Shiki dual-theme code blocks, `<Callout />`, `<CodeTabs />`, `<AgentFlow />`, and TOC generation, plus 1 single-language post demonstrating graceful bilingual fallback.

### 8.3 GitHub Actions Deployment (`.github/workflows/deploy.yml`)
```yaml
on:
  push:
    branches: [master]
  workflow_dispatch:
```
- **Permissions**: `contents: read`, `pages: write`, `id-token: write`.
- **Concurrency**: `group: pages`, `cancel-in-progress: false`.
- **Job 1 (`build`)**:
  1. `actions/checkout@v4`
  2. `pnpm/action-setup@v4` + `actions/setup-node@v4` (Node 22, pnpm cache)
  3. `pnpm install --frozen-lockfile`
  4. `pnpm run check` (`astro check`) and `pnpm test` (`vitest run`)
  5. `pnpm run build`
  6. `actions/upload-pages-artifact@v3` (`path: ./dist`)
- **Job 2 (`deploy`)**:
  - `actions/deploy-pages@v4` targeting `github-pages` environment.
- **One-Time GitHub Repository Setting**: Under **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.

---

## 9. Error Handling, Accessibility & Verification

### 9.1 Error Handling & Resilience
- **Build-Time Guards**: Invalid MDX frontmatter fails immediately via Zod; missing i18n keys fail via TypeScript; broken OG generation fails the build rather than deploying broken social cards.
- **Runtime Guards**: Custom bilingual `404.astro` with navigation back to `/` and `/zh/`; `CommandPalette` handles fetch errors cleanly with an inline retry/fallback state; reading-time calculation handles both English word counts and CJK character counts accurately.

### 9.2 Accessibility
- Semantic HTML landmarks (`<header>`, `<main>`, `<nav>`, `<article>`, `<footer>`), skip-to-content link, visible focus rings, keyboard-accessible `CommandPalette` dialog with focus management, and `@media (prefers-reduced-motion: reduce)` honoring user motion preferences.

### 9.3 Verification Plan
Before considering the rebuild complete:
1. `pnpm run check` passes with 0 Astro/TypeScript errors.
2. `pnpm test` (`vitest run`) passes unit tests covering:
   - `src/i18n/utils.ts` (locale detection, alternate URL generation, missing-translation fallback)
   - `src/lib/reading-time.ts` (English, Chinese, mixed MDX content)
   - `src/lib/content.ts` (draft filtering, featured sorting, bilingual blog merging)
3. `pnpm run build` succeeds and emits expected HTML routes, `/rss.xml`, `/zh/rss.xml`, `/search-index.{en,zh}.json`, `sitemap-index.xml`, and valid `/og/*.png` images (including Chinese characters).
4. Local preview verification across desktop & mobile viewports, Light & Dark modes (zero FOUC), EN/ZH switching, `⌘K` Command Palette, `/projects` filter, and MDX `<AgentFlow />` interaction.
