import { afterAll, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { closeDb, migrateDb, openDb } from '../src/db/client';
import * as s from '../src/db/schema';
import { difference, dump, markSynced, readDump, restore } from '../tools/db/dump';
import { hashText } from '../tools/db/hash';

const root = mkdtempSync(join(tmpdir(), 'qs-dump-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const body = '> «قطط أولثار»\n\nيُقال إن في أولثار… ١٢٣\n';

// A database with a row in every table.
async function sample(name: string) {
  const dbPath = join(root, `${name}.sqlite`);
  const dir = join(root, name);
  const db = openDb(dbPath);
  migrateDb(db);
  const h = hashText(body);
  const work = 'the-cats-of-ulthar';
  const at = { work, chapter: 1 };
  await db.insert(s.authors).values({ name: 'هـ. ف. لافكرافت' }).run();
  await db.insert(s.genres).values({ name: 'رعب', position: 0 }).run();
  await db
    .insert(s.shelves)
    .values({ slug: 'l', position: 0, title: 'رف', blurb: 'نبذة', color: '#000', match: { genres: ['رعب'] } })
    .run();
  await db
    .insert(s.works)
    .values({
      slug: work,
      kind: 'story',
      title: 'قطط أولثار',
      original: 'The Cats of Ulthar',
      byline: 'هـ. ف. لافكرافت',
      bylineOriginal: 'H. P. Lovecraft',
      year: '1920',
      blurb: 'نبذة',
      color: '#111111',
      addedAt: '2026-12-01T00:00:00.000Z',
    })
    .run();
  await db.insert(s.workAuthors).values({ work, author: 'هـ. ف. لافكرافت', position: 0 }).run();
  await db.insert(s.workGenres).values({ work, genre: 'رعب', position: 0 }).run();
  await db.insert(s.chapters).values({ work, number: 1, position: 1, title: 'قطط', body, bodyHash: h }).run();
  await db
    .insert(s.chapterOutlines)
    .values({
      work,
      number: 2,
      position: 2,
      title: 'قطط أخرى',
      sourceFrom: 3,
      sourceTo: 9,
      sourceHash: h,
      marks: [{ after: 4, text: '## ٢' }],
      skips: [{ paragraph: 9, reason: 'An advertisement.' }],
    })
    .run();
  await db.insert(s.glossary).values({ id: 'g', english: 'Ulthar', arabic: 'أولثار', work }).run();
  await db.insert(s.sources).values({ id: 'o', work, role: 'original', language: 'en', url: 'https://x' }).run();
  await db
    .insert(s.alignments)
    .values({
      ...at,
      id: 'a',
      sourceId: 'o',
      chapterHash: h,
      sourceHash: h,
      arabicParagraphs: [1],
      sourceParagraphs: [1, 2],
    })
    .run();
  await db
    .insert(s.checks)
    .values({ ...at, chapterHash: h, name: 'dialect', version: 1, result: 'pass' })
    .run();
  await db
    .insert(s.reviews)
    .values({
      ...at,
      id: 'r',
      stage: 'review',
      session: 's',
      model: 'm',
      sourceHash: h,
      textHashBefore: h,
      scores: { msa: 5 },
      startedAt: 'now',
    })
    .run();
  await db
    .insert(s.findings)
    .values({ id: 'f', review: 'r', category: 'name', severity: 'minor', status: 'fixed' })
    .run();
  await db
    .insert(s.bibleQuotes)
    .values({ ...at, id: 'b', reference: 'يوحنا ٣: ١٦', text: 'نص' })
    .run();
  await db.insert(s.allowlist).values({ id: 'x', check: 'dialect', value: 'مش', reason: 'اسم' }).run();
  return { db, dbPath, dir };
}

test('dump, restore and dump again give the same files', async () => {
  const { db, dbPath, dir } = await sample('round');
  await dump(db, dir, dbPath);
  const first = readDump(dir);
  expect(first.get('works/the-cats-of-ulthar/chapter-01.md')).toBe(body);
  closeDb(db);

  const copy = join(root, 'copy.sqlite');
  await restore(copy, dir);
  const restored = openDb(copy);
  expect(await difference(restored, dir)).toEqual([]);
  expect(await dump(restored, dir)).toEqual([]);
  expect(readDump(dir)).toEqual(first);
  closeDb(restored);
});

test('an alignment is dumped as one entry, and restored in the same order with its reasons', async () => {
  const { db, dbPath, dir } = await sample('aligned');
  const h = hashText(body);
  const at = { work: 'the-cats-of-ulthar', chapter: 1, sourceId: 'o', chapterHash: h, sourceHash: h };
  const match = (id: string, arabicParagraphs: number[], sourceParagraphs: number[], reason: string | null = null) =>
    db
      .insert(s.alignments)
      .values({ ...at, id, arabicParagraphs, sourceParagraphs, reason })
      .run();
  await match('b', [], [3], 'محذوفة عمدًا');
  await match('c', [2, 3], [4], 'arabic 3 joined by hand to source 4');
  await match('d', [4], [], 'A translator note');
  const all = async (from: typeof db) =>
    (await from.select().from(s.alignments).orderBy(s.alignments.id).all()).map(({ id: _, ...rest }) => rest);
  const before = await all(db);
  await dump(db, dir, dbPath);
  closeDb(db);
  const work = JSON.parse(readDump(dir).get('works/the-cats-of-ulthar/work.json') ?? '');
  expect(work.alignments).toHaveLength(1);
  expect(work.alignments[0].matches).toBe('1:1+2 :3 2+3:4 4:');

  const copy = join(root, 'aligned-copy.sqlite');
  await restore(copy, dir);
  const restored = openDb(copy);
  expect(await all(restored)).toEqual(before);
  expect(await difference(restored, dir)).toEqual([]);
  closeDb(restored);
});

test('dump refuses a chapter edited without its hash', async () => {
  const { db, dir } = await sample('edited');
  await db.update(s.chapters).set({ body: 'نص آخر' }).run();
  await expect(dump(db, dir)).rejects.toThrow(/the-cats-of-ulthar chapter 1/);
  closeDb(db);
});

test('restore refuses to lose changes that were never dumped', async () => {
  const { db, dbPath, dir } = await sample('unsaved');
  await dump(db, dir, dbPath);
  await db.update(s.works).set({ title: 'عنوان جديد' }).run();
  closeDb(db);
  await expect(restore(dbPath, dir)).rejects.toThrow(/never dumped/);
  await restore(dbPath, dir, { force: true });
});

test('restore takes newer files over an unchanged database', async () => {
  const { db, dbPath, dir } = await sample('pulled');
  await dump(db, dir, dbPath);
  closeDb(db);
  const file = join(dir, 'authors.json');
  writeFileSync(file, readFileSync(file, 'utf8').replace('[', '[\n  { "name": "مؤلف" },'));
  await restore(dbPath, dir);
  const after = openDb(dbPath);
  expect(await after.select().from(s.authors).all()).toHaveLength(2);
  closeDb(after);
});

test('a chapter file that does not match its hash is refused, and the database is kept', async () => {
  const { db, dbPath, dir } = await sample('broken');
  await dump(db, dir, dbPath);
  closeDb(db);
  writeFileSync(join(dir, 'works/the-cats-of-ulthar/chapter-01.md'), 'نص آخر');
  await expect(restore(dbPath, dir)).rejects.toThrow(/does not match/);
  const kept = openDb(dbPath);
  expect(await kept.select().from(s.works).all()).toHaveLength(1);
  closeDb(kept);
});

test('an untouched database older than the schema can still be restored', async () => {
  const { db, dbPath, dir } = await sample('older');
  await dump(db, dir, dbPath);
  // As if a later migration had added this column: the database does not have it yet.
  db.$client.run('alter table works drop column blurb');
  markSynced(db, dbPath);
  closeDb(db);
  await restore(dbPath, dir);
});
