import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per chapter: src/content/chapters/<book>/chapter-01.md
const chapters = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/chapters' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    note: z.string().optional(), // short reader note (e.g. offensive passages)
  }),
});

export const collections = { chapters };
