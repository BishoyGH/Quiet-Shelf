// `bun run db:migrate`: apply new migrations to D1. They may only add (see migrateD1).
import { migrateD1, openDb } from '../../src/db/client';
import { DB } from './paths';

await migrateD1(openDb(DB));
console.log('D1 is up to date.');
