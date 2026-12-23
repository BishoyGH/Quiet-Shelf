import { getCollection } from 'astro:content';
import { getBooks } from './catalogue';
import { authorsOf, isMultiChapter, type Shelf, shelves, shelvesOf, worksOf, workUrl } from './site';

// Per-work data shared by the home library and the shelf pages: chapter URLs, reading time
// from the real text, shelf membership. Entries whose text is not on this branch are skipped.
const WPM = 180; // quiet Arabic reading speed; only used for the length labels
const words = (t: string) => (t.match(/\S+/g) || []).length;

export async function getWorks() {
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
      blurb: b.blurb,
      shelves: shelvesOf(b).map((s) => s.slug),
      chapters: isMultiChapter(b) ? own.map((c) => `/books/${c.id}/`) : [workUrl(b)],
      minutes: Math.max(1, Math.round(w / WPM)),
      added: b.addedAt,
    };
  });
}
export type WorkData = Awaited<ReturnType<typeof getWorks>>[number];

// Shelves that have at least two works with text, each with its works (oldest publication first).
export async function getShelves() {
  const books = await getBooks();
  const all = await getWorks();
  const yr = (w: WorkData) => parseInt(w.year.match(/\d{4}/)?.[0] || '', 10) || 9999;
  return shelves
    .map((s: Shelf) => {
      const slugs = new Set(worksOf(s, books).map((b) => b.slug));
      const ws = all.filter((w) => slugs.has(w.slug)).sort((a, b) => yr(a) - yr(b));
      return { shelf: s, works: ws, minutes: ws.reduce((n, w) => n + w.minutes, 0) };
    })
    .filter((x) => x.works.length >= 2);
}
