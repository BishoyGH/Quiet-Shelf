import { afterAll, beforeAll, expect, test } from 'bun:test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hashText } from '../tools/store/hash';
import { addCats, sandbox } from './helpers/qs';

const box = sandbox();
afterAll(box.remove);
beforeAll(() => {
  box.qs(addCats);
});

const body = '> «يُقال إن في أولثار…»\n\nقالت: لماذا؟ ١٢٣\n';
const get = () => box.qs(['chapter', 'get', 'the-cats-of-ulthar', '1']).out;
const put = ['chapter', 'put', 'the-cats-of-ulthar', '1'];

test('Arabic piped in comes back exactly, with LF endings and the right hash', () => {
  expect(box.qs([...put, '--title', 'قطط'], body.replaceAll('\n', '\r\n')).err).toBe('');
  expect(get()).toBe(body);
  const work = JSON.parse(box.qs(['work', 'show', 'the-cats-of-ulthar']).out);
  expect(work.chapters[0].bodyHash).toBe(hashText(body));
});

test('chapter put takes a file, dropping its byte order mark, and updates the hash', () => {
  const file = join(box.dir, 'c.md');
  writeFileSync(file, '\uFEFFنص جديد\n');
  expect(box.qs([...put, '--file', file]).code).toBe(0);
  expect(get()).toBe('نص جديد\n');
});

test('damaged or empty input is refused and the chapter is kept', () => {
  for (const bad of ['???? ????', '??\n', 'Ù‚Ø·Ø·', '', new Uint8Array([0xff, 0xfe, 0x41, 0])])
    expect(box.qs(put, bad).code).toBe(1);
  expect(get()).toBe('نص جديد\n');
});

test('an empty title or position is refused', () => {
  expect(box.qs([...put, '--title', ''], body).err).toContain('empty');
  for (const bad of ['', '0', '1.5']) expect(box.qs([...put, '--position', bad], body).err).toContain('--position');
  expect(get()).toBe('نص جديد\n');
});

test('a change needs a session, which cannot be given wrongly', () => {
  expect(box.qs(put, body, '').err).toContain('--session');
  expect(box.qs([...put, '--session', 'other'], body).err).toContain('Leave it out');
  expect(get()).toBe('نص جديد\n');
  expect(box.qs([...put, '--session', 'other'], body, '').code).toBe(0);
  expect(box.qs(put, body, '').code).toBe(0); // nothing changes
});

test('a new chapter needs a title', () => {
  expect(box.qs(['chapter', 'put', 'the-cats-of-ulthar', '2'], body).err).toContain('--title');
});
