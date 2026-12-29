// The database as text files, and back. data/dump/ is what git holds; the .sqlite file is
// rebuilt from it.
import { createHash } from 'node:crypto';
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
import { closeDb, type Db, migrateDb, openDb, type Write, write } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { hashText, normalise } from './hash';

// Tables with one JSON file each.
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

// Lists inside each work.json, with their row order. The `work` column is left out of the file.
const PER_WORK = [
  ['authors', s.workAuthors, ['position']],
  ['genres', s.workGenres, ['position']],
  ['chapters', s.chapters, ['number']],
  ['edits', s.chapterEdits, ['id']],
  ['outlines', s.chapterOutlines, ['number']],
  ['sources', s.sources, ['id']],
  ['alignments', s.alignments, ['id']],
  ['alignmentEdits', s.alignmentEdits, ['id']],
  ['checks', s.checks, ['chapter', 'name', 'version', 'chapterHash']],
  ['reviews', s.reviews, ['id']],
  ['ownerApprovals', s.ownerApprovals, ['id']],
  ['bibleQuotes', s.bibleQuotes, ['id']],
] as const;

type Row = Record<string, unknown>;

const compare = (keys: readonly string[]) => (a: Row, b: Row) => {
  for (const k of keys) {
    const x = a[k] as string | number;
    const y = b[k] as string | number;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};
// Every table in one batch: one request, and no write of another session can fall between two of them.
async function tables(db: Db): Promise<(table: unknown, keys: readonly string[]) => Row[]> {
  const all = [...SHARED, ...PER_WORK].map(([, table]) => table as unknown).concat(s.findings, s.works);
  const found = (await db.batch(
    all.map((table) => db.select().from(table as typeof s.authors)) as unknown as [Write, ...Write[]],
  )) as unknown as Row[][];
  return (table, keys) => [...found[all.indexOf(table)]!].sort(compare(keys));
}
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

// Every dump file as path (relative to the dump folder) → content.
export async function render(db: Db, { verify = true } = {}): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  const rows = await tables(db);
  for (const [name, table, keys] of SHARED) files.set(`${name}.json`, json(rows(table, keys)));

  const lists: (readonly [string, Row[]])[] = [];
  for (const [name, table, keys] of PER_WORK) lists.push([name, rows(table, keys)]);
  const findings = rows(s.findings, ['id']);
  const stale: string[] = [];
  for (const work of rows(s.works, ['slug'])) {
    const slug = work.slug as string;
    const own: Record<string, Row[]> = {};
    for (const [name, all] of lists) own[name] = all.filter((r) => r.work === slug);
    for (const c of own.chapters!) {
      const body = c.body as string;
      if (verify && hashText(body) !== c.bodyHash) stale.push(`${slug} chapter ${c.number}`);
      files.set(`works/${slug}/${chapterFile(c.number)}`, normalise(body));
    }
    const reviews = new Set(own.reviews!.map((r) => r.id));
    const out: Row = { ...work };
    // Left out when empty: most works have none.
    for (const [name, list] of Object.entries(own))
      if (!['edits', 'outlines', 'alignmentEdits', 'ownerApprovals'].includes(name) || list.length)
        out[name] = name === 'alignments' ? packAlignments(list) : list.map((r) => without(r, 'work', 'body'));
    out.findings = findings.filter((f) => reviews.has(f.review));
    files.set(`works/${slug}/work.json`, json(out));
  }
  if (stale.length)
    throw new Error(
      `The stored hash does not match the text of: ${stale.join(', ')}. ` +
        'Was it edited directly in Studio? Save chapters with `qs chapter put`.',
    );
  return files;
}

// The dump files now on disk. Anything else in the folder is left alone.
export function readDump(dir: string): Map<string, string> {
  const files = new Map<string, string>();
  const add = (path: string) => files.set(path, normalise(readFileSync(join(dir, path), 'utf8')));
  for (const [name] of SHARED) if (existsSync(join(dir, `${name}.json`))) add(`${name}.json`);
  const worksDir = join(dir, 'works');
  if (existsSync(worksDir))
    for (const slug of readdirSync(worksDir))
      for (const file of readdirSync(join(worksDir, slug)))
        if (file === 'work.json' || /^chapter-\d+\.md$/.test(file)) add(`works/${slug}/${file}`);
  return files;
}

// Paths that differ between the database and the files.
export const difference = async (db: Db, dir: string) => differing(await render(db), readDump(dir));
function differing(want: Map<string, string>, have: Map<string, string>): string[] {
  return [...new Set([...want.keys(), ...have.keys()])].filter((p) => want.get(p) !== have.get(p)).sort();
}

// A digest of the database as it was when it last agreed with the dump, kept beside it.
const marker = (dbPath: string) => `${dbPath}.synced`;
// The digest reads the tables as they are, not through schema.ts, so that it still works on a
// database that is older than the latest migration.
function contents(db: Db): string {
  const query = (sql: string) => db.$client.query(sql).all() as Row[];
  const tables = query(
    "select name from sqlite_master where type = 'table' and name not like 'sqlite~_%' escape '~' and name <> '__drizzle_migrations' order by name",
  );
  const all = tables.map(({ name }) => [
    name,
    query(`select * from "${name}"`)
      .map((r) => JSON.stringify(r))
      .sort(),
  ]);
  return createHash('sha256').update(JSON.stringify(all)).digest('hex');
}
export const isSynced = (db: Db, dbPath: string) =>
  existsSync(marker(dbPath)) && readFileSync(marker(dbPath), 'utf8') === contents(db);
export const markSynced = (db: Db, dbPath: string) => writeFileSync(marker(dbPath), contents(db));

const digest = (files: Map<string, string>) =>
  createHash('sha256')
    .update(JSON.stringify([...files].sort(([a], [b]) => (a < b ? -1 : 1))))
    .digest('hex');

export async function dump(db: Db, dir: string, dbPath?: string): Promise<string[]> {
  // Read once: another session may write between two reads.
  const files = await render(db);
  const changed = differing(files, readDump(dir));
  for (const path of changed) {
    const full = join(dir, path);
    const content = files.get(path);
    if (content === undefined) {
      rmSync(full);
      if (path.startsWith('works/') && readdirSync(dirname(full)).length === 0) rmdirSync(dirname(full));
    } else {
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, content);
    }
  }
  if (dbPath) markSynced(db, dbPath);
  return changed;
}

// True when the database holds changes that neither the last dump nor the files have.
export async function hasUnsavedChanges(dbPath: string, dir: string): Promise<boolean> {
  if (!existsSync(dbPath)) return false;
  const db = openDb(dbPath);
  try {
    if (isSynced(db, dbPath)) return false;
    return digest(await render(db, { verify: false })) !== digest(readDump(dir));
  } catch {
    return true; // unreadable, so assume there is something to lose
  } finally {
    closeDb(db);
  }
}

// D1 takes a limited body in one request.
function* parts(db: Db, writes: Write[]) {
  let part: Write[] = [];
  let size = 0;
  for (const w of writes) {
    const length = JSON.stringify((w as unknown as { toSQL(): unknown }).toSQL()).length;
    if (part.length && !db.$client && (part.length === 100 || size + length > 500_000)) {
      yield part;
      part = [];
      size = 0;
    }
    part.push(w);
    size += length;
  }
  if (part.length) yield part;
}

// Into an empty database. A file gets all or nothing; D1 gets the rows in parts, parents first.
async function load(db: Db, files: Map<string, string>) {
  const parse = (path: string) => JSON.parse(files.get(path) ?? '[]');
  const writes: Write[] = [];
  const insert = (table: unknown, row: Row) => writes.push(db.insert(table as typeof s.authors).values(row as never));
  const works = [...files.keys()]
    .filter((p) => p.endsWith('/work.json'))
    .sort()
    .map((p) => ({ slug: p.split('/')[1]!, data: parse(p) as Row & Record<string, Row[]> }));
  const lists = [...PER_WORK.map(([name]) => name), 'findings'];

  for (const [name, table] of SHARED.slice(0, 3)) for (const row of parse(`${name}.json`)) insert(table, row);
  for (const { slug, data } of works) {
    if ((data.slug as unknown) !== slug) throw new Error(`works/${slug}/work.json is for "${data.slug}"`);
    insert(s.works, without(data, ...lists));
  }
  for (const [name, table] of SHARED.slice(3)) for (const row of parse(`${name}.json`)) insert(table, row);
  for (const { slug, data } of works) {
    for (const [name, table] of PER_WORK) {
      const list = data[name] ?? [];
      for (const row of name === 'alignments' ? (list as Packed[]).flatMap(unpackAlignment) : list) {
        if (name !== 'chapters') {
          insert(table, { ...row, work: slug });
          continue;
        }
        const path = `works/${slug}/${chapterFile(row.number)}`;
        const body = files.get(path);
        if (body === undefined) throw new Error(`${path} is missing`);
        if (hashText(body) !== row.bodyHash) throw new Error(`${path} does not match the hash in work.json`);
        insert(table, { ...row, work: slug, body });
      }
    }
    for (const row of data.findings ?? []) insert(s.findings, row);
  }
  for (const part of parts(db, writes)) await write(db, part);
}

// Fills an empty D1 database from the dump: for a new database, or to get the snapshot back.
export async function importDump(db: Db, dir: string) {
  if ((await db.select().from(s.works).all()).length)
    throw new Error('D1 holds works already. The dump is imported only into an empty database.');
  try {
    await load(db, readDump(dir));
  } catch (e) {
    throw new Error('The import stopped part way. Delete the database, create it again, and run this once more.', {
      cause: e,
    });
  }
}

// Makes the database file from the files of a dump, replacing what was there.
export async function build(dbPath: string, files: Map<string, string>, synced = false) {
  mkdirSync(dirname(dbPath), { recursive: true });
  const next = `${dbPath}.new`;
  rmSync(next, { force: true });
  const db = openDb(next);
  try {
    migrateDb(db);
    await load(db, files);
    await render(db); // refuses a dump whose hashes do not agree
  } catch (e) {
    closeDb(db);
    rmSync(next, { force: true });
    throw e;
  }
  if (synced) markSynced(db, next);
  closeDb(db);
  rmSync(dbPath, { force: true });
  renameSync(next, dbPath);
  if (synced) renameSync(marker(next), marker(dbPath));
}

// Rebuilds the database file from the dump. Builds beside it first, so that a broken dump
// leaves the existing database as it was.
export async function restore(dbPath: string, dir: string, { force = false } = {}) {
  if (!force && (await hasUnsavedChanges(dbPath, dir)))
    throw new Error(
      `${dbPath} holds changes that were never dumped. Run \`qs dump\` first, or add --force to lose them.`,
    );
  await build(dbPath, readDump(dir), true);
}
