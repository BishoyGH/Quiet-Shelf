// `bun run db:check`: integrity, foreign keys and chapter hashes.
import { existsSync } from 'node:fs';
import { closeDb, type Db, openDb } from '../../src/db/client';
import { chapters } from '../../src/db/schema';
import { hashText } from './hash';
import { DB } from './paths';

export async function problems(db: Db): Promise<string[]> {
  const found: string[] = [];
  const query = <T>(sql: string) => db.$client.query(sql).all() as T[];
  for (const r of query<{ integrity_check: string }>('PRAGMA integrity_check'))
    if (r.integrity_check !== 'ok') found.push(`integrity: ${r.integrity_check}`);
  // Studio and other tools may write with foreign keys off, so look for orphans.
  for (const r of query<{ table: string; rowid: number; parent: string }>('PRAGMA foreign_key_check'))
    found.push(`foreign key: ${r.table} row ${r.rowid} points to nothing in ${r.parent}`);
  for (const c of await db.select().from(chapters).all())
    if (hashText(c.body) !== c.bodyHash) found.push(`hash: ${c.work} chapter ${c.number} does not match its text`);
  return found;
}

if (import.meta.main) {
  if (!existsSync(DB)) {
    console.error(`No database at ${DB}. Run \`bun run db:reset\` first.`);
    process.exit(1);
  }
  const db = openDb(DB);
  const found = await problems(db);
  closeDb(db);
  console.log(found.join('\n') || 'Database is sound.');
  process.exit(found.length ? 1 : 0);
}
