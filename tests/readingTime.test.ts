import { expect, test } from 'bun:test';
import { readingLabel, readingMinutes } from '../src/data/readingTime';

const words = (n: number) => 'كلمة '.repeat(n);

test('180 words a minute, never under one minute', () => {
  expect(readingMinutes(undefined)).toBe(1);
  expect(readingMinutes(words(900))).toBe(5);
});

test('label switches from minutes to hours', () => {
  expect(readingLabel(words(360))).toBe('زمن القراءة: دقيقتان');
  expect(readingLabel(words(180 * 120))).toBe('زمن القراءة: نحو ساعتين');
});
