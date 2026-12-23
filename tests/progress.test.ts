import { expect, test } from 'bun:test';
import { fraction, resumeUrl, startedWorks, workStatus } from '../src/data/progress';

// No localStorage under bun test, so scroll positions read as 0.
const chapters = ['/a/', '/b/', '/c/'];

test('work status follows the chapters read', () => {
  expect(workStatus(chapters, {})).toBe('new');
  expect(workStatus(chapters, { '/a/': 1 })).toBe('reading');
  expect(workStatus(chapters, { '/a/': 1, '/b/': 1, '/c/': 1 })).toBe('done');
  expect(fraction(chapters, { '/a/': 1 })).toBeCloseTo(1 / 3);
});

test('resume reopens the last chapter, or the next unread one', () => {
  expect(resumeUrl(chapters, {}, '/b/')).toBe('/b/');
  expect(resumeUrl(chapters, { '/b/': 1 }, '/b/')).toBe('/c/');
  expect(resumeUrl(chapters, { '/a/': 1 })).toBe('/b/');
});

test('started works come latest first, with the page to go on from', () => {
  const saved = new Map([
    ['qs-read', '{"/a/":1,"/s/":1}'],
    ['qs-seen', '{"/s/":5,"/a/":9}'],
    ['qs-last', '{"url":"/t/"}'],
  ]);
  const before = globalThis.localStorage;
  globalThis.localStorage = { getItem: (key: string) => saved.get(key) ?? null } as Storage;
  try {
    const works = [['/s/'], chapters, ['/new/'], ['/t/']].map((urls) => ({ chapters: urls }));
    expect(startedWorks(works).map((w) => [w.next, w.status])).toEqual([
      ['/t/', 'reading'],
      ['/b/', 'reading'],
      ['/s/', 'done'],
    ]);
  } finally {
    globalThis.localStorage = before;
  }
});
