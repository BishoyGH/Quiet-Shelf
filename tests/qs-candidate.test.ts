import { afterAll, expect, test } from 'bun:test';
import { addCats, sandbox } from './helpers/qs';

const box = sandbox();
afterAll(box.remove);

const add = (slug: string, change: Record<string, string> = {}) => {
  const options = {
    title: 'النافذة المفتوحة',
    original: 'The Open Window',
    byline: 'ساكي',
    'byline-original': 'Saki',
    year: '1911',
    genre: 'رعب',
    blurb: 'فتاة تحكي قصة.',
    words: '1210',
    language: 'en',
    source: 'https://example.org/window',
    rights: 'Public domain',
    ...change,
  };
  return box.qs(['candidate', 'add', slug, ...Object.entries(options).flatMap(([k, v]) => [`--${k}`, v])]);
};
const row = (name: string) =>
  box
    .qs(['candidate', 'targets'])
    .out.split('\n')
    .find((l) => l.startsWith(name))
    ?.match(/\d+/g)
    ?.map(Number);

test('candidates are listed, counted against the target, and leave the list as works', () => {
  expect(box.qs(addCats).err).toBe(''); // also puts the genre into the table
  expect(add('the-open-window').err).toBe('');
  expect(add('short-one', { words: '900' }).err).toBe('');
  const list = box.qs(['candidate', '--genre', 'رعب']).out;
  expect(list.indexOf('short-one')).toBeGreaterThan(-1);
  expect(list.indexOf('short-one')).toBeLessThan(list.indexOf('the-open-window'));

  expect(box.qs(['candidate', 'target', 'رعب', '10']).err).toBe('');
  expect(row('رعب')).toEqual([1, 2, 10, 7]);

  expect(box.qs(addCats.map((a) => (a === 'the-cats-of-ulthar' ? 'the-open-window' : a))).err).toBe('');
  expect(row('رعب')).toEqual([2, 1, 10, 7]);
  expect(row('total')).toEqual([2, 1, 10, 7]);

  expect(box.qs(['candidate', 'remove', 'short-one']).err).toBe('');
  expect(box.qs(['candidate']).out).toContain('No candidates.');
});

test('a candidate that is a work, repeated or incomplete is refused', () => {
  expect(add('the-cats-of-ulthar').err).toContain('already in the library');
  expect(add('twice').err).toBe('');
  expect(add('twice').err).toContain('already a candidate');
  expect(add('x', { genre: 'شعر' }).err).toContain('Unknown genre');
  expect(add('x', { words: '0' }).code).toBe(1);
  expect(add('x', { rights: '' }).err).toContain('--rights');
  expect(add('x', { title: 'The Open Window' }).code).toBe(1);
  expect(box.qs(['candidate', 'target', 'رعب', 'many']).code).toBe(1);
  expect(box.qs(['candidate', 'remove', 'twice', 'no-such']).err).toContain('no-such');
  expect(box.qs(['candidate']).out).toContain('twice');
});
