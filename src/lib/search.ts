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
