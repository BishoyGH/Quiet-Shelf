import { afterAll, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { dropUnpublished } from '../scripts/drop-unpublished';

const dir = mkdtempSync(join(tmpdir(), 'qs-drop-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test('only the pictures of works with a page are left', () => {
  const kept = [
    'stories/a/index.html',
    'books/b/index.html',
    'images/b/1.webp',
    'images/covers/a.webp',
    'images/covers/a-wide.webp',
    'images/covers/b.webp',
  ];
  const dropped = ['images/c/1.webp', 'images/covers/c.webp', 'images/covers/a-b.webp'];
  for (const file of [...kept, ...dropped]) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), '');
  }
  expect(dropUnpublished(dir)).toBe(3);
  expect(kept.every((f) => existsSync(join(dir, f)))).toBe(true);
  expect(dropped.some((f) => existsSync(join(dir, f)))).toBe(false);
});

test('a build with no works keeps no pictures', () => {
  const empty = join(dir, 'empty');
  mkdirSync(join(empty, 'images/covers'), { recursive: true });
  writeFileSync(join(empty, 'images/covers/a.webp'), '');
  expect(dropUnpublished(empty)).toBe(1);
});
