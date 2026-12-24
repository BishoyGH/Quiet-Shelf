import { afterAll, expect, test } from 'bun:test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { approvedWorks, pick } from '../tools/commands/status';
import { addCats, sandbox } from './helpers/qs';

const { dir, qs, remove } = sandbox();
afterAll(remove);

type Status = Parameters<typeof approvedWorks>[0][number];
const work = (slug: string, ...states: string[]) =>
  ({ work: { slug }, chapters: states.map((state) => ({ state })) }) as unknown as Status;

test('a work is published only when it has chapters and all are approved', () => {
  const all = [work('done', 'approved', 'approved'), work('part', 'approved', 'reviewed'), work('empty')];
  expect(approvedWorks(all).map((w) => w.work.slug)).toEqual(['done']);
});

test('audit picks different works, and never more than there are', () => {
  const works = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const five = pick(works, 5);
  expect(new Set(five).size).toBe(5);
  expect(five.every((w) => works.includes(w))).toBe(true);
  expect(pick(works, 5, () => 0)).toEqual(['a', 'b', 'c', 'd', 'e']);
  expect(pick(works, 20).sort()).toEqual(works);
});

test('status by batch, work and chapter', () => {
  expect(qs([...addCats, '--batch', 'B01']).err).toBe('');
  const file = join(dir, 'text.md');
  writeFileSync(file, 'كلمة وكلمة أخرى\n');
  expect(qs(['chapter', 'put', 'the-cats-of-ulthar', '1', '--file', file, '--title', 'قطط']).err).toBe('');
  const line = (args: string[], start: string) =>
    qs(['status', ...args])
      .out.split('\n')
      .find((l) => l.startsWith(start))
      ?.split(/\s{2,}/);
  // The checks were not run: a draft of three words.
  expect(line([], 'B01')).toEqual(['B01', '1', '0', '0', '1', '3', '1', '0', '0', '0']);
  expect(line(['B01'], 'the-cats')?.slice(0, 4)).toEqual(['the-cats-of-ulthar', '0', '1', '3']);
  expect(line(['the-cats-of-ulthar'], '1 ')?.slice(1, 3)).toEqual(['3', 'draft']);
  expect(qs(['status', 'B02']).err).toContain('No work in batch');
  expect(qs(['status', 'no-such-work']).code).toBe(1);
  expect(qs(['work', 'set', 'the-cats-of-ulthar', '--batch', 'one']).err).toContain('--batch');
  expect(qs(['audit']).out).toContain('Nothing to audit');
});
