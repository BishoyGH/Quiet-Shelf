// The catalogue in data/dump/ against the rules in site.ts.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { QUOTES } from '../src/data/quotes';
import { GENRES, shelves } from '../src/data/site';

const works = [...new Bun.Glob('*/work.json').scanSync('data/dump/works')].map((file) =>
  JSON.parse(readFileSync(`data/dump/works/${file}`, 'utf8')),
);

test('every work has a source link and genres from the fixed list', () => {
  const bad = works.filter(
    (w) =>
      !w.sources.some((r: { url: string }) => r.url.startsWith('https://')) ||
      w.genres.some((g: { genre: string }) => !(GENRES as readonly string[]).includes(g.genre)),
  );
  expect(bad.map((w) => w.slug)).toEqual([]);
});

test('a story is exactly one chapter', () => {
  expect(works.filter((w) => w.kind === 'story' && w.chapters.length > 1).map((w) => w.slug)).toEqual([]);
});

test('shelves name only works that exist', () => {
  const slugs = new Set(works.map((w) => w.slug));
  expect(shelves.flatMap((s) => s.match.slugs ?? []).filter((s) => !slugs.has(s))).toEqual([]);
});

test('every quotation is short, said once, and word for word in its text', () => {
  const bad = QUOTES.filter(({ slug, text }, i) => {
    const files = [...new Bun.Glob('chapter-*.md').scanSync(`data/dump/works/${slug}`)];
    const found = files.some((file) => readFileSync(`data/dump/works/${slug}/${file}`, 'utf8').includes(text));
    return (
      !found || text.length > 110 || QUOTES.findIndex((q) => q.text === text) !== i || QUOTES[i + 1]?.slug === slug
    );
  });
  expect(bad).toEqual([]);
});
