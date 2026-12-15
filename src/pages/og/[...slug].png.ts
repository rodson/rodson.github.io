import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { useTranslations } from '@/i18n/ui';
import { extractSlug, filterPublishedPosts } from '@/lib/content';
import { renderOgPng, type OgImageOptions } from '@/lib/og';

export const getStaticPaths: GetStaticPaths = async () => {
  const tEn = useTranslations('en');
  const tZh = useTranslations('zh');

  const projects = await getCollection('projects');
  const posts = filterPublishedPosts(await getCollection('blog'));

  const paths: Array<{ params: { slug: string }; props: OgImageOptions }> = [
    {
      params: { slug: 'home' },
      props: {
        title: tEn('hero.headline'),
        subtitle: tEn('site.description'),
        badge: tEn('hero.role'),
        locale: 'en',
      },
    },
    {
      params: { slug: 'zh-home' },
      props: {
        title: tZh('hero.headline'),
        subtitle: tZh('site.description'),
        badge: tZh('hero.role'),
        locale: 'zh',
      },
    },
  ];

  for (const project of projects) {
    const t = useTranslations(project.data.locale);
    const categoryKey = `projects.filter.${project.data.category}` as const;
    paths.push({
      params: {
        slug: `projects/${project.data.locale}/${extractSlug(project.id)}`,
      },
      props: {
        title: project.data.title,
        subtitle: project.data.summary,
        badge: t(categoryKey),
        locale: project.data.locale,
      },
    });
  }

  for (const post of posts) {
    const t = useTranslations(post.data.locale);
    paths.push({
      params: {
        slug: `blog/${post.data.locale}/${extractSlug(post.id)}`,
      },
      props: {
        title: post.data.title,
        subtitle: post.data.description,
        badge: post.data.tags[0] ?? t('nav.blog'),
        locale: post.data.locale,
      },
    });
  }

  return paths;
};

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOgPng(props as OgImageOptions);
  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
    },
  });
};
