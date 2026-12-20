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
