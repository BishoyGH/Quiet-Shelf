// The catalogue in memory. The files in data/ are the main copy: tools/store/files.ts reads them into this database,
// whose rules refuse a record that cannot be right, and writes back what changed.
import { Database, type SQLQueryBindings } from 'bun:sqlite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { BatchItem } from 'drizzle-orm/batch';
import { drizzle } from 'drizzle-orm/sqlite-proxy';
import * as schema from './schema';

// One statement, in the shape that drizzle's proxy driver expects: rows as arrays of values.
function execute(sqlite: Database, text: string, params: unknown[], method: 'run' | 'all' | 'values' | 'get') {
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

// An empty database in memory, with every table. SQLite leaves foreign keys off unless each connection asks for them.
// import.meta.url, not Bun's import.meta.dir: Vite loads this file during the site build.
export function openDb() {
  const sqlite = new Database(':memory:', { strict: true });
  sqlite.run(readFileSync(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8'));
  sqlite.run('PRAGMA foreign_keys = ON');
  const db = drizzle(
    async (text, params, method) => execute(sqlite, text, params, method),
    async (queries) =>
      sqlite.transaction(() => queries.map((q) => execute(sqlite, q.sql, q.params, q.method))).immediate(),
    { schema },
  );
  return Object.assign(db, { $client: sqlite });
}
export type Db = ReturnType<typeof openDb>;

export const closeDb = (db: Db) => db.$client.close();

// What to show of an error. Drizzle puts the database's own message in the cause of a failed query, and its own
// repeats the statement with every parameter.
export const messageOf = (e: unknown): string =>
  e instanceof Error ? ((e.cause as Error | undefined)?.message ?? e.message) : String(e);

// A query that has not run yet, for a batch.
export type Write = BatchItem<'sqlite'>;

// All of the statements, or none.
export async function write(db: Db, statements: Write[]): Promise<void> {
  if (statements.length) await db.batch(statements as [Write, ...Write[]]);
}
