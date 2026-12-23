import { afterAll, expect, test } from 'bun:test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { addCats, sandbox } from './helpers/qs';

const { dir, qs, remove } = sandbox();
afterAll(remove);

test('a note is listed for its work, and a note with no work everywhere', () => {
  expect(qs(addCats).code).toBe(0);
  expect(qs(['note', 'add', '--kind', 'open-point', '--text', 'سؤال', '--work', 'the-cats-of-ulthar']).code).toBe(0);
  expect(qs(['note', 'add', '--kind', 'style', '--text', 'قرار عام']).code).toBe(0);
  expect(qs(['note', 'add', '--kind', 'report', '--text', 'تقرير عام']).code).toBe(0);
  const texts = (args: string[]) => JSON.parse(qs(['note', 'list', ...args]).out).map((n: { text: string }) => n.text);
  expect(texts(['the-cats-of-ulthar'])).toEqual(['سؤال', 'قرار عام', 'تقرير عام']);
  expect(texts([])).toEqual(['قرار عام', 'تقرير عام']);
  expect(texts(['the-cats-of-ulthar', '--kind', 'style'])).toEqual(['قرار عام']);
  expect(qs(['note', 'list', '--kind', 'memo']).err).toContain('--kind');
});

test('bad notes are refused', () => {
  expect(qs(['note', 'add', '--kind', 'memo', '--text', 'x']).err).toContain('--kind');
  expect(qs(['note', 'add', '--kind', 'style']).code).toBe(1);
  expect(qs(['note', 'add', '--kind', 'style', '--text', '???']).err).toContain('encoding');
  expect(qs(['note', 'add', '--kind', 'style', '--text', 'x', '--work', 'none']).err).toContain('No work');
});

test('a report file may be all English', () => {
  const file = join(dir, 'report.md');
  writeFileSync(file, '## Review\n\nNo omissions found.\n');
  expect(qs(['note', 'add', '--kind', 'report', '--file', file]).err).toBe('');
});
