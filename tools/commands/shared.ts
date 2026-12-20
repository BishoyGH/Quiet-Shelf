import { existsSync, readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { closeDb, type Db, openDb } from '../../src/db/client';
import { works } from '../../src/db/schema';
import { normalise } from '../db/hash';
import { DB } from '../db/paths';

export const dbOption = { db: { type: 'string', default: DB } } as const;

export function withDb<T>(path: string, run: (db: Db) => T): T {
  if (!existsSync(path)) throw new Error(`No database at ${path}. Run \`bun run db:reset\` first.`);
  const db = openDb(path);
  try {
    return run(db);
  } finally {
    closeDb(db);
  }
}

export function requireWork(db: Db, slug: string | undefined) {
  if (!slug) throw new Error('Which work? Give its slug.');
  const work = db.select().from(works).where(eq(works.slug, slug)).get();
  if (!work) throw new Error(`No work "${slug}".`);
  return work;
}

// Text that went through the wrong encoding: replacement characters, Arabic turned into
// question marks (Windows PowerShell pipes), or UTF-8 read as a one-byte code page.
export function assertReadable(text: string, what: string): string {
  if (/\uFFFD|\?{3,}|[ØÙ][\u0080-\u00BF\u0152-\u2122]/.test(text))
    throw new Error(
      `The ${what} looks damaged by a wrong encoding. Put the text in a UTF-8 file and pass it with --file.`,
    );
  return text;
}

// For fields that are Arabic: a short damaged value ("??") has no Arabic letter left.
export function assertArabic(text: string, what: string): string {
  if (!/\p{Script=Arabic}/u.test(assertReadable(text, what)))
    throw new Error(`The ${what} has no Arabic letters. If it was piped or typed, use a UTF-8 file with --file.`);
  return text;
}

// A file, or standard input, as UTF-8 with LF line endings.
export function readText(file: string | undefined): string {
  if (!file && process.stdin.isTTY) throw new Error('Pipe the text in, or pass --file <path>.');
  const bytes = readFileSync(file ?? 0);
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('The text is not UTF-8. Save it as UTF-8 and pass it with --file.');
  }
  if (!text.trim()) throw new Error('The text is empty.');
  return assertArabic(normalise(text), 'text');
}
