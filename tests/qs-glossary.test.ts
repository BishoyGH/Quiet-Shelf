import { afterAll, expect, test } from 'bun:test';
import { sandbox } from './helpers/qs';

const box = sandbox();
afterAll(box.remove);

test('glossary add then find, by either language', () => {
  expect(box.qs(['glossary', 'add', '--english', 'Ulthar', '--arabic', 'أولثار', '--notes', 'مدينة']).err).toBe('');
  for (const term of ['ulth', 'أولثار'])
    expect(JSON.parse(box.qs(['glossary', 'find', term]).out)[0].arabic).toBe('أولثار');
  expect(JSON.parse(box.qs(['glossary', 'find', 'zzz']).out)).toEqual([]);
});

test('glossary add needs both terms', () => {
  expect(box.qs(['glossary', 'add', '--english', 'x']).code).toBe(1);
});

test('glossary set changes only what is given, and an empty value removes it', () => {
  box.qs(['glossary', 'add', '--english', 'Hatheg', '--arabic', 'هاثيغ', '--notes', 'جبل']);
  const find = () => JSON.parse(box.qs(['glossary', 'find', 'Hatheg']).out)[0];
  const { id } = find();
  expect(box.qs(['glossary', 'set', id, '--arabic', 'حاثغ']).err).toBe('');
  expect(find()).toMatchObject({ english: 'Hatheg', arabic: 'حاثغ', notes: 'جبل' });
  box.qs(['glossary', 'set', id, '--notes', '']);
  expect(find().notes).toBeNull();
  expect(box.qs(['glossary', 'set', id]).code).toBe(1);
  expect(box.qs(['glossary', 'set', id, '--arabic', '']).code).toBe(1);
  expect(box.qs(['glossary', 'set', id, '--work', 'no-such-work']).code).toBe(1);
  expect(box.qs(['glossary', 'set', 'no-such-id', '--arabic', 'نص']).code).toBe(1);
  expect(find().arabic).toBe('حاثغ');
});
