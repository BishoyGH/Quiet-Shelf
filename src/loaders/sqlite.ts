// Content loaders that read the catalogue database, built from data/dump/ first.
import type { Loader, LoaderContext } from 'astro/loaders';
import { hasUnsavedChanges, restore } from '../../tools/db/dump';
import { DB, DUMP } from '../../tools/db/paths';
import { publishedWorks } from '../../tools/review/published';
import { closeDb, type Db, openDb } from '../db/client';
import * as s from '../db/schema';

// The site for readers has only published works. The development site has them all, with a banner on the others,
// and so has a test build with QS_DRAFTS=1.
const withDrafts = import.meta.env.DEV || process.env.QS_DRAFTS === '1';

let prepared = false;

function read<T>(run: (db: Db) => T): T {
  if (!prepared) {
    // Edits not yet dumped are the newest text, so they are built as they are.
    if (hasUnsavedChanges(DB, DUMP)) console.warn(`Building from ${DB}, which has changes not yet in ${DUMP}/.`);
    else restore(DB, DUMP);
    prepared = true;
  }
  const db = openDb(DB);
  try {
    return run(db);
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
  load: (context) =>
    fill(
      context,
      read((db) => {
        const published = publishedWorks(db);
        const stories = new Set(
          db
            .select()
            .from(s.works)
            .all()
            .filter((w) => w.kind === 'story')
            .map((w) => w.slug),
        );
        return db
          .select()
          .from(s.chapters)
          .all()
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
  load: (context) =>
    fill(
      context,
      read((db) => {
        const authors = byPosition(db.select().from(s.workAuthors).all());
        const genres = byPosition(db.select().from(s.workGenres).all());
        const sources = db.select().from(s.sources).all();
        const published = publishedWorks(db);
        // A work whose text was removed has no page to show.
        const written = new Set(
          db
            .select({ work: s.chapters.work })
            .from(s.chapters)
            .all()
            .map((c) => c.work),
        );
        return db
          .select()
          .from(s.works)
          .all()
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
