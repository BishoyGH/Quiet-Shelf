// Content loaders that read the catalogue from the files in data/.
import { resolve, sep } from 'node:path';
import type { Loader, LoaderContext } from 'astro/loaders';
import { publishedWorks } from '../../tools/review/published';
import { DATA, withDb } from '../../tools/store/files';
import { type Db, messageOf } from '../db/client';
import * as s from '../db/schema';

// The site for readers has only published works. The development site has them all, with a banner on the others,
// and so has a test build with QS_DRAFTS=1.
const withDrafts = import.meta.env.DEV || process.env.QS_DRAFTS === '1';

type Entry = { id: string; data: Record<string, unknown>; body?: string };

// The development server shows an edit as soon as its file is saved.
async function load(context: LoaderContext, entries: (db: Db) => Promise<Entry[]>) {
  await fill(context, await withDb(DATA, entries));
  if (!context.watcher) return;
  const works = resolve(DATA, 'works') + sep;
  context.watcher.add(works);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const changed = (path: string) => {
    if (!resolve(path).startsWith(works) || path.endsWith('.new')) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        await fill(context, await withDb(DATA, entries));
      } catch (e) {
        context.logger.error(messageOf(e)); // a file that is half written: the pages stay as they were
      }
    }, 200);
  };
  for (const event of ['add', 'change', 'unlink'] as const) context.watcher.on(event, changed);
}

const byPosition = <T extends { position: number }>(rows: T[]) => rows.sort((a, b) => a.position - b.position);

async function fill({ store, parseData, renderMarkdown, generateDigest }: LoaderContext, entries: Entry[]) {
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
  name: which,
  load: async (context) =>
    load(context, async (db) => {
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
});

export const workLoader = (): Loader => ({
  name: 'works',
  load: async (context) =>
    load(context, async (db) => {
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
});
