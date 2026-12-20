import { afterAll, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { closeDb, migrateDb, openDb } from '../src/db/client';
import { migrateFile } from '../tools/db/migrate';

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

test('a migration that leaves orphan rows does not touch the database', () => {
  const path = join(dir, 'kept.sqlite');
  const first = [
    'create table parent (id text primary key)',
    'create table child (p text references parent(id))',
    "insert into parent values ('a')",
    "insert into child values ('a')",
  ];
  migrateFile(path, migrations(first));
  const bad = migrations(first, ['delete from parent']);
  expect(() => migrateFile(path, bad)).toThrow(/pointing to nothing/);
  const db = openDb(path);
  expect(db.$client.query('select count(*) as n from parent').get()).toEqual({ n: 1 });
  expect(db.$client.query('select count(*) as n from __drizzle_migrations').get()).toEqual({ n: 1 });
  closeDb(db);
  expect(existsSync(`${path}.new`)).toBe(false);
});
