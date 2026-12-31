// The files in data/, which are the catalogue: read into the database in memory, and written back from it.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { closeDb, type Db, messageOf, openDb, type Write, write } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { chapterText, parseChapter } from './chapter';
import { type Claims, claimsOf } from './claims';
import { contentHash, hashText, normalise } from './hash';
import { locked } from './lock';

export const DATA = 'data';

type Row = Record<string, unknown>;
export type Files = Map<string, string>; // path in the folder → content

// Tables with one JSON file each, parents first.
const SHARED = [
  ['authors', s.authors, ['name']],
  ['genres', s.genres, ['position']],
  ['shelves', s.shelves, ['position']],
  ['glossary', s.glossary, ['id']],
  ['allowlist', s.allowlist, ['id']],
  ['notes', s.notes, ['id']],
  ['note_works', s.noteWorks, ['note', 'work']],
  ['candidates', s.candidates, ['slug']],
  ['targets', s.targets, ['form', 'genre']],
] as const;
const PARENTS = 3; // of the works
const QUEUE = 'queue.json'; // the slugs in the order of translation

// Lists in the two JSON files of a work, with their row order. The `work` column is left out.
const IN_WORK = [
  ['authors', s.workAuthors, ['position']],
  ['genres', s.workGenres, ['position']],
  ['sources', s.sources, ['id']],
  ['outlines', s.chapterOutlines, ['number']],
] as const;
const IN_RECORDS = [
  ['chapters', s.chapters, ['number']],
  ['edits', s.chapterEdits, ['id']],
  ['alignments', s.alignments, ['id']],
  ['alignmentEdits', s.alignmentEdits, ['id']],
  ['checks', s.checks, ['chapter', 'name', 'version', 'chapterHash']],
  ['reviews', s.reviews, ['id']],
  ['ownerApprovals', s.ownerApprovals, ['id']],
  ['corrections', s.corrections, ['id']],
  ['bibleQuotes', s.bibleQuotes, ['id']],
] as const;

const compare = (keys: readonly string[]) => (a: Row, b: Row) => {
  for (const k of keys) {
    const x = a[k] as string | number;
    const y = b[k] as string | number;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};
const without = (row: Row, ...keys: string[]) =>
  Object.fromEntries(Object.entries(row).filter(([k]) => !keys.includes(k)));
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';

// The alignment of one chapter with one source is one entry, because there are tens of thousands of matches:
// "1:1 2+3:2 :3" matches Arabic paragraph 1 with 1, 2 and 3 with 2, and leaves source paragraph 3 without a partner.
// A match has no lasting identity, so its ID is not kept, only its place in the order.
const KEYS = ['chapter', 'sourceId', 'chapterHash', 'sourceHash'] as const;
type Packed = Row & { matches: string; reasons?: Record<string, string> };

function packAlignments(list: Row[]): Packed[] {
  const groups = new Map<string, Row[]>();
  for (const row of list) {
    const key = JSON.stringify(KEYS.map((k) => row[k]));
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups.values()]
    .map((group) => {
      const name = (a: Row) =>
        `${(a.arabicParagraphs as number[]).join('+')}:${(a.sourceParagraphs as number[]).join('+')}`;
      const reasons = group.filter((a) => a.reason !== null).map((a) => [name(a), a.reason as string]);
      return {
        ...Object.fromEntries(KEYS.map((k) => [k, group[0]![k]])),
        matches: group.map(name).join(' '),
        ...(reasons.length && { reasons: Object.fromEntries(reasons) }),
      };
    })
    .sort(compare(KEYS));
}

function unpackAlignment({ matches, reasons, ...keys }: Packed): Row[] {
  const numbers = (part = '') => (part ? part.split('+').map(Number) : []);
  return matches.split(' ').map((match) => {
    const [arabic, source] = match.split(':');
    return {
      ...keys,
      id: Bun.randomUUIDv7(),
      arabicParagraphs: numbers(arabic),
      sourceParagraphs: numbers(source),
      reason: reasons?.[match] ?? null,
    };
  });
}

const chapterFile = (number: unknown) => `chapter-${String(number).padStart(2, '0')}.md`;
const CHAPTER = /^chapter-(\d+)\.md$/;

// Every file, as the database has it.
export async function render(db: Db): Promise<Files> {
  const files: Files = new Map();
  const rows = async (table: unknown, keys: readonly string[]) =>
    (
      (await db
        .select()
        .from(table as typeof s.authors)
        .all()) as Row[]
    ).sort(compare(keys));
  for (const [name, table, keys] of SHARED) files.set(`${name}.json`, json(await rows(table, keys)));

  const works = await rows(s.works, ['slug']);
  const queued = works.filter((w) => w.priority !== null).sort(compare(['priority']));
  files.set(QUEUE, json(queued.map((w) => w.slug)));

  const byWork = async (lists: typeof IN_WORK | typeof IN_RECORDS) =>
    Promise.all(
      lists.map(async ([name, table, keys]) => [name, Map.groupBy(await rows(table, keys), (r) => r.work)] as const),
    );
  const inWork = await byWork(IN_WORK);
  const inRecords = await byWork(IN_RECORDS);
  const findings = Map.groupBy(await rows(s.findings, ['id']), (f) => f.review);
  for (const work of works) {
    const { slug } = work as { slug: string };
    const own = (lists: typeof inWork) => lists.map(([name, all]) => [name, all.get(slug) ?? []] as const);
    const data = without(work, 'priority', 'translatingSince');
    for (const [name, list] of own(inWork))
      if (list.length || name !== 'outlines') data[name] = list.map((r) => without(r, 'work'));
    files.set(`works/${slug}/work.json`, json(data));

    const records: Row = {};
    for (const [name, list] of own(inRecords)) {
      if (!list.length) continue;
      records[name] =
        name === 'alignments'
          ? packAlignments(list.map((r) => without(r, 'work', 'id')))
          : name === 'chapters'
            ? (list as (typeof s.chapters.$inferSelect)[]).map((c) => ({
                number: c.number,
                saved: c.editedSince ?? contentHash(c),
                draftSession: c.draftSession,
              }))
            : list.map((r) => without(r, 'work'));
    }
    const found = ((records.reviews ?? []) as Row[]).flatMap((r) => findings.get(r.id) ?? []).sort(compare(['id']));
    if (found.length) records.findings = found;
    if (Object.keys(records).length) files.set(`works/${slug}/records.json`, json(records));
    for (const c of inRecords[0]![1].get(slug) ?? [])
      files.set(`works/${slug}/${chapterFile(c.number)}`, chapterText(c as typeof s.chapters.$inferSelect));
  }
  return files;
}

// The files of the catalogue in the folder. Anything else there is left alone.
export function readFiles(dir: string): Files {
  const files: Files = new Map();
  const add = (path: string) => files.set(path, normalise(readFileSync(join(dir, path), 'utf8')));
  for (const name of [...SHARED.map(([name]) => `${name}.json`), QUEUE]) if (existsSync(join(dir, name))) add(name);
  const works = join(dir, 'works');
  if (existsSync(works))
    for (const slug of readdirSync(works))
      for (const file of readdirSync(join(works, slug)))
        if (file === 'work.json' || file === 'records.json' || CHAPTER.test(file)) add(`works/${slug}/${file}`);
  return files;
}

// A database with what the files say. An error names the file that is wrong.
export async function load(files: Files, claims: Claims = new Map()): Promise<Db> {
  const db = openDb();
  let at = '';
  const parse = (path: string, empty: unknown) => {
    at = path;
    return JSON.parse(files.get(path) ?? JSON.stringify(empty));
  };
  const insert = async (table: unknown, list: Row[]) => {
    const target = table as typeof s.authors;
    await write(
      db,
      list.map((row): Write => db.insert(target).values(row as never)),
    );
  };
  try {
    const shared = async (list: readonly (readonly [string, unknown, unknown])[]) => {
      for (const [name, table] of list) await insert(table, parse(`${name}.json`, []));
    };
    await shared(SHARED.slice(0, PARENTS));
    const queue = new Map((parse(QUEUE, []) as string[]).map((slug, i) => [slug, i + 1]));
    const slugs = [...new Set([...files.keys()].filter((p) => p.startsWith('works/')).map((p) => p.split('/')[1]!))];
    const works = new Map<string, Record<string, Row[]>>();
    for (const slug of slugs.sort()) {
      const path = `works/${slug}/work.json`;
      if (!files.has(path)) throw new Error('is missing');
      const data = parse(path, {});
      if (data.slug !== slug) throw new Error(`is for "${data.slug}"`);
      works.set(slug, data);
      const work = without(data, ...IN_WORK.map(([name]) => name));
      await insert(s.works, [{ ...work, priority: queue.get(slug), translatingSince: claims.get(slug) }]);
    }
    at = QUEUE;
    const unknown = [...queue.keys()].filter((slug) => !works.has(slug));
    if (unknown.length) throw new Error(`names works that do not exist: ${unknown.join(', ')}`);
    await shared(SHARED.slice(PARENTS));
    for (const [slug, data] of works) {
      at = `works/${slug}/work.json`;
      const own = (row: Row) => ({ ...row, work: slug });
      for (const [name, table] of IN_WORK) await insert(table, (data[name] ?? []).map(own));

      const records = parse(`works/${slug}/records.json`, {}) as Record<string, Row[]>;
      const saved = new Map((records.chapters ?? []).map((c) => [c.number, c]));
      for (const path of files.keys()) {
        const [, work, file] = path.split('/');
        const number = work === slug && Number(file?.match(CHAPTER)?.[1]);
        if (!number) continue;
        at = path;
        const chapter = parseChapter(files.get(path)!);
        const record = saved.get(number);
        saved.delete(number);
        const known = record?.saved === contentHash(chapter);
        const { draftSession = null } = record ?? {};
        const bodyHash = hashText(chapter.body);
        const editedSince = known ? null : (record?.saved ?? '');
        await insert(s.chapters, [own({ ...chapter, number, bodyHash, draftSession, editedSince })]);
      }
      at = `works/${slug}/records.json`;
      if (saved.size) throw new Error(`has records of chapters without a file: ${[...saved.keys()].join(', ')}`);
      for (const [name, table] of IN_RECORDS.slice(1)) {
        const list = records[name] ?? [];
        await insert(table, (name === 'alignments' ? (list as Packed[]).flatMap(unpackAlignment) : list).map(own));
      }
      await insert(s.findings, records.findings ?? []);
    }
    return db;
  } catch (e) {
    closeDb(db);
    throw new Error(`${at}: ${messageOf(e)}`); // without the cause, which messageOf would show in its place
  }
}

export const differing = (a: Files, b: Files) =>
  [...new Set([...a.keys(), ...b.keys()])].filter((path) => a.get(path) !== b.get(path)).sort();
const workOf = (path: string) => path.match(/^works\/[^/]+\//)?.[0];

// Windows refuses to replace or delete a file for a moment while another program reads it.
function patiently(run: () => void) {
  for (let attempt = 1; ; attempt++) {
    try {
      return run();
    } catch (e) {
      if (attempt === 10) throw e;
      Bun.sleepSync(20 * attempt);
    }
  }
}

// A file is replaced whole, or deleted if there is no content.
function put(path: string, content: string | undefined) {
  if (content === undefined) {
    patiently(() => rmSync(path, { force: true }));
    const folder = dirname(path);
    if (existsSync(folder) && !readdirSync(folder).length) rmdirSync(folder);
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  const next = `${path}.new`;
  writeFileSync(next, content);
  try {
    patiently(() => renameSync(next, path));
  } catch (e) {
    rmSync(next, { force: true });
    throw e;
  }
}

// Writes the changed files. `read` is what the change started from: if another session changed one of these files or
// works since, nothing is written.
async function save(dir: string, read: Files, after: Files, changed: string[]) {
  if (!changed.length) return;
  const touched = new Set(changed.map((path) => workOf(path) ?? path));
  await locked(dir, () => {
    const moved = differing(read, readFiles(dir)).filter((path) => touched.has(workOf(path) ?? path));
    if (moved.length)
      throw new Error(
        `Another session changed ${moved.join(', ')} while this ran, so nothing was written. Run the command again.`,
      );
    // In an order that leaves readable files if this is interrupted: a text without its record counts as not saved,
    // but a record without its text is an error.
    const step = (path: string) => (after.has(path) ? (path.endsWith('.md') ? 0 : 1) : 2);
    const done: string[] = [];
    try {
      for (const path of changed.sort((a, b) => step(a) - step(b))) {
        put(join(dir, path), after.get(path)); // leaves the file as it was if it fails
        done.unshift(path);
      }
    } catch (e) {
      for (const path of done) put(join(dir, path), read.get(path));
      throw e;
    }
  });
}

// Writes the chapter files of these works (all, if none is named) as `qs` writes them, without a change to what they
// say: an editor may have added a byte order mark or quotation marks. Gives the files that were not in that form.
export async function tidy(dir: string, slugs: string[]): Promise<string[]> {
  const read = readFiles(dir);
  const db = await load(read);
  const after = await render(db);
  closeDb(db);
  const changed = differing(read, after).filter(
    (path) => path.endsWith('.md') && (!slugs.length || slugs.includes(path.split('/')[1]!)),
  );
  await save(dir, read, after, changed);
  return changed;
}

// Runs something on the catalogue and saves what it changed. An error saves nothing.
export async function withDb<T>(dir: string, run: (db: Db) => T | Promise<T>): Promise<T> {
  if (!existsSync(dir)) throw new Error(`No folder ${dir}.`);
  const read = readFiles(dir);
  const claims = claimsOf(dir);
  const db = await load(read, claims.all);
  try {
    const writes = () => db.$client.query<{ n: number }, []>('select total_changes() as n').get()!.n;
    const start = writes();
    const result = await run(db);
    if (writes() === start) return result;
    const old = await load(read, claims.all);
    const before = await render(old);
    closeDb(old);
    const after = await render(db);
    const rows = await db.select({ slug: s.works.slug, since: s.works.translatingSince }).from(s.works).all();
    const now = new Map(rows.flatMap((w) => (w.since ? [[w.slug, w.since] as const] : [])));
    const undo = claims.add(now);
    try {
      await save(dir, read, after, differing(before, after));
    } catch (e) {
      undo();
      throw e;
    }
    claims.drop(
      now,
      rows.map((w) => w.slug),
    );
    return result;
  } finally {
    closeDb(db);
  }
}
