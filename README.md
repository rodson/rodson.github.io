# rodson.github.io

Personal portfolio, project showcase, and bilingual (EN / 中文) engineering blog built with Astro.

## Stack

- **Framework:** Astro 5 (static output) with React 19 interactive islands
- **Styling:** Tailwind CSS v4 + Geist / Geist Mono / Instrument Serif / Noto Sans SC (`@fontsource`)
- **Content:** MDX (`@astrojs/mdx`) with Astro Content Collections & Zod schemas
- **Search & Feeds:** Static locale search indexes (`/search-index.{en,zh}.json`), RSS (`/rss.xml`, `/zh/rss.xml`), sitemap, and build-time OG images (`satori` + `@resvg/resvg-js`)
- **Tooling:** TypeScript, `astro check`, Vitest, pnpm

## Local Development

Requires **Node.js >= 22** and **pnpm** (`packageManager: pnpm@12.16.1`).

```bash
# Install dependencies
pnpm install

# Start local dev server
pnpm dev

# Type-check, run unit tests, and build static site
pnpm run check && pnpm test && pnpm run build

# Preview production build locally
pnpm preview
```

## Authoring Content

Content lives in `src/content/` and is validated by `src/content.config.ts`. Use matching `translationKey` values across `en/` and `zh/` files to link translations; single-locale entries are supported and automatically labeled.

### Projects (`src/content/projects/{en,zh}/`)

Add an `.mdx` file under `src/content/projects/en/` and/or `src/content/projects/zh/`:

```mdx
---
title: Project Title
summary: One-line summary of the project.
locale: en # 'en' | 'zh'
translationKey: my-project
category: ai-agent # 'ai-agent' | 'ai-app' | 'fullstack' | 'open-source'
role: Creator & Lead Engineer
stack: [TypeScript, Astro, React]
featured: true
order: 10
publishedAt: 2026-01-15
repoUrl: https://github.com/rodson/my-project
demoUrl: https://example.com
highlights:
  - Key architectural or product highlight
---

Project write-up in MDX...
```

### Blog Posts (`src/content/blog/{en,zh}/`)

Add an `.mdx` file under `src/content/blog/en/` and/or `src/content/blog/zh/`:

```mdx
---
title: Post Title
description: Short summary used for cards, RSS, and OG images.
locale: en # 'en' | 'zh'
translationKey: my-post
publishedAt: 2026-01-15
updatedAt: 2026-01-20 # optional
tags: [agents, engineering]
draft: false
---

Post content in MDX...
```

## Deployment (GitHub Pages)

Pushes to `master` automatically run `.github/workflows/deploy.yml` (type-check, unit tests, static build, and GitHub Pages deploy).

**One-time repository setup:**
Go to **Settings → Pages → Build and deployment → Source → GitHub Actions**.
