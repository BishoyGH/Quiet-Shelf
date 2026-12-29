import { afterAll, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { nameSigns } from '../tools/checks/terms';
import { alignCommand, source } from '../tools/commands/source';
import { align, furniture, gaps } from '../tools/source/align';
import {
  declaredCharset,
  decodeBody,
  fetchSource,
  htmlToText,
  plan,
  toParagraphs,
  withoutMenus,
} from '../tools/source/fetch';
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

test('a paragraph goes on after the page number of the printed book', () => {
  const rvb =
    '<p id="p1">Первый и</p>\n<div class="page" id="pg54">54</div>\n <p class="text-continuation">дальше.</p><p>Второй.</p>';
  expect(toParagraphs(htmlToText(rvb))).toEqual(['Первый и дальше.', 'Второй.']);
  const feb =
    '<p class=text>Первый и\n<p><span class=page id=$p50>50</span>\n<p class=text0>дальше.\n<p class=text>Второй\nабзац.';
  expect(toParagraphs(htmlToText(feb))).toEqual(['Первый и дальше.', 'Второй абзац.']);
});

test('the menus that every part of a text repeats are left out', () => {
  const page = (...text: string[]) => ['Поиск', 'I 297', ...text, '© РВБ', 'Наверх'];
  expect(withoutMenus([page(), page('Раз.', '— Да.', 'Два.'), page('Три.', '— Да.', 'Четыре.')]).flat()).toEqual([
    'Раз.',
    '— Да.',
    'Два.',
    'Три.',
    '— Да.',
    'Четыре.',
  ]);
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

test('align finds a dropped paragraph instead of hiding it in a match', () => {
  const sizes = [310, 90, 420, 35, 260, 150, 500, 60, 340, 120];
  const src = sizes.map((n) => 'a'.repeat(n));
  for (const i of [2, 4, 6])
    expect(
      gaps(
        align(
          src.filter((_, x) => x !== i),
          src,
        ),
      ),
    ).toMatchObject([{ arabic: [], source: [i + 1] }]);
  // A long paragraph that the translation splits into many is one match.
  const many = align([src[0], ...Array(8).fill('b'.repeat(100)), src[1]], [src[0], 'c'.repeat(800), src[1]]);
  expect(many.map((b) => b.arabic.length)).toEqual([1, 8, 1]);
});

test('align explains what belongs to the page, not to the text', () => {
  expect(furniture('arabic', '_بقلم أنطون تشيخوف._')).toContain('author');
  expect(furniture('source', '[Illustration: A cat]')).toBe('Not text: a picture.');
  expect(furniture('source', '217')).toContain('page');
  expect(furniture('source', '— Душечка!')).toBeNull();
  expect(furniture('arabic', 'النهاية التي نعرفها.')).toBeNull();
});

test('align uses names and questions where the lengths say nothing', () => {
  const line = (s: string) => s.padEnd(60, ' x');
  const src = [line('Lucy went.'), line('He sat.'), line('Where?'), line('Mina came.')];
  const out = [line('ذهبت لوسي.'), line('أين؟'), line('جاءت مينا.')];
  const names = nameSigns([
    { english: 'Lucy Westenra', originalForm: null, arabic: 'لوسي وستنرا' },
    { english: 'Mina', originalForm: null, arabic: 'مينا' },
  ]);
  expect(gaps(align(out, src, names))).toMatchObject([{ arabic: [], source: [2] }]);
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
  const out = await alignCommand(['the-cats-of-ulthar', '1', '--save', ...opts]);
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

test('a picture or the author line is not matched with text', () => {
  const picture = '<figure><img src="/images/x.webp" alt="وصف طويل للصورة"><figcaption>أليس</figcaption></figure>';
  const said = 'وقفا تحت شجرة، وذراع كل منهما حول عنق الآخر، فعرفت من هو من.';
  const text = 'They were standing under a tree, each with an arm round the other, and she knew them.';
  const more = 'ثم مضت في طريقها إلى البيت من غير أن تقول كلمة أخرى لأحد.';
  const rest = 'Then she went on her way to the house without another word to anybody.';
  expect(align(['_بقلم لويس كارول._', said, picture, more], [text, rest]).map((b) => [b.arabic, b.source])).toEqual([
    [[1], []],
    [[2], [1]],
    [[3], []],
    [[4], [2]],
  ]);
});

test('a sentence that begins with "By", or has «наконец», is text and not the author line or "The End"', () => {
  const pairs = (a: string[], b: string[]) => align(a, b).map((x) => [x.arabic, x.source]);
  const arabic = ['ا'.repeat(400), 'ب'.repeat(560), 'ج'.repeat(500), 'د'.repeat(450)];
  const source = (second: string) => ['a'.repeat(400), second.padEnd(320, 'b'), 'c'.repeat(500), 'd'.repeat(450)];
  expect(pairs(['_بقلم هـ. ب. لافكرافت._', ...arabic], ['By H. P. Lovecraft', ...source('By this time ')])).toEqual(
    [1, 2, 3, 4, 5].map((n) => [[n], [n]]),
  );
  // The rest is Cyrillic too: \W matches it, and that hid the word inside.
  const russian = source('').map((p, i) => 'авгд'[i].repeat(p.length));
  russian[1] = 'Он наконец '.padEnd(320, 'б');
  expect(pairs(arabic, russian)).toEqual([1, 2, 3, 4].map((n) => [[n], [n]]));
});
