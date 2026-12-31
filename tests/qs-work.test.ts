import { afterAll, expect, test } from 'bun:test';
import { join } from 'node:path';
import { closeData, openData } from './helpers/data';
import { addCats, sandbox } from './helpers/qs';

const box = sandbox();
afterAll(box.remove);
const show = () => JSON.parse(box.qs(['work', 'show', 'the-cats-of-ulthar']).out);

test('work add stores Arabic exactly, with its lists and source', () => {
  expect(box.qs(addCats).err).toBe('');
  const work = show();
  expect(work.title).toBe('قطط أولثار');
  expect(work.authors).toEqual(['هـ. ف. لافكرافت']);
  expect(work.genres).toEqual(['رعب']);
  expect(work.sources[0].url).toBe('https://example.org/cats');
});

test('a work cannot start with only a relay source', () => {
  const other = addCats.map((a) => (a === 'the-cats-of-ulthar' ? 'only-relay' : a));
  expect(box.qs([...other, '--source-role', 'relay']).err).toContain('original source first');
  expect(box.qs(['work', 'show', 'only-relay']).code).toBe(1);
});

test('work set changes only what is given', () => {
  expect(box.qs(['work', 'set', 'the-cats-of-ulthar', '--title', 'قطط', '--genre', 'خيال']).code).toBe(0);
  const work = show();
  expect([work.title, work.year, work.genres]).toEqual(['قطط', '1920', ['خيال']]);
});

test('a source can be changed without repeating its address', () => {
  expect(box.qs(['work', 'set', 'the-cats-of-ulthar', '--source-language', 'ru']).code).toBe(0);
  expect([show().sources[0].language, show().sources[0].url]).toEqual(['ru', 'https://example.org/cats']);
  const relay = box.qs(['work', 'set', 'the-cats-of-ulthar', '--source-role', 'relay', '--source-language', 'en']);
  expect(relay.err).toContain('--source');
});

test('a source records its edition and rights, and keeps them', () => {
  const set = (...args: string[]) => box.qs(['work', 'set', 'the-cats-of-ulthar', ...args]);
  expect(set('--source-edition', 'Weird Tales, 1926', '--source-rights', 'Public domain').err).toBe('');
  expect(set('--source-language', 'en').err).toBe('');
  const source = show().sources[0];
  expect([source.edition, source.rights]).toEqual(['Weird Tales, 1926', 'Public domain']);
  expect(set('--source-rights', '').err).toContain('empty');
});

test('a new address drops the old edition and rights', () => {
  const set = (...args: string[]) => box.qs(['work', 'set', 'the-cats-of-ulthar', ...args]);
  const details = () => [show().sources[0].edition, show().sources[0].rights];
  expect(set('--source', 'https://example.org/cats-2').err).toBe('');
  expect(details()).toEqual([null, null]);
  expect(set('--source', 'https://example.org/cats', '--source-edition', 'Weird Tales, 1926').err).toBe('');
  expect(details()).toEqual(['Weird Tales, 1926', null]);
});

test('genres take the order of GENRES even if the table has another', async () => {
  const db = await openData(join(box.dir, 'data'));
  // As after a reorder of GENRES: another genre sits where this one belongs.
  db.$client.run('delete from work_genres');
  db.$client.run('delete from genres');
  db.$client.run("insert into genres (name, position) values ('خيال', 0)");
  await closeData(db);
  expect(box.qs(['work', 'set', 'the-cats-of-ulthar', '--genre', 'رعب']).err).toBe('');
  expect(show().genres).toEqual(['رعب']);
});

test('empty values are refused', () => {
  for (const option of ['--year', '--original', '--color', '--source'])
    expect(box.qs(['work', 'set', 'the-cats-of-ulthar', option, '']).err).toContain('empty');
});

test('work add and set refuse bad input and write nothing', () => {
  expect(box.qs(['work', 'add', 'x', '--kind', 'story']).err).toContain('Missing');
  expect(box.qs(['work', 'set', 'the-cats-of-ulthar', '--genre', 'طبخ']).err).toContain('Unknown genre');
  expect(box.qs(['work', 'set', 'the-cats-of-ulthar', '--title', '????']).err).toContain('damaged');
  expect(show().title).toBe('قطط');
  expect(box.qs(['work', 'show', 'x']).code).toBe(1);
});

test('a new work goes to the end of the catalogue', () => {
  const add = (slug: string) => box.qs(addCats.map((a) => (a === 'the-cats-of-ulthar' ? slug : a)));
  expect(add('later-one').err).toBe('');
  expect(add('later-two').err).toBe('');
  const position = (slug: string) => JSON.parse(box.qs(['work', 'show', slug]).out).position;
  expect(position('later-two')).toBe(position('later-one') + 1);
});
