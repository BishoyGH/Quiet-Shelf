import { afterAll, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { closeDb, migrateDb, openDb } from '../src/db/client';

const dir = mkdtempSync(join(tmpdir(), 'qs-migrate-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

// Writes a migrations folder the way drizzle-kit lays it out.
function migrations(...sql: string[][]) {
  mkdirSync(join(dir, 'meta'), { recursive: true });
  const entries = sql.map((statements, idx) => {
    writeFileSync(join(dir, `${idx}.sql`), statements.join('\n--> statement-breakpoint\n'));
    return { idx, version: '6', when: idx + 1, tag: String(idx), breakpoints: true };
  });
  writeFileSync(join(dir, 'meta/_journal.json'), JSON.stringify({ version: '7', dialect: 'sqlite', entries }));
  return dir;
}

test('a migration may rebuild a table that other rows point to', () => {
  const first = [
    'create table parent (id text primary key)',
    'create table child (p text references parent(id))',
    "insert into parent values ('a')",
    "insert into child values ('a')",
  ];
  const rebuild = [
    'create table __new (id text primary key, extra text)',
    'insert into __new (id) select id from parent',
    'drop table parent',
    'alter table __new rename to parent',
  ];
  const db = openDb(':memory:');
  migrateDb(db, migrations(first));
  migrateDb(db, migrations(first, rebuild));
  expect(db.$client.query('select count(*) as n from child').get()).toEqual({ n: 1 });
  expect(db.$client.query('PRAGMA foreign_keys').get()).toEqual({ foreign_keys: 1 });
  closeDb(db);
});

test('a migration that leaves orphan rows is refused', () => {
  const first = [
    'create table parent (id text primary key)',
    'create table child (p text references parent(id))',
    "insert into parent values ('a')",
    "insert into child values ('a')",
  ];
  const db = openDb(':memory:');
  migrateDb(db, migrations(first));
  expect(() => migrateDb(db, migrations(first, ['delete from parent']))).toThrow(/pointing to nothing/);
  closeDb(db);
});
