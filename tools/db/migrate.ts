// `bun run db:migrate`: apply new migrations to the database, keeping its rows.
// Drizzle's own migrator, because drizzle-kit does not use bun:sqlite.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { closeDb, migrateDb, openDb } from '../../src/db/client';
import { isSynced, markSynced } from './dump';
import { DB } from './paths';

mkdirSync(dirname(DB), { recursive: true });
const db = openDb(DB);
// Migrating changes the tables. If nothing was waiting to be dumped before, nothing is after.
const clean = isSynced(db, DB);
migrateDb(db);
if (clean) markSynced(db, DB);
closeDb(db);
console.log(`${DB} is up to date.`);
