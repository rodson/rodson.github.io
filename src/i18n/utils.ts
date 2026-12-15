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
