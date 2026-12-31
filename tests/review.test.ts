import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { type Db, write } from '../src/db/client';
import * as s from '../src/db/schema';
import { CHECKS } from '../tools/checks';
import { completeness } from '../tools/checks/completeness';
import { contextsFor, runOne, store } from '../tools/checks/run';
import { approve } from '../tools/commands/approve';
import { chapter } from '../tools/commands/chapter';
import { auditStage, fix, parseParagraphs, pickSample, review, verify } from '../tools/commands/review';
import { alignCommand, source } from '../tools/commands/source';
import { work } from '../tools/commands/work';
import { lostWorks, publishedWorks } from '../tools/review/published';
import { failuresOf, recordsFor, stateOf } from '../tools/review/state';
import { hashText } from '../tools/store/hash';
import { closeData, openData } from './helpers/data';

const WORK = 'cats';
const body = `${Array.from({ length: 60 }, (_, i) => `فقرة رقم ${i + 1}`).join('\n\n')}\n`;
const edited = body.replace('فقرة رقم 7\n', 'جملة رقم 7\n');
const realSession = process.env.CLAUDE_CODE_SESSION_ID;
let dir: string;
let path: string;

async function withDb<T>(run: (db: Db) => T | Promise<T>): Promise<T> {
  const db = await openData(path);
  try {
    return await run(db);
  } finally {
    await closeData(db);
  }
}
const state = () => withDb(async (db) => stateOf(await recordsFor(db, WORK, 1)));

// Records a result of every check for the chapter's current text, as `qs check` does.
async function runChecks(result: 'pass' | 'warn' | 'fail' = 'pass') {
  await withDb(async (db) => {
    const { chapter } = await recordsFor(db, WORK, 1);
    await db.delete(s.checks).run();
    for (const { name, version } of CHECKS)
      await db
        .insert(s.checks)
        .values({ work: WORK, chapter: 1, chapterHash: chapter.bodyHash, name, version, result })
        .run();
  });
}

type Command = (argv: string[]) => Promise<string>;
const as = (session: string, command: Command, action: string, ...options: string[]) => {
  process.env.CLAUDE_CODE_SESSION_ID = session;
  return command([action, WORK, '1', ...options, '--data', path]);
};
const start = (session: string, command: Command) => as(session, command, 'start', '--model', 'test', '--dir', dir);
const put = async (session: string, text: string, ...options: string[]) => {
  const file = join(dir, 'text.md');
  writeFileSync(file, text);
  await as(session, chapter, 'put', '--file', file, ...options);
};
const idOf = (out: string) => /finding (\S+)/.exec(out)?.[1] as string;

async function passReview(session: string) {
  await start(session, review);
  return as(session, review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
}
async function passVerify(session: string) {
  await start(session, verify);
  await as(session, verify, 'sample', '--paragraphs', 'all');
  return as(session, verify, 'finish', '--verdict', 'passed');
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'qs-review-'));
  path = join(dir, 'data');
  mkdirSync(join(dir, WORK));
  writeFileSync(join(dir, WORK, 'original.txt'), 'source');
  await withDb(async (db) => {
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
      .values({
        work: WORK,
        number: 1,
        position: 1,
        title: 'قطط',
        body,
        bodyHash: hashText(body),
        draftSession: 'drafter',
      })
      .run();
    await db
      .insert(s.sources)
      .values({
        id: 'src',
        work: WORK,
        role: 'original',
        language: 'en',
        url: 'https://example.org',
        textHash: hashText('source'),
      })
      .run();
  });
  await runChecks();
});
afterEach(() => {
  if (realSession === undefined) delete process.env.CLAUDE_CODE_SESSION_ID;
  else process.env.CLAUDE_CODE_SESSION_ID = realSession;
  rmSync(dir, { recursive: true, force: true });
});

test('a chapter goes from draft to checked, reviewed and approved', async () => {
  await withDb((db) => db.delete(s.checks).run());
  expect(await state()).toBe('draft');
  await runChecks('warn');
  expect(await state()).toBe('checked');
  expect(await passReview('A')).toContain('now: reviewed');
  expect(await passVerify('B')).toContain('now: approved');
});

test('approval is lost after a one-word edit, even when the checks pass again', async () => {
  await passReview('A');
  await passVerify('B');
  await put('X', edited);
  expect(await state()).toBe('draft');
  await runChecks();
  expect(await state()).toBe('checked');
});

test('approval is lost when the source changes', async () => {
  await passReview('A');
  await passVerify('B');
  await withDb((db) =>
    db
      .update(s.sources)
      .set({ textHash: hashText('new') })
      .run(),
  );
  expect(await state()).toBe('checked');
  await withDb((db) => db.update(s.sources).set({ textHash: null }).run());
  expect(await state()).toBe('checked');
  await expect(start('C', review)).rejects.toThrow('source fetch');
});

test('approval is lost when a check fails or has a newer version', async () => {
  await passReview('A');
  await passVerify('B');
  await withDb((db) => db.update(s.checks).set({ result: 'fail' }).where(eq(s.checks.name, 'dialect')).run());
  expect(await state()).toBe('draft');
  await runChecks();
  expect(await state()).toBe('approved');
  await withDb((db) => db.update(s.checks).set({ version: 0 }).where(eq(s.checks.name, 'dialect')).run());
  expect(await state()).toBe('draft');
});

test('a session cannot start with a source file that is missing or not the recorded text', async () => {
  const file = join(dir, WORK, 'original.txt');
  writeFileSync(file, 'another text');
  await expect(start('A', review)).rejects.toThrow('not the recorded source');
  rmSync(file);
  await expect(start('A', review)).rejects.toThrow('missing');
});

test('neither stage can pass while the automatic checks fail', async () => {
  await start('A', review);
  await runChecks('fail');
  await expect(as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all')).rejects.toThrow(
    'checks do not pass',
  );
  await runChecks();
  await as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await runChecks('fail');
  await expect(start('B', verify)).rejects.toThrow('checks do not pass');
});

test('a review must cover every paragraph', async () => {
  await start('A', review);
  await expect(as('A', review, 'finish', '--verdict', 'passed')).rejects.toThrow('--paragraphs');
  await expect(as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', '1-59')).rejects.toThrow('59 of 60');
  await as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', '1-30,31-60');
  expect(await state()).toBe('reviewed');
});

test('a review cannot pass with an open finding, and a fix must be in the text', async () => {
  await start('A', review);
  const add = ['--category', 'meaning', '--severity', 'major', '--paragraph', '7', '--before', 'فقرة رقم 7'];
  const id = idOf(await as('A', review, 'finding', ...add));
  const finish = () => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await expect(finish()).rejects.toThrow(id);
  const fix = () => as('A', review, 'finding', '--id', id, '--status', 'fixed', '--after', 'جملة رقم 7');
  await expect(fix()).rejects.toThrow('not in the chapter');
  await put('A', edited);
  await runChecks();
  await fix();
  expect(await finish()).toContain('now: reviewed');
  await expect(as('A', review, 'finding', ...add)).rejects.toThrow('no open review');
});

test('rejecting a finding needs a reason', async () => {
  await start('A', review);
  const add = ['--category', 'name', '--severity', 'minor', '--status', 'rejected'];
  await expect(as('A', review, 'finding', ...add)).rejects.toThrow('--reason');
  await as('A', review, 'finding', ...add, '--reason', 'The glossary has this form.');
});

test('one session cannot take two parts', async () => {
  await expect(start('drafter', review)).rejects.toThrow('drafted or changed');
  await passReview('A');
  await expect(start('A', review)).rejects.toThrow('fresh session');
  await expect(start('A', verify)).rejects.toThrow('fresh session');
  await expect(start('drafter', verify)).rejects.toThrow('drafted or changed');
  await start('B', verify);
  await expect(start('B', review)).rejects.toThrow('fresh session');
});

test('a session that changed the text outside a review cannot review or verify it', async () => {
  await put('X', edited);
  await runChecks();
  await expect(start('X', review)).rejects.toThrow('drafted or changed');
  await passReview('A');
  await expect(start('X', verify)).rejects.toThrow('drafted or changed');
});

test('the drafter stays barred after someone else changes the text', async () => {
  await put('X', edited);
  await runChecks();
  await passReview('A');
  await expect(start('drafter', verify)).rejects.toThrow('drafted or changed');
  await expect(start('X', verify)).rejects.toThrow('drafted or changed');
});

test('a review cannot pass when another session changed the text meanwhile', async () => {
  await start('A', review);
  await put('X', edited);
  await runChecks();
  await expect(as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all')).rejects.toThrow(
    'Session X changed',
  );
});

test('approval is lost when the title or the reader note changes', async () => {
  for (const [option, n] of [
    ['--title', 1],
    ['--note', 2],
  ] as const) {
    await passReview(`A${n}`);
    expect(await passVerify(`B${n}`)).toContain('now: approved');
    await put(`X${n}`, body, option, 'نص آخر');
    expect(await state()).toBe('draft');
    await runChecks();
    expect(await state()).toBe('checked');
  }
});

test('a verification that fails late still cancels the ones that passed before it', async () => {
  await passReview('A');
  await start('B1', verify);
  await passReview('C');
  expect(await passVerify('B2')).toContain('now: approved');
  const id = idOf(await as('B1', verify, 'finding', '--category', 'meaning', '--severity', 'critical'));
  await as('B1', verify, 'finish', '--verdict', 'failed');
  await start('E', review);
  await as('E', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'The meaning is right.');
  expect(await state()).toBe('checked');
});

test('a verification cannot approve from a review that was cancelled meanwhile', async () => {
  await passReview('A');
  await start('B1', verify);
  await start('B2', verify);
  await as('B2', verify, 'sample', '--paragraphs', 'all');
  const id = idOf(await as('B1', verify, 'finding', '--category', 'meaning', '--severity', 'major'));
  await as('B1', verify, 'finish', '--verdict', 'failed');
  await start('C', review);
  await as('C', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'The meaning is right.');
  await as('C', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await expect(as('B2', verify, 'finish', '--verdict', 'passed')).rejects.toThrow('no longer counts');
  expect(await state()).toBe('reviewed');
});

test('closing a finding takes a new explanation', async () => {
  await passReview('A');
  await start('B', verify);
  const text = ['--after', 'فقرة رقم 7', '--reason', 'Wrong tense.'];
  const id = idOf(await as('B', verify, 'finding', '--category', 'meaning', '--severity', 'major', ...text));
  await as('B', verify, 'finish', '--verdict', 'failed');
  await start('C', review);
  await expect(as('C', review, 'finding', '--id', id, '--status', 'fixed')).rejects.toThrow('--after');
  await expect(as('C', review, 'finding', '--id', id, '--status', 'rejected')).rejects.toThrow('--reason');
  await as('C', review, 'finding', '--id', id, '--status', 'fixed', '--after', 'فقرة رقم 7');
});

test('a changed source text cancels the check results; an unchanged one keeps them', async () => {
  const record = (...options: string[]) => source(['record', WORK, '--dir', dir, '--data', path, ...options]);
  await record();
  expect(await state()).toBe('checked');
  writeFileSync(join(dir, WORK, 'original.txt'), 'a longer source');
  await expect(record()).rejects.toThrow('CHANGED');
  await record('--accept');
  expect(await state()).toBe('draft');
});

test('a source saved by hand can be recorded and reviewed', async () => {
  await withDb((db) => db.update(s.sources).set({ textHash: null }).run());
  await source(['record', WORK, '--dir', dir, '--data', path]);
  await runChecks();
  expect(await passReview('A')).toContain('now: reviewed');
});

test('a source saved by hand with a byte order mark can be reviewed', async () => {
  await withDb((db) => db.update(s.sources).set({ textHash: null }).run());
  writeFileSync(join(dir, WORK, 'original.txt'), '\uFEFFsource\r\n');
  await source(['record', WORK, '--dir', dir, '--data', path]);
  expect(await source(['status', WORK, '--dir', dir, '--data', path])).toContain('ok');
  expect(await start('A', review)).toContain('started');
});

test('a gap takes a reason, which survives a new alignment while its paragraph is the same', async () => {
  const paragraphs = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}`);
  writeFileSync(join(dir, WORK, 'original.txt'), [...paragraphs, 'Note. '.repeat(100)].join('\n\n'));
  await source(['record', WORK, '--accept', '--dir', dir, '--data', path]);
  process.env.CLAUDE_CODE_SESSION_ID = 'A';
  const align = (...options: string[]) => alignCommand([WORK, '1', '--dir', dir, '--data', path, ...options]);
  const check = () =>
    withDb(async (db) => completeness.run((await contextsFor(db, WORK, { sourcesDir: dir, links: new Map() }))[0]));
  const explain = () => align('--source', '61', '--reason', 'A note by the transcriber.');

  await expect(explain()).rejects.toThrow('no saved alignment');
  await align('--save');
  expect((await check())[0].message).toContain('Source paragraph 61');
  await expect(align('--source', '5', '--reason', 'x')).rejects.toThrow('no gap at source 5');
  await expect(align('--source', '61')).rejects.toThrow('--reason');
  await expect(align('--source', '61', '--reason', 'x', '--with', '60')).rejects.toThrow('--reason');
  await runChecks();
  await explain();
  expect(await state()).toBe('draft'); // the checks have to run again
  expect(await check()).toEqual([]);

  await put('X', edited);
  expect((await check())[0]).toMatchObject({ result: 'fail', message: expect.stringContaining('out of date') });
  await expect(explain()).rejects.toThrow('out of date');
  expect(await align('--save')).toContain('explained: A note');
  expect(await check()).toEqual([]);

  // A changed source may have another paragraph 61.
  writeFileSync(join(dir, WORK, 'original.txt'), [...paragraphs, 'Text. '.repeat(100)].join('\n\n'));
  await source(['record', WORK, '--accept', '--dir', dir, '--data', path]);
  expect(await align('--save')).toContain('not kept');
  expect((await check())[0].message).toContain('Source paragraph 61');
});

test('a short chapter with an extra source paragraph passes once the reason is recorded', async () => {
  const lines = (word: string) => Array.from({ length: 10 }, (_, i) => `${word} ${i + 1}`);
  await put('X', lines('فقرة رقم').join('\n\n'));
  writeFileSync(join(dir, WORK, 'original.txt'), [...lines('Paragraph'), 'Note. '.repeat(100)].join('\n\n'));
  await source(['record', WORK, '--accept', '--dir', dir, '--data', path]);
  const align = (...options: string[]) => alignCommand([WORK, '1', '--dir', dir, '--data', path, ...options]);
  const check = async () => {
    await runChecks();
    await withDb(async (db) => {
      const ctx = (await contextsFor(db, WORK, { sourcesDir: dir, links: new Map() }))[0];
      await write(db, store(db, ctx, runOne(ctx, [completeness]), [completeness]));
    });
  };
  await align('--save');
  await check();
  await start('A', review);
  const finish = () => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await expect(finish()).rejects.toThrow('completeness (failed)');
  await align('--source', '11', '--reason', 'A note by the transcriber.');
  await check();
  expect(await finish()).toContain('now: reviewed');
});

// Aligns the chapter with a source that has one paragraph more, and gives the function that settles its gap.
async function gapped(text = [...Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}`), 'LOST. '.repeat(100)]) {
  writeFileSync(join(dir, WORK, 'original.txt'), text.join('\n\n'));
  await source(['record', WORK, '--accept', '--dir', dir, '--data', path]);
  const align = async (session: string, ...options: string[]) => {
    process.env.CLAUDE_CODE_SESSION_ID = session;
    const out = await alignCommand([WORK, '1', '--dir', dir, '--data', path, ...options]);
    await runChecks();
    return out;
  };
  await align('drafter', '--save');
  return align;
}

test('a reason for a gap is shown to both stages, and a new one needs a new review', async () => {
  const align = await gapped();
  await align('drafter', '--source', '61', '--reason', 'Not needed.');
  const out = await start('A', review);
  expect(out).toContain('Not needed.');
  expect(out).toContain('original 61: LOST.');
  expect(out).toContain('paragraphs 1 to 61 of the original');
  await as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(await start('B', verify)).toContain('Not needed.');
  await as('B', verify, 'sample', '--paragraphs', 'all');
  expect(await as('B', verify, 'finish', '--verdict', 'passed')).toContain('now: approved');

  await Bun.sleep(5);
  await align('X', '--source', '61', '--reason', 'Another reason.');
  expect(await state()).toBe('checked');
  await Bun.sleep(5);
  await passReview('C');
  await expect(start('X', verify)).rejects.toThrow('changed the alignment');
  await Bun.sleep(5);
  expect(await passVerify('D')).toContain('now: approved');
});

test('a new range needs a new review; saving the same alignment again does not', async () => {
  const align = await gapped();
  await align('drafter', '--save', '--to', '60');
  await Bun.sleep(5);
  await passReview('A');
  await Bun.sleep(5);
  expect(await passVerify('B')).toContain('now: approved');
  await Bun.sleep(5);
  await align('X', '--save', '--to', '60');
  expect(await state()).toBe('approved');
  await align('X', '--save', '--to', '59');
  expect(await state()).toBe('checked');
});

test('a verification can be finished as failed when the alignment changed meanwhile', async () => {
  const align = await gapped();
  await align('drafter', '--source', '61', '--reason', 'Not needed.');
  await Bun.sleep(5);
  await passReview('A');
  await Bun.sleep(5);
  await start('B', verify);
  await as('B', verify, 'sample', '--paragraphs', 'all');
  await Bun.sleep(5);
  await align('X', '--source', '61', '--reason', 'Another reason.');
  await expect(as('B', verify, 'finish', '--verdict', 'passed')).rejects.toThrow('alignment changed');
  expect(await as('B', verify, 'finish', '--verdict', 'failed')).toContain('now: checked');
});

test('a second join to one paragraph does not hide who made the first', async () => {
  const paragraphs = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}`);
  const align = await gapped([...paragraphs, 'LOST. '.repeat(100), 'GONE. '.repeat(100)]);
  await start('A', review);
  await Bun.sleep(5);
  await align('X', '--source', '61', '--with', '60');
  await align('A', '--source', '62', '--with', '60');
  await expect(as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all')).rejects.toThrow(
    'alignment changed',
  );
  await as('A', review, 'finish', '--verdict', 'failed');
  await Bun.sleep(5);
  await passReview('C');
  await expect(start('X', verify)).rejects.toThrow('changed the alignment');
});

test('decisions are shown with the text of the source they belong to, and without it when out of date', async () => {
  await withDb((db) =>
    db
      .insert(s.sources)
      .values({ id: 'rel', work: WORK, role: 'relay', language: 'en', url: 'https://example.org/r' })
      .run(),
  );
  const paragraphs = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}`);
  writeFileSync(join(dir, WORK, 'relay.txt'), [...paragraphs, 'RELAY. '.repeat(100)].join('\n\n'));
  const options = ['--role', 'relay', '--dir', dir, '--data', path];
  await source(['record', WORK, ...options]);
  process.env.CLAUDE_CODE_SESSION_ID = 'X';
  await alignCommand([WORK, '1', '--save', ...options]);
  await alignCommand([WORK, '1', '--source', '61', '--reason', 'Not needed.', ...options]);
  expect(await start('A', review)).toContain('relay 61: RELAY.');
  await put('Y', `فقرة جديدة\n\n${body}`);
  const out = await start('C', review);
  expect(out).toContain('out of date');
  expect(out).toContain('Not needed.');
  expect(out).not.toContain('RELAY.');
});

test('a session does not pass a gap that another one explained meanwhile', async () => {
  const align = await gapped();
  await start('A', review);
  await Bun.sleep(5);
  await align('X', '--source', '61', '--reason', 'Not needed.');
  const finish = () => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await expect(finish()).rejects.toThrow('after this session started');
  await as('A', review, 'finish', '--verdict', 'failed');
  await Bun.sleep(5);
  expect(await start('C', review)).toContain('Not needed.');
  await Bun.sleep(5);
  await align('C', '--source', '61', '--reason', 'A note by the transcriber.'); // the reviewer decides it
  expect(await as('C', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all')).toContain('now: reviewed');
});

test('a paragraph that the aligner left alone can be joined to its real partner', async () => {
  const align = await gapped();
  await expect(align('X', '--source', '61', '--with', '99')).rejects.toThrow('no arabic 99');
  expect(await align('X', '--source', '61', '--with', '60')).toContain('joined by hand to arabic 60');
  const rows = await withDb((db) => db.select().from(s.alignments).all());
  const joined = rows.filter((a) => a.sourceParagraphs.includes(61));
  expect(joined.map((a) => [a.arabicParagraphs, a.sourceParagraphs])).toEqual([[[60], [60, 61]]]);
  const found = await withDb(async (db) =>
    completeness.run((await contextsFor(db, WORK, { sourcesDir: dir, links: new Map() }))[0]),
  );
  expect(found).toEqual([]);
  expect(await start('A', review)).toContain('original 61: LOST.');
  // Saving again keeps the join, unless told to forget it or the text changed.
  const edits = () => withDb(async (db) => (await db.select().from(s.alignmentEdits).all()).length);
  const before = await edits();
  const again = await align('X', '--save');
  expect(again).not.toContain('not kept');
  expect(again).toContain('Joined by hand:\n  source 61');
  expect(await edits()).toBe(before);
  expect(await align('X', '--fresh')).toContain('--save will not keep');
  expect(await align('X', '--save', '--fresh')).toContain('source 61 joined by hand');
  expect(await edits()).toBe(before + 1);
  await align('X', '--source', '61', '--with', '60');
  await put('X', edited);
  expect(await align('X', '--save')).toContain('not kept');
});

test('a change to one alignment cancels the length results of the whole work', async () => {
  await gapped();
  await withDb(async (db) => {
    await db
      .insert(s.chapters)
      .values({ work: WORK, number: 2, position: 2, title: 'قطط', body, bodyHash: hashText(body) })
      .run();
    for (const name of ['length', 'dialect'])
      await db
        .insert(s.checks)
        .values({ work: WORK, chapter: 2, chapterHash: hashText(body), name, version: 1, result: 'pass' })
        .run();
  });
  await alignCommand([WORK, '1', '--dir', dir, '--data', path, '--source', '61', '--reason', 'A note.']);
  expect((await withDb((db) => db.select().from(s.checks).all())).map((c) => [c.chapter, c.name])).toEqual([
    [2, 'dialect'],
  ]);
});

test('a verifier cannot settle a critical or major finding of its own', async () => {
  await passReview('A');
  await start('B', verify);
  await as('B', verify, 'sample', '--paragraphs', 'all');
  const add = ['--category', 'omission', '--severity', 'critical'];
  await expect(as('B', verify, 'finding', ...add, '--status', 'fixed', '--reason', 'ok')).rejects.toThrow('as fixed');
  const id = idOf(await as('B', verify, 'finding', ...add));
  const change = (...options: string[]) => as('B', verify, 'finding', '--id', id, ...options);
  await expect(change('--severity', 'minor')).rejects.toThrow('to minor');
  await expect(change('--status', 'fixed', '--reason', 'ok')).rejects.toThrow('as fixed');
  await expect(as('B', verify, 'finish', '--verdict', 'passed')).rejects.toThrow(id);
  await change('--status', 'rejected', '--reason', 'The passage is in paragraph 8.');
  expect(await as('B', verify, 'finish', '--verdict', 'passed')).toContain('now: approved');
});

test('one verification of every paragraph approves a text that nobody reviewed', async () => {
  await expect(start('drafter', verify)).rejects.toThrow('drafted or changed');
  await start('B', verify);
  await expect(as('B', verify, 'sample', '--paragraphs', '1-59')).rejects.toThrow('60');
  await expect(as('B', verify, 'finish', '--verdict', 'passed')).rejects.toThrow('sample');
  await as('B', verify, 'sample', '--paragraphs', 'all');
  expect(await as('B', verify, 'finish', '--verdict', 'passed')).toContain('now: approved');
  expect(await withDb(async (db) => [...(await publishedWorks(db))])).toEqual([WORK]);
  // A record that does not cover everything approves nothing.
  await withDb((db) => db.update(s.reviews).set({ coverage: 0.9 }).run());
  expect(await state()).toBe('checked');
});

test('a failed verification is answered by another session, and a new one judges the answer', async () => {
  const settle = (session: string, ...options: string[]) => {
    process.env.CLAUDE_CODE_SESSION_ID = session;
    return fix([WORK, '1', ...options, '--data', path]);
  };
  await start('B', verify);
  await as('B', verify, 'sample', '--paragraphs', 'all');
  const add = ['--category', 'meaning', '--severity', 'major'];
  const one = idOf(await as('B', verify, 'finding', ...add, '--paragraph', '7', '--reason', 'Wrong word.'));
  const two = idOf(await as('B', verify, 'finding', ...add, '--paragraph', '8', '--reason', 'Unclear.'));
  await as('B', verify, 'finish', '--verdict', 'failed');
  await expect(start('C', verify)).rejects.toThrow('not ready');

  expect(await settle('drafter')).toContain('Wrong word.');
  await expect(settle('B', '--id', one, '--reason', 'x')).rejects.toThrow('another one has to answer');
  await expect(settle('drafter', '--id', one)).rejects.toThrow('--after');
  await expect(settle('drafter', '--id', one, '--after', 'جملة رقم 7')).rejects.toThrow('not in the chapter');
  await put('drafter', edited);
  await runChecks();
  await settle('drafter', '--id', one, '--after', 'جملة رقم 7');
  await expect(settle('X', '--id', two, '--status', 'rejected')).rejects.toThrow('--reason');
  expect(await settle('X', '--id', two, '--status', 'rejected', '--reason', 'It is clear.')).toContain('No critical');
  expect(await state()).toBe('checked');

  for (const session of ['drafter', 'X', 'B']) await expect(start(session, verify)).rejects.toThrow('fresh session');
  await start('C', verify);
  const seen = await as('C', verify, 'sample', '--paragraphs', 'all');
  expect(seen).toContain('Unclear.\nAnswer: It is clear.');
  expect(seen).toContain('after: جملة رقم 7');
  // Not convinced: another session answers, and the first one that did still cannot check the chapter.
  await as('C', verify, 'finding', '--id', two, '--status', 'open');
  await as('C', verify, 'finish', '--verdict', 'failed');
  await settle('Y', '--id', two, '--status', 'rejected', '--reason', 'The original is as vague.');
  await expect(start('X', verify)).rejects.toThrow('fresh session');
  expect(await passVerify('D')).toContain('now: approved');
  await expect(settle('D')).rejects.toThrow('another one has to answer');
});

test('only failures on the text count, and a passed review starts again from none', async () => {
  const failures = () => withDb(async (db) => failuresOf(await recordsFor(db, WORK, 1)));
  await start('B', verify);
  const id = idOf(await as('B', verify, 'finding', '--category', 'meaning', '--severity', 'major'));
  await as('B', verify, 'finish', '--verdict', 'failed');
  expect(await failures()).toBe(1);
  process.env.CLAUDE_CODE_SESSION_ID = 'X';
  await fix([WORK, '1', '--id', id, '--status', 'rejected', '--reason', 'right', '--data', path]);
  await start('C', verify);
  await put('X', edited);
  await runChecks();
  await as('C', verify, 'finish', '--verdict', 'failed'); // the text changed under it
  expect(await failures()).toBe(1);
  await passReview('R');
  expect(await failures()).toBe(0);
});

test('a finding of an unfinished audit blocks once a verification confirmed it', async () => {
  await passVerify('B');
  await start('C', auditStage);
  const id = idOf(await as('C', auditStage, 'finding', '--paragraph', '1', ...major));
  await put('X', edited);
  await runChecks();
  await expect(start('D', verify)).rejects.toThrow('not ready');
  process.env.CLAUDE_CODE_SESSION_ID = 'X';
  await fix([WORK, '1', '--id', id, '--status', 'rejected', '--reason', 'right', '--data', path]);
  await start('D', verify);
  await as('D', verify, 'sample', '--paragraphs', 'all');
  await as('D', verify, 'finding', '--id', id, '--status', 'open');
  await as('D', verify, 'finish', '--verdict', 'failed');
  process.env.CLAUDE_CODE_SESSION_ID = 'owner';
  await expect(approve([WORK, '--title', 'قطط', '--reason', 'Publish it.', '--data', path])).rejects.toThrow(
    'open findings',
  );
});

test('a verification is shown the title and the reader note', async () => {
  await put('X', body, '--note', 'تنبيه للقارئ');
  await runChecks();
  const out = await start('B', verify);
  expect(out).toContain('Title: قطط');
  expect(out).toContain('تنبيه للقارئ');
});

test('the standing approval does not cover a text that was never approved', async () => {
  process.env.CLAUDE_CODE_SESSION_ID = 'owner';
  const run = (reason: string) => approve([WORK, '--title', 'قطط', '--reason', reason, '--data', path]);
  await expect(run('Standing approval of the owner, 2026-12-29.')).rejects.toThrow('session verify');
  expect(await run('The owner said on 2026-12-31: publish it.')).toContain('1 of 1');
});

test('the earlier findings stay hidden until the sample is done', async () => {
  await start('A', review);
  const id = idOf(
    await as(
      'A',
      review,
      'finding',
      '--category',
      'name',
      '--severity',
      'major',
      '--status',
      'fixed',
      '--reason',
      'SECRET',
    ),
  );
  await as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');

  const out = await start('B', verify);
  expect(out).not.toContain('SECRET');
  expect(out).not.toContain(id);
  expect(out).toContain('1:- 2:- 3:-'); // the numbers of every paragraph, not the text of a long chapter
  expect(out).not.toContain('فقرة رقم');
  expect(await start('B', verify)).toBe(out); // asking again gives the same sample
  await expect(as('B', verify, 'finding', '--id', id, '--status', 'open')).rejects.toThrow('No finding');
  await expect(as('B', verify, 'finish', '--verdict', 'passed')).rejects.toThrow('sample first');

  const sample = (await withDb(async (db) => (await recordsFor(db, WORK, 1)).reviews[1].sample)) as number[];
  // A verification covers every paragraph.
  expect(sample).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
  await expect(as('B', verify, 'sample', '--paragraphs', sample.slice(1).join(','))).rejects.toThrow(
    `sample: ${sample[0]}.`,
  );
  expect(await as('B', verify, 'sample', '--paragraphs', sample.join(','))).toContain('SECRET');
  await expect(as('B', verify, 'finding', '--id', id, '--status', 'rejected')).rejects.toThrow('only reopen');
  await as('B', verify, 'finding', '--id', id, '--status', 'open');
  await expect(as('B', verify, 'finish', '--verdict', 'passed')).rejects.toThrow(id);
});

test('a failed verification sends the chapter back for a new review and a new verifier', async () => {
  await passReview('A');
  await start('B', verify);
  await as('B', verify, 'sample', '--paragraphs', 'all');
  await expect(as('B', verify, 'finish', '--verdict', 'failed')).rejects.toThrow('needs a critical or major finding');
  const id = idOf(await as('B', verify, 'finding', '--category', 'omission', '--severity', 'critical'));
  expect(await as('B', verify, 'finish', '--verdict', 'failed')).toContain('now: checked');

  expect(await start('C', review)).toContain(id);
  await as('C', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'The passage is in paragraph 8.');
  expect(await state()).toBe('checked'); // A's review no longer counts, though the text is the same
  await as('C', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await expect(start('B', verify)).rejects.toThrow('fresh session');
  expect(await passVerify('D')).toContain('now: approved');
});

test('a verifier that changes the text cannot approve it', async () => {
  await passReview('A');
  await start('B', verify);
  await as('B', verify, 'sample', '--paragraphs', 'all');
  await put('B', edited);
  await runChecks();
  await expect(as('B', verify, 'finish', '--verdict', 'passed')).rejects.toThrow('text changed');
  expect(await as('B', verify, 'finish', '--verdict', 'failed')).toContain('now: checked');
});

test('an open minor finding does not block approval', async () => {
  await passReview('A');
  await start('B', verify);
  await as('B', verify, 'sample', '--paragraphs', 'all');
  await as('B', verify, 'finding', '--category', 'readability', '--severity', 'minor');
  expect(await as('B', verify, 'finish', '--verdict', 'passed', '--score', 'accuracy=5')).toContain('now: approved');
});

test('the session comes from Claude Code, or from --session', async () => {
  await expect(as('A', review, 'start', '--model', 'test', '--session', 'other')).rejects.toThrow('Leave it out');
  await expect(as('', review, 'start', '--model', 'test')).rejects.toThrow('--session');
  expect(await as('', review, 'start', '--model', 'test', '--dir', dir, '--session', 'A')).toContain('started');
});

test('the sample is a fifth of the paragraphs, at least 10, and all of a very short text', () => {
  expect(pickSample(4)).toEqual([1, 2, 3, 4]);
  expect(pickSample(30)).toHaveLength(10);
  const sample = pickSample(101);
  expect(sample).toHaveLength(21);
  expect(new Set(sample).size).toBe(21);
  expect(sample.every((n) => n >= 1 && n <= 101)).toBe(true);
});

test('paragraph lists are read strictly', () => {
  expect([...parseParagraphs('1-3, 5', 5)]).toEqual([1, 2, 3, 5]);
  for (const bad of ['0', '3-2', '6', 'x', '1,,2']) expect(() => parseParagraphs(bad, 5)).toThrow('range');
});

const published = () => withDb(async (db) => [...(await publishedWorks(db))]);
const lostNow = (...before: string[]) => withDb((db) => lostWorks(before, db));

test('a work is published while all its chapters are approved', async () => {
  await withDb(async (db) => {
    const { slug: _, ...work } = (await db.select().from(s.works).get())!;
    await db
      .insert(s.works)
      .values({ ...work, slug: 'empty' })
      .run();
  });
  expect(await published()).toEqual([]);
  await passReview('A');
  expect(await published()).toEqual([]);
  await passVerify('B');
  expect(await published()).toEqual([WORK]);
  await put('C', edited);
  await runChecks();
  expect(await published()).toEqual([]);
});

test('one unapproved chapter keeps the whole work back', async () => {
  await passReview('A');
  await passVerify('B');
  await withDb(async (db) => {
    const first = (await db.select().from(s.chapters).get())!;
    await db
      .insert(s.chapters)
      .values({ ...first, number: 2, position: 2 })
      .run();
  });
  expect(await state()).toBe('approved');
  expect(await published()).toEqual([]);
});

test('a change may not take a published work off the site', async () => {
  await passReview('A');
  await passVerify('B');
  expect(await lostNow(WORK)).toEqual([]);
  await runChecks('fail');
  expect(await lostNow(WORK)).toEqual([WORK]);
  await put('C', edited);
  await runChecks();
  expect(await lostNow(WORK)).toEqual([WORK]);
  expect(await lostNow()).toEqual([]); // it was not published before
  await passReview('D');
  await passVerify('E');
  expect(await lostNow(WORK)).toEqual([]);
  expect(await lostNow('removed')).toEqual(['removed']);
});

test('a failed audit may take a work off the site, but a later edit may not hide behind it', async () => {
  await passReview('A');
  await passVerify('B');
  const later = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();
  const again = (stage: 'review' | 'verify' | 'audit', verdict: 'passed' | 'failed', at: string) =>
    withDb(async (db) => {
      const from = stage === 'review' ? 'review' : 'verify';
      const { id: _, ...record } = (await db.select().from(s.reviews).where(eq(s.reviews.stage, from)).get())!;
      await db
        .insert(s.reviews)
        .values({ ...record, id: Bun.randomUUIDv7(), session: at, stage, verdict, startedAt: at, finishedAt: at })
        .run();
    });
  await again('audit', 'failed', later(1));
  expect(await published()).toEqual([]);
  expect(await lostNow(WORK)).toEqual([]);
  await again('review', 'passed', later(2));
  await again('verify', 'passed', later(3));
  expect(await published()).toEqual([WORK]);
  await put('C', edited);
  await runChecks();
  expect(await lostNow(WORK)).toEqual([WORK]);
});

const major = ['--category', 'meaning', '--severity', 'major', '--reason', 'wrong'];
async function failAudit(session: string) {
  await start(session, auditStage);
  await as(session, auditStage, 'sample', '--paragraphs', 'all');
  await as(session, auditStage, 'finding', '--paragraph', '1', ...major);
  return as(session, auditStage, 'finish', '--verdict', 'failed');
}
// A copy of the approved work, with its records.
async function copyWork(slug: string, batch: string | null) {
  await withDb(async (db) => {
    await db
      .insert(s.works)
      .values({ ...(await db.select().from(s.works).where(eq(s.works.slug, WORK)).get())!, slug, batch })
      .run();
    for (const table of [s.chapters, s.checks] as const)
      for (const row of await db.select().from(table).where(eq(table.work, WORK)).all())
        await db
          .insert(table)
          .values({ ...row, work: slug } as never)
          .run();
    await db
      .insert(s.sources)
      .values({ ...(await db.select().from(s.sources).where(eq(s.sources.work, WORK)).get())!, id: slug, work: slug })
      .run();
    for (const row of await db.select().from(s.reviews).where(eq(s.reviews.work, WORK)).orderBy(s.reviews.id).all())
      await db
        .insert(s.reviews)
        .values({ ...row, id: Bun.randomUUIDv7(), work: slug })
        .run();
  });
}
const setBatch = (batch: string) => withDb((db) => db.update(s.works).set({ batch }).run());

test('a failed audit takes the approval from the work and from its whole batch, and from no other', async () => {
  await setBatch('B01');
  await passReview('A');
  await passVerify('B');
  await copyWork('same-batch', 'B01');
  await copyWork('other-batch', 'B02');
  await copyWork('no-batch', null);
  const all = [WORK, 'no-batch', 'other-batch', 'same-batch'];
  expect(await published()).toEqual(all);
  expect(await failAudit('C')).toContain('Every work of its batch is reopened');
  expect(await published()).toEqual(['no-batch', 'other-batch']);
  expect(await withDb(async (db) => stateOf(await recordsFor(db, 'same-batch', 1)))).toBe('checked');
  expect(await lostNow(...all)).toEqual([]); // taken down on purpose
});

test('after a failed audit, a new review and verification approve the text again', async () => {
  await passReview('A');
  await passVerify('B');
  await failAudit('C');
  await expect(start('D', verify)).rejects.toThrow('not ready');
  await start('D', review);
  const id = await withDb(async (db) => (await db.select().from(s.findings).get())!.id);
  await as('D', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'right as it is');
  await as('D', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(await passVerify('E')).toContain('now: approved');
  await put('F', edited);
  await runChecks();
  expect(await lostNow(WORK)).toEqual([WORK]); // the edit took it down, not the old audit
});

test('a failed audit of a work without a batch leaves the others without one alone', async () => {
  await passReview('A');
  await passVerify('B');
  await copyWork('no-batch', null);
  await failAudit('C');
  expect(await published()).toEqual(['no-batch']);
});

test('a passed audit changes no state', async () => {
  await passReview('A');
  await passVerify('B');
  await start('C', auditStage);
  await expect(as('C', auditStage, 'finish', '--verdict', 'passed')).rejects.toThrow('sample');
  await as('C', auditStage, 'sample', '--paragraphs', 'all');
  expect(await as('C', auditStage, 'finish', '--verdict', 'passed')).toContain('Audit passed');
  expect(await state()).toBe('approved');
  await put('D', edited);
  await runChecks();
  expect(await lostNow(WORK)).toEqual([WORK]);
});

test('an audit needs approved text, a session that had no part in it, and a serious finding to fail', async () => {
  await expect(start('X', auditStage)).rejects.toThrow('not approved');
  await passReview('A');
  await expect(start('X', auditStage)).rejects.toThrow('not approved');
  await passVerify('B');
  for (const session of ['drafter', 'A', 'B'])
    await expect(start(session, auditStage)).rejects.toThrow('fresh session');
  expect(await start('C', auditStage)).toContain('qs audit sample');
  await as('C', auditStage, 'finding', '--category', 'grammar', '--severity', 'minor', '--reason', 'small');
  await as('C', auditStage, 'sample', '--paragraphs', 'all');
  await expect(as('C', auditStage, 'finish', '--verdict', 'failed')).rejects.toThrow('critical or major');
});

test('an unfinished audit has no effect, and one that was disturbed cannot fail', async () => {
  await passReview('A');
  await passVerify('B');
  await start('C', auditStage);
  const id = idOf(await as('C', auditStage, 'finding', '--paragraph', '1', ...major));
  await expect(as('C', auditStage, 'finish', '--verdict', 'failed')).rejects.toThrow('sample');
  await as('C', auditStage, 'sample', '--paragraphs', 'all');
  await expect(as('C', auditStage, 'finish', '--verdict', 'passed')).rejects.toThrow('are open');
  expect(await state()).toBe('approved');
  await start('R', review);
  await as('R', review, 'finish', '--verdict', 'failed');
  expect(await state()).toBe('approved');
  // Another session can take over. It cannot fail on the finding of the first, nor pass over it.
  await start('D', auditStage);
  await as('D', auditStage, 'sample', '--paragraphs', 'all');
  await expect(as('D', auditStage, 'finish', '--verdict', 'failed')).rejects.toThrow('of its own');
  await expect(as('D', auditStage, 'finish', '--verdict', 'passed')).rejects.toThrow('are open');
  await expect(as('D', auditStage, 'finding', '--id', id, '--status', 'fixed', '--reason', 'x')).rejects.toThrow(
    'Only another session',
  );
  await as('D', auditStage, 'finding', '--id', id, '--status', 'rejected', '--reason', 'right as it is');
  expect(await as('D', auditStage, 'finish', '--verdict', 'passed')).toContain('now: approved');
  await put('E', edited);
  await expect(as('C', auditStage, 'finish', '--verdict', 'failed')).rejects.toThrow('unfinished');
});

test('a finding of an abandoned audit counts again after a review: a verifier can reopen it', async () => {
  await passReview('A');
  await passVerify('B');
  await start('C', auditStage);
  const id = idOf(await as('C', auditStage, 'finding', '--paragraph', '1', ...major));
  await put('D', edited);
  await runChecks();
  await start('E', review);
  await as('E', review, 'finding', '--id', id, '--status', 'fixed', '--reason', 'removed');
  await as('E', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await start('F', verify);
  await as('F', verify, 'sample', '--paragraphs', 'all');
  await as('F', verify, 'finding', '--id', id, '--status', 'open');
  await expect(as('F', verify, 'finish', '--verdict', 'passed')).rejects.toThrow('are open');
  expect(await state()).toBe('checked');
});

test('an audit finding made after a passed review does not count before the audit ends', async () => {
  await passReview('A');
  await passVerify('B');
  await start('C', auditStage);
  await passReview('D');
  Bun.sleepSync(5);
  await as('C', auditStage, 'finding', '--paragraph', '1', ...major);
  expect(await state()).toBe('approved');
});

test('an audit that failed while a verification ran took the work down on purpose', async () => {
  await passReview('A');
  await passVerify('B');
  await copyWork('same-batch', null);
  await failAudit('C');
  const at = await withDb(async (db) => {
    const own = await db.select().from(s.reviews).where(eq(s.reviews.work, 'same-batch')).all();
    return own.find((x) => x.stage === 'verify')!.startedAt;
  });
  // As if the audit, on another branch, had finished just after the verification of the other work started.
  await withDb(async (db) => {
    await db
      .update(s.reviews)
      .set({ finishedAt: `${at}+` })
      .where(eq(s.reviews.stage, 'audit'))
      .run();
    await db.update(s.reviews).set({ finishedAt: '9999' }).where(eq(s.reviews.stage, 'verify')).run();
    await db.update(s.works).set({ batch: 'B01' }).run();
  });
  expect(await published()).toEqual([]);
  expect(await lostNow('same-batch')).toEqual([]);
});

test('an audit does not reopen earlier findings', async () => {
  await start('A', review);
  const id = idOf(await as('A', review, 'finding', ...major, '--status', 'fixed'));
  await as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await passVerify('B');
  await start('C', auditStage);
  expect(await as('C', auditStage, 'sample', '--paragraphs', 'all')).toContain(id);
  await expect(as('C', auditStage, 'finding', '--id', id, '--status', 'open')).rejects.toThrow('of your own');
});

test('a work cannot leave or join a batch after a failed audit there', async () => {
  await setBatch('B01');
  await passReview('A');
  await passVerify('B');
  await copyWork('same-batch', 'B01');
  await copyWork('other-batch', 'B02');
  await failAudit('C');
  const move = (slug: string, batch: string) => work(['set', slug, '--batch', batch, '--data', path]);
  await expect(move('same-batch', 'B02')).rejects.toThrow('B01');
  await expect(move('other-batch', 'B01')).rejects.toThrow('B01');
  await move('other-batch', 'B03');
  await withDb((db) => db.update(s.works).set({ batch: null }).where(eq(s.works.slug, WORK)).run());
  await expect(move(WORK, 'B03')).rejects.toThrow('cannot change its batch');
});

test('an old failed audit does not excuse a chapter that was added later', async () => {
  await passReview('A');
  await passVerify('B');
  await failAudit('C');
  await start('D', review);
  const id = await withDb(async (db) => (await db.select().from(s.findings).get())!.id);
  await as('D', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'right as it is');
  await as('D', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  await passVerify('E');
  await withDb(async (db) => {
    const first = (await db.select().from(s.chapters).get())!;
    await db
      .insert(s.chapters)
      .values({ ...first, number: 2, position: 2 })
      .run();
  });
  expect(await lostNow(WORK)).toEqual([WORK]);
});

test("the owner's approval counts for exactly this text, and only while the checks pass", async () => {
  const byOwner = () => as('owner', approve as Command, WORK, '--reason', 'The owner read it.');
  const approveWork = () => {
    process.env.CLAUDE_CODE_SESSION_ID = 'owner';
    return approve([WORK, '--title', 'قطط', '--reason', 'The owner read it.', '--data', path]);
  };
  await expect(byOwner()).rejects.toThrow('Use: qs approve');
  await withDb((db) => db.delete(s.checks).run());
  await expect(approveWork()).rejects.toThrow('cannot be approved yet');
  await runChecks();
  expect(await approveWork()).toContain('1 of 1');
  expect(await state()).toBe('approved');
  expect(await approveWork()).toContain('0 of 1');
  await runChecks('fail');
  expect(await state()).toBe('draft');
  await put('drafter', edited);
  await runChecks();
  expect(await state()).toBe('checked');
});

test("a failed audit takes back the owner's approval", async () => {
  await runChecks();
  process.env.CLAUDE_CODE_SESSION_ID = 'owner';
  await approve([WORK, '--title', 'قطط', '--reason', 'The owner read it.', '--data', path]);
  await start('auditor', auditStage);
  await as('auditor', auditStage, 'finding', '--category', 'meaning', '--severity', 'major', '--paragraph', '1');
  await as('auditor', auditStage, 'sample', '--paragraphs', 'all');
  await as('auditor', auditStage, 'finish', '--verdict', 'failed');
  expect(await state()).toBe('checked');
  expect(await withDb((db) => lostWorks([WORK], db))).toEqual([]);
  // The finding is settled and the owner approves again; then an edit by mistake: the audit is no longer the reason.
  await withDb((db) => db.update(s.findings).set({ status: 'fixed' }).run());
  await approve([WORK, '--title', 'قطط', '--reason', 'The owner read it.', '--data', path]);
  await put('drafter', edited);
  expect(await withDb((db) => lostWorks([WORK], db))).toEqual([WORK]);
});

test("a wrong title stops the owner's approval, and a later change to the alignment cancels it", async () => {
  await runChecks();
  process.env.CLAUDE_CODE_SESSION_ID = 'owner';
  const run = (title: string) => approve([WORK, '--title', title, '--reason', 'The owner read it.', '--data', path]);
  await expect(run('كلاب')).rejects.toThrow('«قطط»');
  await run('قطط');
  expect(await state()).toBe('approved');
  await withDb(async (db) => {
    const sourceId = (await db.select().from(s.sources).all())[0]!.id;
    const at = new Date(Date.now() + 1000).toISOString();
    await db.insert(s.alignmentEdits).values({ id: 'late', work: WORK, chapter: 1, sourceId, session: 'x', at }).run();
    const a = await recordsFor(db, WORK, 1);
    expect(
      stateOf({ ...a, alignmentEdits: [{ id: 'late', work: WORK, chapter: 1, sourceId, session: 'x', at }] }),
    ).toBe('checked');
  });
});
