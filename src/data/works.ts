import { getCollection } from 'astro:content';
import { writePlan } from '../covers/plan';
import { getBooks } from './catalogue';
import { seeded } from './random';
import { planOf } from './scenes';
import { authorsOf, isMultiChapter, isRussian, type Shelf, shelves, shelvesOf, worksOf, workUrl } from './site';

// Per-work data shared by the home library and the shelf pages: chapter URLs, reading time
// from the real text, shelf membership. Entries whose text is not on this branch are skipped.
const WPM = 180; // quiet Arabic reading speed; only used for the length labels
const words = (t: string) => (t.match(/\S+/g) || []).length;

/** How the cover is drawn, for Cover.astro. */
export const planOfBook = (b: Parameters<typeof isRussian>[0]) => writePlan(planOf({ ...b, russian: isRussian(b) }));

let built: ReturnType<typeof readWorks> | undefined;
/** The works with text. Counting their words is slow, so a build does it once; the dev server follows changes. */
export function getWorks() {
  if (!import.meta.env.PROD) return readWorks();
  built ??= readWorks();
  return built;
}

async function readWorks() {
  const books = await getBooks();
  const chapters = await getCollection('chapters');
  const stories = await getCollection('stories');
  const hasText = (b: (typeof books)[number]) =>
    isMultiChapter(b) ? chapters.some((c) => c.id.startsWith(b.slug + '/')) : stories.some((s) => s.id === b.slug);

  return books.filter(hasText).map((b) => {
    const own = isMultiChapter(b)
      ? chapters.filter((c) => c.id.startsWith(b.slug + '/')).sort((x, y) => x.data.order - y.data.order)
      : stories.filter((s) => s.id === b.slug);
    const w = own.reduce((n, e) => n + words(e.body ?? ''), 0);
    return {
      slug: b.slug,
      kind: b.kind,
      url: workUrl(b),
      title: b.title,
      author: b.author,
      authors: authorsOf(b),
      authorOriginal: b.authorOriginal,
      original: b.original,
      year: b.year,
      genres: b.genres,
      color: b.color,
      plan: planOfBook(b),
      blurb: b.blurb,
      shelves: shelvesOf(b).map((s) => s.slug),
      chapters: isMultiChapter(b) ? own.map((c) => `/books/${c.id}/`) : [workUrl(b)],
      minutes: Math.max(1, Math.round(w / WPM)),
      added: b.addedAt,
    };
  });
}
export type WorkData = Awaited<ReturnType<typeof readWorks>>[number];

// Shelves that have at least two works with text, each with its works (oldest publication first).
export async function getShelves() {
  const books = await getBooks();
  const all = await getWorks();
  const pictured = new Set<string>();
  const yr = (w: WorkData) => parseInt(w.year.match(/\d{4}/)?.[0] || '', 10) || 9999;
  return shelves
    .map((s: Shelf) => {
      const slugs = new Set(worksOf(s, books).map((b) => b.slug));
      const ws = all.filter((w) => slugs.has(w.slug)).sort((a, b) => yr(a) - yr(b));
      return { shelf: s, works: ws, minutes: ws.reduce((n, w) => n + w.minutes, 0) };
    })
    .filter((x) => x.works.length >= 2)
    .map((x) => {
      // The work whose cover stands for the shelf: always the same one, and not the one of another shelf.
      const order = shuffle(x.works, x.shelf.slug);
      const cover = order.find((w) => !pictured.has(w.slug)) ?? order[0];
      pictured.add(cover.slug);
      return { ...x, cover };
    });
}

/** The same mixed order in every build. */
export const shuffle = (works: WorkData[], key = '') =>
  [...works].sort((a, b) => seeded(key + a.slug)() - seeded(key + b.slug)());

/** Authors with their works, the one with most works first. A work by two authors counts for both. */
export function authorsWithWorks(works: WorkData[]) {
  const own = Map.groupBy(
    works.flatMap((work) => work.authors.map((name) => ({ name, work }))),
    (x) => x.name,
  );
  return [...own]
    .map(([name, list]) => ({
      name,
      works: list.map((x) => x.work),
      url: `/library/#${new URLSearchParams({ authors: name })}`,
    }))
    .sort((a, b) => b.works.length - a.works.length || a.name.localeCompare(b.name, 'ar'));
}

/** Four works that share the most authors and genres with this one. */
export function similarTo(work: WorkData, works: WorkData[]) {
  const shared = (a: string[], b: string[]) => a.filter((x) => b.includes(x)).length;
  const score = (w: WorkData) => shared(w.authors, work.authors) + 2 * shared(w.genres, work.genres);
  return shuffle(works, work.slug)
    .filter((w) => w.slug !== work.slug && score(w) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);
}
