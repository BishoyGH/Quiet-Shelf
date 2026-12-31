// A correction of an approved text: what changed, the comparison of only that, and the approval that rests on it.
import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Db } from '../src/db/client';
import * as s from '../src/db/schema';
import { CHECKS } from '../tools/checks';
import { approve } from '../tools/commands/approve';
import { chapter } from '../tools/commands/chapter';
import { changesOf, correction } from '../tools/commands/correction';
import { quote } from '../tools/commands/quote';
import { alignCommand, source } from '../tools/commands/source';
import { recordsFor, stateOf } from '../tools/review/state';
import { withDb as onFiles } from '../tools/store/files';
import { hashText } from '../tools/store/hash';
import type { Ask } from '../tools/translate/run';
import { closeData, openData } from './helpers/data';

const WORK = 'cats';
const lines = (word: string) => Array.from({ length: 6 }, (_, i) => `${word} ${i + 1}`);
const body = `${lines('هذه فقرة رقم').join('\n\n')}\n`;
const realSession = process.env.CLAUDE_CODE_SESSION_ID;
let dir: string;
let data: string;

const run = <T>(f: (db: Db) => T | Promise<T>) => onFiles(data, f);
const git = (...args: string[]) => {
  const out = Bun.spawnSync(['git', '-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args]);
  if (!out.success) throw new Error(out.stderr.toString());
};
const checks = () =>
  run(async (db) => {
    const { chapter: c } = await recordsFor(db, WORK, 1);
    await db.delete(s.checks).run();
    for (const { name, version } of CHECKS)
      await db
        .insert(s.checks)
        .values({ work: WORK, chapter: 1, chapterHash: c.bodyHash, name, version, result: 'pass' })
        .run();
  });
const put = async (text: string, ...options: string[]) => {
  writeFileSync(join(dir, 'text.md'), text);
  await chapter(['put', WORK, '1', '--file', join(dir, 'text.md'), '--data', data, ...options]);
  await alignCommand([WORK, '1', '--save', '--dir', dir, '--data', data]);
  await checks();
};
const yes = (reason: string, ...options: string[]) =>
  approve([WORK, '--title', 'قطط', '--reason', reason, '--data', data, ...options]);
const state = () => run(async (db) => stateOf(await recordsFor(db, WORK, 1)));
// Answers with these remarks, and keeps what was asked.
const asking = (meaning = '', reader = '') => {
  const seen: Record<string, string> = {};
  const ask: Ask = async (step, text) => {
    seen[step] = text;
    return `<issues>${step === 'meaning' ? meaning : reader}</issues>`;
  };
  return { seen, compare: () => correction([WORK, '1', '--dir', dir, '--data', data, '--since', 'HEAD'], () => ask) };
};

beforeEach(async () => {
  process.env.CLAUDE_CODE_SESSION_ID = 'corrector';
  dir = mkdtempSync(join(tmpdir(), 'qs-correction-'));
  data = join(dir, 'data');
  mkdirSync(join(dir, WORK));
  writeFileSync(join(dir, WORK, 'original.txt'), lines('This is paragraph').join('\n\n'));
  const db = await openData(data);
  await db
    .insert(s.works)
    .values({
      slug: WORK,
      kind: 'story',
      title: 'قطط',
      original: 'Cats',
      byline: 'كاتب',
      bylineOriginal: 'Writer',
      year: '1920',
      blurb: 'نبذة',
      color: '#123456',
      addedAt: '2026-01-01',
    })
    .run();
  await db
    .insert(s.chapters)
    .values({ work: WORK, number: 1, position: 1, title: 'قطط', body, bodyHash: hashText(body) })
    .run();
  await db
    .insert(s.sources)
    .values({ id: 'src', work: WORK, role: 'original', language: 'en', url: 'https://example.org' })
    .run();
  await closeData(db);
  await source(['record', WORK, '--dir', dir, '--data', data]);
  await put(body);
  await yes('The owner read it.');
  git('init', '-q');
  git('add', 'data');
  git('-c', 'core.hooksPath=none', 'commit', '-qm', 'x');
});
afterEach(() => {
  if (realSession === undefined) delete process.env.CLAUDE_CODE_SESSION_ID;
  else process.env.CLAUDE_CODE_SESSION_ID = realSession;
  rmSync(dir, { recursive: true, force: true });
});

test('only the changed paragraphs are compared, and they are shown before and after', async () => {
  await put(body.replace('رقم 3', 'أخرى 3'));
  const { seen, compare } = asking();
  const out = await compare();
  expect(out).toContain('Before: هذه فقرة رقم 3\nAfter [3]: هذه فقرة أخرى 3');
  expect(out).toContain('1 changed places, passed');
  expect(seen.meaning).toContain('This is paragraph 3');
  expect(seen.meaning).not.toContain('paragraph 4');
  expect(seen.reader).toContain('أخرى 3');
  expect(await yes('The remark of the owner.', '--correction')).toContain('1 of 1');
  expect(await state()).toBe('approved');
});

test('a serious remark blocks the approval, and a later comparison of a better text allows it', async () => {
  await put(body.replace('رقم 3', 'خطأ 3'));
  await expect(yes('x', '--correction')).rejects.toThrow('qs correction cats 1');
  expect(await asking('3 | major | خطأ | paragraph | معنى آخر').compare()).toContain('FAILED');
  await expect(yes('x', '--correction')).rejects.toThrow('have not passed');
  await expect(yes('Standing approval of 2026-12-29')).rejects.toThrow('session verify');
  await put(body.replace('رقم 3', 'أخرى 3'));
  await expect(yes('x', '--correction')).rejects.toThrow('have not passed'); // that result was about another text
  expect(await asking('3 | minor | أخرى | paragraph | صغيرة', '3 | أخرى | صعبة').compare()).toContain('passed');
  await yes('x', '--correction');
  expect(await state()).toBe('approved');
});

test('a removed paragraph, the title and the note are part of the comparison', async () => {
  await put(body.replace('هذه فقرة رقم 3\n\n', ''), '--note', 'تنبيه جديد');
  const { seen, compare } = asking();
  const out = await compare();
  expect(out).toContain('After: removed, below paragraph 2');
  expect(out).toContain('Note after:  تنبيه جديد');
  expect(seen.meaning).toContain('paragraph 3'); // the source of the lost one goes along with its neighbours
  expect(seen.reader).toContain('تنبيه جديد');
});

test('the original of a removed paragraph is compared, also when the gap has a reason', async () => {
  await put(body.replace('هذه فقرة رقم 3\n\n', ''));
  await run(async (db) => {
    // As if the aligner had left source paragraph 3 alone, and the session had explained it away.
    const [one] = await db.select().from(s.alignments).all();
    const sides = (arabicParagraphs: number[], sourceParagraphs: number[], id: string) => ({
      ...one!,
      id,
      arabicParagraphs,
      sourceParagraphs,
      reason: arabicParagraphs.length ? null : 'Not needed.',
    });
    await db.delete(s.alignments).run();
    for (const row of [
      sides([1], [1], 'a'),
      sides([2], [2], 'b'),
      sides([], [3], 'c'),
      sides([3], [4], 'd'),
      sides([4], [5], 'e'),
      sides([5], [6], 'f'),
    ])
      await db.insert(s.alignments).values(row).run();
  });
  const { seen, compare } = asking();
  await compare();
  expect(seen.meaning).toContain('This is paragraph 3');
  expect(seen.meaning).not.toContain('This is paragraph 6');
});

test('a lost line break is a change', async () => {
  const verse = body.replace('هذه فقرة رقم 3', '> سطر أول\n> سطر ثان');
  await put(verse);
  await asking().compare();
  await yes('x', '--correction');
  git('add', 'data');
  git('-c', 'core.hooksPath=none', 'commit', '-qm', 'verse');
  await put(verse.replace('أول\n> ', 'أول > '));
  expect(await asking().compare()).toContain('Before: > سطر أول\n> سطر ثان\nAfter [3]: > سطر أول > سطر ثان');
});

test('a comparison made before a failed audit or for another source counts no more', async () => {
  await put(body.replace('رقم 3', 'أخرى 3'));
  await asking().compare();
  await run((db) => db.update(s.corrections).set({ at: '2000-01-01T00:00:00.000Z' }).run());
  await expect(yes('x', '--correction')).rejects.toThrow('have not passed'); // older than the alignment
  await asking().compare();
  await run((db) =>
    db
      .update(s.ownerApprovals)
      .set({ sourceHash: hashText('another') })
      .run(),
  );
  await expect(asking().compare()).rejects.toThrow('not approved for this source');
});

test('a text that was never approved needs a check of the whole chapter', async () => {
  await run((db) => db.delete(s.ownerApprovals).run());
  await put(body.replace('رقم 3', 'أخرى 3'));
  await expect(asking().compare()).rejects.toThrow('not approved for this source');
});

test('changes are found in their places', () => {
  expect(changesOf(['a', 'b', 'c'], ['a', 'x', 'c', 'd'])).toEqual([
    { before: ['b'], after: [2], at: 1 },
    { before: [], after: [4], at: 3 },
  ]);
  expect(changesOf(['a', 'b'], ['b'])).toEqual([{ before: ['a'], after: [], at: 0 }]);
  expect(changesOf(['a'], ['a'])).toEqual([]);
});

test('a Bible quotation is recorded only if the text has it, and then has to stay', async () => {
  const add = (text: string) => quote(['add', WORK, '1', '--reference', 'Luke 1:1', '--text', text, '--data', data]);
  await expect(add('ليس في النص')).rejects.toThrow('word for word');
  expect(await add('هذه فقرة رقم 2')).toContain('Luke 1:1');
  const list = await quote(['list', WORK, '--data', data]);
  expect(list).toContain('«هذه فقرة رقم 2»');
  await quote(['remove', list.split(' ')[0]!, '--data', data]);
  expect(await quote(['list', '--data', data])).toBe('None.');
});
