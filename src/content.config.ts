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
