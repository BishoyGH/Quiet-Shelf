import { expect, test } from 'bun:test';
import { readdirSync } from 'node:fs';
import { books, GENRES, isMultiChapter } from '../src/data/site';

const slugs = books.map((b) => b.slug);

test('slugs are unique', () => {
  expect(slugs.filter((s, i) => slugs.indexOf(s) !== i)).toEqual([]);
});

test('every work has a source link and genres from the fixed list', () => {
  const bad = books.filter(
    (b) => !b.source.startsWith('https://') || b.genres.some((g) => !(GENRES as readonly string[]).includes(g)),
  );
  expect(bad.map((b) => b.slug)).toEqual([]);
});

test('every text file has a site.ts entry of the right kind', () => {
  const stories = readdirSync('src/content/stories').map((f) => f.replace(/\.md$/, ''));
  const chapters = readdirSync('src/content/chapters');
  expect(stories.filter((s) => !books.some((b) => b.slug === s && !isMultiChapter(b)))).toEqual([]);
  expect(chapters.filter((s) => !books.some((b) => b.slug === s && isMultiChapter(b)))).toEqual([]);
});
