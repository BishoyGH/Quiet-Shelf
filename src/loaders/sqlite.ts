// Content loaders that read the catalogue: a local copy of the database in D1, or of the snapshot in git, made first.
import type { Loader, LoaderContext } from 'astro/loaders';
import { build, render, restore } from '../../tools/db/dump';
import { DB, DUMP, LOCAL } from '../../tools/db/paths';
import { lostWorks, publishedWorks, withDump } from '../../tools/review/published';
import { closeDb, type Db, openDb } from '../db/client';
import * as s from '../db/schema';

// The site for readers has only published works. The development site has them all, with a banner on the others,
// and so has a test build with QS_DRAFTS=1.
const withDrafts = import.meta.env.DEV || process.env.QS_DRAFTS === '1';

let preparing: Promise<void> | undefined;

async function prepare() {
  // CI has no sign-in to Cloudflare: it builds what git holds.
  if (process.env.CI || process.env.QS_SNAPSHOT) return restore(LOCAL, DUMP, { force: true });
  const remote = openDb(DB);
  await build(LOCAL, await render(remote));
  if (import.meta.env.DEV) return;
  // A work that was published must not leave the site by mistake, for example through an edit in Studio.
  const before = await withDump(publishedWorks);
  const copy = openDb(LOCAL);
  try {
    const lost = await lostWorks([...before], copy);
    if (lost.length)
      throw new Error(`These works are published in ${DUMP}/ and would leave the site: ${lost.join(', ')}.`);
  } finally {
    closeDb(copy);
  }
}

async function read<T>(run: (db: Db) => Promise<T>): Promise<T> {
  preparing ??= prepare();
  await preparing;
  const db = openDb(LOCAL);
  try {
    return await run(db);
  } finally {
    closeDb(db);
  }
}

const byPosition = <T extends { position: number }>(rows: T[]) => rows.sort((a, b) => a.position - b.position);

async function fill(
  { store, parseData, renderMarkdown, generateDigest }: LoaderContext,
  entries: { id: string; data: Record<string, unknown>; body?: string }[],
) {
  store.clear();
  for (const { id, data, body } of entries)
    store.set({
      id,
      data: await parseData({ id, data }),
      body,
      digest: generateDigest({ ...data, body }),
      rendered: body === undefined ? undefined : await renderMarkdown(body),
    });
}

// Stories are served by slug, the chapters of longer works as <slug>/chapter-NN.
export const textLoader = (which: 'stories' | 'chapters'): Loader => ({
  name: `sqlite-${which}`,
  load: async (context) =>
    fill(
      context,
      await read(async (db) => {
        const published = await publishedWorks(db);
        const stories = new Set(
          (await db.select().from(s.works).all()).filter((w) => w.kind === 'story').map((w) => w.slug),
        );
        return (await db.select().from(s.chapters).all())
          .filter((c) => stories.has(c.work) === (which === 'stories') && (withDrafts || published.has(c.work)))
          .map((c) => ({
            id: which === 'stories' ? c.work : `${c.work}/chapter-${String(c.number).padStart(2, '0')}`,
            data: { title: c.title, order: c.position, ...(c.note !== null && { note: c.note }) },
            body: c.body,
          }));
      }),
    ),
});

export const workLoader = (): Loader => ({
  name: 'sqlite-works',
  load: async (context) =>
    fill(
      context,
      await read(async (db) => {
        const authors = byPosition(await db.select().from(s.workAuthors).all());
        const genres = byPosition(await db.select().from(s.workGenres).all());
        const sources = await db.select().from(s.sources).all();
        const published = await publishedWorks(db);
        // A work whose text was removed has no page to show.
        const written = new Set((await db.select({ work: s.chapters.work }).from(s.chapters).all()).map((c) => c.work));
        return (await db.select().from(s.works).all())
          .filter((w) => published.has(w.slug) || (withDrafts && written.has(w.slug)))
          .map((w) => {
            const own = sources.filter((r) => r.work === w.slug);
            const original = own.find((r) => r.role === 'original');
            if (!original)
              throw new Error(`${w.slug} has no original source. Add one with \`qs work set ${w.slug} --source\`.`);
            return {
              id: w.slug,
              data: {
                position: w.position,
                kind: w.kind,
                slug: w.slug,
                title: w.title,
                original: w.original,
                author: w.byline,
                authorOriginal: w.bylineOriginal,
                authors: authors.filter((a) => a.work === w.slug).map((a) => a.author),
                year: w.year,
                source: original.url,
                relay: own.find((r) => r.role === 'relay')?.url,
                blurb: w.blurb,
                genres: genres.filter((g) => g.work === w.slug).map((g) => g.genre),
                color: w.color,
                addedAt: w.addedAt,
                draft: !published.has(w.slug),
              },
            };
          });
      }),
    ),
});
