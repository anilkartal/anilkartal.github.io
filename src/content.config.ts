import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    lang: z.enum(['tr', 'en']),
    slugKey: z.string(),
    code: z.string().optional(),
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    status: z.enum(['active', 'prototype', 'open-source', 'research', 'completed']).default('active'),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    preview: z.string().optional(),
    github: z.string().url().optional(),
    demo: z.string().url().optional(),
    draft: z.boolean().default(false),
  }),
});

const experiments = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/experiments' }),
  schema: z.object({
    lang: z.enum(['tr', 'en']),
    slugKey: z.string(),
    code: z.string().optional(),
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    category: z.string(),
    model: z.string().optional(),
    tags: z.array(z.string()).default([]),
    status: z.enum(['active', 'prototype', 'open-source', 'research', 'completed']).default('research'),
    preview: z.string().optional(),
    github: z.string().url().optional(),
    demo: z.string().url().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, experiments };
