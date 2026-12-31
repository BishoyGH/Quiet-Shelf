// The files of data/: read, written back, edited by hand, and by two sessions at once.
import { afterAll, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { eq } from 'drizzle-orm';
import { closeDb, type Db } from '../src/db/client';
import * as s from '../src/db/schema';
import { chapter as chapterCommand } from '../tools/commands/chapter';
import { queue } from '../tools/commands/queue';
import { save } from '../tools/commands/save';
import { chapterText, parseChapter } from '../tools/store/chapter';
import { problems } from '../tools/store/check';
import { claimsOf, isElsewhere, newClaim } from '../tools/store/claims';
import { load, readFiles, render, withDb } from '../tools/store/files';
import { hashText } from '../tools/store/hash';
import { locked } from '../tools/store/lock';
import { closeData, openData } from './helpers/data';

const root = mkdtempSync(join(tmpdir(), 'qs-files-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const WORK = 'the-cats-of-ulthar';
const file = (dir: string, name: string) => join(dir, 'works', WORK, name);
const body = '> «قطط أولثار»\n\nيُقال إن في أولثار… ١٢٣\n';

// A folder with a row in every table.
async function sample(name: string) {
  const dir = join(root, name);
  const db = await openData(dir);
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
  await closeData(db);
  return dir;
}

test('the files are read and written back the same', async () => {
  const dir = await sample('round');
  const files = readFiles(dir);
  expect(files.get(`works/${WORK}/chapter-01.md`)).toBe(`---\ntitle: قطط\norder: 1\n---\n\n${body}`);
  const db = await load(files);
  expect(await render(db)).toEqual(files);
  closeDb(db);
  expect(await problems(dir)).toEqual([]);
});

test('an alignment is one entry, and keeps its order and reasons', async () => {
  const dir = await sample('aligned');
  const h = hashText(body);
  const at = { work: WORK, chapter: 1, sourceId: 'o', chapterHash: h, sourceHash: h };
  await withDb(dir, async (db) => {
    const match = (id: string, arabicParagraphs: number[], sourceParagraphs: number[], reason: string | null = null) =>
      db
        .insert(s.alignments)
        .values({ ...at, id: `z${id}`, arabicParagraphs, sourceParagraphs, reason })
        .run();
    await match('b', [], [3], 'محذوفة عمدًا');
    await match('c', [2, 3], [4], 'arabic 3 joined by hand to source 4');
    await match('d', [4], [], 'A translator note');
  });
  const records = JSON.parse(readFileSync(file(dir, 'records.json'), 'utf8'));
  expect(records.alignments).toHaveLength(1);
  expect(records.alignments[0].matches).toBe('1:1+2 :3 2+3:4 4:');
  const reasons = await withDb(dir, (db) => db.select({ reason: s.alignments.reason }).from(s.alignments).all());
  expect(reasons.filter((r) => r.reason)).toHaveLength(3);
});

test('titles and notes with any character come back the same', () => {
  for (const text of [
    'قطط: أولثار',
    '"اقتباس"',
    '- شرطة',
    '١. رقم',
    'سطر\nوسطر',
    ' مسافة ',
    'null',
    "'",
    '# عنوان',
    '«قطط»',
    'سطر\u2028وسطر\u2029آخر',
    'سطر\rوسطر',
    '\u0085',
  ]) {
    const one = { title: text, position: 3, note: text, body };
    expect(parseChapter(chapterText(one))).toEqual(one);
    expect(chapterText(one).split(/[\n\r\u0085\u2028\u2029]/)).toHaveLength(10);
  }
});

test('a file that breaks a rule is refused by name, and nothing is written', async () => {
  const dir = await sample('broken');
  const path = file(dir, 'chapter-01.md');
  const good = readFileSync(path, 'utf8');
  writeFileSync(path, body);
  expect((await problems(dir))[0]).toContain('chapter-01.md: must start with');
  writeFileSync(path, good.replace('order: 1', 'order: x'));
  expect((await problems(dir))[0]).toContain('needs an order');
  writeFileSync(path, good);
  writeFileSync(file(dir, 'records.json'), readFileSync(file(dir, 'records.json'), 'utf8').replace('"pass"', '"good"'));
  expect((await problems(dir))[0]).toContain('records.json: CHECK');
});

test('an edit by hand makes a draft until it is saved, and is never undone by a command', async () => {
  const dir = await sample('edited');
  const path = file(dir, 'chapter-01.md');
  writeFileSync(path, readFileSync(path, 'utf8').replace('١٢٣', '٤٥٦'));
  expect(await problems(dir)).toEqual([`${WORK} chapter 1 was edited by hand. Run: bun run qs save ${WORK}`]);
  // Another change to the work keeps the edit, and keeps it unsaved.
  await withDb(dir, (db) => db.update(s.works).set({ blurb: 'نبذة أخرى' }).run());
  expect(readFileSync(path, 'utf8')).toContain('٤٥٦');
  expect(await problems(dir)).toHaveLength(1);
  const text = join(root, 'text.md');
  writeFileSync(text, body);
  const put = chapterCommand([
    'put',
    WORK,
    '1',
    '--file',
    text,
    '--session',
    process.env.CLAUDE_CODE_SESSION_ID ?? 'x',
    '--data',
    dir,
  ]);
  await expect(put).rejects.toThrow('edited by hand');

  const options = ['--data', dir, '--dir', join(root, 'sources')];
  const gone = async () => ({ status: 404, body: '' }) as never;
  expect(await save([WORK, ...options], gone)).toContain('is saved, but the rest is not done');
  // The rest is not forgotten.
  expect(await save([WORK, ...options], gone)).toContain('is saved, but the rest is not done');
  process.exitCode = 0;
  expect(await problems(dir)).toEqual([]);
  const edits = await withDb(dir, (db) => db.select().from(s.chapterEdits).all());
  expect(edits).toHaveLength(1);
  expect(await save(options)).toBe('No edit is left to record.');
});

test('a file that an editor wrote in another form is put right by `qs save`', async () => {
  const dir = await sample('form');
  const path = file(dir, 'chapter-01.md');
  const good = readFileSync(path, 'utf8');
  for (const other of [`\uFEFF${good}`, good.replace('title: قطط', 'title: "قطط"'), good.replace('---\n\n', '---\n')]) {
    writeFileSync(path, other);
    expect((await problems(dir))[0]).toContain(`Run: bun run qs save ${WORK}`);
    await save(['--data', dir]);
    expect(readFileSync(path, 'utf8')).toBe(good);
    expect(await problems(dir)).toEqual([]);
  }
});

test('a list that is missing is reported', async () => {
  const dir = await sample('missing');
  rmSync(join(dir, 'glossary.json'));
  expect(await problems(dir)).toEqual(['glossary.json is missing. Take it back from git.']);
});

test('a save that cannot finish puts back what it had written', async () => {
  const dir = await sample('half');
  const before = readFiles(dir);
  // A folder in the place of the temporary file stops the second write.
  mkdirSync(file(dir, 'work.json.new'));
  const run = withDb(dir, async (db) => {
    await db.update(s.chapters).set({ title: 'عنوان' }).run();
    await blurb(WORK, 'نبذة أخرى')(db);
  });
  await expect(run).rejects.toThrow();
  expect(readFiles(dir)).toEqual(before);
});

test('a lock that a stopped process left is taken by one process at a time', async () => {
  const dir = await sample('lock');
  const name = join(tmpdir(), 'qs-locks', Bun.hash(resolve(dir).toLowerCase()).toString(36));
  const ended = Bun.spawnSync([process.execPath, '-e', 'console.log(process.pid)']).stdout.toString().trim();
  mkdirSync(dirname(name), { recursive: true });
  writeFileSync(name, ended);
  let inside = 0;
  const enter = () => {
    expect(++inside).toBe(1);
    Bun.sleepSync(5);
    inside--;
  };
  await Promise.all([locked(dir, enter), locked(dir, enter), locked(dir, enter)]);
  expect(existsSync(name)).toBe(false);
});

const other = 'dogs';
const twoWorks = async (name: string) => {
  const dir = await sample(name);
  await withDb(dir, async (db) => {
    const [work] = await db.select().from(s.works).all();
    await db
      .insert(s.works)
      .values({ ...work!, slug: other, position: 1 })
      .run();
  });
  return dir;
};
const blurb = (slug: string, text: string) => (db: Db) =>
  db.update(s.works).set({ blurb: text }).where(eq(s.works.slug, slug)).run();

test('two sessions can write two works at once, but not one', async () => {
  const dir = await twoWorks('sessions');
  // The second session writes while the first is at work.
  const during = (slug: string, text = 'الأولى') =>
    withDb(dir, async (db) => {
      await withDb(dir, blurb(slug, 'الثانية'));
      await blurb(WORK, text)(db);
    });
  await during(other);
  const read = () => withDb(dir, (db) => db.select({ blurb: s.works.blurb }).from(s.works).orderBy(s.works.slug).all());
  expect(await read()).toEqual([{ blurb: 'الثانية' }, { blurb: 'الأولى' }]);
  await expect(during(WORK, 'الثالثة')).rejects.toThrow('Another session changed');
  expect(await read()).toEqual([{ blurb: 'الثانية' }, { blurb: 'الثانية' }]);
});

test('an error writes nothing', async () => {
  const dir = await sample('error');
  const before = readFiles(dir);
  const run = withDb(dir, async (db) => {
    await blurb(WORK, 'خطأ')(db);
    throw new Error('stopped');
  });
  await expect(run).rejects.toThrow('stopped');
  expect(readFiles(dir)).toEqual(before);
});

test('of two sessions that claim one work at once, one gets it', async () => {
  const dir = await twoWorks('claims');
  const claim = (...slugs: string[]) => queue(['start', ...slugs, '--data', dir]);
  const both = await Promise.allSettled([claim(other), claim(other)]);
  expect(both.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
  await expect(claim(WORK, other)).rejects.toThrow('Already started: dogs');
  await claim(WORK);
  await queue(['stop', other, '--data', dir]);
  await claim(other);
});

test('worktrees share their claims, and a copy of the data for a trial does not', async () => {
  const repo = join(root, 'repo');
  const git = (...args: string[]) => {
    const run = Bun.spawnSync(['git', '-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args]);
    if (!run.success) throw new Error(run.stderr.toString());
  };
  mkdirSync(join(repo, 'data'), { recursive: true });
  writeFileSync(join(repo, 'data', 'queue.json'), '[]');
  git('init', '-q');
  git('add', '.');
  git('-c', 'core.hooksPath=none', 'commit', '-qm', 'x');
  git('worktree', 'add', '-q', join(root, 'tree'));
  mkdirSync(join(repo, 'trial'));
  const claim = newClaim(join(repo, 'data'));
  claimsOf(join(repo, 'data')).add(new Map([[WORK, claim]]));
  expect(claimsOf(join(root, 'tree', 'data')).all.get(WORK)).toBe(claim);
  expect(claimsOf(join(repo, 'trial')).all.size).toBe(0);
  expect(isElsewhere(claim, join(repo, 'data'))).toBe(false);
  expect(isElsewhere(claim, join(root, 'tree', 'data'))).toBe(true);
});
