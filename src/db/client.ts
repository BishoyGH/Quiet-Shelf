import { Database, type Statement } from 'bun:sqlite';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import * as schema from './schema';

const statements = new WeakMap<Database, Statement[]>();

// Opens (or creates) a database file, or ':memory:'. SQLite leaves foreign keys off unless
// each connection asks for them. Close with closeDb.
export function openDb(path: string) {
  const sqlite = new Database(path, { create: true, strict: true });
  sqlite.run('PRAGMA foreign_keys = ON');
  // Drizzle never finalizes what it prepares, and Windows keeps the file locked until
  // every statement is finalized, so keep hold of them.
  const open: Statement[] = [];
  const prepare = sqlite.prepare.bind(sqlite);
  sqlite.prepare = ((...args: Parameters<typeof prepare>) => {
    const statement = prepare(...args);
    open.push(statement);
    return statement;
  }) as typeof sqlite.prepare;
  statements.set(sqlite, open);
  return drizzle(sqlite, { schema });
}
export type Db = ReturnType<typeof openDb>;

export function closeDb(db: Db) {
  for (const statement of statements.get(db.$client) ?? []) statement.finalize();
  db.$client.close(true);
}

export function migrateDb(db: Db) {
  migrate(db, { migrationsFolder: join(import.meta.dir, 'migrations') });
}
