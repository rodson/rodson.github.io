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
