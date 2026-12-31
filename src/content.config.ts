import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { WORK_KINDS } from './data/site';
import { textLoader, workLoader } from './loaders/files';

// All three are read from the files in data/ (see src/loaders/files.ts).
const text = {
  title: z.string(),
  note: z.string().optional(), // short reader note (e.g. offensive passages)
};

// Multi-chapter works only, served at /books/<slug>/chapter-NN/
const chapters = defineCollection({
  loader: textLoader('chapters'),
  schema: z.object({ ...text, order: z.number() }),
});

// Single short stories, served at /stories/<slug>/
const stories = defineCollection({
  loader: textLoader('stories'),
  schema: z.object(text),
});

const works = defineCollection({
  loader: workLoader(),
  schema: z.object({
    position: z.number(),
    kind: z.enum(WORK_KINDS),
    slug: z.string(),
    title: z.string(),
    original: z.string(),
    author: z.string(),
    authorOriginal: z.string(),
    authors: z.array(z.string()),
    year: z.string(),
    source: z.string(), // the original
    relay: z.string().optional(), // the English version of a work translated through one
    blurb: z.string(),
    genres: z.array(z.string()),
    color: z.string(),
    addedAt: z.string(),
    draft: z.boolean(), // not published: on the development site only
  }),
});

export const collections = { chapters, stories, works };
