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
