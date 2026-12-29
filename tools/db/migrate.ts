// `bun run db:migrate`: apply new migrations to D1. They may only add (see migrateD1).
// Drizzle's own migrator, because drizzle-kit does not use bun:sqlite.
import { copyFileSync, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { closeDb, migrateD1, migrateDb, openDb } from '../../src/db/client';
import { isSynced, markSynced } from './dump';
import { DB } from './paths';

// A migration is committed before it can be checked, so it runs on a copy, which replaces
// the database only if everything passed.
export function migrateFile(dbPath: string, migrationsFolder?: string) {
  mkdirSync(dirname(dbPath), { recursive: true });
  const next = `${dbPath}.new`;
  rmSync(next, { force: true });
  // Migrating changes the tables. If nothing was waiting to be dumped before, nothing is after.
  let clean = false;
  if (existsSync(dbPath)) {
    // Opening it first also finishes a write that was interrupted, before the file is copied.
    const old = openDb(dbPath);
    try {
      clean = isSynced(old, dbPath);
    } finally {
      closeDb(old);
    }
    copyFileSync(dbPath, next);
  }
  const db = openDb(next);
  try {
    migrateDb(db, migrationsFolder);
    if (clean) markSynced(db, next);
  } catch (e) {
    closeDb(db);
    rmSync(next, { force: true });
    throw e;
  }
  closeDb(db);
  rmSync(dbPath, { force: true });
  renameSync(next, dbPath);
  if (clean) renameSync(`${next}.synced`, `${dbPath}.synced`);
}

if (import.meta.main) {
  const db = openDb(DB);
  await migrateD1(db);
  console.log('D1 is up to date.');
}
