import { afterAll, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { alignCommand, source } from '../tools/commands/source';
import { align, gaps } from '../tools/source/align';
import { declaredCharset, decodeBody, fetchSource, plan, toParagraphs } from '../tools/source/fetch';
import { addCats, sandbox } from './helpers/qs';

const box = sandbox();
afterAll(box.remove);

const gutenberg = `Title page\n*** START OF THE PROJECT GUTENBERG EBOOK CATS ***\n\nThe cats\nof Ulthar.\n\n\nSecond   paragraph.\n\n*** END OF THE PROJECT GUTENBERG EBOOK CATS ***\nlicence`;
const wiki = JSON.stringify({
  parse: {
    text: '<div><style>x{}</style><p>Первый&nbsp;абзац &laquo;да&raquo;.<sup>1</sup></p><p>Второй &#1074;.</p></div>',
  },
});

test('plan picks the right download address for each site', () => {
  expect(plan('https://www.gutenberg.org/ebooks/46').fetchFrom).toBe(
    'https://www.gutenberg.org/cache/epub/46/pg46.txt',
  );
  const w = plan('https://ru.wikisource.org/wiki/%D0%9D%D0%B5_(%D0%A7)');
  expect(w.kind).toBe('wikisource');
  expect(new URL(w.fetchFrom).searchParams.get('page')).toBe('Не_(Ч)');
  expect(plan('https://rvb.ru/a.htm').kind).toBe('html');
});

test('Gutenberg text loses its licence and joins wrapped lines', async () => {
  expect(
    await fetchSource('https://www.gutenberg.org/ebooks/1', async () => ({ body: gutenberg, type: 'text/plain' })),
  ).toEqual(['The cats of Ulthar.', 'Second paragraph.']);
});

test('Wikisource HTML becomes plain Russian paragraphs', async () => {
  expect(
    await fetchSource('https://ru.wikisource.org/wiki/X', async () => ({ body: wiki, type: 'application/json' })),
  ).toEqual(['Первый абзац «да».', 'Второй в.']);
  expect(toParagraphs('a\r\n\r\n\r\nb')).toEqual(['a', 'b']);
});

test('align pairs paragraphs, joins a split one, and flags a lone paragraph', () => {
  const src = ['a'.repeat(100), 'b'.repeat(420), 'c'.repeat(600), 'd'.repeat(700)];
  expect(gaps(align(src, src))).toEqual([]);
  // The third source paragraph is split in two in the translation.
  const split = align([src[0], src[1], 'x'.repeat(300), 'y'.repeat(300), src[3]], src);
  expect(split.map((b) => [b.arabic, b.source])).toContainEqual([[3, 4], [3]]);
  // A long paragraph with nothing on the other side is a gap.
  const extra = align([...src, 'z'.repeat(2000)], src);
  expect(gaps(extra).length).toBeGreaterThan(0);
});

test('fetch stores the text and hash, reports a changed source, and align saves', async () => {
  box.qs(addCats);
  box.qs(
    ['chapter', 'put', 'the-cats-of-ulthar', '1', '--title', 'قطط'],
    'فقرة أولى طويلة نوعا ما هنا.\n\nفقرة ثانية.\n',
  );
  const dbPath = join(box.dir, 'test.sqlite');
  const dir = join(box.dir, 'sources');
  const opts = ['--db', dbPath, '--dir', dir];
  const get = (body: string) => async () => ({ body, type: 'text/plain' });
  const v1 = 'A fairly long first paragraph here.\n\nSecond one.\n';
  const msg = await source(['fetch', 'the-cats-of-ulthar', ...opts], get(v1));
  expect(msg).toContain('2 paragraphs');
  expect(existsSync(join(dir, 'the-cats-of-ulthar', 'original.txt'))).toBe(true);
  expect(await source(['status', 'the-cats-of-ulthar', ...opts])).toContain('ok');

  await expect(source(['fetch', 'the-cats-of-ulthar', ...opts], get('Different.\n'))).rejects.toThrow('CHANGED');
  expect(readFileSync(join(dir, 'the-cats-of-ulthar', 'original.txt'), 'utf8')).toBe(
    v1.replace('\n\nSecond', '\n\nSecond'),
  );
  expect(await source(['fetch', 'the-cats-of-ulthar', '--accept', ...opts], get('Different.\n'))).toContain(
    'change accepted',
  );

  await source(['fetch', 'the-cats-of-ulthar', '--accept', ...opts], get(v1));
  process.env.CLAUDE_CODE_SESSION_ID ??= 'test-session'; // CI has none
  const out = alignCommand(['the-cats-of-ulthar', '1', '--save', ...opts]);
  expect(out).toContain('2 Arabic paragraphs, 2 source paragraphs');
  expect(out).toContain('saved');
});

test('a Wikisource contents page is replaced by its subpages, in order', async () => {
  const pages: Record<string, unknown> = {
    'Book_(A)': {
      parse: {
        text: '<p>Contents</p>',
        links: [{ title: 'Book (A)/II' }, { title: 'Book (A)/I' }, { title: 'Other' }],
      },
    },
    'Book (A)/I': { parse: { text: '<p>One</p>' } },
    'Book (A)/II': { parse: { text: '<p>Two</p>' } },
  };
  const get = async (u: string) => ({
    body: JSON.stringify(pages[new URL(u).searchParams.get('page') ?? '']),
    type: 'application/json',
  });
  expect(await fetchSource('https://ru.wikisource.org/wiki/Book_(A)', get)).toEqual(['Two', 'One']);
});

test('pages are decoded with their declared charset', () => {
  const bytes = new Uint8Array([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2]); // «Привет» in windows-1251
  expect(decodeBody(bytes, 'text/html; charset=windows-1251')).toBe('Привет');
  expect(decodeBody(bytes, 'text/html')).not.toBe('Привет');
  expect(declaredCharset('text/html', '<meta charset="koi8-r">')).toBe('koi8-r');
});
