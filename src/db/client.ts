import { Database, type Statement } from 'bun:sqlite';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import * as schema from './schema';

const statements = new WeakMap<Database, Statement[]>();

// Opens (or creates) a database file, or ':memory:'. SQLite leaves foreign keys off unless
// each connection asks for them. Close with closeDb.
export function openDb(path: string) {
  const sqlite = new Database(path, { create: true, strict: true });
  sqlite.run('PRAGMA foreign_keys = ON');
  sqlite.run('PRAGMA busy_timeout = 5000'); // wait for another `qs` that is writing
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

// Foreign keys are off while migrating: a migration that rebuilds a table drops the old one,
// and the PRAGMA it contains for this has no effect inside Drizzle's transaction.
// The check for orphans comes after the commit, so for a database worth keeping use migrateFile
// (tools/db/migrate.ts), which works on a copy.
// import.meta.url, not Bun's import.meta.dir: Vite loads this file during the site build.
export function migrateDb(db: Db, migrationsFolder = fileURLToPath(new URL('./migrations', import.meta.url))) {
  db.$client.run('PRAGMA foreign_keys = OFF');
  try {
    migrate(db, { migrationsFolder });
    const orphans = db.$client.query('PRAGMA foreign_key_check').all();
    if (orphans.length) throw new Error(`The migration left ${orphans.length} rows pointing to nothing.`);
  } finally {
    db.$client.run('PRAGMA foreign_keys = ON');
  }
}
