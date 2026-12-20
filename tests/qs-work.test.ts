import { afterAll, expect, test } from 'bun:test';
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

test('work set changes only what is given', () => {
  expect(box.qs(['work', 'set', 'the-cats-of-ulthar', '--title', 'قطط', '--genre', 'خيال']).code).toBe(0);
  const work = show();
  expect([work.title, work.year, work.genres]).toEqual(['قطط', '1920', ['خيال']]);
});

test('work add and set refuse bad input and write nothing', () => {
  expect(box.qs(['work', 'add', 'x', '--kind', 'story']).err).toContain('Missing');
  expect(box.qs(['work', 'set', 'the-cats-of-ulthar', '--genre', 'طبخ']).err).toContain('Unknown genre');
  expect(box.qs(['work', 'set', 'the-cats-of-ulthar', '--title', '????']).err).toContain('damaged');
  expect(show().title).toBe('قطط');
  expect(box.qs(['work', 'show', 'x']).code).toBe(1);
});
