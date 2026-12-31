// Fills or reads the data folder of a test directly, without a `qs` command.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { closeDb, type Db } from '../../src/db/client';
import { load, readFiles, render } from '../../tools/store/files';

const folders = new WeakMap<Db, string>();

export async function openData(dir: string): Promise<Db> {
  mkdirSync(dir, { recursive: true });
  const db = await load(readFiles(dir));
  folders.set(db, dir);
  return db;
}

export async function closeData(db: Db) {
  const dir = folders.get(db)!;
  const files = await render(db);
  closeDb(db);
  rmSync(join(dir, 'works'), { recursive: true, force: true });
  for (const [path, content] of files) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
}
