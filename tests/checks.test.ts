import { afterAll, expect, test } from 'bun:test';
import { join } from 'node:path';
import { checks } from '../src/db/schema';
import { bible } from '../tools/checks/bible';
import { completeness } from '../tools/checks/completeness';
import { dialect } from '../tools/checks/dialect';
import { glossary } from '../tools/checks/glossary';
import { leftovers } from '../tools/checks/leftovers';
import { length } from '../tools/checks/length';
import { metadata } from '../tools/checks/metadata';
import type { Check, Context } from '../tools/checks/types';
import { check } from '../tools/commands/check';
import { AUTO_REASON } from '../tools/source/align';
import { closeData, openData } from './helpers/data';
import { addCats, sandbox } from './helpers/qs';

const hash = 'a'.repeat(64);
function ctx(body: string, extra: Partial<Context> = {}): Context {
  return {
    work: {
      slug: 'w',
      kind: 'story',
      title: 'ت',
      original: 'T',
      byline: 'ب',
      bylineOriginal: 'B',
      year: '1900',
      blurb: 'ن',
    },
    chapter: { number: 1, title: 'عنوان', body, bodyHash: hash },
    chapters: [{ number: 1, body, bodyHash: hash }],
    sources: [{ id: 's', role: 'original', url: 'https://example.org/a', textHash: hash, edition: 'e', rights: 'r' }],
    alignments: [],
    sourceTexts: {},
    glossary: [],
    bibleQuotes: [],
    linkStatus: new Map(),
    allow: () => false,
    ...extra,
  };
}
const results = (c: Check, body: string, extra: Partial<Context> = {}) => c.run(ctx(body, extra)).map((f) => f.result);

test('dialect: Levantine month names fail, Egyptian ones pass', () => {
  expect(results(dialect, 'في الخامس من نيسان، وفي تشرين الأول.')).toEqual(['fail', 'fail']);
  expect(results(dialect, 'في الخامس من أبريل، وفي أكتوبر، ثم آب إلى بيته.')).toEqual([]);
});

test('dialect: colloquial words fail, ambiguous ones warn, MSA passes, the allow-list excuses', () => {
  expect(results(dialect, 'ذهب الرجل إلى البيت وهو يقول الحق.')).toEqual([]);
  expect(results(dialect, 'أنا مش عايز أروح كده.')).toEqual(['fail', 'fail', 'fail']);
  expect(results(dialect, 'هو بيقول إنه هاروح غدا')).toEqual(['fail', 'fail']);
  expect(results(dialect, 'أحبه بحب وأعطيته بقدر ما يستطيع')).toEqual([]); // real MSA that looks like a prefix
  expect(results(dialect, 'قال إنه ماشي.')).toEqual(['warn']);
  expect(results(dialect, 'نظر بتفكّر، وانتهى الأمر بتدخّل الجار، وبتطلّع.')).toEqual(['warn', 'warn', 'warn']); // بـ and a verbal noun
  expect(results(dialect, 'نظر بِتَفَكُّرٍ وَبتدخّل')).toEqual(['warn', 'warn']);
  expect(results(dialect, 'إنت بتعرف وبتفهم وبتتكلّم')).toEqual(['fail', 'fail', 'fail']);
  expect(results(dialect, 'إنت بِتْفَكَّر')).toEqual(['fail']);
  expect(results(dialect, 'قال «مش»', { allow: (c, v) => c === 'dialect' && v === 'مش' })).toEqual([]);
});

const row = (a: number[], s: number[], reason: string | null = null) => ({
  chapter: 1,
  sourceId: 's',
  chapterHash: hash,
  sourceHash: hash,
  arabicParagraphs: a,
  sourceParagraphs: s,
  reason,
});

test('completeness: unexplained gaps fail, explained ones pass, splits only warn', () => {
  const body = 'أ\n\nب\n\nج';
  expect(results(completeness, body)).toEqual(['warn']); // not aligned
  expect(results(completeness, body, { alignments: [row([1], [1]), row([2], [2]), row([3], [3])] })).toEqual([]);
  expect(
    results(completeness, body, {
      alignments: [row([1], [1]), row([2], [2]), row([3], [3]), row([], [4], AUTO_REASON)],
    }),
  ).toEqual(['fail']);
  expect(results(completeness, body, { alignments: [row([1], [1]), row([2, 3], [2])] })).toEqual(['warn']); // a split
  expect(results(completeness, body, { alignments: [row([1], [1]), row([2, 3], [2]), row([], [3], ' ')] })).toEqual([
    'fail',
    'warn',
  ]);
  expect(
    results(completeness, body, {
      alignments: [row([1], [1]), row([2], [2]), row([3], [3]), row([], [4], 'omitted on purpose')],
    }),
  ).toEqual([]);
  const old = { alignments: [{ ...row([1], [1]), chapterHash: 'b'.repeat(64) }] };
  expect(results(completeness, body, old)).toEqual(['fail']); // out of date
  // The relay's rows are left out when the original is aligned too.
  const relay = {
    id: 'r',
    role: 'relay',
    url: 'https://example.org/b',
    textHash: 'c'.repeat(64),
    edition: 'e',
    rights: 'r',
  };
  const both = {
    sources: [relay, ...ctx(body).sources],
    alignments: [
      { ...row([], [9], AUTO_REASON), sourceId: 'r', sourceHash: relay.textHash },
      ...[1, 2, 3].map((n) => row([n], [n])),
    ],
  };
  expect(results(completeness, body, both)).toEqual([]);
});

test('length: a chapter far from the work median fails', () => {
  const chapters = [1, 2, 3].map((n) => ({
    number: n,
    body: n === 3 ? 'ا'.repeat(100) : 'ا'.repeat(500),
    bodyHash: hash,
  }));
  const alignments = [1, 2, 3].map((n) => ({ ...row([1], [n]), chapter: n }));
  const sourceText = ['x'.repeat(500), 'x'.repeat(500), 'x'.repeat(500)];
  const base = { chapters, alignments, sourceTexts: { s: sourceText } };
  const at = (n: number) =>
    length
      .run({ ...ctx(chapters[n - 1].body, base), chapter: { title: 't', ...chapters[n - 1] } })
      .map((f) => f.result);
  expect(at(1)).toEqual([]);
  expect(at(3)).toEqual(['fail']);
  expect(results(length, 'ا', {})).toEqual(['warn']);

  // A long note with no partner skews the ratio until its reason is recorded, on either side.
  const noted = (n: number, extra: ReturnType<typeof row>, body = 'ا'.repeat(500)) => {
    const all = [1, 2, 3].map((number) => ({ number, body: number === n ? body : 'ا'.repeat(500), bodyHash: hash }));
    const context = {
      chapters: all,
      alignments: [...alignments, { ...extra, chapter: n }],
      sourceTexts: { s: [...sourceText, 'x'.repeat(900)] },
    };
    return length.run({ ...ctx(body, context), chapter: { title: 't', ...all[n - 1] } }).map((f) => f.result);
  };
  expect(noted(1, row([], [4], AUTO_REASON))).toEqual(['fail']);
  expect(noted(1, row([], [4], 'A note'))).toEqual([]);
  const long = `${'ا'.repeat(500)}\n\n${'ا'.repeat(900)}`;
  expect(noted(1, row([2], [], AUTO_REASON), long)).toEqual(['fail']);
  expect(noted(1, row([2], [], 'A note'), long)).toEqual([]);
  // Paragraphs are numbered as `qs align` numbers them: a blank line may hold a space.
  const spaced = `${'ا'.repeat(250)}\n \n${'ا'.repeat(250)}\n\n${'ا'.repeat(900)}`;
  expect(noted(1, row([3], [], 'A note'), spaced)).toEqual([]);

  // Chapter 1 is aligned with the original and the others only with the relay: each uses its own text.
  const relay = { id: 'r', role: 'relay', url: 'https://example.org/b', textHash: hash, edition: 'e', rights: 'r' };
  const even = [1, 2, 3].map((number) => ({ number, body: 'ا'.repeat(500), bodyHash: hash }));
  const mixed = {
    chapters: even,
    sources: [...ctx('').sources, relay],
    alignments: [row([1], [1]), ...[2, 3].map((n) => ({ ...row([1], [n]), chapter: n, sourceId: 'r' }))],
    sourceTexts: { s: ['x'.repeat(500), 'x', 'x'], r: ['x', 'x'.repeat(500), 'x'.repeat(500)] },
  };
  for (const c of even)
    expect(length.run({ ...ctx(c.body, mixed), chapter: { title: 't', ...c } }).map((f) => f.result)).toEqual([]);
});

test('glossary: a name in the source needs its Arabic form, and a known variant fails', () => {
  const g = [{ english: 'Ulthar', originalForm: null, arabic: 'أولثار', notes: 'not أولتار' }];
  const withSource = { glossary: g, sourceTexts: { s: ['He lived in Ulthar.'] }, alignments: [row([1], [1])] };
  expect(results(glossary, 'عاش في أولثار.', withSource)).toEqual([]);
  expect(results(glossary, 'عاش في مدينة.', withSource)).toEqual(['fail']);
  expect(results(glossary, 'عاش في أولتار.', { glossary: g })).toEqual(['fail']);
  // A variant counts only as a whole word, with or without the letters that join to its start.
  const not = (variant: string) => ({ glossary: [{ ...g[0], notes: `not ${variant}` }] });
  for (const text of ['قال جدّي.', 'وجدي', 'لجدي']) expect(results(glossary, text, not('جدّي'))).toEqual(['fail']);
  for (const text of ['بيت جديد', 'كان جديًا', 'وجديد']) expect(results(glossary, text, not('جدّي'))).toEqual(['warn']);
  for (const text of ['دخل الخادم', 'والخادم', 'قال للخادم'])
    expect(results(glossary, text, not('الخادم'))).toEqual(['fail']);
  for (const text of ['دخلت الخادمة', 'دخل خادم']) expect(results(glossary, text, not('الخادم'))).toEqual(['warn']);
  expect(results(glossary, 'التفاح والخوخ', not('خوخ'))).toEqual(['fail']);
  const ending = (text: string) => glossary.run(ctx(text, not('خوخ'))).map((f) => f.value);
  expect(ending('أكل خوخًا')).toEqual(['خوخ']); // with an ending it warns and can be accepted
  expect(ending('وخوخها')).toEqual(['خوخ']);
  expect(ending('الخوخة')).toEqual([undefined]);
  // The form may change with grammar, and what is in brackets is optional.
  const form = (arabic: string, text: string, more: object[] = []) =>
    results(glossary, text, { ...withSource, glossary: [{ ...g[0], arabic, notes: null }, ...more] as typeof g });
  expect(form('المربية', 'قالت مربيته.')).toEqual([]);
  expect(form('فانوس سحري', 'كان يحمل فانوسًا سحريًا.')).toEqual([]);
  expect(form('الرمزيون', 'ألغاز الرمزيين.')).toEqual([]);
  expect(form('(جبل) أولمبوس', 'نزل من أولمبوس.')).toEqual([]);
  expect(form('(جبل) أولمبوس', 'صعد إلى الجبل.')).toEqual(['fail']);
  expect(form('فقير / زاهد', 'كان زاهدًا.')).toEqual([]);
  expect(form('لودفيغ', 'كتاب للودفيغ')).toEqual([]);
  // Not when its letters are only part of another word.
  expect(form('والتر', 'جاء التركي.')).toEqual(['fail']);
  expect(form('هارون', 'في وضح النهار.')).toEqual(['fail']);
  expect(form('هارون', 'قال هارون.')).toEqual([]);
  // An entry of the work replaces the general one, and one name of two people may have either form.
  const other = (work: string | null) => [{ ...g[0], arabic: 'ألثار', notes: null, work }];
  expect(form('أولثار', 'عاش في أولثار.', other('w'))).toEqual(['fail']);
  expect(form('أولثار', 'عاش في ألثار.', other('w'))).toEqual([]);
  expect(form('أولثار', 'عاش في أولثار.', other(null))).toEqual([]);
  // A variant in quotes counts only where the source has the term.
  const quoted = (english: string) =>
    form('أولثار', 'عاش في أولثار مع المساعد.', [{ ...g[0], english, arabic: 'مع', notes: 'not «المساعد»' }]);
  expect(quoted('Ulthar (town)')).toEqual(['fail']);
  expect(quoted('attendant (asylum)')).toEqual([]);
  // A name that is only in a paragraph left out on purpose is not missing.
  const noted = (reason: string) => ({
    glossary: g,
    sourceTexts: { s: ['He lived in a town.', 'Ulthar: see the notes.'] },
    alignments: [row([1], [1]), row([], [2], reason)],
  });
  expect(results(glossary, 'عاش في مدينة.', noted(AUTO_REASON))).toEqual(['fail']);
  expect(results(glossary, 'عاش في مدينة.', noted('A note'))).toEqual([]);
  expect(results(glossary, 'عاش', {})).toEqual(['warn']);
});

test('leftovers: a foreign phrase needs its Arabic beside it', () => {
  for (const text of [
    'قال: «*Nemo me impune lacessit*» (لا يستفزني أحد دون عقاب).',
    '*Hi non sunt homines* [هؤلاء ليسوا بشرًا].',
    'كان _le phénix de la famille_، أي عنقاء الأسرة.',
    'طيّب القلب، _bon enfant_ أي «فتىً طيبًا».',
    'بأثر رجعي (_ex post facto_).',
    '> Son cœur est un luth suspendu;\n> Sitôt qu’on le touche il résonne.\n>\n> (قلبه عود معلّق.)',
  ])
    expect(results(leftovers, text)).toEqual([]);
  for (const text of [
    'ثم قال: He went home to the town. ومضى.',
    '*Ex nihilo nihil fit*، كما تعلم.',
    'قال *mon Dieu* (oh) ومضى.',
    'قال *mon Dieu* ومضى (يا إلهي).',
    'قال (he went home to the town.',
    'نهض الرجل (he was very tired and went home).',
  ])
    expect(results(leftovers, text)).toContain('fail');
  const values = (body: string) => leftovers.run(ctx(body)).map((f) => f.value);
  expect(values('> Ténébreux onquel  \n> disoit été')).toEqual(['Ténébreux onquel disoit été']);
  expect(values('He went home.\n\nShe slept well.')).toEqual(['He went home', 'She slept well']);
});

test('leftovers: Latin and Cyrillic text, doubled words, broken Markdown, unmatched marks', () => {
  expect(results(leftovers, 'قال «نعم» وذهب (بسرعة) إلى Ulthar.\n\nنص [^1] آخر.\n\n[^1]: هامش.')).toEqual([]);
  expect(results(leftovers, 'He went home to the town.')).toEqual(['fail']);
  expect(results(leftovers, 'ذهب домой')).toEqual(['fail']);
  expect(results(leftovers, 'ذهب ذهب الرجل')).toEqual(['warn']);
  expect(results(leftovers, 'ذهب في في البيت')).toEqual(['fail']);
  expect(results(leftovers, 'ذهب، ذهب الرجل')).toEqual([]);
  expect(results(leftovers, 'نص **غامق')).toEqual(['fail']);
  expect(results(leftovers, 'قال «نعم')).toEqual(['fail']);
  // A quotation over several paragraphs opens in each of them; it warns once, since a » may be missing.
  expect(results(leftovers, '«أولا\n\n«ثانيا\n\n«ثالثا»\n\nثم ذهب.')).toEqual(['warn']);
  expect(results(leftovers, '> «عزيزي،\n>\n> «أكتب إليك.\n>\n> «أخوك»\n\nثم ذهب.')).toEqual(['warn']);
  expect(results(leftovers, '> «بيت أول\n>\n> بيت ثان»\n\nثم ذهب.')).toEqual([]);
  expect(results(leftovers, '«أولا\n\n\\* \\* \\*\n\n«ثانيا»')).toEqual(['warn']);
  expect(results(leftovers, '«ألا تمشي؟\n«ألا تشرب؟»\n\nثم ذهب.')).toEqual(['warn']);
  // A quotation inside another may start a line or a paragraph.
  expect(results(leftovers, '«قال لي:\n«اذهب» فذهبت»')).toEqual([]);
  expect(results(leftovers, '«قال لي:\n\n«اذهب» فذهبت»')).toEqual(['warn']);
  expect(results(leftovers, '«قال لي:\n«اذهب»\n\n«فذهبت»»')).toEqual(['warn', 'warn']);
  expect(results(leftovers, '«أولا؟\n«ثانيا؟»\n\n«نعم».\n\n«لا».\n\n«ربما»».')).toEqual(['warn', 'warn']);
  expect(results(leftovers, '«قال:\n\n«قم»\n\n«اذهب»\n\n«عد»»')).not.toContain('fail');
  // What comes before a quotation does not change whether it balances.
  for (const text of ['«قال:\n«قم»\n\n«فقمت»»', '«قال\n\n«قم»\n\n«فقمت»»'])
    for (const before of ['', '«أ؟\n«ب؟»\n\n']) expect(results(leftovers, before + text)).not.toContain('fail');
  expect(results(leftovers, '«أولا\n\nثانيا»')).toEqual(['fail']);
  expect(results(leftovers, '«أولا\n\n«ثانيا')).toEqual(['fail', 'warn']);
  expect(results(leftovers, 'قال «نعم»».')).toEqual(['fail']);
  // Three asterisks standing alone are a pause or a break, not emphasis; one or two are stray.
  for (const text of ['دخان * * * ثم صمت * * *', '> بيت\\\n> * * * * *\\\n> بيت', '* * *', '*نعم \\**'])
    expect(results(leftovers, text)).toEqual([]);
  for (const text of ['قال *نعم', 'قال **نعم', 'ثم * * * قال *نعم', 'ذهب * إلى', 'ذهب ** إلى'])
    expect(results(leftovers, text)).toEqual(['fail']);
  // A bracket may close in a later paragraph.
  expect(results(leftovers, '[وتتابع القصيدة:\n\n> بيت]')).toEqual([]);
  for (const text of [
    '[وتتابع:\n\nبيت',
    'بيت]\n\n[ثم',
    'قال [نعم.\n\nوعاد كلمة] إلى',
    '[نعم.\n\nوعاد] إلى',
    'نص [^1 آخر\n\nثم]',
  ])
    expect(results(leftovers, text)).toContain('fail');
  // A figure or a note that interrupts a quotation is read on its own.
  const figure = '<figure>\n<img src="/a.webp" alt="رسم «أ»">\n</figure>';
  for (const aside of [figure, '[\\* اسم مكان.]', '[\\* اسم «مكان».]']) {
    expect(results(leftovers, `«أولا\n\n${aside}\n\n«ثانيا»`)).toEqual(['warn']);
    expect(results(leftovers, `«أولا\n\n${aside}\n\nثانيا»`)).toEqual(['fail']);
    expect(results(leftovers, `«أولا»\n\n${aside}\n\nثانيا`)).toEqual([]);
  }
  expect(results(leftovers, '<figure>\n<figcaption>قال:\n«أ\n«ب»</figcaption>\n</figure>')).toEqual(['warn']);
  expect(results(leftovers, '«أولا[*]\n\n[* اسم مكان.]\n\n«ثانيا»')).toEqual(['warn']);
  expect(results(leftovers, '«أولا\n\n[\\* اسم «مكان.]\n\n«ثانيا»')).toEqual(['fail']);
  expect(results(leftovers, 'نص [^2] بلا هامش')).toEqual(['fail']);
  expect(results(leftovers, 'رابط [نص](http://x')).toContain('fail');
});

test('leftovers: a slanting mark that the page would show fails', () => {
  for (const text of ['قال و_كلمة_ ثم مضى', 'أخذ لـ_كلمة_', 'قال _كلمة_ها'])
    expect(results(leftovers, text)).toEqual(['fail']);
  for (const text of [
    'قال _وكلمة_ ثم',
    '«_كلمة_»، ثم (_كلمة_)',
    '_3 مايو._ وصلت',
    'اسم \\_ وحده',
    '[رابط](https://x.org/a_b_c)',
  ])
    expect(results(leftovers, text)).toEqual([]);
});

test('bible: a recorded verse must be in the chapter word for word', () => {
  const q = [{ reference: 'يوحنا 3: 16', text: 'لأنه هكذا أحب الله العالم' }];
  expect(results(bible, 'قال: لأنه هكذا   أحب الله العالم حتى', { bibleQuotes: q })).toEqual([]);
  expect(results(bible, '> لأنه هكذا\\\n> أحب _الله_ العالم', { bibleQuotes: q })).toEqual([]);
  expect(results(bible, 'قال: لأنه هكذا أحب الله الدنيا', { bibleQuotes: q })).toEqual(['fail']);
  expect(results(bible, 'لا شيء')).toEqual([]);
});

test('metadata: missing fields, a dead link, and an image without alt text fail', () => {
  expect(results(metadata, 'نص', { linkStatus: new Map([['https://example.org/a', 'ok']]) })).toEqual([]);
  expect(results(metadata, 'نص', { linkStatus: new Map([['https://example.org/a', 'dead']]) })).toEqual(['fail']);
  expect(results(metadata, 'نص', { sources: [] })).toEqual(['fail']);
  expect(results(metadata, '<img src="/a.webp">')).toEqual(['fail']);
  expect(results(metadata, '<img src="/a.webp" alt="غلاف">')).toEqual([]);
  expect(results(metadata, '![](a.webp)')).toEqual(['fail']);
  const c = ctx('نص');
  c.chapter.title = ' ';
  expect(metadata.run(c).map((f) => f.result)).toEqual(['fail']);
});

const box = sandbox();
afterAll(box.remove);

test('qs check runs every check, stores results by text hash, and fails on a failure', async () => {
  box.qs(addCats);
  box.qs(['chapter', 'put', 'the-cats-of-ulthar', '1', '--title', 'قطط'], 'ذهب الرجل إلى البيت.\n');
  const args = ['the-cats-of-ulthar', '--data', join(box.dir, 'data'), '--dir', join(box.dir, 'none')];
  const out = await check([...args, '--no-links']);
  expect(out).toContain('1 chapters, 7 checks');
  box.qs(['chapter', 'put', 'the-cats-of-ulthar', '1', '--title', 'قطط'], 'أنا مش عايز كده.\n');
  await expect(check([...args, '--no-links'])).rejects.toThrow('dialect: fail');
  expect(box.qs(['check', 'the-cats-of-ulthar', '--only', 'dialect', '--no-links']).code).toBe(1);
  expect(box.qs(['check', 'the-cats-of-ulthar', '--only', 'bible', '--no-links']).code).toBe(0);
});

test('results are stored once per chapter and check, under the current hash', async () => {
  const db = await openData(join(box.dir, 'data'));
  const rows = await db.select().from(checks).all();
  await closeData(db);
  expect(rows.length).toBe(7);
  const dialectRow = rows.find((r) => r.name === 'dialect');
  expect(dialectRow?.result).toBe('fail');
  expect(dialectRow?.chapterHash).toMatch(/^[0-9a-f]{64}$/);
});

test('leftovers: across a blank line only a paragraph that is all in brackets is a translation', () => {
  const found = (body: string) => results(leftovers, body);
  expect(found('He was not there at all.\n\n(قال الرجل ذلك) ثم خرج من البيت.')).toEqual(['fail']);
  expect(found('He was not there at all.\n\n(لم يكن هناك قط.)\n\nثم خرج.')).toEqual([]);
  expect(found('He was not there at all.\n\n(«لم يكن هناك قط.») — مور\n\nثم خرج.')).toEqual([]);
});

test('leftovers: a line shown as code fails, a paragraph inside a footnote or a list passes', () => {
  expect(results(leftovers, 'نص.\n\n    عنوان الخبر\n\nنص.')).toEqual(['fail']);
  expect(results(leftovers, '\tعنوان الخبر')).toEqual(['fail']);
  expect(results(leftovers, 'نص.\n\n* * *\n\n    عنوان الخبر')).toEqual(['fail']);
  expect(results(leftovers, '>     عنوان الخبر')).toEqual(['fail']);
  expect(results(leftovers, 'نص.\n\n   عنوان الخبر')).toEqual([]);
  expect(results(leftovers, 'بيت أول\n    بيت ثان')).toEqual([]);
  expect(results(leftovers, 'نص[^1].\n\n[^1]: حاشية.\n\n    فقرة ثانية منها.')).toEqual([]);
  expect(results(leftovers, '- بند.\n\n    فقرة ثانية منه.\n\nنص.\n\n    عنوان')).toEqual(['fail']);
});
