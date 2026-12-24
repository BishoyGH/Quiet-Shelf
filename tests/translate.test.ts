import { expect, test } from 'bun:test';
import {
  type Ask,
  environment,
  parse,
  parseIssues,
  remember,
  split,
  toMarkdown,
  translateChapter,
  withMarks,
} from '../tools/translate/run';

const p = (n: number, text: string) => `<p n="${n}">${text}</p>`;
const answer = (...list: string[]) => `<notes>ملاحظات</notes><translation>${list.join('\n')}</translation>`;

test('an answer must have exactly the paragraphs that were asked for', () => {
  expect(parse(answer(p(3, 'أ'), p(4, 'ب')), [3, 4])).toEqual([
    { n: 3, text: 'أ' },
    { n: 4, text: 'ب' },
  ]);
  expect(() => parse(answer(p(3, 'أ')), [3, 4])).toThrow('Asked for paragraphs 3,4, got 3.');
  expect(() => parse(answer(p(4, 'ب'), p(3, 'أ')), [3, 4])).toThrow('got 4,3');
  expect(() => parse(answer(p(3, ' ')), [3])).toThrow('empty');
  expect(() => parse('no tags', [3])).toThrow('no <translation>');
});

test('a long chapter is cut between paragraphs into parts of similar length', () => {
  const source = Array.from({ length: 10 }, (_, i) => ({ n: i + 1, text: 'word '.repeat(100) }));
  expect(split(source, 1000)).toEqual([source]);
  expect(split(source, 600).map((part) => part.length)).toEqual([5, 5]);
  expect(split(source, 300).flat()).toEqual(source);
});

test('remarks are read by line, and one that cannot be read is an error', () => {
  const text = '<issues>\n[3] | Major | س | x | خطأ\nكلام\n٤ | minor | س | x | خطأ\n</issues>';
  expect(parseIssues(text, [3, 4], 'meaning')).toEqual([
    { n: 3, severity: 'major', note: 'س | x | خطأ' },
    { n: 4, severity: 'minor', note: 'س | x | خطأ' },
  ]);
  expect(parseIssues('<issues>\n4 | س | غامض\n</issues>', [3, 4], 'reader')).toEqual([
    { n: 4, severity: 'reader', note: 'س | غامض' },
  ]);
  expect(parseIssues('<issues></issues>', [3], 'reader')).toEqual([]);
  expect(() => parseIssues('<issues>9 | major | س | x</issues>', [3], 'meaning')).toThrow('Cannot read');
  expect(() => parseIssues('<issues>3 | لا | س | x</issues>', [3], 'meaning')).toThrow('Cannot read');
});

test('a run that failed goes on from its saved answers, but never repeats a bad one', async () => {
  const saved = new Map<string, string>();
  let calls = 0;
  const ask: Ask = async () => `${++calls}`;
  const make = () =>
    remember(
      ask,
      (k) => saved.get(k),
      (k, a) => saved.set(k, a),
    );
  const first = make();
  expect([await first('polish', 'x'), await first('polish', 'x')]).toEqual(['1', '2']);
  const second = make();
  expect([await second('polish', 'x'), await second('polish', 'y')]).toEqual(['2', '3']);
});

test('only the paragraphs with a remark are written again, and they are compared again', async () => {
  const steps: string[] = [];
  let checks = 0;
  const ask: Ask = async (step, text) => {
    steps.push(step);
    if (step === 'brief') return 'ورقة';
    if (step === 'translate') return answer(p(1, 'أ'), p(2, 'ب'));
    if (step === 'polish') return answer(p(1, 'أأ'), p(2, 'بب'));
    if (step === 'reader') return '<issues></issues>';
    if (step === 'meaning') return checks++ ? '<issues></issues>' : '<issues>2 | major | بب | two | خطأ</issues>';
    expect(text).toContain('<current>بب</current>');
    expect(text).not.toContain('<current>أأ</current>');
    return answer(p(2, 'ج'));
  };
  const source = [
    { n: 1, text: 'one' },
    { n: 2, text: 'two' },
  ];
  const result = await translateChapter({ about: '', names: '', source }, ask);
  expect(result.text.map((x) => x.text)).toEqual(['أأ', 'ج']);
  expect(result.open).toEqual([]);
  expect(steps).toEqual(['brief', 'translate', 'polish', 'meaning', 'reader', 'repair', 'meaning']);
});

test('a serious remark that is still open is repaired a second time, and no more', async () => {
  let repairs = 0;
  const ask: Ask = async (step) => {
    if (step === 'brief') return '';
    if (step === 'reader') return '<issues></issues>';
    if (step === 'meaning') return '<issues>1 | major | أ | one | خطأ</issues>';
    if (step === 'repair') repairs++;
    return answer(p(1, 'أ'));
  };
  const result = await translateChapter({ about: '', names: '', source: [{ n: 1, text: 'one' }] }, ask);
  expect(repairs).toBe(2);
  expect(result.open.map((i) => i.severity)).toEqual(['major']);
});

test('an answer in the wrong form is asked for once more', async () => {
  let tries = 0;
  const ask: Ask = async (step) => {
    if (step === 'brief') return '';
    if (step === 'meaning' || step === 'reader') return '<issues></issues>';
    return step === 'translate' && !tries++ ? 'آسف' : answer(p(1, 'أ'));
  };
  const result = await translateChapter({ about: '', names: '', source: [{ n: 1, text: 'one' }] }, ask);
  expect(result.text).toEqual([{ n: 1, text: 'أ' }]);
  expect(tries).toBe(2);
});

test('the Markdown keeps the breaks between scenes and opens emphasis only at the start of a word', () => {
  const text = [
    { n: 3, text: 'يؤمن بـ_جسده_ و_يخاف_.' },
    { n: 5, text: 'أنتِ _لي_ اليوم.' },
    { n: 6, text: 'النهاية' },
  ];
  expect(toMarkdown(text, [1, 4, 9])).toBe('يؤمن _بجسده_ _ويخاف_.\n\n* * *\n\nأنتِ _لي_ اليوم.\n\nالنهاية');
});

test('the headings and breaks of the outline are put back, with the new wording where the source has the heading', () => {
  const source = [
    { n: 5, text: 'I' },
    { n: 6, text: 'It was night.' },
    { n: 7, text: 'The Return' },
    { n: 8, text: 'He came.' },
    { n: 10, text: 'He left.' },
  ];
  const text = [
    { n: 5, text: '1' },
    { n: 6, text: 'كان الليل.' },
    { n: 7, text: 'العودة' },
    { n: 8, text: 'جاء.' },
    { n: 10, text: 'رحل.' },
  ];
  const marks = [
    { after: null, text: '## ١' },
    { after: 6, text: '## الرجوع' },
    { after: 6, text: '* * *' },
    { after: 8, text: '\\* \\* \\*' }, // the source has this one, at 9
    { after: 8, text: '### خاتمة' }, // the source has no such heading
    { after: 8, text: '[^1]: هامش' },
  ];
  const done = withMarks(text, source, marks, [9]);
  expect(toMarkdown(done.text, done.breaks).split('\n\n')).toEqual([
    '## ١',
    'كان الليل.',
    '* * *',
    '## العودة',
    'جاء.',
    '### خاتمة',
    '* * *',
    'رحل.',
  ]);
  expect(done.old).toEqual(['### خاتمة']);
  expect(done.footnotes.map((f) => f.after)).toEqual([8]);
});

test('the plan pays unless the key is asked for, and no unused prompt cache is paid for', () => {
  const env = environment(false, { ANTHROPIC_API_KEY: 'key', PATH: '/bin' });
  expect(env.ANTHROPIC_API_KEY).toBeUndefined();
  expect(env).toMatchObject({ DISABLE_PROMPT_CACHING: '1', PATH: '/bin' });
  expect(environment(true, { ANTHROPIC_API_KEY: 'key' }).ANTHROPIC_API_KEY).toBe('key');
  expect(() => environment(true, {})).toThrow('--api-key');
});

test('a heading in capitals or with a full stop is recognised, and a second one in the same place follows it', () => {
  const source = ['CHAPTER I.', 'He slept.', 'WHO WAS IT?', 'He woke.'].map((text, i) => ({ n: i + 1, text }));
  const text = ['الفصل الأول', 'نام.', 'من كان؟', 'استيقظ.'].map((t, i) => ({ n: i + 1, text: t }));
  const marks = [
    { after: null, text: '## ١' },
    { after: null, text: '## العنوان' },
    { after: 2, text: '## من؟' },
  ];
  const done = withMarks(text, source, marks, []);
  expect(done.text.map((x) => x.text)).toEqual(['## الفصل الأول', '## العنوان', 'نام.', '## من كان؟', 'استيقظ.']);
  expect(done.old).toEqual(['## العنوان']);
});
