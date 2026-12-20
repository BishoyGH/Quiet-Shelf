import { Database } from 'bun:sqlite';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import * as schema from './schema';

// Opens (or creates) a database file, or ':memory:'. SQLite leaves foreign keys off unless
// each connection asks for them.
export function openDb(path: string) {
  const sqlite = new Database(path, { create: true, strict: true });
  sqlite.run('PRAGMA foreign_keys = ON');
  return drizzle(sqlite, { schema });
}
export type Db = ReturnType<typeof openDb>;

export function migrateDb(db: Db) {
  migrate(db, { migrationsFolder: join(import.meta.dir, 'migrations') });
}
