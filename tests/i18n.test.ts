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
