import { afterAll, expect, test } from 'bun:test';
import { join } from 'node:path';
import { compare } from '../src/data/compare';
import { alignCommand, source } from '../tools/commands/source';
import { closeData, openData } from './helpers/data';
import { addCats, sandbox } from './helpers/qs';

const box = sandbox();
afterAll(box.remove);

test('the comparison pairs Arabic paragraphs with source paragraphs and lists the sources not fetched', async () => {
  box.qs(addCats);
  box.qs(
    ['chapter', 'put', 'the-cats-of-ulthar', '1', '--title', 'قطط'],
    'فقرة أولى طويلة نوعا ما هنا.\n\nفقرة ثانية.\n',
  );
  const dbPath = join(box.dir, 'data');
  const dir = join(box.dir, 'sources');
  const db = await openData(dbPath);
  const none = await compare(db, 'the-cats-of-ulthar', 1, dir);
  expect(none?.sides).toEqual([]);
  expect(none?.missing[0]).toContain('qs source fetch the-cats-of-ulthar');
  expect(await compare(db, 'the-cats-of-ulthar', 9, dir)).toBeNull();
  await closeData(db);

  const body = 'A fairly long first paragraph here.\n\nSecond one.\n';
  await source(['fetch', 'the-cats-of-ulthar', '--data', dbPath, '--dir', dir], async () => ({
    body,
    type: 'text/plain',
  }));
  process.env.CLAUDE_CODE_SESSION_ID ??= 'test-session'; // CI has none
  await alignCommand(['the-cats-of-ulthar', '1', '--save', '--data', dbPath, '--dir', dir]);
  const again = await openData(dbPath);
  const c = await compare(again, 'the-cats-of-ulthar', 1, dir);
  await closeData(again);
  expect(c?.sides[0].saved).toBe(true);
  expect(c?.rows.flatMap((r) => r.arabic)).toEqual([1, 2]);
  expect(c?.rows.flatMap((r) => r.original)).toEqual([1, 2]);
});
