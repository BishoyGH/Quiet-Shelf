import { expect, test } from 'bun:test';
import { openDb } from '../src/db/client';
import * as s from '../src/db/schema';

const hash = 'a'.repeat(64);
const work = {
  slug: 'w',
  kind: 'story' as const,
  title: 'قطط أولثار',
  original: 'The Cats of Ulthar',
  byline: 'هـ. ف. لافكرافت',
  bylineOriginal: 'H. P. Lovecraft',
  year: '1920',
  blurb: 'نبذة',
  color: '#000000',
  addedAt: '2026-12-01T00:00:00.000Z',
  position: 0,
};
const chapter = { work: 'w', number: 1, position: 1, title: 'عنوان', body: 'نص', bodyHash: hash };
const review = {
  id: 'r',
  work: 'w',
  chapter: 1,
  stage: 'review' as const,
  session: 's',
  model: 'm',
  sourceHash: hash,
  textHashBefore: hash,
  startedAt: '2026-12-20T00:00:00.000Z',
};
const finding = {
  id: 'f',
  review: 'r',
  category: 'meaning' as const,
  severity: 'major' as const,
  status: 'open' as const,
};

async function seeded() {
  const db = openDb();
  await db.insert(s.works).values(work).run();
  await db.insert(s.chapters).values(chapter).run();
  await db.insert(s.reviews).values(review).run();
  return db;
}

test('schema.sql is what the schema says', async () => {
  const run = Bun.spawnSync([process.execPath, '--bun', 'drizzle-kit', 'export']);
  const now = await Bun.file('src/db/schema.sql').text();
  // After a change of the schema: bun run schema
  expect(run.stdout.toString().replace(/\r/g, '').trim()).toBe(now.trim());
}, 30_000);

test('a row that keeps the rules is taken', async () => {
  const db = await seeded();
  expect(await db.select().from(s.works).all()).toEqual([
    { ...work, batch: null, priority: null, translatingSince: null, clearedReason: null },
  ]);
  await db.insert(s.findings).values(finding).run();
});

// Each entry is a write the database itself must refuse.
const invalid: [string, (db: Awaited<ReturnType<typeof seeded>>) => unknown, RegExp][] = [
  [
    'unknown kind',
    (db) =>
      db
        .insert(s.works)
        .values({ ...work, slug: 'x', kind: 'poem' as never })
        .run(),
    /CHECK/,
  ],
  ['batch that is not B01 to B99', (db) => db.update(s.works).set({ batch: 'one' }).run(), /CHECK/],
  ['second work with a slug', (db) => db.insert(s.works).values(work).run(), /UNIQUE/],
  [
    'chapter of no work',
    (db) =>
      db
        .insert(s.chapters)
        .values({ ...chapter, work: 'x' })
        .run(),
    /FOREIGN KEY/,
  ],
  [
    'two chapters in one place',
    (db) =>
      db
        .insert(s.chapters)
        .values({ ...chapter, number: 2 })
        .run(),
    /UNIQUE/,
  ],
  [
    'malformed hash',
    (db) =>
      db
        .insert(s.chapters)
        .values({ ...chapter, number: 2, position: 2, bodyHash: 'x' })
        .run(),
    /CHECK/,
  ],
  [
    'review of no chapter',
    (db) =>
      db
        .insert(s.reviews)
        .values({ ...review, id: 'r2', chapter: 9 })
        .run(),
    /FOREIGN KEY/,
  ],
  [
    'unknown stage',
    (db) =>
      db
        .insert(s.reviews)
        .values({ ...review, id: 'r2', stage: 'skim' as never })
        .run(),
    /CHECK/,
  ],
  [
    'unknown severity',
    (db) =>
      db
        .insert(s.findings)
        .values({ ...finding, severity: 'huge' as never })
        .run(),
    /CHECK/,
  ],
  [
    'unknown status',
    (db) =>
      db
        .insert(s.findings)
        .values({ ...finding, status: 'done' as never })
        .run(),
    /CHECK/,
  ],
  [
    'rejected with no reason',
    (db) =>
      db
        .insert(s.findings)
        .values({ ...finding, status: 'rejected' })
        .run(),
    /CHECK/,
  ],
  [
    'unmatched paragraph with no reason',
    async (db) => {
      await db
        .insert(s.sources)
        .values({ id: 'o', work: 'w', role: 'original', language: 'en', url: 'https://x' })
        .run();
      await db
        .insert(s.alignments)
        .values({
          id: 'a',
          work: 'w',
          chapter: 1,
          sourceId: 'o',
          chapterHash: hash,
          sourceHash: hash,
          arabicParagraphs: [],
          sourceParagraphs: [1],
        })
        .run();
    },
    /CHECK/,
  ],
  ['deleting a work that has chapters', (db) => db.delete(s.works).run(), /FOREIGN KEY/],
];

test.each(invalid)('refuses %s', async (_name, write, error) => {
  const db = await seeded();
  const reason = await Promise.resolve(write(db)).then(
    () => undefined,
    (e: Error) => (e.cause as Error).message,
  );
  expect(reason).toMatch(error);
});

test('notes have a known kind and link only to works that exist', async () => {
  const db = await seeded();
  const note = { id: 'n', kind: 'style' as const, origin: 'qs', text: 'x' };
  await expect(
    db
      .insert(s.notes)
      .values({ ...note, kind: 'memo' as never })
      .run(),
  ).rejects.toThrow();
  await db.insert(s.notes).values(note).run();
  await expect(db.insert(s.noteWorks).values({ note: 'n', work: 'none' }).run()).rejects.toThrow();
});
