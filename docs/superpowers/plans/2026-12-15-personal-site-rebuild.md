# Personal Homepage Rebuild (`rodson.github.io`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `rodson.github.io` from scratch into a bilingual (EN default `/`, ZH `/zh/`) Editorial Minimalist Portfolio + MDX Technical Blog using Astro 5, React 19 Islands, Tailwind CSS v4, build-time OG PNG generation, and GitHub Actions deployment to GitHub Pages.

**Architecture:** Clean Astro 5 static site powered by Astro Content Layer (`src/content.config.ts`) with strict Zod schemas for `projects` and `blog`. Locale-agnostic page views live in `src/components/views/` and are rendered by thin EN (`src/pages/`) and ZH (`src/pages/zh/`) route wrappers to eliminate duplication. Zero-JS `.astro` components handle editorial chrome while selectively hydrated React Islands handle `⌘K` search, project filtering, and interactive MDX AI Agent workflow diagrams.

**Tech Stack:** Astro 5, React 19 (`@astrojs/react`), Tailwind CSS v4 (`@tailwindcss/vite`), MDX (`@astrojs/mdx`), Shiki (dual light/dark themes), `@fontsource/geist-sans`, `@fontsource/geist-mono`, `@fontsource/noto-sans-sc` (build-time OG only), `@astrojs/sitemap`, `@astrojs/rss`, `satori`, `@resvg/resvg-js`, Vitest, TypeScript (strict), pnpm 12, Node 22.

## Global Constraints

- Repository: `/Users/rodson/rodson/rodson.github.io`, default branch `master`, deployment URL `https://rodson.github.io`.
- Completely ignore and remove all legacy Jekyll/Gulp code and content (`_config.yml`, `_includes/`, `_layouts/`, `_posts/`, `_sass/`, `assets/`, `css/`, `resume/`, `about.md`, `feed.xml`, `index.html`, legacy `favicon.ico`).
- Locales: `'en'` (default at `/`) and `'zh'` (prefixed at `/zh/`). Single-language blog posts appear in both blog indexes with an explicit language pill (`EN only` / `仅中文`), and switching language on an untranslated post falls back gracefully to the target locale's `/blog/` index.
- Editorial Minimalist visual tokens: Light (`#FAFAFA` bg, `#FFFFFF` surface, `#111113` text, `#52525B` secondary, `#71717A` muted, `#E4E4E7` border, `#2563EB` accent) and Dark (`#0A0A0B` bg, `#121215` surface, `#F4F4F5` text, `#A1A1AA` secondary, `#71717A` muted, `#27272A` border, `#60A5FA` accent), with zero-FOUC inline theme script and `astro:after-swap` persistence.
- Client typography: Self-hosted `@fontsource/geist-sans` and `@fontsource/geist-mono` for Latin/code; system CJK font stack (`"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`) with `:lang(zh)` line-height `1.85`. Never ship CJK webfont files to the browser.
- Build-time OG PNGs (`1200×630`) via `satori` + `@resvg/resvg-js` using `.woff` fonts loaded in Node from `node_modules` (`@fontsource/geist-sans` + `@fontsource/noto-sans-sc`).
- All verification gates must pass before completion: `pnpm run check`, `pnpm test`, `pnpm run build`, plus local preview verification.

---

### Task 1: Repository Cleanup & Astro 5 Foundation

**Files:**
- Delete: `_config.yml`, `_includes/`, `_layouts/`, `_posts/`, `_sass/`, `assets/`, `css/`, `resume/`, `about.md`, `feed.xml`, `index.html`, `favicon.ico`
- Create: `package.json`, `tsconfig.json`, `astro.config.mjs`, `vitest.config.ts`, `src/styles/global.css`, `public/favicon.svg`, `public/robots.txt`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: none (fresh project scaffold)
- Produces:
  - pnpm scripts: `dev`, `build`, `preview`, `check` (`astro check`), `test` (`vitest run`)
  - Design token CSS classes and variables in `src/styles/global.css` (`--bg`, `--surface`, `--text`, `--text-secondary`, `--text-muted`, `--border`, `--accent`, `.dark`)
  - Astro config with `site: 'https://rodson.github.io'`, `i18n`, MDX + Shiki dual themes (`github-light` / `github-dark`), React, Sitemap, Tailwind CSS v4 Vite plugin.

- [ ] **Step 1: Remove legacy Jekyll and Gulp files**

Run:
```bash
git rm -rf _config.yml _includes _layouts _posts _sass assets css resume about.md feed.xml index.html favicon.ico
```
Expected: All legacy Jekyll/Gulp files staged for deletion while `docs/` and `README.md` remain untouched.

- [ ] **Step 2: Create `package.json`, `tsconfig.json`, `astro.config.mjs`, `vitest.config.ts`, and update `.gitignore`**

Write `package.json`:
```json
{
  "name": "rodson-github-io",
  "type": "module",
  "version": "1.0.0",
  "private": true,
  "packageManager": "pnpm@12.16.1",
  "engines": {
    "node": ">=22.0.0"
  },
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check",
    "test": "vitest run"
  },
  "dependencies": {
    "@astrojs/mdx": "^4.3.0",
    "@astrojs/react": "^4.3.0",
    "@astrojs/rss": "^4.0.12",
    "@astrojs/sitemap": "^3.4.0",
    "@fontsource/geist-mono": "^5.2.5",
    "@fontsource/geist-sans": "^5.2.5",
    "@fontsource/noto-sans-sc": "^5.2.5",
    "@resvg/resvg-js": "^2.6.2",
    "@tailwindcss/vite": "^4.1.0",
    "astro": "^5.8.0",
    "lucide-react": "^0.511.0",
    "react": "^19.1.0",
    "react-dom": "^19.1.0",
    "satori": "^0.12.2",
    "tailwindcss": "^4.1.0"
  },
  "devDependencies": {
    "@astrojs/check": "^0.9.4",
    "@types/react": "^19.1.0",
    "@types/react-dom": "^19.1.0",
    "typescript": "^5.8.3",
    "vitest": "^3.1.4"
  }
}
```

Write `tsconfig.json`:
```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "src/**/*", "tests/**/*"],
  "exclude": ["dist"],
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "react",
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  }
}
```

Write `astro.config.mjs`:
```js
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://rodson.github.io',
  output: 'static',
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'zh'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    mdx(),
    react(),
    sitemap({
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en',
          zh: 'zh-CN',
        },
      },
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      wrap: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      external: ['@resvg/resvg-js'],
    },
  },
});
```

Write `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
```

Write `.gitignore`:
```gitignore
dist/
.astro/
node_modules/
.env
.env.*
!.env.example
.DS_Store
coverage/
```

- [ ] **Step 3: Create `src/styles/global.css`, `public/favicon.svg`, and `public/robots.txt`**

Write `src/styles/global.css`:
```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --font-sans: "Geist Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-ink: var(--text);
  --color-ink-secondary: var(--text-secondary);
  --color-ink-muted: var(--text-muted);
  --color-line: var(--border);
  --color-accent: var(--accent);
}

:root {
  --bg: #FAFAFA;
  --surface: #FFFFFF;
  --text: #111113;
  --text-secondary: #52525B;
  --text-muted: #71717A;
  --border: #E4E4E7;
  --accent: #2563EB;
  color-scheme: light;
}

:root.dark {
  --bg: #0A0A0B;
  --surface: #121215;
  --text: #F4F4F5;
  --text-secondary: #A1A1AA;
  --text-muted: #71717A;
  --border: #27272A;
  --accent: #60A5FA;
  color-scheme: dark;
}

@layer base {
  html {
    background-color: var(--bg);
    color: var(--text);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    scroll-behavior: smooth;
  }

  body {
    min-height: 100dvh;
    background-color: var(--bg);
    color: var(--text);
  }

  ::selection {
    background-color: color-mix(in srgb, var(--accent) 22%, transparent);
    color: var(--text);
  }

  :focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
}

/* Shiki dual-theme switching */
html.dark .astro-code,
html.dark .astro-code span {
  color: var(--shiki-dark) !important;
  background-color: var(--shiki-dark-bg) !important;
}

/* Editorial prose styling */
.prose-editorial {
  color: var(--text);
  font-size: 1rem;
  line-height: 1.72;
}

:lang(zh) .prose-editorial {
  line-height: 1.85;
  letter-spacing: 0.01em;
}

.prose-editorial > * + * {
  margin-top: 1.25rem;
}

.prose-editorial h2 {
  margin-top: 2.5rem;
  margin-bottom: 0.75rem;
  font-size: 1.375rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.3;
  scroll-margin-top: 5rem;
}

.prose-editorial h3 {
  margin-top: 1.85rem;
  margin-bottom: 0.5rem;
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.015em;
  line-height: 1.4;
  scroll-margin-top: 5rem;
}

.prose-editorial p,
.prose-editorial li {
  color: var(--text-secondary);
}

.prose-editorial strong {
  color: var(--text);
  font-weight: 600;
}

.prose-editorial a {
  color: var(--text);
  text-decoration: underline;
  text-decoration-color: var(--border);
  text-underline-offset: 3px;
  transition: color 150ms ease, text-decoration-color 150ms ease;
}

.prose-editorial a:hover {
  color: var(--accent);
  text-decoration-color: var(--accent);
}

.prose-editorial ul {
  list-style-type: disc;
  padding-left: 1.35rem;
}

.prose-editorial ol {
  list-style-type: decimal;
  padding-left: 1.35rem;
}

.prose-editorial li + li {
  margin-top: 0.4rem;
}

.prose-editorial blockquote {
  border-left: 2px solid var(--border);
  padding-left: 1rem;
  color: var(--text-muted);
  font-style: normal;
}

.prose-editorial :not(pre) > code {
  font-family: var(--font-mono);
  font-size: 0.875em;
  padding: 0.15rem 0.35rem;
  border-radius: 0.375rem;
  border: 1px solid var(--border);
  background-color: var(--surface);
  color: var(--text);
}

.prose-editorial pre {
  position: relative;
  overflow-x: auto;
  border-radius: 0.625rem;
  border: 1px solid var(--border);
  padding: 1rem 1.15rem;
  font-family: var(--font-mono);
  font-size: 0.875rem;
  line-height: 1.65;
}

.prose-editorial hr {
  border: 0;
  border-top: 1px solid var(--border);
  margin: 2rem 0;
}

.prose-editorial table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.925rem;
}

.prose-editorial th,
.prose-editorial td {
  border-bottom: 1px solid var(--border);
  padding: 0.65rem 0.75rem;
  text-align: left;
}

.prose-editorial th {
  color: var(--text);
  font-weight: 600;
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

@media print {
  header,
  footer,
  .no-print {
    display: none !important;
  }
  body {
    background: #ffffff !important;
    color: #000000 !important;
  }
}
```

Write `public/favicon.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <rect width="32" height="32" rx="7" fill="#111113"/>
  <path d="M10 23V9h7.2c3.2 0 5.3 1.8 5.3 4.6 0 2.1-1.2 3.7-3.2 4.3L22.8 23h-3.4l-3.1-4.7h-3.2V23H10Zm3.1-7.3h3.9c1.5 0 2.4-.8 2.4-2.1s-.9-2-2.4-2h-3.9v4.1Z" fill="#FAFAFA"/>
</svg>
```

Write `public/robots.txt`:
```text
User-agent: *
Allow: /

Sitemap: https://rodson.github.io/sitemap-index.xml
```

- [ ] **Step 4: Install dependencies and verify Astro check**

Run:
```bash
pnpm install && pnpm run check
```
Expected: `pnpm install` generates `pnpm-lock.yaml` cleanly; `astro check` completes with `0 errors`.

- [ ] **Step 5: Commit foundation**

```bash
git add -A
git commit -m "chore: remove legacy Jekyll site and scaffold Astro 5 + Tailwind v4 foundation"
```

---

### Task 2: Bilingual i18n Core & Pure Library Modules (TDD)

**Files:**
- Create: `src/i18n/ui.ts`
- Create: `src/i18n/utils.ts`
- Create: `src/lib/reading-time.ts`
- Create: `src/lib/content.ts`
- Create: `src/lib/search.ts`
- Test: `tests/i18n.test.ts`
- Test: `tests/reading-time.test.ts`
- Test: `tests/content.test.ts`
- Test: `tests/search.test.ts`

**Interfaces:**
- Consumes: `Locale = 'en' | 'zh'`
- Produces:
  - `src/i18n/ui.ts`: `SITE`, `LOCALES`, `DEFAULT_LOCALE`, `ui`, `type Locale`, `type UiKey`, `useTranslations(locale: Locale)`
  - `src/i18n/utils.ts`: `getLocaleFromPath(pathname: string): Locale`, `getLocalizedPath(path: string, locale: Locale): string`, `getAlternateLocale(locale: Locale): Locale`, `resolveAlternateUrl(opts: { pathname: string; currentLocale: Locale; hasTranslation?: boolean; fallbackSection?: string }): { href: string; isFallback: boolean }`, `formatDate(date: Date, locale: Locale): string`
  - `src/lib/reading-time.ts`: `estimateReadingTime(rawMdx: string): { minutes: number; words: number }`
  - `src/lib/content.ts`: `sortProjects<T extends ProjectLike>(items: T[]): T[]`, `filterPublishedPosts<T extends PostLike>(items: T[]): T[]`, `mergeBilingualPosts<T extends PostLike>(allPosts: T[], activeLocale: Locale): MergedPost<T>[]`, `findTranslation<T extends TranslatableLike>(items: T[], translationKey: string, targetLocale: Locale): T | undefined`, `groupPostsByYear<T extends { data: { publishedAt: Date } }>(posts: T[]): Array<{ year: number; posts: T[] }>`
  - `src/lib/search.ts`: `type SearchItem`, `buildSearchIndex(opts: { locale: Locale; projects: ProjectSearchInput[]; posts: PostSearchInput[] }): SearchItem[]`

- [ ] **Step 1: Write failing unit tests for i18n, reading time, content helpers, and search index**

Write `tests/i18n.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import {
  getLocaleFromPath,
  getLocalizedPath,
  getAlternateLocale,
  resolveAlternateUrl,
  formatDate,
} from '../src/i18n/utils';
import { ui } from '../src/i18n/ui';

describe('i18n dictionary', () => {
  it('has identical key sets for en and zh', () => {
    expect(Object.keys(ui.zh).sort()).toEqual(Object.keys(ui.en).sort());
  });
});

describe('i18n utils', () => {
  it('detects locale from pathname', () => {
    expect(getLocaleFromPath('/')).toBe('en');
    expect(getLocaleFromPath('/projects/')).toBe('en');
    expect(getLocaleFromPath('/zh/')).toBe('zh');
    expect(getLocaleFromPath('/zh/blog/agent-loops/')).toBe('zh');
  });

  it('builds localized paths with trailing slash', () => {
    expect(getLocalizedPath('/', 'en')).toBe('/');
    expect(getLocalizedPath('/', 'zh')).toBe('/zh/');
    expect(getLocalizedPath('/projects', 'en')).toBe('/projects/');
    expect(getLocalizedPath('/projects', 'zh')).toBe('/zh/projects/');
    expect(getLocalizedPath('/zh/about/', 'en')).toBe('/about/');
    expect(getLocalizedPath('/zh/about/', 'zh')).toBe('/zh/about/');
  });

  it('flips alternate locale', () => {
    expect(getAlternateLocale('en')).toBe('zh');
    expect(getAlternateLocale('zh')).toBe('en');
  });

  it('resolves alternate URL when translation exists vs falls back to section', () => {
    expect(
      resolveAlternateUrl({
        pathname: '/blog/agent-evals/',
        currentLocale: 'en',
        hasTranslation: true,
      })
    ).toEqual({ href: '/zh/blog/agent-evals/', isFallback: false });

    expect(
      resolveAlternateUrl({
        pathname: '/zh/blog/only-chinese/',
        currentLocale: 'zh',
        hasTranslation: false,
        fallbackSection: '/blog/',
      })
    ).toEqual({ href: '/blog/', isFallback: true });
  });

  it('formats dates for en and zh', () => {
    const d = new Date('2026-12-15T00:00:00Z');
    expect(formatDate(d, 'en')).toContain('2026');
    expect(formatDate(d, 'zh')).toContain('2026');
  });
});
```

Write `tests/reading-time.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { estimateReadingTime } from '../src/lib/reading-time';

describe('estimateReadingTime', () => {
  it('returns at least 1 minute for short content', () => {
    expect(estimateReadingTime('Hello world').minutes).toBe(1);
  });

  it('counts English words ignoring markdown syntax and code fences', () => {
    const englishText = Array(440).fill('agent').join(' ');
    const result = estimateReadingTime(`# Title\n\n${englishText}`);
    expect(result.minutes).toBe(2);
  });

  it('counts CJK characters accurately for Chinese prose', () => {
    const chineseText = '人工智能代理系统架构设计实践'.repeat(60); // 840 chars
    const result = estimateReadingTime(chineseText);
    expect(result.minutes).toBe(3);
  });
});
```

Write `tests/content.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import {
  sortProjects,
  filterPublishedPosts,
  mergeBilingualPosts,
  findTranslation,
  groupPostsByYear,
} from '../src/lib/content';

describe('content helpers', () => {
  it('sorts projects by order ascending then publishedAt descending', () => {
    const items = [
      { id: 'b', data: { order: 20, publishedAt: new Date('2026-01-01') } },
      { id: 'a', data: { order: 10, publishedAt: new Date('2025-01-01') } },
      { id: 'c', data: { order: 10, publishedAt: new Date('2026-05-01') } },
    ];
    expect(sortProjects(items).map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });

  it('filters out draft posts', () => {
    const posts = [
      { id: '1', data: { draft: false, locale: 'en' as const, translationKey: 'k1', publishedAt: new Date('2026-01-01') } },
      { id: '2', data: { draft: true, locale: 'en' as const, translationKey: 'k2', publishedAt: new Date('2026-02-01') } },
    ];
    expect(filterPublishedPosts(posts).map((x) => x.id)).toEqual(['1']);
  });

  it('merges bilingual posts preferring active locale and marking untranslated posts', () => {
    const posts = [
      { id: 'en/shared', data: { draft: false, locale: 'en' as const, translationKey: 'shared', publishedAt: new Date('2026-06-01') } },
      { id: 'zh/shared', data: { draft: false, locale: 'zh' as const, translationKey: 'shared', publishedAt: new Date('2026-06-01') } },
      { id: 'zh/only-zh', data: { draft: false, locale: 'zh' as const, translationKey: 'only-zh', publishedAt: new Date('2026-08-01') } },
    ];

    const enList = mergeBilingualPosts(posts, 'en');
    expect(enList.map((p) => ({ id: p.entry.id, fallback: p.isFallbackLocale }))).toEqual([
      { id: 'zh/only-zh', fallback: true },
      { id: 'en/shared', fallback: false },
    ]);

    const zhList = mergeBilingualPosts(posts, 'zh');
    expect(zhList.map((p) => ({ id: p.entry.id, fallback: p.isFallbackLocale }))).toEqual([
      { id: 'zh/only-zh', fallback: false },
      { id: 'zh/shared', fallback: false },
    ]);
  });

  it('finds translation by translationKey and targetLocale', () => {
    const entries = [
      { id: 'en/a', data: { locale: 'en' as const, translationKey: 'a' } },
      { id: 'zh/a', data: { locale: 'zh' as const, translationKey: 'a' } },
    ];
    expect(findTranslation(entries, 'a', 'zh')?.id).toBe('zh/a');
    expect(findTranslation(entries, 'missing', 'zh')).toBeUndefined();
  });

  it('groups posts by year descending', () => {
    const posts = [
      { id: '1', data: { publishedAt: new Date('2026-10-01') } },
      { id: '2', data: { publishedAt: new Date('2025-05-01') } },
      { id: '3', data: { publishedAt: new Date('2026-02-01') } },
    ];
    const groups = groupPostsByYear(posts);
    expect(groups.map((g) => g.year)).toEqual([2026, 2025]);
    expect(groups[0].posts.map((p) => p.id)).toEqual(['1', '3']);
  });
});
```

Write `tests/search.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { buildSearchIndex } from '../src/lib/search';

describe('buildSearchIndex', () => {
  it('produces localized URLs and unified items for projects and posts', () => {
    const items = buildSearchIndex({
      locale: 'zh',
      projects: [
        {
          slug: 'agent-mesh',
          title: 'AgentMesh 编排引擎',
          summary: '多 Agent 任务编排与工具调用追踪框架',
          tags: ['ai-agent', 'TypeScript'],
          locale: 'zh',
        },
      ],
      posts: [
        {
          slug: 'reliable-agent-loops',
          title: '构建可靠的 AI Agent 循环',
          description: '从状态机到评测闭环',
          tags: ['AI Agent', 'Architecture'],
          locale: 'zh',
        },
      ],
    });

    expect(items).toEqual([
      {
        type: 'project',
        title: 'AgentMesh 编排引擎',
        summary: '多 Agent 任务编排与工具调用追踪框架',
        href: '/zh/projects/agent-mesh/',
        tags: ['ai-agent', 'TypeScript'],
        locale: 'zh',
      },
      {
        type: 'post',
        title: '构建可靠的 AI Agent 循环',
        summary: '从状态机到评测闭环',
        href: '/zh/blog/reliable-agent-loops/',
        tags: ['AI Agent', 'Architecture'],
        locale: 'zh',
      },
    ]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run:
```bash
pnpm test
```
Expected: FAIL because `src/i18n/*` and `src/lib/*` do not exist yet.

- [ ] **Step 3: Implement `src/i18n/ui.ts`, `src/i18n/utils.ts`, `src/lib/reading-time.ts`, `src/lib/content.ts`, and `src/lib/search.ts`**

Write `src/i18n/ui.ts`:
```ts
export const LOCALES = ['en', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const SITE = {
  name: 'Rodson',
  url: 'https://rodson.github.io',
  email: 'rodson@example.com',
  github: 'https://github.com/rodson',
  x: 'https://x.com/rodson',
} as const;

export const ui = {
  en: {
    'site.title': 'Rodson — Full-Stack Web & AI Agent Developer',
    'site.description':
      'Full-stack web engineer and AI Agent / AI application developer building reliable systems, interactive tools, and developer workflows.',
    'nav.home': 'Home',
    'nav.projects': 'Projects',
    'nav.blog': 'Writing',
    'nav.about': 'About',
    'nav.search': 'Search',
    'nav.skipToContent': 'Skip to content',
    'hero.role': 'Web Full-Stack & AI Agent Developer',
    'hero.headline': 'Designing resilient full-stack systems and practical AI agents.',
    'hero.bio':
      'I build production web platforms, agentic workflows, and AI-native applications — bridging clean systems engineering with grounded LLM orchestration.',
    'hero.ctaProjects': 'Selected projects',
    'hero.ctaAbout': 'About & resume',
    'pillars.agents.title': 'AI Agents & Workflows',
    'pillars.agents.desc':
      'Deterministic tool orchestration, structured evals, memory design, and observable multi-step execution.',
    'pillars.apps.title': 'AI-Native Applications',
    'pillars.apps.desc':
      'Streaming UX, human-in-the-loop controls, low-latency retrieval, and production reliability.',
    'pillars.fullstack.title': 'Full-Stack Web Systems',
    'pillars.fullstack.desc':
      'Type-safe TypeScript architectures, modern React/Node services, clean APIs, and fast interfaces.',
    'section.featuredProjects': 'Selected Projects',
    'section.viewAllProjects': 'All projects',
    'section.latestWriting': 'Latest Writing',
    'section.viewAllWriting': 'All posts',
    'projects.title': 'Projects',
    'projects.subtitle':
      'Selected work across AI Agents, AI applications, full-stack web systems, and open source.',
    'projects.filter.all': 'All',
    'projects.filter.ai-agent': 'AI Agent',
    'projects.filter.ai-app': 'AI App',
    'projects.filter.fullstack': 'Full-Stack',
    'projects.filter.open-source': 'Open Source',
    'projects.empty': 'No projects match this category yet.',
    'projects.liveDemo': 'Live Demo',
    'projects.sourceCode': 'Source Code',
    'projects.role': 'Role',
    'projects.stack': 'Stack',
    'projects.highlights': 'Key Outcomes',
    'projects.backToList': 'Back to projects',
    'blog.title': 'Writing',
    'blog.subtitle':
      'Engineering notes on AI Agent architectures, LLM reliability, and full-stack web development.',
    'blog.minRead': 'min read',
    'blog.onThisPage': 'On this page',
    'blog.previous': 'Previous',
    'blog.next': 'Next',
    'blog.backToList': 'Back to writing',
    'blog.onlyEn': 'EN only',
    'blog.onlyZh': '中文 only',
    'blog.noTranslationNotice':
      'This article is currently only available in English. Switch back to browse all Chinese posts.',
    'about.title': 'About',
    'about.subtitle':
      'Full-stack web engineer focused on AI Agents, AI-native interfaces, and durable software architecture.',
    'about.printResume': 'Print / Save PDF',
    'about.experience': 'Experience & Focus',
    'about.stack': 'Core Stack',
    'about.connect': 'Connect',
    'theme.toggle': 'Toggle color theme',
    'lang.switchLabel': '中文',
    'lang.switchTitle': 'Switch to Chinese',
    'lang.fallbackTitle': 'Not translated yet — go to Chinese index',
    'cmd.placeholder': 'Search projects, posts, or run a command…',
    'cmd.empty': 'No matching results.',
    'cmd.loading': 'Loading index…',
    'cmd.error': 'Could not load search index.',
    'cmd.retry': 'Retry',
    'cmd.group.projects': 'Projects',
    'cmd.group.posts': 'Writing',
    'cmd.group.actions': 'Actions',
    'cmd.action.theme': 'Toggle Light / Dark Theme',
    'cmd.action.lang': 'Switch Language (EN / 中文)',
    'cmd.action.copyEmail': 'Copy Email Address',
    'cmd.action.copied': 'Email copied!',
    'notFound.title': 'Page not found',
    'notFound.desc': 'The page you are looking for does not exist or has been moved.',
    'notFound.homeEn': 'Go to English Home',
    'notFound.homeZh': '前往中文首页',
    'footer.rights': 'Built with Astro, React & Tailwind CSS.',
    'footer.rss': 'RSS',
  },
  zh: {
    'site.title': 'Rodson — Web 全栈 & AI Agent 开发者',
    'site.description':
      'Web 全栈工程师与 AI Agent / AI 应用开发者，专注于可靠的系统架构、Agent 编排工程与高品质交互体验。',
    'nav.home': '首页',
    'nav.projects': '项目',
    'nav.blog': '博客',
    'nav.about': '关于',
    'nav.search': '搜索',
    'nav.skipToContent': '跳至正文',
    'hero.role': 'Web 全栈开发 & AI Agent 开发者',
    'hero.headline': '构建稳健的全栈 Web 系统与可落地的 AI Agent 应用。',
    'hero.bio':
      '专注生产级 Web 架构、Agentic 工作流编排与 AI 原生应用研发，把严谨的软件工程方法带入大模型应用实践。',
    'hero.ctaProjects': '精选项目',
    'hero.ctaAbout': '关于与履历',
    'pillars.agents.title': 'AI Agent 与工作流编排',
    'pillars.agents.desc':
      '可控的工具调用状态机、结构化评测体系、上下文记忆管理与全链路可观测性。',
    'pillars.apps.title': 'AI 原生应用体验',
    'pillars.apps.desc':
      '流式交互设计、人机协同审批、低延迟检索增强与面向生产环境的稳定性保障。',
    'pillars.fullstack.title': '全栈 Web 工程架构',
    'pillars.fullstack.desc':
      '端到端类型安全的 TypeScript 体系、现代 React/Node 服务、清晰 API 边界与极致前端性能。',
    'section.featuredProjects': '精选项目',
    'section.viewAllProjects': '全部项目',
    'section.latestWriting': '最新文章',
    'section.viewAllWriting': '全部文章',
    'projects.title': '项目作品集',
    'projects.subtitle':
      '涵盖 AI Agent 编排、AI 原生应用、Web 全栈系统与开源工程的代表项目。',
    'projects.filter.all': '全部',
    'projects.filter.ai-agent': 'AI Agent',
    'projects.filter.ai-app': 'AI 应用',
    'projects.filter.fullstack': '全栈系统',
    'projects.filter.open-source': '开源项目',
    'projects.empty': '该分类下暂时没有项目。',
    'projects.liveDemo': '在线演示',
    'projects.sourceCode': '查看源码',
    'projects.role': '角色',
    'projects.stack': '技术栈',
    'projects.highlights': '核心成果',
    'projects.backToList': '返回项目列表',
    'blog.title': '技术博客',
    'blog.subtitle':
      '关于 AI Agent 架构、大模型工程可靠性与全栈 Web 开发的深度笔记。',
    'blog.minRead': '分钟阅读',
    'blog.onThisPage': '文章目录',
    'blog.previous': '上一篇',
    'blog.next': '下一篇',
    'blog.backToList': '返回文章列表',
    'blog.onlyEn': '仅英文',
    'blog.onlyZh': '仅中文',
    'blog.noTranslationNotice':
      '本文目前仅提供中文版本；点击语言切换可返回英文文章列表浏览其他内容。',
    'about.title': '关于我',
    'about.subtitle':
      'Web 全栈与 AI Agent 开发者，持续探索高质量软件工程与大模型应用的结合。',
    'about.printResume': '打印 / 导出 PDF',
    'about.experience': '经历与方向',
    'about.stack': '核心技术栈',
    'about.connect': '联系方式',
    'theme.toggle': '切换明暗主题',
    'lang.switchLabel': 'EN',
    'lang.switchTitle': '切换到英文',
    'lang.fallbackTitle': '该页面暂无英文版，将前往英文列表',
    'cmd.placeholder': '搜索项目、文章或执行快捷操作…',
    'cmd.empty': '未找到匹配内容。',
    'cmd.loading': '正在加载索引…',
    'cmd.error': '搜索索引加载失败。',
    'cmd.retry': '重试',
    'cmd.group.projects': '项目',
    'cmd.group.posts': '文章',
    'cmd.group.actions': '快捷操作',
    'cmd.action.theme': '切换浅色 / 深色主题',
    'cmd.action.lang': '切换语言（EN / 中文）',
    'cmd.action.copyEmail': '复制联系邮箱',
    'cmd.action.copied': '已复制邮箱！',
    'notFound.title': '页面未找到',
    'notFound.desc': '你访问的页面不存在或已被移动。',
    'notFound.homeEn': 'Go to English Home',
    'notFound.homeZh': '前往中文首页',
    'footer.rights': '基于 Astro、React 与 Tailwind CSS 构建。',
    'footer.rss': 'RSS 订阅',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export type UiKey = keyof typeof ui.en;

export function useTranslations(locale: Locale) {
  return function t(key: UiKey): string {
    return ui[locale][key];
  };
}
```

Write `src/i18n/utils.ts`:
```ts
import type { Locale } from './ui';

export function getLocaleFromPath(pathname: string): Locale {
  return pathname === '/zh' || pathname.startsWith('/zh/') ? 'zh' : 'en';
}

export function stripLocalePrefix(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (normalized === '/zh' || normalized === '/zh/') return '/';
  if (normalized.startsWith('/zh/')) return normalized.slice(3);
  return normalized;
}

export function ensureTrailingSlash(path: string): string {
  if (path === '/') return '/';
  return path.endsWith('/') ? path : `${path}/`;
}

export function getLocalizedPath(path: string, locale: Locale): string {
  const bare = ensureTrailingSlash(stripLocalePrefix(path));
  if (locale === 'en') return bare;
  return bare === '/' ? '/zh/' : `/zh${bare}`;
}

export function getAlternateLocale(locale: Locale): Locale {
  return locale === 'en' ? 'zh' : 'en';
}

export function resolveAlternateUrl(opts: {
  pathname: string;
  currentLocale: Locale;
  hasTranslation?: boolean;
  fallbackSection?: string;
}): { href: string; isFallback: boolean } {
  const targetLocale = getAlternateLocale(opts.currentLocale);
  const hasTranslation = opts.hasTranslation ?? true;
  if (hasTranslation) {
    return {
      href: getLocalizedPath(opts.pathname, targetLocale),
      isFallback: false,
    };
  }
  return {
    href: getLocalizedPath(opts.fallbackSection ?? '/', targetLocale),
    isFallback: true,
  };
}

export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: locale === 'zh' ? '2-digit' : 'short',
    day: '2-digit',
    timeZone: 'UTC',
  }).format(date);
}
```

Write `src/lib/reading-time.ts`:
```ts
const CJK_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g;
const LATIN_WORD_REGEX = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

export function estimateReadingTime(rawMdx: string): {
  minutes: number;
  words: number;
} {
  const cleaned = rawMdx
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~-]/g, ' ');

  const cjkCount = (cleaned.match(CJK_REGEX) ?? []).length;
  const latinCount = (cleaned.replace(CJK_REGEX, ' ').match(LATIN_WORD_REGEX) ?? []).length;

  const minutes = Math.max(1, Math.ceil(latinCount / 220 + cjkCount / 320));
  return {
    minutes,
    words: latinCount + cjkCount,
  };
}
```

Write `src/lib/content.ts`:
```ts
import type { Locale } from '../i18n/ui';

export interface ProjectLike {
  id: string;
  data: {
    order: number;
    publishedAt: Date;
  };
}

export interface PostLike {
  id: string;
  data: {
    locale: Locale;
    translationKey: string;
    publishedAt: Date;
    draft: boolean;
  };
}

export interface TranslatableLike {
  id: string;
  data: {
    locale: Locale;
    translationKey: string;
  };
}

export interface MergedPost<T extends PostLike> {
  entry: T;
  isFallbackLocale: boolean;
}

export function extractSlug(entryId: string): string {
  const parts = entryId.split('/');
  return parts[parts.length - 1].replace(/\.(mdx|md)$/, '');
}

export function sortProjects<T extends ProjectLike>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.data.order !== b.data.order) return a.data.order - b.data.order;
    return b.data.publishedAt.getTime() - a.data.publishedAt.getTime();
  });
}

export function filterPublishedPosts<T extends PostLike>(items: T[]): T[] {
  return items.filter((item) => !item.data.draft);
}

export function findTranslation<T extends TranslatableLike>(
  items: T[],
  translationKey: string,
  targetLocale: Locale
): T | undefined {
  return items.find(
    (item) =>
      item.data.translationKey === translationKey && item.data.locale === targetLocale
  );
}

export function mergeBilingualPosts<T extends PostLike>(
  allPosts: T[],
  activeLocale: Locale
): MergedPost<T>[] {
  const published = filterPublishedPosts(allPosts);
  const byKey = new Map<string, MergedPost<T>>();

  for (const post of published) {
    const existing = byKey.get(post.data.translationKey);
    const isActive = post.data.locale === activeLocale;
    if (!existing || isActive) {
      byKey.set(post.data.translationKey, {
        entry: post,
        isFallbackLocale: !isActive,
      });
    }
  }

  return Array.from(byKey.values()).sort(
    (a, b) => b.entry.data.publishedAt.getTime() - a.entry.data.publishedAt.getTime()
  );
}

export function groupPostsByYear<T extends { data: { publishedAt: Date } }>(
  posts: T[]
): Array<{ year: number; posts: T[] }> {
  const map = new Map<number, T[]>();
  const sorted = [...posts].sort(
    (a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime()
  );

  for (const post of sorted) {
    const year = post.data.publishedAt.getUTCFullYear();
    const list = map.get(year) ?? [];
    list.push(post);
    map.set(year, list);
  }

  return Array.from(map.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, grouped]) => ({ year, posts: grouped }));
}
```

Write `src/lib/search.ts`:
```ts
import type { Locale } from '../i18n/ui';
import { getLocalizedPath } from '../i18n/utils';

export interface SearchItem {
  type: 'project' | 'post';
  title: string;
  summary: string;
  href: string;
  tags: string[];
  locale: Locale;
}

export interface ProjectSearchInput {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  locale: Locale;
}

export interface PostSearchInput {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  locale: Locale;
}

export function buildSearchIndex(opts: {
  locale: Locale;
  projects: ProjectSearchInput[];
  posts: PostSearchInput[];
}): SearchItem[] {
  const projectItems: SearchItem[] = opts.projects.map((p) => ({
    type: 'project',
    title: p.title,
    summary: p.summary,
    href: getLocalizedPath(`/projects/${p.slug}`, p.locale),
    tags: p.tags,
    locale: p.locale,
  }));

  const postItems: SearchItem[] = opts.posts.map((p) => ({
    type: 'post',
    title: p.title,
    summary: p.description,
    href: getLocalizedPath(`/blog/${p.slug}`, p.locale),
    tags: p.tags,
    locale: p.locale,
  }));

  return [...projectItems, ...postItems];
}
```

- [ ] **Step 4: Run tests and Astro check to verify everything passes**

Run:
```bash
pnpm test && pnpm run check
```
Expected: All 4 test files pass (`10+` assertions passing) and `astro check` reports `0 errors`.

- [ ] **Step 5: Commit i18n and library modules**

```bash
git add src/i18n src/lib tests
git commit -m "feat: add typed bilingual i18n core, content utilities, and unit tests"
```

---

### Task 3: Astro 5 Content Collections Schema & Starter Bilingual MDX Content

**Files:**
- Create: `src/content.config.ts`
- Create: `src/content/projects/en/agent-mesh.mdx`
- Create: `src/content/projects/zh/agent-mesh.mdx`
- Create: `src/content/projects/en/knowledge-copilot.mdx`
- Create: `src/content/projects/zh/knowledge-copilot.mdx`
- Create: `src/content/projects/en/realtime-workspace.mdx`
- Create: `src/content/projects/zh/realtime-workspace.mdx`
- Create: `src/content/blog/en/reliable-agent-loops.mdx`
- Create: `src/content/blog/zh/reliable-agent-loops.mdx`
- Create: `src/content/blog/en/fullstack-streaming-ux.mdx`
- Create: `src/content/blog/zh/fullstack-streaming-ux.mdx`
- Create: `src/content/blog/zh/agent-eval-notes.mdx` (single-language Chinese post demonstrating graceful bilingual fallback)

**Interfaces:**
- Consumes: `astro/loaders` (`glob`), `astro:content` (`defineCollection`, `z`)
- Produces: Typed Astro collections `'projects'` and `'blog'` queryable via `getCollection('projects')` and `getCollection('blog')`.

- [ ] **Step 1: Create `src/content.config.ts`**

Write `src/content.config.ts`:
```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
  schema: z.object({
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
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    locale: z.enum(['en', 'zh']),
    translationKey: z.string(),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, blog };
```

- [ ] **Step 2: Author starter bilingual project MDX case studies (`en` + `zh`)**

Create the 6 project files (`src/content/projects/{en,zh}/{agent-mesh,knowledge-copilot,realtime-workspace}.mdx`) with complete frontmatter matching the Zod schema (`title`, `summary`, `locale`, `translationKey`, `category`, `role`, `stack`, `featured`, `order`, `publishedAt`, `repoUrl`, `highlights`) and structured architectural prose (Problem Statement, System Architecture, Key Engineering Decisions, Outcomes). Use crisp, realistic template copy tailored to a Full-Stack & AI Agent developer (with zero legacy content).

Example structure for `src/content/projects/en/agent-mesh.mdx`:
```mdx
---
title: "AgentMesh — Deterministic Multi-Agent Orchestrator"
summary: "A TypeScript runtime for tool-calling AI agents with typed state graphs, sandboxed execution, and replayable trace inspection."
locale: "en"
translationKey: "agent-mesh"
category: "ai-agent"
role: "Creator & Lead Architect"
stack: ["TypeScript", "Node.js", "React", "OpenTelemetry", "Zod"]
featured: true
order: 10
publishedAt: 2026-10-15
repoUrl: "https://github.com/rodson"
highlights:
  - "Cut tool-call retry loops by 62% with strict Zod schema repair and bounded state transitions."
  - "Built deterministic trace replay so prompt and planner regressions can be reproduced offline in CI."
  - "Zero-lock-in model adapter supporting OpenAI, Anthropic, and local vLLM endpoints."
---

## Problem

Production AI agents rarely fail because of raw model capability — they fail at the boundaries: malformed tool arguments, silent partial failures, unbounded loops, and opaque latency spikes.

## Architecture

AgentMesh models every agent run as an explicit state machine rather than an unconstrained recursive loop:

1. **Typed Planner Boundary**: Every model decision is validated into a discriminated union (`tool_call | ask_user | finish`).
2. **Idempotent Tool Sandbox**: Tool calls execute with explicit timeouts, structured error envelopes, and per-step budgets.
3. **Trace-First Storage**: Each step emits an immutable JSON event stream that powers both live streaming UI and offline evaluation replays.

## Engineering Trade-offs

Keeping orchestration state explicit in TypeScript made debugging dramatically easier than prompt-only meta-agents, at the modest cost of defining upfront step contracts.
```

Write matching complete MDX files for:
- `src/content/projects/zh/agent-mesh.mdx` (`translationKey: "agent-mesh"`, `locale: "zh"`)
- `src/content/projects/en/knowledge-copilot.mdx` (`translationKey: "knowledge-copilot"`, `category: "ai-app"`, `order: 20`, `featured: true`)
- `src/content/projects/zh/knowledge-copilot.mdx` (`translationKey: "knowledge-copilot"`, `locale: "zh"`)
- `src/content/projects/en/realtime-workspace.mdx` (`translationKey: "realtime-workspace"`, `category: "fullstack"`, `order: 30`, `featured: true`)
- `src/content/projects/zh/realtime-workspace.mdx` (`translationKey: "realtime-workspace"`, `locale: "zh"`)

- [ ] **Step 3: Author starter blog MDX articles (`en` + `zh`, plus one `zh`-only fallback demo)**

Create:
- `src/content/blog/en/reliable-agent-loops.mdx` (`translationKey: "reliable-agent-loops"`, `publishedAt: 2026-11-20`, `tags: ["AI Agent", "Architecture", "TypeScript"]`)
- `src/content/blog/zh/reliable-agent-loops.mdx` (`translationKey: "reliable-agent-loops"`, `locale: "zh"`)
- `src/content/blog/en/fullstack-streaming-ux.mdx` (`translationKey: "fullstack-streaming-ux"`, `publishedAt: 2026-09-12`, `tags: ["Full-Stack", "AI App", "React"]`)
- `src/content/blog/zh/fullstack-streaming-ux.mdx` (`translationKey: "fullstack-streaming-ux"`, `locale: "zh"`)
- `src/content/blog/zh/agent-eval-notes.mdx` (`translationKey: "agent-eval-notes"`, `locale: "zh"`, `publishedAt: 2026-12-01`, `tags: ["AI Agent", "Evals"]`) — intentionally Chinese-only so the EN blog index demonstrates the `仅中文` / `中文 only` badge and graceful fallback behavior.

- [ ] **Step 4: Run `astro sync` and `pnpm run check` to verify Zod schemas**

Run:
```bash
pnpm exec astro sync && pnpm run check
```
Expected: All 11 MDX content files validate against `projects` and `blog` Zod schemas with `0 errors`.

- [ ] **Step 5: Commit content config and starter MDX content**

```bash
git add src/content.config.ts src/content
git commit -m "feat: add Astro 5 Content Collections schema and bilingual starter MDX content"
```

---

### Task 4: Layouts & Static Editorial Astro Components

**Files:**
- Create: `src/layouts/BaseLayout.astro`
- Create: `src/layouts/ProseLayout.astro`
- Create: `src/components/astro/Header.astro`
- Create: `src/components/astro/Footer.astro`
- Create: `src/components/astro/ThemeToggle.astro`
- Create: `src/components/astro/LanguageSwitcher.astro`
- Create: `src/components/astro/ProjectCard.astro`
- Create: `src/components/astro/PostRow.astro`
- Create: `src/components/astro/TableOfContents.astro`
- Create: `src/components/astro/Callout.astro`

**Interfaces:**
- Consumes: `src/i18n/ui.ts`, `src/i18n/utils.ts`, `src/styles/global.css`, `@fontsource/geist-sans`, `@fontsource/geist-mono`, `src/components/islands/CommandPalette.tsx` (placeholder mount wired in Task 5 or mounted cleanly once Task 5 lands — note: to keep Task 4 independently compiling cleanly right now, `BaseLayout.astro` does NOT import `CommandPalette.tsx` until Task 5 adds it and wires it into `BaseLayout.astro`!).
- Produces:
  - `BaseLayout.astro` props: `{ title: string; description?: string; locale: Locale; ogImage?: string; alternateHref?: string; alternateIsFallback?: boolean; jsonLd?: Record<string, unknown>; wide?: boolean }`
  - `ProseLayout.astro` props: `{ title: string; description: string; locale: Locale; headings: Array<{ depth: number; slug: string; text: string }>; backHref: string; backLabel: string; ogImage?: string; alternateHref?: string; alternateIsFallback?: boolean; jsonLd?: Record<string, unknown>; notice?: string; prev?: { title: string; href: string }; next?: { title: string; href: string } }`
  - `Callout.astro` props: `{ type?: 'note' | 'tip' | 'warning'; title?: string }`

- [ ] **Step 1: Create static Astro components (`ThemeToggle`, `LanguageSwitcher`, `Header`, `Footer`, `ProjectCard`, `PostRow`, `TableOfContents`, `Callout`)**

Write `src/components/astro/ThemeToggle.astro`:
```astro
---
import type { Locale } from '@/i18n/ui';
import { useTranslations } from '@/i18n/ui';

interface Props {
  locale: Locale;
}

const { locale } = Astro.props;
const t = useTranslations(locale);
---

<button
  type="button"
  data-theme-toggle
  aria-label={t('theme.toggle')}
  title={t('theme.toggle')}
  class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-ink-secondary transition-colors hover:border-line hover:bg-surface hover:text-ink"
>
  <svg
    class="h-4 w-4 dark:hidden"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
  <svg
    class="hidden h-4 w-4 dark:block"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
</button>

<script>
  function bindThemeToggle() {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      if ((btn as HTMLElement).dataset.bound === '1') return;
      (btn as HTMLElement).dataset.bound = '1';
      btn.addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
      });
    });
  }
  bindThemeToggle();
  document.addEventListener('astro:after-swap', bindThemeToggle);
</script>
```

Write `src/components/astro/LanguageSwitcher.astro`:
```astro
---
import type { Locale } from '@/i18n/ui';
import { useTranslations } from '@/i18n/ui';

interface Props {
  locale: Locale;
  href: string;
  isFallback?: boolean;
}

const { locale, href, isFallback = false } = Astro.props;
const t = useTranslations(locale);
---

<a
  href={href}
  title={isFallback ? t('lang.fallbackTitle') : t('lang.switchTitle')}
  class="inline-flex h-8 items-center rounded-md border border-transparent px-2 font-mono text-xs text-ink-secondary transition-colors hover:border-line hover:bg-surface hover:text-ink"
>
  {t('lang.switchLabel')}
</a>
```

Write `src/components/astro/Header.astro`:
```astro
---
import type { Locale } from '@/i18n/ui';
import { SITE, useTranslations } from '@/i18n/ui';
import { getLocalizedPath } from '@/i18n/utils';
import ThemeToggle from './ThemeToggle.astro';
import LanguageSwitcher from './LanguageSwitcher.astro';

interface Props {
  locale: Locale;
  alternateHref: string;
  alternateIsFallback?: boolean;
}

const { locale, alternateHref, alternateIsFallback = false } = Astro.props;
const t = useTranslations(locale);
const pathname = Astro.url.pathname;

const navItems = [
  { label: t('nav.projects'), href: getLocalizedPath('/projects', locale) },
  { label: t('nav.blog'), href: getLocalizedPath('/blog', locale) },
  { label: t('nav.about'), href: getLocalizedPath('/about', locale) },
];

function isActive(href: string): boolean {
  return pathname === href || pathname.startsWith(href);
}
---

<header class="sticky top-0 z-30 border-b border-line/80 bg-bg/85 backdrop-blur-md">
  <div class="mx-auto flex h-14 max-w-[740px] items-center justify-between px-5 sm:px-6">
    <a
      href={getLocalizedPath('/', locale)}
      class="flex items-center gap-2 font-medium tracking-tight text-ink transition-opacity hover:opacity-80"
    >
      <span class="inline-block h-2 w-2 rounded-full bg-accent"></span>
      <span>{SITE.name}</span>
    </a>

    <nav aria-label="Main navigation" class="flex items-center gap-1 sm:gap-2">
      {navItems.map((item) => (
        <a
          href={item.href}
          aria-current={isActive(item.href) ? 'page' : undefined}
          class:list={[
            'rounded-md px-2.5 py-1.5 text-sm transition-colors',
            isActive(item.href)
              ? 'font-medium text-ink'
              : 'text-ink-secondary hover:text-ink',
          ]}
        >
          {item.label}
        </a>
      ))}

      <span class="mx-1 h-4 w-px bg-line" aria-hidden="true"></span>

      <button
        type="button"
        data-open-command-palette
        aria-label={t('nav.search')}
        title={`${t('nav.search')} (⌘K)`}
        class="hidden h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2 font-mono text-xs text-ink-muted transition-colors hover:text-ink sm:inline-flex"
      >
        <span>⌘K</span>
      </button>

      <LanguageSwitcher
        locale={locale}
        href={alternateHref}
        isFallback={alternateIsFallback}
      />
      <ThemeToggle locale={locale} />
    </nav>
  </div>
</header>
```

Write `src/components/astro/Footer.astro`:
```astro
---
import type { Locale } from '@/i18n/ui';
import { SITE, useTranslations } from '@/i18n/ui';

interface Props {
  locale: Locale;
}

const { locale } = Astro.props;
const t = useTranslations(locale);
const rssHref = locale === 'zh' ? '/zh/rss.xml' : '/rss.xml';
const year = new Date().getUTCFullYear();
---

<footer class="mt-20 border-t border-line">
  <div class="mx-auto flex max-w-[740px] flex-col gap-3 px-5 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
    <p>© {year} {SITE.name}. {t('footer.rights')}</p>
    <div class="flex items-center gap-4">
      <a href={SITE.github} target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-ink">
        GitHub
      </a>
      <a href={SITE.x} target="_blank" rel="noopener noreferrer" class="transition-colors hover:text-ink">
        X
      </a>
      <a href={`mailto:${SITE.email}`} class="transition-colors hover:text-ink">
        Email
      </a>
      <a href={rssHref} class="transition-colors hover:text-ink">
        {t('footer.rss')}
      </a>
    </div>
  </div>
</footer>
```

Write `src/components/astro/ProjectCard.astro`:
```astro
---
import type { Locale } from '@/i18n/ui';
import { useTranslations } from '@/i18n/ui';

interface Props {
  title: string;
  summary: string;
  href: string;
  category: 'ai-agent' | 'ai-app' | 'fullstack' | 'open-source';
  stack: string[];
  locale: Locale;
}

const { title, summary, href, category, stack, locale } = Astro.props;
const t = useTranslations(locale);
const categoryKey = `projects.filter.${category}` as const;
---

<a
  href={href}
  class="group block rounded-xl border border-line bg-surface p-5 transition-colors hover:border-ink-muted/60"
>
  <div class="flex items-start justify-between gap-4">
    <h3 class="text-base font-medium tracking-tight text-ink transition-colors group-hover:text-accent">
      {title}
    </h3>
    <span class="shrink-0 rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-ink-muted">
      {t(categoryKey)}
    </span>
  </div>

  <p class="mt-2 text-sm leading-relaxed text-ink-secondary">
    {summary}
  </p>

  <div class="mt-4 flex flex-wrap gap-1.5">
    {stack.slice(0, 5).map((tech) => (
      <span class="rounded bg-bg px-2 py-0.5 font-mono text-[11px] text-ink-muted">
        {tech}
      </span>
    ))}
  </div>
</a>
```

Write `src/components/astro/PostRow.astro`:
```astro
---
import type { Locale } from '@/i18n/ui';
import { useTranslations } from '@/i18n/ui';
import { formatDate } from '@/i18n/utils';

interface Props {
  title: string;
  href: string;
  publishedAt: Date;
  locale: Locale;
  readingMinutes?: number;
  fallbackLocale?: Locale;
}

const { title, href, publishedAt, locale, readingMinutes, fallbackLocale } = Astro.props;
const t = useTranslations(locale);
---

<a
  href={href}
  class="group flex flex-col gap-1 border-b border-line/70 py-3.5 transition-colors sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
>
  <span class="flex items-center gap-2 text-[15px] font-medium text-ink transition-colors group-hover:text-accent">
    <span>{title}</span>
    {fallbackLocale && (
      <span class="shrink-0 rounded border border-line px-1.5 py-0.5 font-mono text-[10px] font-normal text-ink-muted">
        {fallbackLocale === 'en' ? t('blog.onlyEn') : t('blog.onlyZh')}
      </span>
    )}
  </span>

  <span class="flex shrink-0 items-center gap-2.5 font-mono text-xs text-ink-muted">
    {readingMinutes && <span>{readingMinutes} {t('blog.minRead')}</span>}
    <time datetime={publishedAt.toISOString()}>{formatDate(publishedAt, locale)}</time>
  </span>
</a>
```

Write `src/components/astro/TableOfContents.astro`:
```astro
---
import type { Locale } from '@/i18n/ui';
import { useTranslations } from '@/i18n/ui';

interface Heading {
  depth: number;
  slug: string;
  text: string;
}

interface Props {
  headings: Heading[];
  locale: Locale;
}

const { headings, locale } = Astro.props;
const t = useTranslations(locale);
const items = headings.filter((h) => h.depth >= 2 && h.depth <= 3);
---

{items.length > 0 && (
  <aside aria-label={t('blog.onThisPage')} class="no-print hidden xl:block">
    <div class="sticky top-24">
      <p class="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
        {t('blog.onThisPage')}
      </p>
      <ul class="mt-3 space-y-1.5 border-l border-line pl-3 text-xs">
        {items.map((h) => (
          <li class:list={[h.depth === 3 && 'pl-3']}>
            <a
              href={`#${h.slug}`}
              class="block py-0.5 text-ink-muted transition-colors hover:text-ink"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </div>
  </aside>
)}
```

Write `src/components/astro/Callout.astro`:
```astro
---
interface Props {
  type?: 'note' | 'tip' | 'warning';
  title?: string;
}

const { type = 'note', title } = Astro.props;

const styles = {
  note: 'border-line bg-surface',
  tip: 'border-accent/40 bg-accent/5',
  warning: 'border-amber-500/40 bg-amber-500/5',
};

const defaultTitles = {
  note: 'Note',
  tip: 'Tip',
  warning: 'Warning',
};
---

<div class={`my-6 rounded-lg border px-4 py-3.5 text-sm ${styles[type]}`}>
  <p class="font-mono text-xs font-medium uppercase tracking-wider text-ink">
    {title ?? defaultTitles[type]}
  </p>
  <div class="mt-1.5 text-ink-secondary [&>p]:m-0">
    <slot />
  </div>
</div>
```

- [ ] **Step 2: Create `src/layouts/BaseLayout.astro` and `src/layouts/ProseLayout.astro`**

Write `src/layouts/BaseLayout.astro`:
```astro
---
import { ClientRouter } from 'astro:transitions';
import '@fontsource/geist-sans/400.css';
import '@fontsource/geist-sans/500.css';
import '@fontsource/geist-sans/600.css';
import '@fontsource/geist-mono/400.css';
import '@fontsource/geist-mono/500.css';
import '@/styles/global.css';
import type { Locale } from '@/i18n/ui';
import { SITE, useTranslations } from '@/i18n/ui';
import { resolveAlternateUrl } from '@/i18n/utils';
import Header from '@/components/astro/Header.astro';
import Footer from '@/components/astro/Footer.astro';

interface Props {
  title: string;
  description?: string;
  locale: Locale;
  ogImage?: string;
  ogType?: 'website' | 'article';
  alternateHref?: string;
  alternateIsFallback?: boolean;
  jsonLd?: Record<string, unknown>;
  wide?: boolean;
}

const {
  title,
  description,
  locale,
  ogImage = '/og/home.png',
  ogType = 'website',
  alternateHref,
  alternateIsFallback = false,
  jsonLd,
  wide = false,
} = Astro.props;

const t = useTranslations(locale);
const metaDescription = description ?? t('site.description');
const canonicalUrl = new URL(Astro.url.pathname, SITE.url).toString();
const ogImageUrl = new URL(ogImage, SITE.url).toString();

const resolvedAlt = alternateHref
  ? { href: alternateHref, isFallback: alternateIsFallback }
  : resolveAlternateUrl({ pathname: Astro.url.pathname, currentLocale: locale });

const enHref = new URL(
  locale === 'en' ? Astro.url.pathname : resolvedAlt.href,
  SITE.url
).toString();
const zhHref = new URL(
  locale === 'zh' ? Astro.url.pathname : resolvedAlt.href,
  SITE.url
).toString();
---

<!doctype html>
<html lang={locale === 'zh' ? 'zh-CN' : 'en'}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={metaDescription} />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="canonical" href={canonicalUrl} />
    <link rel="alternate" hreflang="en" href={enHref} />
    <link rel="alternate" hreflang="zh-CN" href={zhHref} />
    <link rel="alternate" hreflang="x-default" href={enHref} />
    <link
      rel="alternate"
      type="application/rss+xml"
      title={`${SITE.name} RSS (${locale.toUpperCase()})`}
      href={new URL(locale === 'zh' ? '/zh/rss.xml' : '/rss.xml', SITE.url).toString()}
    />

    <meta property="og:type" content={ogType} />
    <meta property="og:site_name" content={SITE.name} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={metaDescription} />
    <meta property="og:url" content={canonicalUrl} />
    <meta property="og:image" content={ogImageUrl} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={metaDescription} />
    <meta name="twitter:image" content={ogImageUrl} />

    {jsonLd && (
      <script is:inline type="application/ld+json" set:html={JSON.stringify(jsonLd)} />
    )}

    <script is:inline>
      (function () {
        function applyTheme() {
          const stored = localStorage.getItem('theme');
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          const isDark = stored ? stored === 'dark' : prefersDark;
          document.documentElement.classList.toggle('dark', isDark);
        }
        applyTheme();
        document.addEventListener('astro:after-swap', applyTheme);
      })();
    </script>
    <ClientRouter />
  </head>
  <body class="flex min-h-dvh flex-col">
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-ink"
    >
      {t('nav.skipToContent')}
    </a>

    <Header
      locale={locale}
      alternateHref={resolvedAlt.href}
      alternateIsFallback={resolvedAlt.isFallback}
    />

    <main
      id="main-content"
      class:list={[
        'mx-auto w-full flex-1 px-5 pt-12 sm:px-6 sm:pt-16',
        wide ? 'max-w-[960px]' : 'max-w-[740px]',
      ]}
    >
      <slot />
    </main>

    <Footer locale={locale} />
    <slot name="overlays" />
  </body>
</html>
```

Write `src/layouts/ProseLayout.astro`:
```astro
---
import type { Locale } from '@/i18n/ui';
import { useTranslations } from '@/i18n/ui';
import BaseLayout from './BaseLayout.astro';
import TableOfContents from '@/components/astro/TableOfContents.astro';

interface Heading {
  depth: number;
  slug: string;
  text: string;
}

interface NavLink {
  title: string;
  href: string;
}

interface Props {
  title: string;
  description: string;
  locale: Locale;
  headings: Heading[];
  backHref: string;
  backLabel: string;
  ogImage?: string;
  alternateHref?: string;
  alternateIsFallback?: boolean;
  jsonLd?: Record<string, unknown>;
  notice?: string;
  prev?: NavLink;
  next?: NavLink;
}

const {
  title,
  description,
  locale,
  headings,
  backHref,
  backLabel,
  ogImage,
  alternateHref,
  alternateIsFallback,
  jsonLd,
  notice,
  prev,
  next,
} = Astro.props;

const t = useTranslations(locale);
---

<BaseLayout
  title={title}
  description={description}
  locale={locale}
  ogImage={ogImage}
  ogType="article"
  alternateHref={alternateHref}
  alternateIsFallback={alternateIsFallback}
  jsonLd={jsonLd}
  wide={true}
>
  <div class="mx-auto grid max-w-[960px] grid-cols-1 gap-12 xl:grid-cols-[minmax(0,720px)_192px]">
    <article class="min-w-0">
      <a
        href={backHref}
        class="no-print inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted transition-colors hover:text-ink"
      >
        <span>←</span>
        <span>{backLabel}</span>
      </a>

      <header class="mt-6 border-b border-line pb-8">
        <slot name="header" />
      </header>

      {notice && (
        <div class="mt-6 rounded-lg border border-line bg-surface px-4 py-3 text-xs text-ink-secondary">
          {notice}
        </div>
      )}

      <div class="prose-editorial mt-8">
        <slot />
      </div>

      {(prev || next) && (
        <nav
          aria-label="Article pagination"
          class="no-print mt-14 grid grid-cols-1 gap-4 border-t border-line pt-8 sm:grid-cols-2"
        >
          {prev ? (
            <a
              href={prev.href}
              class="group rounded-lg border border-line bg-surface p-4 transition-colors hover:border-ink-muted/60"
            >
              <span class="font-mono text-[11px] text-ink-muted">← {t('blog.previous')}</span>
              <p class="mt-1 text-sm font-medium text-ink group-hover:text-accent">{prev.title}</p>
            </a>
          ) : <div />}

          {next && (
            <a
              href={next.href}
              class="group rounded-lg border border-line bg-surface p-4 text-right transition-colors hover:border-ink-muted/60"
            >
              <span class="font-mono text-[11px] text-ink-muted">{t('blog.next')} →</span>
              <p class="mt-1 text-sm font-medium text-ink group-hover:text-accent">{next.title}</p>
            </a>
          )}
        </nav>
      )}
    </article>

    <TableOfContents headings={headings} locale={locale} />
  </div>
</BaseLayout>
```

- [ ] **Step 3: Run `pnpm run check` to validate layouts and components**

Run:
```bash
pnpm run check
```
Expected: `0 errors`.

- [ ] **Step 4: Commit layouts and static Astro components**

```bash
git add src/layouts src/components/astro
git commit -m "feat: add editorial layouts and zero-JS static Astro components"
```

---

### Task 5: Interactive React Islands & MDX Storytelling Components

**Files:**
- Create: `src/components/islands/CommandPalette.tsx`
- Create: `src/components/islands/ProjectFilter.tsx`
- Create: `src/components/mdx/AgentFlow.tsx`
- Create: `src/components/mdx/CodeTabs.tsx`
- Modify: `src/layouts/BaseLayout.astro` (mount `<CommandPalette client:idle />`)
- Modify: `src/content/blog/en/reliable-agent-loops.mdx` & `src/content/blog/zh/reliable-agent-loops.mdx` (embed `<AgentFlow client:visible />`, `<CodeTabs client:visible />`, `<Callout />`)

**Interfaces:**
- Consumes: `Locale`, `SearchItem` from `src/lib/search.ts`, `SITE` from `src/i18n/ui.ts`
- Produces:
  - `CommandPalette`: props `{ locale: Locale; alternateHref: string; email: string; labels: CommandPaletteLabels }`
  - `ProjectFilter`: props `{ items: FilterableProject[]; labels: Record<'all' | 'ai-agent' | 'ai-app' | 'fullstack' | 'open-source' | 'empty', string> }`
  - `AgentFlow`: props `{ title?: string; steps: Array<{ id: string; phase: string; label: string; latencyMs?: number; input: string; output: string }> }`
  - `CodeTabs`: props `{ tabs: Array<{ label: string; language?: string; code: string }> }`

- [ ] **Step 1: Implement `src/components/islands/CommandPalette.tsx`**

Write `src/components/islands/CommandPalette.tsx`:
```tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Moon, Languages, Mail, ArrowRight, X } from 'lucide-react';
import type { Locale } from '@/i18n/ui';
import type { SearchItem } from '@/lib/search';

export interface CommandPaletteLabels {
  placeholder: string;
  empty: string;
  loading: string;
  error: string;
  retry: string;
  projectsGroup: string;
  postsGroup: string;
  actionsGroup: string;
  actionTheme: string;
  actionLang: string;
  actionCopyEmail: string;
  actionCopied: string;
}

interface Props {
  locale: Locale;
  alternateHref: string;
  email: string;
  labels: CommandPaletteLabels;
}

interface Entry {
  id: string;
  group: 'project' | 'post' | 'action';
  title: string;
  subtitle?: string;
  onSelect: () => void;
}

export default function CommandPalette({
  locale,
  alternateHref,
  email,
  labels,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function loadIndex() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/search-index.${locale}.json`);
      if (!res.ok) throw new Error('index fetch failed');
      const data = (await res.json()) as SearchItem[];
      setItems(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    function onTriggerClick(e: Event) {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-open-command-palette]')) {
        setOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onTriggerClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onTriggerClick);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    if (items === null && !loading) {
      void loadIndex();
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const entries = useMemo<Entry[]>(() => {
    const q = query.trim().toLowerCase();

    const filteredContent: Entry[] = (items ?? [])
      .filter((item) => {
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .map((item) => ({
        id: `${item.type}:${item.href}`,
        group: item.type,
        title: item.title,
        subtitle: item.summary,
        onSelect: () => {
          setOpen(false);
          window.location.href = item.href;
        },
      }));

    const actions: Entry[] = [
      {
        id: 'action:theme',
        group: 'action',
        title: labels.actionTheme,
        onSelect: () => {
          const isDark = document.documentElement.classList.toggle('dark');
          localStorage.setItem('theme', isDark ? 'dark' : 'light');
          setOpen(false);
        },
      },
      {
        id: 'action:lang',
        group: 'action',
        title: labels.actionLang,
        onSelect: () => {
          setOpen(false);
          window.location.href = alternateHref;
        },
      },
      {
        id: 'action:email',
        group: 'action',
        title: copied ? labels.actionCopied : labels.actionCopyEmail,
        subtitle: email,
        onSelect: () => {
          void navigator.clipboard?.writeText(email);
          setCopied(true);
          setTimeout(() => {
            setCopied(false);
            setOpen(false);
          }, 700);
        },
      },
    ].filter((a) => !q || a.title.toLowerCase().includes(q));

    return [...filteredContent, ...actions];
  }, [items, query, labels, alternateHref, email, copied]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(0, entries.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && entries[activeIndex]) {
      e.preventDefault();
      entries[activeIndex].onSelect();
    }
  }

  const groupMeta: Array<{ key: Entry['group']; label: string }> = [
    { key: 'project', label: labels.projectsGroup },
    { key: 'post', label: labels.postsGroup },
    { key: 'action', label: labels.actionsGroup },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={labels.placeholder}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-line px-3.5 py-3">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder={labels.placeholder}
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="rounded p-1 text-ink-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {loading && (
            <p className="px-3 py-6 text-center text-xs text-ink-muted">{labels.loading}</p>
          )}
          {error && (
            <div className="flex flex-col items-center gap-2 px-3 py-6 text-center text-xs text-ink-muted">
              <p>{labels.error}</p>
              <button
                type="button"
                onClick={() => void loadIndex()}
                className="rounded border border-line px-2.5 py-1 text-ink hover:border-ink-muted"
              >
                {labels.retry}
              </button>
            </div>
          )}
          {!loading && !error && entries.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-ink-muted">{labels.empty}</p>
          )}

          {!loading &&
            groupMeta.map(({ key, label }) => {
              const groupItems = entries.filter((e) => e.group === key);
              if (groupItems.length === 0) return null;
              return (
                <div key={key} className="mb-2 last:mb-0">
                  <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    {label}
                  </p>
                  {groupItems.map((entry) => {
                    const idx = entries.indexOf(entry);
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={entry.onSelect}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          active ? 'bg-bg text-ink' : 'text-ink-secondary hover:bg-bg/60'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{entry.title}</p>
                          {entry.subtitle && (
                            <p className="truncate text-xs text-ink-muted">{entry.subtitle}</p>
                          )}
                        </div>
                        {entry.id === 'action:theme' ? (
                          <Moon className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        ) : entry.id === 'action:lang' ? (
                          <Languages className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        ) : entry.id === 'action:email' ? (
                          <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Implement `src/components/islands/ProjectFilter.tsx`**

Write `src/components/islands/ProjectFilter.tsx`:
```tsx
import { useEffect, useState } from 'react';

export type ProjectCategory = 'ai-agent' | 'ai-app' | 'fullstack' | 'open-source';

export interface FilterableProject {
  title: string;
  summary: string;
  href: string;
  category: ProjectCategory;
  stack: string[];
}

interface Props {
  items: FilterableProject[];
  labels: {
    all: string;
    'ai-agent': string;
    'ai-app': string;
    fullstack: string;
    'open-source': string;
    empty: string;
  };
}

const CATEGORIES: Array<'all' | ProjectCategory> = [
  'all',
  'ai-agent',
  'ai-app',
  'fullstack',
  'open-source',
];

export default function ProjectFilter({ items, labels }: Props) {
  const [selected, setSelected] = useState<'all' | ProjectCategory>('all');

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('category');
    if (param && CATEGORIES.includes(param as 'all' | ProjectCategory)) {
      setSelected(param as 'all' | ProjectCategory);
    }
  }, []);

  function selectCategory(cat: 'all' | ProjectCategory) {
    setSelected(cat);
    const url = new URL(window.location.href);
    if (cat === 'all') {
      url.searchParams.delete('category');
    } else {
      url.searchParams.set('category', cat);
    }
    window.history.replaceState({}, '', url);
  }

  const visible =
    selected === 'all' ? items : items.filter((item) => item.category === selected);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Project categories">
        {CATEGORIES.map((cat) => {
          const active = selected === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectCategory(cat)}
              className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
                active
                  ? 'border-ink bg-ink text-bg'
                  : 'border-line bg-surface text-ink-secondary hover:border-ink-muted hover:text-ink'
              }`}
            >
              {labels[cat]}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 text-sm text-ink-muted">{labels.empty}</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {visible.map((project) => (
            <a
              key={project.href}
              href={project.href}
              className="group block rounded-xl border border-line bg-surface p-5 transition-colors hover:border-ink-muted/60"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-medium tracking-tight text-ink transition-colors group-hover:text-accent">
                  {project.title}
                </h2>
                <span className="shrink-0 rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                  {labels[project.category]}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                {project.summary}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.stack.slice(0, 5).map((tech) => (
                  <span
                    key={tech}
                    className="rounded bg-bg px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Implement MDX interactive storytelling primitives (`AgentFlow.tsx` and `CodeTabs.tsx`)**

Write `src/components/mdx/AgentFlow.tsx`:
```tsx
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';

export interface AgentFlowStep {
  id: string;
  phase: string;
  label: string;
  latencyMs?: number;
  input: string;
  output: string;
}

interface Props {
  title?: string;
  steps: AgentFlowStep[];
}

export default function AgentFlow({ title = 'Agent Execution Trace', steps }: Props) {
  const [activeId, setActiveId] = useState(steps[0]?.id ?? '');
  const current = steps.find((s) => s.id === activeId) ?? steps[0];

  if (!current) return null;

  return (
    <div className="not-prose my-7 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="font-mono text-xs font-medium text-ink">{title}</span>
        {current.latencyMs !== undefined && (
          <span className="font-mono text-[11px] text-ink-muted">{current.latencyMs}ms</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-bg/60 px-3.5 py-3">
        {steps.map((step, idx) => {
          const active = step.id === current.id;
          return (
            <div key={step.id} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveId(step.id)}
                className={`rounded-md border px-2.5 py-1 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/10 text-ink'
                    : 'border-line bg-surface text-ink-secondary hover:border-ink-muted hover:text-ink'
                }`}
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  {step.phase}
                </span>
                <span className="block text-xs font-medium">{step.label}</span>
              </button>
              {idx < steps.length - 1 && (
                <ChevronRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Input</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-md bg-bg p-3 font-mono text-xs leading-relaxed text-ink-secondary">
            {current.input}
          </pre>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Output</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-md bg-bg p-3 font-mono text-xs leading-relaxed text-ink">
            {current.output}
          </pre>
        </div>
      </div>
    </div>
  );
}
```

Write `src/components/mdx/CodeTabs.tsx`:
```tsx
import { useState } from 'react';

export interface CodeTab {
  label: string;
  code: string;
}

interface Props {
  tabs: CodeTab[];
}

export default function CodeTabs({ tabs }: Props) {
  const [active, setActive] = useState(0);
  const current = tabs[active];
  if (!current) return null;

  return (
    <div className="not-prose my-6 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex border-b border-line bg-bg/60 px-2 pt-1.5" role="tablist">
        {tabs.map((tab, idx) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            aria-selected={idx === active}
            onClick={() => setActive(idx)}
            className={`border-b-2 px-3 py-1.5 font-mono text-xs transition-colors ${
              idx === active
                ? 'border-accent text-ink'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink">
        <code>{current.code}</code>
      </pre>
    </div>
  );
}
```

- [ ] **Step 4: Mount `CommandPalette` in `src/layouts/BaseLayout.astro` and embed interactive MDX primitives in `reliable-agent-loops.mdx`**

Update `src/layouts/BaseLayout.astro` to import `CommandPalette` and render it inside `<body>` before `<slot name="overlays" />`:
```astro
<CommandPalette
  client:idle
  locale={locale}
  alternateHref={resolvedAlt.href}
  email={SITE.email}
  labels={{
    placeholder: t('cmd.placeholder'),
    empty: t('cmd.empty'),
    loading: t('cmd.loading'),
    error: t('cmd.error'),
    retry: t('cmd.retry'),
    projectsGroup: t('cmd.group.projects'),
    postsGroup: t('cmd.group.posts'),
    actionsGroup: t('cmd.group.actions'),
    actionTheme: t('cmd.action.theme'),
    actionLang: t('cmd.action.lang'),
    actionCopyEmail: t('cmd.action.copyEmail'),
    actionCopied: t('cmd.action.copied'),
  }}
/>
```

Update `src/content/blog/en/reliable-agent-loops.mdx` and `src/content/blog/zh/reliable-agent-loops.mdx` to import and showcase `<Callout />`, `<AgentFlow client:visible ... />`, and `<CodeTabs client:visible ... />`.

- [ ] **Step 5: Run `pnpm run check`**

Run:
```bash
pnpm run check
```
Expected: `0 errors`.

- [ ] **Step 6: Commit React islands and MDX primitives**

```bash
git add src/components/islands src/components/mdx src/layouts/BaseLayout.astro src/content/blog
git commit -m "feat: add CommandPalette, ProjectFilter, and interactive MDX AgentFlow/CodeTabs"
```

---

### Task 6: Shared Page Views (`src/components/views/`) & Bilingual Routes (`src/pages/`)

**Files:**
- Create: `src/components/views/HomeView.astro`
- Create: `src/components/views/ProjectsIndexView.astro`
- Create: `src/components/views/ProjectDetailView.astro`
- Create: `src/components/views/BlogIndexView.astro`
- Create: `src/components/views/BlogPostView.astro`
- Create: `src/components/views/AboutView.astro`
- Create: `src/pages/index.astro`, `src/pages/about.astro`, `src/pages/404.astro`
- Create: `src/pages/projects/index.astro`, `src/pages/projects/[slug].astro`
- Create: `src/pages/blog/index.astro`, `src/pages/blog/[slug].astro`
- Create: `src/pages/rss.xml.ts`, `src/pages/search-index.en.json.ts`, `src/pages/search-index.zh.json.ts`
- Create: `src/pages/zh/index.astro`, `src/pages/zh/about.astro`, `src/pages/zh/rss.xml.ts`
- Create: `src/pages/zh/projects/index.astro`, `src/pages/zh/projects/[slug].astro`
- Create: `src/pages/zh/blog/index.astro`, `src/pages/zh/blog/[slug].astro`

**Interfaces:**
- Consumes: `getCollection`, `render` (`astro:content`), `src/layouts/*`, `src/components/astro/*`, `src/components/islands/ProjectFilter.tsx`, `src/lib/*`, `src/i18n/*`
- Produces: All EN (`/`) and ZH (`/zh/`) HTML pages, RSS feeds (`/rss.xml`, `/zh/rss.xml`), client search JSON indexes (`/search-index.en.json`, `/search-index.zh.json`), and bilingual `/404.html`.

- [ ] **Step 1: Implement all 6 shared locale-aware views in `src/components/views/`**

Create:
- `HomeView.astro`: Hero with role badge, headline, concise bio, CTA links; 3-column Focus Pillars (`AI Agents`, `AI Applications`, `Full-Stack Systems`); Featured Projects grid (top 3 sorted via `sortProjects`); Latest Writing list (top 5 via `mergeBilingualPosts`). Outputs `Person` JSON-LD.
- `ProjectsIndexView.astro`: Page title + subtitle + `<ProjectFilter client:load items={...} labels={...} />`.
- `ProjectDetailView.astro`: Renders MDX content inside `ProseLayout`, showing category pill, role, stack chips, demo/repo links, highlights list, TOC, and resolved alternate-locale URL via `findTranslation`.
- `BlogIndexView.astro`: Chronological year-grouped list (`groupPostsByYear`) over `mergeBilingualPosts(allPosts, locale)`, showing reading time (`estimateReadingTime`) and explicit fallback language badge (`EN only` / `仅中文`) for single-language posts.
- `BlogPostView.astro`: Renders MDX content inside `ProseLayout`, showing title, date, reading time, tags, `BlogPosting` JSON-LD, fallback notice when untranslated, TOC, and previous/next post navigation.
- `AboutView.astro`: Bio, print/PDF button (`window.print()`), Experience & Focus timeline, Core Stack grouped by `AI & Agents` / `Frontend` / `Backend & Infra`, and direct contact links.

- [ ] **Step 2: Create EN and ZH route wrappers in `src/pages/` and `src/pages/zh/`**

- `src/pages/index.astro` -> `<HomeView locale="en" />`
- `src/pages/zh/index.astro` -> `<HomeView locale="zh" />`
- `src/pages/projects/index.astro` -> `<ProjectsIndexView locale="en" />`
- `src/pages/zh/projects/index.astro` -> `<ProjectsIndexView locale="zh" />`
- `src/pages/projects/[slug].astro` & `src/pages/zh/projects/[slug].astro`: `getStaticPaths()` filters `getCollection('projects')` by `locale`, extracts `slug = extractSlug(entry.id)`, renders `<ProjectDetailView ... />`.
- `src/pages/blog/index.astro` -> `<BlogIndexView locale="en" />`
- `src/pages/zh/blog/index.astro` -> `<BlogIndexView locale="zh" />`
- `src/pages/blog/[slug].astro` & `src/pages/zh/blog/[slug].astro`: `getStaticPaths()` filters published posts by `locale`, passes prev/next and `hasTranslation`, renders `<BlogPostView ... />`.
- `src/pages/about.astro` & `src/pages/zh/about.astro` -> `<AboutView locale="..." />`
- `src/pages/404.astro`: Clean bilingual not-found page with direct links to `/` and `/zh/`.

- [ ] **Step 3: Create RSS feeds and Search Index JSON endpoints**

Write `src/pages/rss.xml.ts` and `src/pages/zh/rss.xml.ts` using `@astrojs/rss`, filtering published posts by locale.

Write `src/pages/search-index.en.json.ts` and `src/pages/search-index.zh.json.ts` using `buildSearchIndex` from `src/lib/search.ts` so `CommandPalette` fetches a tiny static JSON payload on demand.

- [ ] **Step 4: Run `pnpm run check && pnpm test && pnpm run build`**

Run:
```bash
pnpm run check && pnpm test && pnpm run build
```
Expected: Type check passes with `0 errors`, all unit tests pass, and `astro build` emits `dist/` with EN & ZH routes, `/rss.xml`, `/zh/rss.xml`, `/search-index.en.json`, `/search-index.zh.json`, `sitemap-index.xml`, and `404.html`.

- [ ] **Step 5: Commit shared views, routes, RSS, and search indexes**

```bash
git add src/components/views src/pages
git commit -m "feat: add bilingual views, routes, RSS feeds, and static search indexes"
```

---

### Task 7: Build-Time OG Image Generation (`satori` + `@resvg/resvg-js`)

**Files:**
- Create: `src/lib/og.ts`
- Create: `src/pages/og/[...slug].png.ts`
- Test: `tests/og.test.ts`
- Modify: `src/components/views/HomeView.astro`, `ProjectDetailView.astro`, `BlogPostView.astro` (pass generated `/og/...png` paths to `ogImage`)

**Interfaces:**
- Consumes: `satori`, `@resvg/resvg-js`, `.woff` fonts from `node_modules/@fontsource/geist-sans` and `node_modules/@fontsource/noto-sans-sc`
- Produces:
  - `renderOgPng(opts: { title: string; subtitle: string; badge?: string; locale: Locale }): Promise<Buffer>`
  - Static routes `/og/home.png`, `/og/zh-home.png`, `/og/projects/{en,zh}/{slug}.png`, `/og/blog/{en,zh}/{slug}.png`.

- [ ] **Step 1: Write failing unit test `tests/og.test.ts`**

Write `tests/og.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { renderOgPng } from '../src/lib/og';

describe('renderOgPng', () => {
  it('generates a valid PNG buffer for English titles', async () => {
    const png = await renderOgPng({
      title: 'Building Reliable AI Agent Loops',
      subtitle: 'Deterministic state machines and trace replay in TypeScript.',
      badge: 'AI Agent',
      locale: 'en',
    });
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
    expect(png.byteLength).toBeGreaterThan(5_000);
  });

  it('generates a valid PNG buffer for Chinese titles without error', async () => {
    const png = await renderOgPng({
      title: '构建可靠的 AI Agent 执行循环',
      subtitle: '从确定性状态机到全链路评测回放的工程实践。',
      badge: 'AI Agent',
      locale: 'zh',
    });
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
    expect(png.byteLength).toBeGreaterThan(5_000);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:
```bash
pnpm test tests/og.test.ts
```
Expected: FAIL because `src/lib/og.ts` does not exist.

- [ ] **Step 3: Implement `src/lib/og.ts` and `src/pages/og/[...slug].png.ts`**

Write `src/lib/og.ts`:
```ts
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import type { Locale } from '../i18n/ui';
import { SITE } from '../i18n/ui';

interface FontEntry {
  name: string;
  data: Buffer;
  weight: 400 | 600;
  style: 'normal';
}

let cachedFonts: FontEntry[] | null = null;

function loadFirstExisting(paths: string[]): Buffer | null {
  for (const p of paths) {
    if (existsSync(p)) return readFileSync(p);
  }
  return null;
}

function getFonts(): FontEntry[] {
  if (cachedFonts) return cachedFonts;

  const geist400 = loadFirstExisting([
    resolve(process.cwd(), 'node_modules/@fontsource/geist-sans/files/geist-sans-latin-400-normal.woff'),
  ]);
  const geist600 = loadFirstExisting([
    resolve(process.cwd(), 'node_modules/@fontsource/geist-sans/files/geist-sans-latin-600-normal.woff'),
  ]);
  const notoSc = loadFirstExisting([
    resolve(process.cwd(), 'node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-500-normal.woff'),
    resolve(process.cwd(), 'node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff'),
  ]);

  const fonts: FontEntry[] = [];
  if (geist400) fonts.push({ name: 'Geist Sans', data: geist400, weight: 400, style: 'normal' });
  if (geist600) fonts.push({ name: 'Geist Sans', data: geist600, weight: 600, style: 'normal' });
  if (notoSc) {
    fonts.push({ name: 'Noto Sans SC', data: notoSc, weight: 400, style: 'normal' });
    fonts.push({ name: 'Noto Sans SC', data: notoSc, weight: 600, style: 'normal' });
  }

  if (fonts.length === 0) {
    throw new Error('No build-time OG fonts found in node_modules');
  }

  cachedFonts = fonts;
  return fonts;
}

export async function renderOgPng(opts: {
  title: string;
  subtitle: string;
  badge?: string;
  locale: Locale;
}): Promise<Buffer> {
  const svg = await satori(
    {
      type: 'div',
      props: {
        style: {
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          backgroundColor: '#0A0A0B',
          color: '#F4F4F5',
          fontFamily: 'Geist Sans, Noto Sans SC',
          border: '1px solid #27272A',
        },
        children: [
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
              children: [
                {
                  type: 'div',
                  props: {
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      fontSize: '24px',
                      fontWeight: 600,
                    },
                    children: [
                      {
                        type: 'div',
                        props: {
                          style: {
                            width: '12px',
                            height: '12px',
                            borderRadius: '9999px',
                            backgroundColor: '#60A5FA',
                          },
                        },
                      },
                      SITE.name,
                    ],
                  },
                },
                opts.badge
                  ? {
                      type: 'div',
                      props: {
                        style: {
                          border: '1px solid #27272A',
                          borderRadius: '9999px',
                          padding: '6px 18px',
                          fontSize: '18px',
                          color: '#A1A1AA',
                        },
                        children: opts.badge,
                      },
                    }
                  : null,
              ],
            },
          },
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
              },
              children: [
                {
                  type: 'div',
                  props: {
                    style: {
                      fontSize: opts.locale === 'zh' ? '50px' : '54px',
                      fontWeight: 600,
                      lineHeight: 1.2,
                      letterSpacing: '-0.02em',
                    },
                    children: opts.title,
                  },
                },
                {
                  type: 'div',
                  props: {
                    style: {
                      fontSize: '24px',
                      color: '#A1A1AA',
                      lineHeight: 1.45,
                    },
                    children: opts.subtitle,
                  },
                },
              ],
            },
          },
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1px solid #27272A',
                paddingTop: '24px',
                fontSize: '20px',
                color: '#71717A',
              },
              children: [
                'rodson.github.io',
                opts.locale === 'zh'
                  ? 'Web 全栈开发 · AI Agent 工程'
                  : 'Full-Stack Web · AI Agent Engineering',
              ],
            },
          },
        ],
      },
    },
    {
      width: 1200,
      height: 630,
      fonts: getFonts(),
    }
  );

  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } });
  return Buffer.from(resvg.render().asPng());
}
```

Write `src/pages/og/[...slug].png.ts` generating static paths for `home`, `zh-home`, all `projects`, and all published `blog` posts, returning `new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })`.

Update `HomeView.astro`, `ProjectDetailView.astro`, and `BlogPostView.astro` to pass their respective `/og/...png` URLs to `BaseLayout`/`ProseLayout`.

- [ ] **Step 4: Run tests and full build**

Run:
```bash
pnpm test && pnpm run build && ls -la dist/og
```
Expected: `tests/og.test.ts` passes (both EN and ZH PNG buffers valid) and `dist/og/` contains generated `.png` files for home, projects, and blog posts.

- [ ] **Step 5: Commit OG image pipeline**

```bash
git add src/lib/og.ts src/pages/og tests/og.test.ts src/components/views
git commit -m "feat: add build-time Satori + Resvg OG image generation with CJK support"
```

---

### Task 8: GitHub Actions CI/CD, README & End-to-End Verification

**Files:**
- Create: `.github/workflows/deploy.yml`
- Modify: `README.md`

**Interfaces:**
- Consumes: `package.json` scripts (`check`, `test`, `build`)
- Produces: Automated GitHub Pages CI/CD pipeline on `master` branch + updated documentation for local dev, content authoring, and GitHub Pages Settings switch.

- [ ] **Step 1: Create `.github/workflows/deploy.yml`**

Write `.github/workflows/deploy.yml`:
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [master]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Type check & unit tests
        run: pnpm run check && pnpm test

      - name: Build static site
        run: pnpm run build

      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Rewrite `README.md`**

Document local development (`pnpm install`, `pnpm dev`, `pnpm run check && pnpm test && pnpm run build`), how to add new MDX projects (`src/content/projects/{en,zh}/`) and blog posts (`src/content/blog/{en,zh}/`), and the one-time GitHub repo setting (**Settings → Pages → Build and deployment → Source → GitHub Actions**).

- [ ] **Step 3: Run full verification suite and visual browser preview check**

Run:
```bash
pnpm run check && pnpm test && pnpm run build
```
Then start `pnpm preview` and verify in browser (desktop & mobile viewports):
1. `/` (EN home) and `/zh/` (ZH home) render cleanly with zero console errors.
2. Light / Dark theme toggle works and persists across reloads with zero white flash.
3. `⌘K` Command Palette opens, loads `/search-index.{locale}.json`, filters projects/posts, and executes actions.
4. `/projects/` and `/zh/projects/` category filter updates cards and syncs `?category=`.
5. `/blog/reliable-agent-loops/` and `/zh/blog/reliable-agent-loops/` render Shiki code blocks, TOC, `<Callout />`, `<CodeTabs />`, and interactive `<AgentFlow />`.
6. `/blog/` shows the Chinese-only post with an explicit `中文 only` pill, and language switching on `/zh/blog/agent-eval-notes/` gracefully falls back to `/blog/`.
7. `/404.html`, `/rss.xml`, `/zh/rss.xml`, `/sitemap-index.xml`, and `/og/*.png` all exist and are valid.

- [ ] **Step 4: Commit CI/CD workflow and README**

```bash
git add .github/workflows/deploy.yml README.md
git commit -m "ci: add GitHub Actions Pages deployment workflow and update README"
```
