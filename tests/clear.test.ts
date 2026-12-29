// qs clear, the outlines it leaves, and qs queue.
import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { closeDb, type Db, migrateDb, openDb } from '../src/db/client';
import * as s from '../src/db/schema';
import { CHECKS } from '../tools/checks';
import { approve } from '../tools/commands/approve';
import { chapter } from '../tools/commands/chapter';
import { clear, outlineOf } from '../tools/commands/clear';
import { queue } from '../tools/commands/queue';
import { alignCommand } from '../tools/commands/source';
import { status } from '../tools/commands/status';
import { hashText } from '../tools/db/hash';
import { lostWorks, publishedWorks } from '../tools/review/published';
import { contentHash } from '../tools/review/state';

const source = Array.from({ length: 8 }, (_, i) => `Sentence number ${i + 1} of the old book.`).join('\n\n');
const text = (n: number) => `جملة من الكتاب القديم رقمها ${n}.\n`;
const NOTE = 'ملاحظة للقارئ';

// Two works of two chapters, approved by the owner. Chapter n is paragraphs 3n to 3n + 1 of the source.
async function sample() {
  const dir = mkdtempSync(join(tmpdir(), 'qs-clear-'));
  const path = join(dir, 'test.sqlite');
  const db = openDb(path);
  migrateDb(db);
  const sourceHash = hashText(source);
  const at = '2026-12-24T00:00:00.000Z';
  for (const [i, slug] of ['cats', 'dogs'].entries()) {
    await db
      .insert(s.works)
      .values({
        ...{ slug, kind: 'book', title: 'قطط', original: 'Cats', byline: 'فلان', bylineOriginal: 'Someone' },
        ...{ year: '1900', blurb: 'نبذة', color: '#111111', addedAt: at, position: i, batch: 'B02' },
        evidence: 'partial',
      })
      .run();
    await db
      .insert(s.sources)
      .values({ id: slug, work: slug, role: 'original', language: 'en', url: 'https://x', textHash: sourceHash })
      .run();
    await db.insert(s.allowlist).values({ id: slug, work: slug, check: 'dialect', value: 'مش', reason: 'اسم' }).run();
    for (const number of [1, 2]) {
      const body = `${text(1)}\n${text(2)}`;
      const row = { work: slug, number, position: number, title: `فصل ${number}`, note: NOTE, body };
      await db
        .insert(s.chapters)
        .values({ ...row, bodyHash: hashText(body) })
        .run();
      for (const p of [1, 2])
        await db
          .insert(s.alignments)
          .values({
            ...{ id: `${slug}${number}${p}`, work: slug, chapter: number, sourceId: slug, sourceHash },
            ...{ chapterHash: hashText(body), arabicParagraphs: [p], sourceParagraphs: [3 * number + p - 1] },
          })
          .run();
      await pass(db, slug, number);
      await db
        .insert(s.ownerApprovals)
        .values({
          ...{ id: `${slug}${number}`, work: slug, chapter: number, session: 's', reason: 'Read.', at },
          ...{ sourceHash, textHash: contentHash(row) },
        })
        .run();
    }
  }
  closeDb(db);
  const read = async <T>(run: (db: Db) => T | Promise<T>): Promise<T> => {
    const open = openDb(path);
    try {
      return await run(open);
    } finally {
      closeDb(open);
    }
  };
  const file = join(dir, 'new.md');
  writeFileSync(file, `${text(1)}\n${text(2)}`);
  for (const slug of ['cats', 'dogs']) {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, 'original.txt'), source);
  }
  return { dir, file, read, opt: ['--db', path] };
}

async function pass(db: Db, work: string, number: number) {
  const chapterHash = (await db.select().from(s.chapters).all()).find(
    (c) => c.work === work && c.number === number,
  )!.bodyHash;
  for (const { name, version } of CHECKS)
    await db.insert(s.checks).values({ work, chapter: number, chapterHash, name, version, result: 'pass' }).run();
}

const session = ['--session', process.env.CLAUDE_CODE_SESSION_ID ?? 'test'];

test('clear removes the text and all records about it, and keeps an outline of each chapter', async () => {
  const { read, opt } = await sample();
  expect(await read(async (db) => [...(await publishedWorks(db))])).toEqual(['cats', 'dogs']);
  await clear(['cats', '--reason', 'The owner wants a new translation.', ...opt]);
  await read(async (db) => {
    for (const table of [s.chapters, s.alignments, s.checks, s.ownerApprovals, s.allowlist])
      expect(new Set((await db.select().from(table).all()).map((r) => r.work))).toEqual(new Set(['dogs']));
    expect(await db.select().from(s.chapterOutlines).all()).toEqual(
      [1, 2].map((number) => ({
        ...{ work: 'cats', number, position: number, title: `فصل ${number}`, note: null },
        ...{ sourceFrom: 3 * number, sourceTo: 3 * number + 1, sourceHash: hashText(source), marks: [], skips: [] },
      })),
    );
    expect((await db.select().from(s.works).all())[0]!.evidence).toBeNull();
    expect([...(await publishedWorks(db))]).toEqual(['dogs']);
    // Taken down on purpose, with the reason recorded. Without it, the same state is a loss.
    expect(await lostWorks(['cats', 'dogs'], db)).toEqual([]);
    await db.update(s.works).set({ clearedReason: null }).run();
    expect(await lostWorks(['cats', 'dogs'], db)).toEqual(['cats']);
  });
});

test('clear changes nothing when one of the works cannot be cleared', async () => {
  const { read, opt } = await sample();
  await read((db) => db.delete(s.alignments).run());
  await expect(clear(['cats', '--reason', 'x', ...opt])).rejects.toThrow('not aligned');
  await expect(clear(['cats', ...opt])).rejects.toThrow('--reason');
  expect(await read((db) => db.select().from(s.chapters).all())).toHaveLength(4);
  expect(await read((db) => db.select().from(s.chapterOutlines).all())).toHaveLength(0);
});

test('headings, breaks between scenes, footnotes and paragraphs to leave out keep their place in the source', () => {
  const body = [
    '## ١',
    '**٢. الخطوة الأولى**',
    'أولى[^1] وثانية[^2].',
    '\\* \\* \\*',
    'ثالثة.',
    '[^1]: شرح أول.\n[^2]: شرح ثانٍ.',
    '<figure><img src="/a.webp" alt="رسم"></figure>',
  ].join('\n\n');
  const row = (arabicParagraphs: number[], sourceParagraphs: number[], reason: string | null = null) => ({
    ...{ arabicParagraphs, sourceParagraphs, reason },
  });
  const outline = outlineOf(
    { work: 'cats', number: 1, position: 1, title: 'ق', note: null, body, bodyHash: '', draftSession: null },
    [
      row([1, 2], [], 'Not text: a heading.'),
      row([3], [4, 5]),
      row([4], [], 'Not text: a break between scenes.'),
      row([], [6], 'An advertisement.'),
      row([], [7], 'No match found by length; a reviewer decides.'),
      row([5], [8]),
      row([6, 7], []),
    ],
    hashText(source),
  );
  expect(outline.marks).toEqual([
    { after: null, text: '## ١' },
    { after: null, text: '**٢. الخطوة الأولى**' },
    { after: 5, text: '\\* \\* \\*' },
    { after: 5, text: '[^1]' },
    { after: 5, text: '[^2]' },
  ]);
  expect(outline.skips).toEqual([{ paragraph: 6, reason: 'An advertisement.' }]);
  expect([outline.sourceFrom, outline.sourceTo]).toEqual([4, 8]);
});

test('a new text takes what is left out from the outline, and the work waits for its last chapter', async () => {
  const { dir, file, read, opt } = await sample();
  expect(await clear(['cats', '--reason', 'New translation.', ...opt])).toContain('qs chapter outline cats 2 --note');
  await chapter(['outline', 'cats', '2', '--note', 'cruelty to a cat', ...opt]);
  // The record is a reminder in English. It must never become the note that readers see.
  expect(await chapter(['put', 'cats', '2', '--file', file, ...session, ...opt])).toContain('about: cruelty to a cat');
  const saved = await read(async (db) => (await db.select().from(s.chapters).all()).find((c) => c.work === 'cats'));
  expect(saved).toMatchObject({ number: 2, position: 2, title: 'فصل 2', note: null });
  expect(await alignCommand(['cats', '2', '--save', '--dir', dir, ...session, ...opt])).toContain(
    '2 source paragraphs',
  );
  expect(await status(['cats', ...opt])).toContain('Still to translate: 1 chapters');
  await read(async (db) => {
    const { sourceHash } = (await db.select().from(s.alignments).all()).find((a) => a.work === 'cats')!;
    await pass(db, 'cats', 2);
    const at = new Date(Date.now() + 1000).toISOString();
    await db
      .insert(s.ownerApprovals)
      .values({
        ...{ id: 'new', work: 'cats', chapter: 2, session: 's', reason: 'Read.', at },
        ...{ sourceHash, textHash: contentHash(saved!) },
      })
      .run();
    expect([...(await publishedWorks(db))]).toEqual(['dogs']);
    await db.delete(s.chapterOutlines).run();
    expect([...(await publishedWorks(db))]).toEqual(['cats', 'dogs']);
  });
});

test('the queue keeps its order, and calculates where each work stands', async () => {
  const { file, opt } = await sample();
  const rows = async () =>
    (await queue(opt))
      .split('\n')
      .slice(1)
      .map((l) =>
        l
          .trim()
          .split(/\s{2,}/)
          .slice(0, 3)
          .join(' '),
      );
  expect(await queue(opt)).toBe('The queue is empty.');
  await clear(['cats', '--reason', 'New translation.', ...opt]);
  expect(await queue(opt)).toContain('1 more works');
  await queue(['add', 'cats', 'dogs', ...opt]);
  expect(await rows()).toEqual(['1 cats waiting', '2 dogs published']);
  await queue(['add', 'dogs', '--at', '1', ...opt]);
  expect(await rows()).toEqual(['1 dogs published', '2 cats waiting']);
  await queue(['remove', 'dogs', ...opt]);
  await queue(['start', 'cats', ...opt]);
  await expect(queue(['start', 'cats', ...opt])).rejects.toThrow('Already started: cats');
  expect(await rows()).toEqual(['1 cats being translated']);
  await queue(['stop', 'cats', ...opt]);
  expect(await rows()).toEqual(['1 cats waiting']);
  for (const n of ['1', '2']) await chapter(['put', 'cats', n, '--file', file, ...session, ...opt]);
  expect(await rows()).toEqual(['1 cats ready to read']);
  await expect(queue(['add', 'birds', ...opt])).rejects.toThrow('No work "birds"');
});

test('a source paragraph that the outline leaves out keeps its reason, and a changed source stops the outline', async () => {
  const { dir, file, read, opt } = await sample();
  await clear(['cats', '--reason', 'New translation.', ...opt]);
  await read((db) =>
    db
      .update(s.chapterOutlines)
      .set({ sourceTo: 8, skips: [{ paragraph: 3, reason: 'An advertisement.' }] })
      .run(),
  );
  writeFileSync(file, `${text(1)}\n${text(2)}\n${text(3)}\n${text(4)}\n${text(5)}`);
  await chapter(['put', 'cats', '1', '--file', file, ...session, ...opt]);
  const align = ['cats', '1', '--save', '--dir', dir, ...session, ...opt];
  expect(await alignCommand(align)).toContain('source 3 (explained: An advertisement.)');
  await read((db) =>
    db
      .update(s.chapterOutlines)
      .set({ sourceHash: hashText('older') })
      .run(),
  );
  await expect(alignCommand(align)).rejects.toThrow('The source changed');
});

test('a cleared work is excused until it is published again, and no longer', async () => {
  const { dir, file, read, opt } = await sample();
  await clear(['cats', '--reason', 'New translation.', ...opt]);
  await queue(['start', 'cats', ...opt]);
  const lost = () => read((db) => lostWorks(['cats', 'dogs'], db));
  for (const n of ['1', '2']) {
    await chapter(['put', 'cats', n, '--file', file, ...session, ...opt]);
    await alignCommand(['cats', n, '--save', '--dir', dir, ...session, ...opt]);
    expect(await lost()).toEqual([]);
  }
  const work = () => read(async (db) => (await db.select().from(s.works).all())[0]!);
  expect((await work()).translatingSince).toBeNull();
  await read(async (db) => {
    await db.delete(s.checks).run();
    for (const slug of ['cats', 'dogs']) for (const n of [1, 2]) await pass(db, slug, n);
  });
  await approve(['cats', '--title', 'قطط', '--reason', 'Read.', ...session, ...opt]);
  expect((await work()).clearedReason).toBeNull();
  await read((db) => db.delete(s.ownerApprovals).run());
  expect(await lost()).toEqual(['cats', 'dogs']);
});

test('a work whose failed audit holds back its batch is not cleared', async () => {
  const { read, opt } = await sample();
  const h = hashText('x');
  await read((db) =>
    db
      .insert(s.reviews)
      .values({
        ...{ id: 'r', work: 'cats', chapter: 1, stage: 'audit', session: 'a', model: 'm', verdict: 'failed' },
        ...{ sourceHash: h, textHashBefore: h, startedAt: '2026-12-25', finishedAt: '2026-12-25' },
      })
      .run(),
  );
  await expect(clear(['cats', '--reason', 'x', ...opt])).rejects.toThrow('An audit of cats failed');
  expect(await clear(['dogs', '--reason', 'x', ...opt])).toContain('1 works');
  expect(await clear(['cats', '--reason', 'x', ...opt])).toContain('1 works');
});
