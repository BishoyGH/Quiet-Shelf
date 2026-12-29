import { existsSync, readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { closeDb, type Db, openDb } from '../../src/db/client';
import { chapterOutlines, checks, works } from '../../src/db/schema';
import { normalise } from '../db/hash';
import { DB } from '../db/paths';

export const dbOption = { db: { type: 'string', default: DB } } as const;

// Claude Code gives every process it runs the ID of its session (P5.1 in TASKS.md).
export const currentSession = () => process.env.CLAUDE_CODE_SESSION_ID?.trim() || undefined;

export function requireSession(given: string | undefined): string {
  const own = currentSession();
  if (own && given && own !== given) throw new Error(`This is session ${own}; --session says ${given}. Leave it out.`);
  const session = own ?? given?.trim();
  if (!session) throw new Error('CLAUDE_CODE_SESSION_ID is not set. Pass --session <id>.');
  return session;
}

export async function withDb<T>(path: string, run: (db: Db) => T | Promise<T>): Promise<T> {
  if (!existsSync(path)) throw new Error(`No database at ${path}. Run \`bun run db:reset\` first.`);
  const db = openDb(path);
  try {
    return await run(db);
  } finally {
    closeDb(db);
  }
}

export async function requireWork(db: Db, slug: string | undefined) {
  if (!slug) throw new Error('Which work? Give its slug.');
  const work = await db.select().from(works).where(eq(works.slug, slug)).get();
  if (!work) throw new Error(`No work "${slug}".`);
  return work;
}

// What was kept of a chapter whose text was removed, or undefined. Its paragraph numbers are those of one source text.
export async function outlineFor(db: Db, work: string, chapter: number, sourceHash: string | null) {
  const outline = await db
    .select()
    .from(chapterOutlines)
    .where(and(eq(chapterOutlines.work, work), eq(chapterOutlines.number, chapter)))
    .get();
  if (outline && outline.sourceHash !== sourceHash)
    throw new Error(
      `The source changed since the outline of ${work} chapter ${chapter} was made, so its paragraph numbers may be wrong. Give the range: --from N --to N.`,
    );
  return outline;
}

// Forgets check results that depended on something other than the chapter's body, such as the source.
export function clearChecks(db: Db, work?: string, chapter?: number, name?: string) {
  return db
    .delete(checks)
    .where(
      and(
        work === undefined ? undefined : eq(checks.work, work),
        chapter === undefined ? undefined : eq(checks.chapter, chapter),
        name === undefined ? undefined : eq(checks.name, name),
      ),
    );
}

// After a change to one chapter's alignment. Its length ratio moves the median of the work, which every chapter
// is compared with, so the length results of the other chapters go too.
export function clearAlignmentChecks(db: Db, work: string, chapter: number) {
  return [clearChecks(db, work, chapter), clearChecks(db, work, undefined, 'length')];
}

// --from and --to as paragraph numbers, or all paragraphs.
export function paragraphRange(given: { from?: string; to?: string }, count: number): [number, number] {
  const from = given.from ? Number(given.from) : 1;
  const to = given.to ? Number(given.to) : count;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > count)
    throw new Error(`--from and --to must be paragraph numbers from 1 to ${count}.`);
  return [from, to];
}

// Paragraphs with the numbers that `qs align`, `qs review` and `qs verify` use.
export function numbered(paragraphs: string[], given: { from?: string; to?: string }): string {
  const [from, to] = paragraphRange(given, paragraphs.length);
  return paragraphs
    .slice(from - 1, to)
    .map((p, i) => `[${from + i}] ${p}`)
    .join('\n\n');
}

// Text that went through the wrong encoding: replacement characters, Arabic turned into
// question marks (Windows PowerShell pipes), or UTF-8 read as a one-byte code page.
const FILE_HINT = 'Put the text in a UTF-8 file and pass it with --file.';
const VALUE_HINT = 'Pass it from a shell that sends UTF-8, such as Git Bash or PowerShell 7.';

export function assertReadable(text: string, what: string, hint = VALUE_HINT): string {
  if (!text.trim()) throw new Error(`The ${what} is empty.`);
  if (/\uFFFD|\?{3,}|[ØÙ][\u0080-\u00BF\u0152-\u2122]/.test(text))
    throw new Error(`The ${what} looks damaged by a wrong encoding. ${hint}`);
  return text;
}

// For fields that are Arabic: a short damaged value ("??") has no Arabic letter left.
export function assertArabic(text: string, what: string, hint = VALUE_HINT): string {
  if (!/\p{Script=Arabic}/u.test(assertReadable(text, what, hint)))
    throw new Error(`The ${what} has no Arabic letters. ${hint}`);
  return text;
}

// A file, or standard input, as UTF-8 with LF line endings.
export function readUtf8(file: string | undefined): string {
  if (!file && process.stdin.isTTY) throw new Error('Pipe the text in, or pass --file <path>.');
  const bytes = readFileSync(file ?? 0);
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('The text is not UTF-8. Save it as UTF-8 and pass it with --file.');
  }
  if (!text.trim()) throw new Error('The text is empty.');
  return normalise(text);
}

// Translation text, which has to be Arabic.
export const readText = (file: string | undefined) => assertArabic(readUtf8(file), 'text', FILE_HINT);
