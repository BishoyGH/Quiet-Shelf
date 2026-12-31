import { afterAll, expect, test } from 'bun:test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { allow } from '../tools/commands/allow';
import { addCats, sandbox } from './helpers/qs';

const { dir, qs, remove } = sandbox();
afterAll(remove);

const WORK = 'the-cats-of-ulthar';
const latin = 'Vir est acerrimi Ingenii et paucarum Literarum';
const put = (n: number) =>
  qs(['chapter', 'put', WORK, String(n), '--title', 'قطط'], `قال: ${latin}.\n\nثم ذهب «بعيدا.\n`);
const failures = () => {
  const run = qs(['check', WORK, '--no-links']);
  return (run.out + run.err).split('\n').filter((l) => /: fail$/.test(l));
};

test('an exception is accepted for one chapter, listed, and removed', () => {
  expect(qs(addCats).code).toBe(0);
  for (const n of [1, 2]) expect(put(n).err).toBe('');
  const list = qs(['allow', 'list', WORK]).out;
  expect(list).toContain('Nothing is accepted yet');
  expect(list).toContain(`fail leftovers, chapter 1: ${latin}\n`); // the whole value, not cut short
  expect(list).not.toContain('« »'); // structure cannot be accepted

  const add = (value: string, ...more: string[]) =>
    qs(['allow', 'add', WORK, '--check', 'leftovers', '--value', value, '--reason', 'Quoted in Latin.', ...more]);
  expect(add('Vir est').err).toContain('does not report exactly');
  expect(add(latin, '--chapter', '3').err).toContain('does not report exactly');
  expect(add(latin, '--chapter', '0').err).toContain('--chapter');
  expect(add(latin, '--chapter', '1').err).toBe('');

  const after = qs(['allow', 'list', WORK]).out;
  expect(after).not.toContain(`chapter 1: ${latin}`);
  expect(after).toContain(`chapter 2: ${latin}`);
  const id = /^ {2}(\S+) {2}leftovers, chapter 1: /m.exec(after)?.[1] ?? '';
  expect(qs(['allow', 'remove', 'none']).err).toContain('qs allow remove <id>');
  expect(qs(['allow', 'remove', id]).out).toContain('no longer accepted');
  expect(qs(['allow', 'list', WORK]).out).toContain(`chapter 1: ${latin}`);
}, 20_000); // starts `qs` many times, which is slow on a busy computer

test('a new exception cancels the stored results of its check only', async () => {
  const { closeData, openData } = await import('./helpers/data');
  const { checks } = await import('../src/db/schema');
  const stored = async () => {
    const db = await openData(join(dir, 'data'));
    const rows = await db.select().from(checks).all();
    await closeData(db);
    return rows.map((r) => `${r.chapter} ${r.name}`);
  };
  expect(failures()).toContain(`${WORK} 1 leftovers: fail`);
  const before = await stored();
  qs(['allow', 'add', WORK, '--check', 'leftovers', '--value', latin, '--reason', 'Latin.', '--chapter', '2']);
  const now = await stored();
  expect(before.filter((r) => !now.includes(r))).toEqual(['2 leftovers']);
});

test('a source link can be accepted only when it is dead', async () => {
  const url = 'https://example.org/cats';
  const add = (status: 'ok' | 'dead') =>
    allow(
      ['add', WORK, '--check', 'metadata', '--value', url, '--reason', 'Gone.', '--data', join(dir, 'data')],
      async () => status,
    );
  await expect(add('ok')).rejects.toThrow('does not report exactly');
  expect(await add('dead')).toContain('Accepted');
});

test('chapter show and source show number the paragraphs', () => {
  expect(qs(['chapter', 'show', WORK, '1']).out).toBe(`[1] قال: ${latin}.\n\n[2] ثم ذهب «بعيدا.\n`);
  expect(qs(['chapter', 'show', WORK, '1', '--from', '2']).out).toBe('[2] ثم ذهب «بعيدا.\n');
  expect(qs(['chapter', 'show', WORK, '1', '--to', '3']).err).toContain('from 1 to 2');

  const at = ['--dir', join(dir, 'sources')];
  expect(qs(['source', 'show', WORK, ...at]).err).toContain('missing');
  mkdirSync(join(dir, 'sources', WORK), { recursive: true });
  const file = join(dir, 'sources', WORK, 'original.txt');
  writeFileSync(file, 'Header\n\nOne\nline.\n\nTwo.\n');
  expect(qs(['source', 'record', WORK, ...at]).err).toBe('');
  expect(qs(['source', 'show', WORK, '--from', '2', ...at]).out).toBe('[2] One line.\n\n[3] Two.\n');
  writeFileSync(file, 'Changed.');
  expect(qs(['source', 'show', WORK, ...at]).err).toContain('not the recorded source');
});
