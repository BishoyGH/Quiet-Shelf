// `bun run db:check`: integrity, foreign keys and chapter hashes of the database in D1.
import { sql } from 'drizzle-orm';
import { closeDb, type Db, openDb } from '../../src/db/client';
import { chapters } from '../../src/db/schema';
import { hashText } from './hash';
import { DB } from './paths';

export async function problems(db: Db): Promise<string[]> {
  const found: string[] = [];
  // quick_check, because D1 does not allow integrity_check.
  for (const [result] of await db.values<[string]>(sql`PRAGMA quick_check`))
    if (result !== 'ok') found.push(`integrity: ${result}`);
  // The dashboard and other tools may write with foreign keys off, so look for orphans.
  for (const [table, rowid, parent] of await db.values<[string, number, string]>(sql`PRAGMA foreign_key_check`))
    found.push(`foreign key: ${table} row ${rowid} points to nothing in ${parent}`);
  for (const c of await db.select().from(chapters).all())
    if (hashText(c.body) !== c.bodyHash) found.push(`hash: ${c.work} chapter ${c.number} does not match its text`);
  return found;
}

if (import.meta.main) {
  const db = openDb(DB);
  const found = await problems(db);
  closeDb(db);
  console.log(found.join('\n') || 'Database is sound.');
  process.exit(found.length ? 1 : 0);
}
