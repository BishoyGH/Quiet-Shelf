import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { closeDb, type Db, migrateDb, openDb } from '../src/db/client';
import * as s from '../src/db/schema';
import { CHECKS } from '../tools/checks';
import { completeness } from '../tools/checks/completeness';
import { contextsFor, runOne, store } from '../tools/checks/run';
import { approve } from '../tools/commands/approve';
import { chapter } from '../tools/commands/chapter';
import { auditStage, parseParagraphs, pickSample, review, verify } from '../tools/commands/review';
import { alignCommand, source } from '../tools/commands/source';
import { work } from '../tools/commands/work';
import { hashText } from '../tools/db/hash';
import { lostWorks, publishedWorks } from '../tools/review/published';
import { recordsFor, stateOf } from '../tools/review/state';

const WORK = 'cats';
const body = `${Array.from({ length: 60 }, (_, i) => `فقرة رقم ${i + 1}`).join('\n\n')}\n`;
const edited = body.replace('فقرة رقم 7\n', 'جملة رقم 7\n');
const realSession = process.env.CLAUDE_CODE_SESSION_ID;
let dir: string;
let path: string;

function withDb<T>(run: (db: Db) => T): T {
  const db = openDb(path);
  try {
    return run(db);
  } finally {
    closeDb(db);
  }
}
const state = () => withDb((db) => stateOf(recordsFor(db, WORK, 1)));

// Records a result of every check for the chapter's current text, as `qs check` does.
function runChecks(result: 'pass' | 'warn' | 'fail' = 'pass') {
  withDb((db) => {
    const { chapter } = recordsFor(db, WORK, 1);
    db.delete(s.checks).run();
    for (const { name, version } of CHECKS)
      db.insert(s.checks)
        .values({ work: WORK, chapter: 1, chapterHash: chapter.bodyHash, name, version, result })
        .run();
  });
}

type Command = (argv: string[]) => string;
const as = (session: string, command: Command, action: string, ...options: string[]) => {
  process.env.CLAUDE_CODE_SESSION_ID = session;
  return command([action, WORK, '1', ...options, '--db', path]);
};
const start = (session: string, command: Command) => as(session, command, 'start', '--model', 'test', '--dir', dir);
const put = (session: string, text: string, ...options: string[]) => {
  const file = join(dir, 'text.md');
  writeFileSync(file, text);
  as(session, chapter, 'put', '--file', file, ...options);
};
const idOf = (out: string) => /finding (\S+)/.exec(out)?.[1] as string;

function passReview(session: string) {
  start(session, review);
  return as(session, review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
}
function passVerify(session: string) {
  start(session, verify);
  as(session, verify, 'sample', '--paragraphs', 'all');
  return as(session, verify, 'finish', '--verdict', 'passed');
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'qs-review-'));
  path = join(dir, 'test.sqlite');
  mkdirSync(join(dir, WORK));
  writeFileSync(join(dir, WORK, 'original.txt'), 'source');
  withDb((db) => {
    migrateDb(db);
    db.insert(s.works)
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
    db.insert(s.chapters)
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
    db.insert(s.sources)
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
  runChecks();
});
afterEach(() => {
  if (realSession === undefined) delete process.env.CLAUDE_CODE_SESSION_ID;
  else process.env.CLAUDE_CODE_SESSION_ID = realSession;
  rmSync(dir, { recursive: true, force: true });
});

test('a chapter goes from draft to checked, reviewed and approved', () => {
  withDb((db) => db.delete(s.checks).run());
  expect(state()).toBe('draft');
  runChecks('warn');
  expect(state()).toBe('checked');
  expect(passReview('A')).toContain('now: reviewed');
  expect(passVerify('B')).toContain('now: approved');
});

test('approval is lost after a one-word edit, even when the checks pass again', () => {
  passReview('A');
  passVerify('B');
  put('X', edited);
  expect(state()).toBe('draft');
  runChecks();
  expect(state()).toBe('checked');
});

test('approval is lost when the source changes', () => {
  passReview('A');
  passVerify('B');
  withDb((db) =>
    db
      .update(s.sources)
      .set({ textHash: hashText('new') })
      .run(),
  );
  expect(state()).toBe('checked');
  withDb((db) => db.update(s.sources).set({ textHash: null }).run());
  expect(state()).toBe('checked');
  expect(() => start('C', review)).toThrow('source fetch');
});

test('approval is lost when a check fails or has a newer version', () => {
  passReview('A');
  passVerify('B');
  withDb((db) => db.update(s.checks).set({ result: 'fail' }).where(eq(s.checks.name, 'dialect')).run());
  expect(state()).toBe('draft');
  runChecks();
  expect(state()).toBe('approved');
  withDb((db) => db.update(s.checks).set({ version: 0 }).where(eq(s.checks.name, 'dialect')).run());
  expect(state()).toBe('draft');
});

test('a session cannot start with a source file that is missing or not the recorded text', () => {
  const file = join(dir, WORK, 'original.txt');
  writeFileSync(file, 'another text');
  expect(() => start('A', review)).toThrow('not the recorded source');
  rmSync(file);
  expect(() => start('A', review)).toThrow('missing');
});

test('neither stage can pass while the automatic checks fail', () => {
  start('A', review);
  runChecks('fail');
  expect(() => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all')).toThrow('checks do not pass');
  runChecks();
  as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  runChecks('fail');
  expect(() => start('B', verify)).toThrow('checks do not pass');
});

test('a review must cover every paragraph', () => {
  start('A', review);
  expect(() => as('A', review, 'finish', '--verdict', 'passed')).toThrow('--paragraphs');
  expect(() => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', '1-59')).toThrow('59 of 60');
  as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', '1-30,31-60');
  expect(state()).toBe('reviewed');
});

test('a review cannot pass with an open finding, and a fix must be in the text', () => {
  start('A', review);
  const add = ['--category', 'meaning', '--severity', 'major', '--paragraph', '7', '--before', 'فقرة رقم 7'];
  const id = idOf(as('A', review, 'finding', ...add));
  const finish = () => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(finish).toThrow(id);
  const fix = () => as('A', review, 'finding', '--id', id, '--status', 'fixed', '--after', 'جملة رقم 7');
  expect(fix).toThrow('not in the chapter');
  put('A', edited);
  runChecks();
  fix();
  expect(finish()).toContain('now: reviewed');
  expect(() => as('A', review, 'finding', ...add)).toThrow('no open review');
});

test('rejecting a finding needs a reason', () => {
  start('A', review);
  const add = ['--category', 'name', '--severity', 'minor', '--status', 'rejected'];
  expect(() => as('A', review, 'finding', ...add)).toThrow('--reason');
  as('A', review, 'finding', ...add, '--reason', 'The glossary has this form.');
});

test('one session cannot take two parts', () => {
  expect(() => start('drafter', review)).toThrow('drafted or changed');
  passReview('A');
  expect(() => start('A', review)).toThrow('fresh session');
  expect(() => start('A', verify)).toThrow('fresh session');
  expect(() => start('drafter', verify)).toThrow('drafted or changed');
  start('B', verify);
  expect(() => start('B', review)).toThrow('fresh session');
});

test('a session that changed the text outside a review cannot review or verify it', () => {
  put('X', edited);
  runChecks();
  expect(() => start('X', review)).toThrow('drafted or changed');
  passReview('A');
  expect(() => start('X', verify)).toThrow('drafted or changed');
});

test('the drafter stays barred after someone else changes the text', () => {
  put('X', edited);
  runChecks();
  passReview('A');
  expect(() => start('drafter', verify)).toThrow('drafted or changed');
  expect(() => start('X', verify)).toThrow('drafted or changed');
});

test('a review cannot pass when another session changed the text meanwhile', () => {
  start('A', review);
  put('X', edited);
  runChecks();
  expect(() => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all')).toThrow('Session X changed');
});

test('approval is lost when the title or the reader note changes', () => {
  for (const [option, n] of [
    ['--title', 1],
    ['--note', 2],
  ] as const) {
    passReview(`A${n}`);
    expect(passVerify(`B${n}`)).toContain('now: approved');
    put(`X${n}`, body, option, 'نص آخر');
    expect(state()).toBe('draft');
    runChecks();
    expect(state()).toBe('checked');
  }
});

test('a verification that fails late still cancels the ones that passed before it', () => {
  passReview('A');
  start('B1', verify);
  passReview('C');
  expect(passVerify('B2')).toContain('now: approved');
  const id = idOf(as('B1', verify, 'finding', '--category', 'meaning', '--severity', 'critical'));
  as('B1', verify, 'finish', '--verdict', 'failed');
  start('E', review);
  as('E', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'The meaning is right.');
  expect(state()).toBe('checked');
});

test('a verification cannot approve from a review that was cancelled meanwhile', () => {
  passReview('A');
  start('B1', verify);
  start('B2', verify);
  as('B2', verify, 'sample', '--paragraphs', 'all');
  const id = idOf(as('B1', verify, 'finding', '--category', 'meaning', '--severity', 'major'));
  as('B1', verify, 'finish', '--verdict', 'failed');
  start('C', review);
  as('C', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'The meaning is right.');
  as('C', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(() => as('B2', verify, 'finish', '--verdict', 'passed')).toThrow('no longer counts');
  expect(state()).toBe('reviewed');
});

test('closing a finding takes a new explanation', () => {
  passReview('A');
  start('B', verify);
  const text = ['--after', 'فقرة رقم 7', '--reason', 'Wrong tense.'];
  const id = idOf(as('B', verify, 'finding', '--category', 'meaning', '--severity', 'major', ...text));
  as('B', verify, 'finish', '--verdict', 'failed');
  start('C', review);
  expect(() => as('C', review, 'finding', '--id', id, '--status', 'fixed')).toThrow('--after');
  expect(() => as('C', review, 'finding', '--id', id, '--status', 'rejected')).toThrow('--reason');
  as('C', review, 'finding', '--id', id, '--status', 'fixed', '--after', 'فقرة رقم 7');
});

test('a changed source text cancels the check results; an unchanged one keeps them', async () => {
  const record = (...options: string[]) => source(['record', WORK, '--dir', dir, '--db', path, ...options]);
  await record();
  expect(state()).toBe('checked');
  writeFileSync(join(dir, WORK, 'original.txt'), 'a longer source');
  await expect(record()).rejects.toThrow('CHANGED');
  await record('--accept');
  expect(state()).toBe('draft');
});

test('a source saved by hand can be recorded and reviewed', async () => {
  withDb((db) => db.update(s.sources).set({ textHash: null }).run());
  await source(['record', WORK, '--dir', dir, '--db', path]);
  runChecks();
  expect(passReview('A')).toContain('now: reviewed');
});

test('a source saved by hand with a byte order mark can be reviewed', async () => {
  withDb((db) => db.update(s.sources).set({ textHash: null }).run());
  writeFileSync(join(dir, WORK, 'original.txt'), '\uFEFFsource\r\n');
  await source(['record', WORK, '--dir', dir, '--db', path]);
  expect(await source(['status', WORK, '--dir', dir, '--db', path])).toContain('ok');
  expect(start('A', review)).toContain('started');
});

test('a gap takes a reason, which survives a new alignment while its paragraph is the same', async () => {
  const paragraphs = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}`);
  writeFileSync(join(dir, WORK, 'original.txt'), [...paragraphs, 'Note. '.repeat(100)].join('\n\n'));
  await source(['record', WORK, '--accept', '--dir', dir, '--db', path]);
  process.env.CLAUDE_CODE_SESSION_ID = 'A';
  const align = (...options: string[]) => alignCommand([WORK, '1', '--dir', dir, '--db', path, ...options]);
  const check = () => withDb((db) => completeness.run(contextsFor(db, WORK, { sourcesDir: dir, links: new Map() })[0]));
  const explain = () => align('--source', '61', '--reason', 'A note by the transcriber.');

  expect(explain).toThrow('no saved alignment');
  align('--save');
  expect(check()[0].message).toContain('Source paragraph 61');
  expect(() => align('--source', '5', '--reason', 'x')).toThrow('no gap at source 5');
  expect(() => align('--source', '61')).toThrow('--reason');
  expect(() => align('--source', '61', '--reason', 'x', '--with', '60')).toThrow('--reason');
  runChecks();
  explain();
  expect(state()).toBe('draft'); // the checks have to run again
  expect(check()).toEqual([]);

  put('X', edited);
  expect(check()[0]).toMatchObject({ result: 'fail', message: expect.stringContaining('out of date') });
  expect(explain).toThrow('out of date');
  expect(align('--save')).toContain('explained: A note');
  expect(check()).toEqual([]);

  // A changed source may have another paragraph 61.
  writeFileSync(join(dir, WORK, 'original.txt'), [...paragraphs, 'Text. '.repeat(100)].join('\n\n'));
  await source(['record', WORK, '--accept', '--dir', dir, '--db', path]);
  expect(align('--save')).toContain('not kept');
  expect(check()[0].message).toContain('Source paragraph 61');
});

test('a short chapter with an extra source paragraph passes once the reason is recorded', async () => {
  const lines = (word: string) => Array.from({ length: 10 }, (_, i) => `${word} ${i + 1}`);
  put('X', lines('فقرة رقم').join('\n\n'));
  writeFileSync(join(dir, WORK, 'original.txt'), [...lines('Paragraph'), 'Note. '.repeat(100)].join('\n\n'));
  await source(['record', WORK, '--accept', '--dir', dir, '--db', path]);
  const align = (...options: string[]) => alignCommand([WORK, '1', '--dir', dir, '--db', path, ...options]);
  const check = () => {
    runChecks();
    withDb((db) => {
      const ctx = contextsFor(db, WORK, { sourcesDir: dir, links: new Map() })[0];
      store(db, ctx, runOne(ctx, [completeness]), [completeness]);
    });
  };
  align('--save');
  check();
  start('A', review);
  const finish = () => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(finish).toThrow('completeness (failed)');
  align('--source', '11', '--reason', 'A note by the transcriber.');
  check();
  expect(finish()).toContain('now: reviewed');
});

// Aligns the chapter with a source that has one paragraph more, and gives the function that settles its gap.
async function gapped(text = [...Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}`), 'LOST. '.repeat(100)]) {
  writeFileSync(join(dir, WORK, 'original.txt'), text.join('\n\n'));
  await source(['record', WORK, '--accept', '--dir', dir, '--db', path]);
  const align = (session: string, ...options: string[]) => {
    process.env.CLAUDE_CODE_SESSION_ID = session;
    const out = alignCommand([WORK, '1', '--dir', dir, '--db', path, ...options]);
    runChecks();
    return out;
  };
  align('drafter', '--save');
  return align;
}

test('a reason for a gap is shown to both stages, and a new one needs a new review', async () => {
  const align = await gapped();
  align('drafter', '--source', '61', '--reason', 'Not needed.');
  const out = start('A', review);
  expect(out).toContain('Not needed.');
  expect(out).toContain('original 61: LOST.');
  expect(out).toContain('paragraphs 1 to 61 of the original');
  as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(start('B', verify)).toContain('Not needed.');
  as('B', verify, 'sample', '--paragraphs', 'all');
  expect(as('B', verify, 'finish', '--verdict', 'passed')).toContain('now: approved');

  await Bun.sleep(5);
  align('X', '--source', '61', '--reason', 'Another reason.');
  expect(state()).toBe('checked');
  await Bun.sleep(5);
  passReview('C');
  expect(() => start('X', verify)).toThrow('changed the alignment');
  await Bun.sleep(5);
  expect(passVerify('D')).toContain('now: approved');
});

test('a new range needs a new review; saving the same alignment again does not', async () => {
  const align = await gapped();
  align('drafter', '--save', '--to', '60');
  await Bun.sleep(5);
  passReview('A');
  await Bun.sleep(5);
  expect(passVerify('B')).toContain('now: approved');
  await Bun.sleep(5);
  align('X', '--save', '--to', '60');
  expect(state()).toBe('approved');
  align('X', '--save', '--to', '59');
  expect(state()).toBe('checked');
});

test('a verification can be finished as failed when the alignment changed meanwhile', async () => {
  const align = await gapped();
  align('drafter', '--source', '61', '--reason', 'Not needed.');
  await Bun.sleep(5);
  passReview('A');
  await Bun.sleep(5);
  start('B', verify);
  as('B', verify, 'sample', '--paragraphs', 'all');
  await Bun.sleep(5);
  align('X', '--source', '61', '--reason', 'Another reason.');
  expect(() => as('B', verify, 'finish', '--verdict', 'passed')).toThrow('alignment changed');
  expect(as('B', verify, 'finish', '--verdict', 'failed')).toContain('now: checked');
});

test('a second join to one paragraph does not hide who made the first', async () => {
  const paragraphs = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}`);
  const align = await gapped([...paragraphs, 'LOST. '.repeat(100), 'GONE. '.repeat(100)]);
  start('A', review);
  await Bun.sleep(5);
  align('X', '--source', '61', '--with', '60');
  align('A', '--source', '62', '--with', '60');
  expect(() => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all')).toThrow('alignment changed');
  as('A', review, 'finish', '--verdict', 'failed');
  await Bun.sleep(5);
  passReview('C');
  expect(() => start('X', verify)).toThrow('changed the alignment');
});

test('decisions are shown with the text of the source they belong to, and without it when out of date', async () => {
  withDb((db) =>
    db
      .insert(s.sources)
      .values({ id: 'rel', work: WORK, role: 'relay', language: 'en', url: 'https://example.org/r' })
      .run(),
  );
  const paragraphs = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1}`);
  writeFileSync(join(dir, WORK, 'relay.txt'), [...paragraphs, 'RELAY. '.repeat(100)].join('\n\n'));
  const options = ['--role', 'relay', '--dir', dir, '--db', path];
  await source(['record', WORK, ...options]);
  process.env.CLAUDE_CODE_SESSION_ID = 'X';
  alignCommand([WORK, '1', '--save', ...options]);
  alignCommand([WORK, '1', '--source', '61', '--reason', 'Not needed.', ...options]);
  expect(start('A', review)).toContain('relay 61: RELAY.');
  put('Y', `فقرة جديدة\n\n${body}`);
  const out = start('C', review);
  expect(out).toContain('out of date');
  expect(out).toContain('Not needed.');
  expect(out).not.toContain('RELAY.');
});

test('a session does not pass a gap that another one explained meanwhile', async () => {
  const align = await gapped();
  start('A', review);
  await Bun.sleep(5);
  align('X', '--source', '61', '--reason', 'Not needed.');
  const finish = () => as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(finish).toThrow('after this session started');
  as('A', review, 'finish', '--verdict', 'failed');
  await Bun.sleep(5);
  expect(start('C', review)).toContain('Not needed.');
  await Bun.sleep(5);
  align('C', '--source', '61', '--reason', 'A note by the transcriber.'); // the reviewer decides it
  expect(as('C', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all')).toContain('now: reviewed');
});

test('a paragraph that the aligner left alone can be joined to its real partner', async () => {
  const align = await gapped();
  expect(() => align('X', '--source', '61', '--with', '99')).toThrow('no arabic 99');
  expect(align('X', '--source', '61', '--with', '60')).toContain('joined by hand to arabic 60');
  const rows = withDb((db) => db.select().from(s.alignments).all());
  const joined = rows.filter((a) => a.sourceParagraphs.includes(61));
  expect(joined.map((a) => [a.arabicParagraphs, a.sourceParagraphs])).toEqual([[[60], [60, 61]]]);
  const found = withDb((db) => completeness.run(contextsFor(db, WORK, { sourcesDir: dir, links: new Map() })[0]));
  expect(found).toEqual([]);
  expect(start('A', review)).toContain('original 61: LOST.');
  // Saving again keeps the join, unless told to forget it or the text changed.
  const edits = () => withDb((db) => db.select().from(s.alignmentEdits).all().length);
  const before = edits();
  const again = align('X', '--save');
  expect(again).not.toContain('not kept');
  expect(again).toContain('Joined by hand:\n  source 61');
  expect(edits()).toBe(before);
  expect(align('X', '--fresh')).toContain('--save will not keep');
  expect(align('X', '--save', '--fresh')).toContain('source 61 joined by hand');
  expect(edits()).toBe(before + 1);
  align('X', '--source', '61', '--with', '60');
  put('X', edited);
  expect(align('X', '--save')).toContain('not kept');
});

test('a change to one alignment cancels the length results of the whole work', async () => {
  await gapped();
  withDb((db) => {
    db.insert(s.chapters)
      .values({ work: WORK, number: 2, position: 2, title: 'قطط', body, bodyHash: hashText(body) })
      .run();
    for (const name of ['length', 'dialect'])
      db.insert(s.checks)
        .values({ work: WORK, chapter: 2, chapterHash: hashText(body), name, version: 1, result: 'pass' })
        .run();
  });
  alignCommand([WORK, '1', '--dir', dir, '--db', path, '--source', '61', '--reason', 'A note.']);
  expect(withDb((db) => db.select().from(s.checks).all()).map((c) => [c.chapter, c.name])).toEqual([[2, 'dialect']]);
});

test('a verifier cannot settle a critical or major finding of its own', () => {
  passReview('A');
  start('B', verify);
  as('B', verify, 'sample', '--paragraphs', 'all');
  const add = ['--category', 'omission', '--severity', 'critical'];
  expect(() => as('B', verify, 'finding', ...add, '--status', 'fixed', '--reason', 'ok')).toThrow('as fixed');
  const id = idOf(as('B', verify, 'finding', ...add));
  const change = (...options: string[]) => as('B', verify, 'finding', '--id', id, ...options);
  expect(() => change('--severity', 'minor')).toThrow('to minor');
  expect(() => change('--status', 'fixed', '--reason', 'ok')).toThrow('as fixed');
  expect(() => as('B', verify, 'finish', '--verdict', 'passed')).toThrow(id);
  change('--status', 'rejected', '--reason', 'The passage is in paragraph 8.');
  expect(as('B', verify, 'finish', '--verdict', 'passed')).toContain('now: approved');
});

test('a verification needs a finished review of the same text', () => {
  expect(() => start('B', verify)).toThrow('not ready');
  start('A', review);
  as('A', review, 'finish', '--verdict', 'failed', '--paragraphs', 'all');
  expect(() => start('B', verify)).toThrow('not ready');
});

test('the earlier findings stay hidden until the sample is done', () => {
  start('A', review);
  const id = idOf(
    as('A', review, 'finding', '--category', 'name', '--severity', 'major', '--status', 'fixed', '--reason', 'SECRET'),
  );
  as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');

  const out = start('B', verify);
  expect(out).not.toContain('SECRET');
  expect(out).not.toContain(id);
  expect(out).toContain('1:- 2:- 3:-'); // the numbers of every paragraph, not the text of a long chapter
  expect(out).not.toContain('فقرة رقم');
  expect(start('B', verify)).toBe(out); // asking again gives the same sample
  expect(() => as('B', verify, 'finding', '--id', id, '--status', 'open')).toThrow('No finding');
  expect(() => as('B', verify, 'finish', '--verdict', 'passed')).toThrow('sample first');

  const sample = withDb((db) => recordsFor(db, WORK, 1).reviews[1].sample) as number[];
  // A verification covers every paragraph.
  expect(sample).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
  expect(() => as('B', verify, 'sample', '--paragraphs', sample.slice(1).join(','))).toThrow(`sample: ${sample[0]}.`);
  expect(as('B', verify, 'sample', '--paragraphs', sample.join(','))).toContain('SECRET');
  expect(() => as('B', verify, 'finding', '--id', id, '--status', 'rejected')).toThrow('only reopen');
  as('B', verify, 'finding', '--id', id, '--status', 'open');
  expect(() => as('B', verify, 'finish', '--verdict', 'passed')).toThrow(id);
});

test('a failed verification sends the chapter back for a new review and a new verifier', () => {
  passReview('A');
  start('B', verify);
  as('B', verify, 'sample', '--paragraphs', 'all');
  expect(() => as('B', verify, 'finish', '--verdict', 'failed')).toThrow('needs a critical or major finding');
  const id = idOf(as('B', verify, 'finding', '--category', 'omission', '--severity', 'critical'));
  expect(as('B', verify, 'finish', '--verdict', 'failed')).toContain('now: checked');

  expect(start('C', review)).toContain(id);
  as('C', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'The passage is in paragraph 8.');
  expect(state()).toBe('checked'); // A's review no longer counts, though the text is the same
  as('C', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(() => start('B', verify)).toThrow('fresh session');
  expect(passVerify('D')).toContain('now: approved');
});

test('a verifier that changes the text cannot approve it', () => {
  passReview('A');
  start('B', verify);
  as('B', verify, 'sample', '--paragraphs', 'all');
  put('B', edited);
  runChecks();
  expect(() => as('B', verify, 'finish', '--verdict', 'passed')).toThrow('text changed');
  expect(as('B', verify, 'finish', '--verdict', 'failed')).toContain('now: checked');
});

test('an open minor finding does not block approval', () => {
  passReview('A');
  start('B', verify);
  as('B', verify, 'sample', '--paragraphs', 'all');
  as('B', verify, 'finding', '--category', 'readability', '--severity', 'minor');
  expect(as('B', verify, 'finish', '--verdict', 'passed', '--score', 'accuracy=5')).toContain('now: approved');
});

test('the session comes from Claude Code, or from --session', () => {
  expect(() => as('A', review, 'start', '--model', 'test', '--session', 'other')).toThrow('Leave it out');
  expect(() => as('', review, 'start', '--model', 'test')).toThrow('--session');
  expect(as('', review, 'start', '--model', 'test', '--dir', dir, '--session', 'A')).toContain('started');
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

const published = () => withDb((db) => [...publishedWorks(db)]);
const lostNow = (...before: string[]) => withDb((db) => lostWorks(before, db));

test('a work is published while all its chapters are approved', () => {
  withDb((db) => {
    const { slug: _, ...work } = db.select().from(s.works).get()!;
    db.insert(s.works)
      .values({ ...work, slug: 'empty' })
      .run();
  });
  expect(published()).toEqual([]);
  passReview('A');
  expect(published()).toEqual([]);
  passVerify('B');
  expect(published()).toEqual([WORK]);
  put('C', edited);
  runChecks();
  expect(published()).toEqual([]);
});

test('one unapproved chapter keeps the whole work back', () => {
  passReview('A');
  passVerify('B');
  withDb((db) => {
    const first = db.select().from(s.chapters).get()!;
    db.insert(s.chapters)
      .values({ ...first, number: 2, position: 2 })
      .run();
  });
  expect(state()).toBe('approved');
  expect(published()).toEqual([]);
});

test('a change may not take a published work off the site', () => {
  passReview('A');
  passVerify('B');
  expect(lostNow(WORK)).toEqual([]);
  runChecks('fail');
  expect(lostNow(WORK)).toEqual([WORK]);
  put('C', edited);
  runChecks();
  expect(lostNow(WORK)).toEqual([WORK]);
  expect(lostNow()).toEqual([]); // it was not published before
  passReview('D');
  passVerify('E');
  expect(lostNow(WORK)).toEqual([]);
  expect(lostNow('removed')).toEqual(['removed']);
});

test('a failed audit may take a work off the site, but a later edit may not hide behind it', () => {
  passReview('A');
  passVerify('B');
  const later = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();
  const again = (stage: 'review' | 'verify' | 'audit', verdict: 'passed' | 'failed', at: string) =>
    withDb((db) => {
      const from = stage === 'review' ? 'review' : 'verify';
      const { id: _, ...record } = db.select().from(s.reviews).where(eq(s.reviews.stage, from)).get()!;
      db.insert(s.reviews)
        .values({ ...record, id: Bun.randomUUIDv7(), session: at, stage, verdict, startedAt: at, finishedAt: at })
        .run();
    });
  again('audit', 'failed', later(1));
  expect(published()).toEqual([]);
  expect(lostNow(WORK)).toEqual([]);
  again('review', 'passed', later(2));
  again('verify', 'passed', later(3));
  expect(published()).toEqual([WORK]);
  put('C', edited);
  runChecks();
  expect(lostNow(WORK)).toEqual([WORK]);
});

const major = ['--category', 'meaning', '--severity', 'major', '--reason', 'wrong'];
function failAudit(session: string) {
  start(session, auditStage);
  as(session, auditStage, 'sample', '--paragraphs', 'all');
  as(session, auditStage, 'finding', '--paragraph', '1', ...major);
  return as(session, auditStage, 'finish', '--verdict', 'failed');
}
// A copy of the approved work, with its records.
function copyWork(slug: string, batch: string | null) {
  withDb((db) => {
    db.insert(s.works)
      .values({ ...db.select().from(s.works).where(eq(s.works.slug, WORK)).get()!, slug, batch })
      .run();
    for (const table of [s.chapters, s.checks] as const)
      for (const row of db.select().from(table).where(eq(table.work, WORK)).all())
        db.insert(table)
          .values({ ...row, work: slug } as never)
          .run();
    db.insert(s.sources)
      .values({ ...db.select().from(s.sources).where(eq(s.sources.work, WORK)).get()!, id: slug, work: slug })
      .run();
    for (const row of db.select().from(s.reviews).where(eq(s.reviews.work, WORK)).orderBy(s.reviews.id).all())
      db.insert(s.reviews)
        .values({ ...row, id: Bun.randomUUIDv7(), work: slug })
        .run();
  });
}
const setBatch = (batch: string) => withDb((db) => db.update(s.works).set({ batch }).run());

test('a failed audit takes the approval from the work and from its whole batch, and from no other', () => {
  setBatch('B01');
  passReview('A');
  passVerify('B');
  copyWork('same-batch', 'B01');
  copyWork('other-batch', 'B02');
  copyWork('no-batch', null);
  const all = [WORK, 'no-batch', 'other-batch', 'same-batch'];
  expect(published()).toEqual(all);
  expect(failAudit('C')).toContain('Every work of its batch is reopened');
  expect(published()).toEqual(['no-batch', 'other-batch']);
  expect(withDb((db) => stateOf(recordsFor(db, 'same-batch', 1)))).toBe('checked');
  expect(lostNow(...all)).toEqual([]); // taken down on purpose
});

test('after a failed audit, a new review and verification approve the text again', () => {
  passReview('A');
  passVerify('B');
  failAudit('C');
  expect(() => start('D', verify)).toThrow('not ready');
  start('D', review);
  const id = withDb((db) => db.select().from(s.findings).get()!.id);
  as('D', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'right as it is');
  as('D', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  expect(passVerify('E')).toContain('now: approved');
  put('F', edited);
  runChecks();
  expect(lostNow(WORK)).toEqual([WORK]); // the edit took it down, not the old audit
});

test('a failed audit of a work without a batch leaves the others without one alone', () => {
  passReview('A');
  passVerify('B');
  copyWork('no-batch', null);
  failAudit('C');
  expect(published()).toEqual(['no-batch']);
});

test('a passed audit changes no state', () => {
  passReview('A');
  passVerify('B');
  start('C', auditStage);
  expect(() => as('C', auditStage, 'finish', '--verdict', 'passed')).toThrow('sample');
  as('C', auditStage, 'sample', '--paragraphs', 'all');
  expect(as('C', auditStage, 'finish', '--verdict', 'passed')).toContain('Audit passed');
  expect(state()).toBe('approved');
  put('D', edited);
  runChecks();
  expect(lostNow(WORK)).toEqual([WORK]);
});

test('an audit needs approved text, a session that had no part in it, and a serious finding to fail', () => {
  expect(() => start('X', auditStage)).toThrow('not approved');
  passReview('A');
  expect(() => start('X', auditStage)).toThrow('not approved');
  passVerify('B');
  for (const session of ['drafter', 'A', 'B']) expect(() => start(session, auditStage)).toThrow('fresh session');
  expect(start('C', auditStage)).toContain('qs audit sample');
  as('C', auditStage, 'finding', '--category', 'grammar', '--severity', 'minor', '--reason', 'small');
  as('C', auditStage, 'sample', '--paragraphs', 'all');
  expect(() => as('C', auditStage, 'finish', '--verdict', 'failed')).toThrow('critical or major');
});

test('an unfinished audit has no effect, and one that was disturbed cannot fail', () => {
  passReview('A');
  passVerify('B');
  start('C', auditStage);
  const id = idOf(as('C', auditStage, 'finding', '--paragraph', '1', ...major));
  expect(() => as('C', auditStage, 'finish', '--verdict', 'failed')).toThrow('sample');
  as('C', auditStage, 'sample', '--paragraphs', 'all');
  expect(() => as('C', auditStage, 'finish', '--verdict', 'passed')).toThrow('are open');
  expect(state()).toBe('approved');
  start('R', review);
  as('R', review, 'finish', '--verdict', 'failed');
  expect(state()).toBe('approved');
  // Another session can take over. It cannot fail on the finding of the first, nor pass over it.
  start('D', auditStage);
  as('D', auditStage, 'sample', '--paragraphs', 'all');
  expect(() => as('D', auditStage, 'finish', '--verdict', 'failed')).toThrow('of its own');
  expect(() => as('D', auditStage, 'finish', '--verdict', 'passed')).toThrow('are open');
  expect(() => as('D', auditStage, 'finding', '--id', id, '--status', 'fixed', '--reason', 'x')).toThrow(
    'Only a review',
  );
  as('D', auditStage, 'finding', '--id', id, '--status', 'rejected', '--reason', 'right as it is');
  expect(as('D', auditStage, 'finish', '--verdict', 'passed')).toContain('now: approved');
  put('E', edited);
  expect(() => as('C', auditStage, 'finish', '--verdict', 'failed')).toThrow('unfinished');
});

test('a finding of an abandoned audit counts again after a review: a verifier can reopen it', () => {
  passReview('A');
  passVerify('B');
  start('C', auditStage);
  const id = idOf(as('C', auditStage, 'finding', '--paragraph', '1', ...major));
  put('D', edited);
  runChecks();
  start('E', review);
  as('E', review, 'finding', '--id', id, '--status', 'fixed', '--reason', 'removed');
  as('E', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  start('F', verify);
  as('F', verify, 'sample', '--paragraphs', 'all');
  as('F', verify, 'finding', '--id', id, '--status', 'open');
  expect(() => as('F', verify, 'finish', '--verdict', 'passed')).toThrow('are open');
  expect(state()).toBe('checked');
});

test('an audit finding made after a passed review does not count before the audit ends', () => {
  passReview('A');
  passVerify('B');
  start('C', auditStage);
  passReview('D');
  Bun.sleepSync(5);
  as('C', auditStage, 'finding', '--paragraph', '1', ...major);
  expect(state()).toBe('approved');
});

test('an audit that failed between a review and its verification took the work down on purpose', () => {
  passReview('A');
  passVerify('B');
  copyWork('same-batch', null);
  failAudit('C');
  const at = withDb((db) => {
    const own = db.select().from(s.reviews).where(eq(s.reviews.work, 'same-batch')).all();
    return own.find((x) => x.stage === 'review')!.finishedAt as string;
  });
  // As if the audit, on another branch, had finished just after the review of the other work.
  withDb((db) => {
    db.update(s.reviews)
      .set({ finishedAt: `${at}+` })
      .where(eq(s.reviews.stage, 'audit'))
      .run();
    db.update(s.reviews).set({ finishedAt: '9999' }).where(eq(s.reviews.stage, 'verify')).run();
    db.update(s.works).set({ batch: 'B01' }).run();
  });
  expect(published()).toEqual([]);
  expect(lostNow('same-batch')).toEqual([]);
});

test('an audit does not reopen earlier findings', () => {
  start('A', review);
  const id = idOf(as('A', review, 'finding', ...major, '--status', 'fixed'));
  as('A', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  passVerify('B');
  start('C', auditStage);
  expect(as('C', auditStage, 'sample', '--paragraphs', 'all')).toContain(id);
  expect(() => as('C', auditStage, 'finding', '--id', id, '--status', 'open')).toThrow('of your own');
});

test('a work cannot leave or join a batch after a failed audit there', () => {
  setBatch('B01');
  passReview('A');
  passVerify('B');
  copyWork('same-batch', 'B01');
  copyWork('other-batch', 'B02');
  failAudit('C');
  const move = (slug: string, batch: string) => work(['set', slug, '--batch', batch, '--db', path]);
  expect(() => move('same-batch', 'B02')).toThrow('B01');
  expect(() => move('other-batch', 'B01')).toThrow('B01');
  move('other-batch', 'B03');
  withDb((db) => db.update(s.works).set({ batch: null }).where(eq(s.works.slug, WORK)).run());
  expect(() => move(WORK, 'B03')).toThrow('cannot change its batch');
});

test('an old failed audit does not excuse a chapter that was added later', () => {
  passReview('A');
  passVerify('B');
  failAudit('C');
  start('D', review);
  const id = withDb((db) => db.select().from(s.findings).get()!.id);
  as('D', review, 'finding', '--id', id, '--status', 'rejected', '--reason', 'right as it is');
  as('D', review, 'finish', '--verdict', 'passed', '--paragraphs', 'all');
  passVerify('E');
  withDb((db) => {
    const first = db.select().from(s.chapters).get()!;
    db.insert(s.chapters)
      .values({ ...first, number: 2, position: 2 })
      .run();
  });
  expect(lostNow(WORK)).toEqual([WORK]);
});

test("the owner's approval counts for exactly this text, and only while the checks pass", () => {
  const byOwner = () => as('owner', approve as Command, WORK, '--reason', 'The owner read it.');
  const approveWork = () => {
    process.env.CLAUDE_CODE_SESSION_ID = 'owner';
    return approve([WORK, '--title', 'قطط', '--reason', 'The owner read it.', '--db', path]);
  };
  expect(byOwner).toThrow('Use: qs approve');
  withDb((db) => db.delete(s.checks).run());
  expect(approveWork).toThrow('cannot be approved yet');
  runChecks();
  expect(approveWork()).toContain('1 of 1');
  expect(state()).toBe('approved');
  expect(approveWork()).toContain('0 of 1');
  runChecks('fail');
  expect(state()).toBe('draft');
  put('drafter', edited);
  runChecks();
  expect(state()).toBe('checked');
});

test("a failed audit takes back the owner's approval", () => {
  runChecks();
  process.env.CLAUDE_CODE_SESSION_ID = 'owner';
  approve([WORK, '--title', 'قطط', '--reason', 'The owner read it.', '--db', path]);
  start('auditor', auditStage);
  as('auditor', auditStage, 'finding', '--category', 'meaning', '--severity', 'major', '--paragraph', '1');
  as('auditor', auditStage, 'sample', '--paragraphs', 'all');
  as('auditor', auditStage, 'finish', '--verdict', 'failed');
  expect(state()).toBe('checked');
  expect(withDb((db) => lostWorks([WORK], db))).toEqual([]);
  // The finding is settled and the owner approves again; then an edit by mistake: the audit is no longer the reason.
  withDb((db) => db.update(s.findings).set({ status: 'fixed' }).run());
  approve([WORK, '--title', 'قطط', '--reason', 'The owner read it.', '--db', path]);
  put('drafter', edited);
  expect(withDb((db) => lostWorks([WORK], db))).toEqual([WORK]);
});

test("a wrong title stops the owner's approval, and a later change to the alignment cancels it", () => {
  runChecks();
  process.env.CLAUDE_CODE_SESSION_ID = 'owner';
  const run = (title: string) => approve([WORK, '--title', title, '--reason', 'The owner read it.', '--db', path]);
  expect(() => run('كلاب')).toThrow('«قطط»');
  run('قطط');
  expect(state()).toBe('approved');
  withDb((db) => {
    const sourceId = db.select().from(s.sources).all()[0]!.id;
    const at = new Date(Date.now() + 1000).toISOString();
    db.insert(s.alignmentEdits).values({ id: 'late', work: WORK, chapter: 1, sourceId, session: 'x', at }).run();
    const a = recordsFor(db, WORK, 1);
    expect(
      stateOf({ ...a, alignmentEdits: [{ id: 'late', work: WORK, chapter: 1, sourceId, session: 'x', at }] }),
    ).toBe('checked');
  });
});
