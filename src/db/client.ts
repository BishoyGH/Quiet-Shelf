import { Database, type SQLQueryBindings } from 'bun:sqlite';
import { fileURLToPath } from 'node:url';
import { type SQL, sql } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { drizzle as direct } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import * as schema from './schema';

type Method = 'run' | 'all' | 'values' | 'get';

// One statement, in the shape that drizzle's proxy driver expects: rows as arrays of values.
// It is finalized at once, because Windows keeps the file locked until every statement is.
function execute(sqlite: Database, text: string, params: unknown[], method: Method) {
  const statement = sqlite.prepare(text);
  try {
    const bound = params as SQLQueryBindings[];
    if (method === 'run') return { rows: [], changes: statement.run(...bound).changes };
    const rows = statement.values(...bound) ?? [];
    return { rows: (method === 'get' ? rows[0] : rows) as unknown[] };
  } finally {
    statement.finalize();
  }
}

// Opens (or creates) a database file, or ':memory:'. SQLite leaves foreign keys off unless
// each connection asks for them. Close with closeDb.
export function openDb(path: string) {
  const sqlite = new Database(path, { create: true, strict: true });
  sqlite.run('PRAGMA foreign_keys = ON');
  sqlite.run('PRAGMA busy_timeout = 5000'); // wait for another `qs` that is writing
  const db = drizzle(
    async (text, params, method) => execute(sqlite, text, params, method),
    async (queries) =>
      sqlite.transaction(() => queries.map((q) => execute(sqlite, q.sql, q.params, q.method))).immediate(),
    { schema },
  );
  return Object.assign(db, { $client: sqlite });
}
export type Db = ReturnType<typeof openDb>;

export function closeDb(db: Db) {
  db.$client.close(true);
}

// What to show of an error. Drizzle puts the database's own message in the cause of a failed query, and its own
// repeats the statement with every parameter.
export const messageOf = (e: unknown): string =>
  e instanceof Error ? ((e.cause as Error | undefined)?.message ?? e.message) : String(e);

// A query that has not run yet, for a batch.
export type Write = BatchItem<'sqlite'>;

const CHANGED = 'malformed JSON';

// All of the statements, or none. There are no interactive transactions, so a write that rests on what was read
// before starts with a guard.
export async function write(db: Db, statements: Write[]): Promise<void> {
  if (!statements.length) return;
  try {
    await db.batch(statements as [Write, ...Write[]]);
  } catch (e) {
    const messages = [e, (e as Error).cause].map((x) => (x as Error | undefined)?.message ?? '');
    if (messages.some((m) => m.includes(CHANGED)))
      throw new Error('The database changed while this ran, so nothing was written. Run the command again.');
    throw e;
  }
}

// Fails the whole batch unless the condition still holds: `json` refuses a word that is not JSON.
export const guard = (db: Db, condition: SQL): Write =>
  db.all(sql`select json(case when ${condition} then '1' else 'changed' end)`);

// Foreign keys are off while migrating: a migration that rebuilds a table drops the old one,
// and the PRAGMA it contains for this has no effect inside Drizzle's transaction.
// The check for orphans comes after the commit, so for a database worth keeping use migrateFile
// (tools/db/migrate.ts), which works on a copy.
// import.meta.url, not Bun's import.meta.dir: Vite loads this file during the site build.
export function migrateDb(db: Db, migrationsFolder = fileURLToPath(new URL('./migrations', import.meta.url))) {
  db.$client.run('PRAGMA foreign_keys = OFF');
  try {
    migrate(direct(db.$client), { migrationsFolder });
    const orphans = db.$client.query('PRAGMA foreign_key_check').all();
    if (orphans.length) throw new Error(`The migration left ${orphans.length} rows pointing to nothing.`);
  } finally {
    db.$client.run('PRAGMA foreign_keys = ON');
  }
}
