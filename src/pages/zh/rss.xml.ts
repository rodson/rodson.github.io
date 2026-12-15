import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, useTranslations } from '@/i18n/ui';
import { getLocalizedPath } from '@/i18n/utils';
import { extractSlug, filterPublishedPosts } from '@/lib/content';

export const GET: APIRoute = async (context) => {
  const t = useTranslations('zh');
  const posts = filterPublishedPosts(await getCollection('blog'))
    .filter((post) => post.data.locale === 'zh')
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());

  return rss({
    title: t('site.title'),
    description: t('site.description'),
    site: context.site ?? SITE.url,
    customData: '<language>zh-CN</language>',
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.publishedAt,
      link: getLocalizedPath(`/blog/${extractSlug(post.id)}`, 'zh'),
    })),
  });
};
