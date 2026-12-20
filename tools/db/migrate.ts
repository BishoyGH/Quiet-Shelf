// `bun run db:migrate`: apply new migrations to the database, keeping its rows.
// Drizzle's own migrator, because drizzle-kit does not use bun:sqlite.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { closeDb, migrateDb, openDb } from '../../src/db/client';
import { DB } from './paths';

mkdirSync(dirname(DB), { recursive: true });
const db = openDb(DB);
migrateDb(db);
closeDb(db);
console.log(`${DB} is up to date.`);
