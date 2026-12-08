import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Multi-chapter works only. One Markdown file per chapter: src/content/chapters/<book>/chapter-01.md
const chapters = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/chapters' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    note: z.string().optional(), // short reader note (e.g. offensive passages)
  }),
});

// Single short stories: src/content/stories/<slug>.md, served at /stories/<slug>/
const stories = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/stories' }),
  schema: z.object({
    title: z.string(),
    note: z.string().optional(),
  }),
});

export const collections = { chapters, stories };
