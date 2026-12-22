import { arabicWords } from './text';
import type { Check } from './types';

// Words that are never Modern Standard Arabic.
export const NEVER_MSA = [
  'ده',
  'دلوقتي',
  'إزاي',
  'ازاي',
  'إزيك',
  'ازيك',
  'عايز',
  'عاوز',
  'كده',
  'بتاع',
  'أوي',
  'اوي',
  'علشان',
  'عشان',
  'مش',
  'بقى',
  'فين',
  'اللي',
  'بلاش',
  'شوية',
  'انتي',
  'إنتي',
];
// Words that can also be MSA, so they only warn.
export const MAYBE_MSA = ['كمان', 'حاجة', 'يعني', 'دي', 'إيه', 'أمال', 'زي', 'خد', 'ماشي'];

// Decision: Egyptian month names (يناير), not the Levantine ones. «آب» is also a verb, «returned», so it is left out.
const LEVANTINE_MONTH =
  /(?<![\p{L}\p{M}])(?:[وفبلك]|وب|ول)?(كانون الثاني|كانون الأول|تشرين الأول|تشرين الثاني|شباط|آذار|نيسان|أيار|حزيران|تموز|أيلول)(?![\p{L}\p{M}])/gu;

const bare = (w: string) => w.replace(/[أإآٱ]/g, 'ا');
const NEVER = new Set(NEVER_MSA.map(bare));
const MAYBE = new Set(MAYBE_MSA.map(bare));

// A present verb with the colloquial prefix: بيقول، هاروح، هتعمل، بنكتب. The stem list keeps out
// real words that only look like this (بحب, بقدر, هجي).
const STEMS = [
  'قول',
  'روح',
  'عمل',
  'شوف',
  'كتب',
  'عرف',
  'فهم',
  'سمع',

  'شرب',
  'نام',
  'قعد',
  'مشي',
  'ضحك',
  'بكي',
  'تكلم',
  'سيب',
  'خلي',
  'مسك',
  'دخل',
  'خرج',
  'رجع',
  'طلع',
  'نزل',
  'فضل',
  'ساعد',
  'قابل',
  'جيب',
  'وصل',
  'شيل',
  'سافر',
  'استني',
  'حصل',
  'جرب',
  'حاول',
  'نسي',
  'فكر',
];
const stems = STEMS.join('|');
const PREFIXED = [
  new RegExp(`^ب[يتن](${stems})$`), // بيقول، بتقول، بنقول
  new RegExp(`^ه[ايتن]?(${stems})$`), // هقول، هاقول، هيقول، هتقول، هنقول
];

// «بت…» with a shadda can be «ب» and a verbal noun, which is good Arabic (بتفكّر، بتدخّل), so it only warns.
// «بتت…» and a sukun on the «ت» (بِتْفَكَّر) can only be the verb.
const VERBAL_NOUN = /^و?بت(?!ت)[^ّ]+ّ/;
const onlyShadda = (w: string) => w.replace(/[\u0610-\u061A\u064B-\u0650\u0652-\u065F\u0670\u0640]/g, '');

export const dialect: Check = {
  name: 'dialect',
  version: 3,
  run({ chapter, allow }) {
    const seen = new Map<string, { kind: 'fail' | 'warn'; count: number }>();
    for (const { word, raw } of arabicWords(chapter.body)) {
      const key = bare(word);
      const base = key.length > 3 && key.startsWith('و') ? key.slice(1) : key;
      let kind: 'fail' | 'warn' | undefined;
      if (NEVER.has(key) || NEVER.has(base)) kind = 'fail';
      else if (PREFIXED.some((p) => p.test(key) || p.test(base)))
        kind = VERBAL_NOUN.test(onlyShadda(raw)) && !/^[^ت]*ت\u0652/.test(raw) ? 'warn' : 'fail';
      else if (MAYBE.has(key)) kind = 'warn';
      if (!kind || allow('dialect', word) || allow('dialect', key)) continue;
      const entry = seen.get(word) ?? { kind, count: 0 };
      if (kind === 'fail') entry.kind = kind; // the same word with and without its shadda
      entry.count++;
      seen.set(word, entry);
    }
    const months = new Set([...chapter.body.matchAll(LEVANTINE_MONTH)].map((m) => m[1]));
    const words = [...seen].map(([word, { kind, count }]) => ({
      result: kind,
      message: `${kind === 'fail' ? 'Colloquial word' : 'Word that may be colloquial'} «${word}» (${count}×).`,
      value: word,
    }));
    return [
      ...words,
      ...[...months]
        .filter((m) => !allow('dialect', m))
        .map((m) => ({
          result: 'fail' as const,
          message: `Levantine month name «${m}»: use the Egyptian one (يناير، فبراير، …).`,
          value: m,
        })),
    ];
  },
};
