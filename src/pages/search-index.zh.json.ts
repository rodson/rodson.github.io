import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { extractSlug, mergeBilingualPosts, sortProjects } from '@/lib/content';
import { buildSearchIndex } from '@/lib/search';

export const GET: APIRoute = async () => {
  const projects = sortProjects(
    (await getCollection('projects')).filter((p) => p.data.locale === 'zh')
  );
  const mergedPosts = mergeBilingualPosts(await getCollection('blog'), 'zh');

  const items = buildSearchIndex({
    locale: 'zh',
    projects: projects.map((p) => ({
      slug: extractSlug(p.id),
      title: p.data.title,
      summary: p.data.summary,
      tags: [p.data.category, ...p.data.stack],
      locale: p.data.locale,
    })),
    posts: mergedPosts.map(({ entry }) => ({
      slug: extractSlug(entry.id),
      title: entry.data.title,
      description: entry.data.description,
      tags: entry.data.tags,
      locale: entry.data.locale,
    })),
  });

  return new Response(JSON.stringify(items), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
