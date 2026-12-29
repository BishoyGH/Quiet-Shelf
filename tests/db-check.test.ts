import { expect, test } from 'bun:test';
import { closeDb, migrateDb, openDb } from '../src/db/client';
import { problems } from '../tools/db/check';

test('a fresh database is sound', async () => {
  const db = openDb(':memory:');
  migrateDb(db);
  expect(await problems(db)).toEqual([]);
  closeDb(db);
});

test('finds orphan rows and stale hashes', async () => {
  const db = openDb(':memory:');
  migrateDb(db);
  db.$client.run('PRAGMA foreign_keys = OFF');
  db.$client.run(
    `insert into chapters (work, number, position, title, body, body_hash) values ('x', 1, 1, 't', 'نص', '${'0'.repeat(64)}')`,
  );
  expect(await problems(db)).toEqual([
    'foreign key: chapters row 1 points to nothing in works',
    'hash: x chapter 1 does not match its text',
  ]);
  closeDb(db);
});
