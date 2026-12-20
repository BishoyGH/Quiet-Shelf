import { expect, test } from 'bun:test';
import { fraction, resumeUrl, workStatus } from '../src/data/progress';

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
