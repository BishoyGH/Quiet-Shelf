import { isExplained } from '../source/align';
import { currentAlignment } from './completeness';
import { plain } from './text';
import type { Check } from './types';

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const split = (s: string) => s.split(' / ').map((x) => x.trim());

// The variant as a whole word, alone or after و، ف، ب، ك، ل and ال: «جدي» is not in «جديد», nor «الخادم» in «الخادمة».
// With an ending (خوخًا، خوخها) it may also be another word (جديًا), so that only warns.
const ENDING = '(?:ا|ي|ه|ها|هم|هما|هن|ك|كم|نا|ان|ين|ون)';
function wholeWord(variant: string, ending = ''): RegExp {
  const definite = variant.startsWith('ال');
  const prefix = definite ? '[وف]?(?:[بك]?ال|لل)' : '[وف]?(?:[بكل]?ال|لل|[بكل])?';
  return new RegExp(
    `(?<!\\p{L})${prefix}${escapeRegExp(definite ? variant.slice(2) : variant)}${ending}(?!\\p{L})`,
    'u',
  );
}

const hasTerm = (source: string, term: string) =>
  new RegExp(`(?<!\\p{L})${escapeRegExp(term)}(?!\\p{L})`, 'u').test(source);

// The text and the forms without markup, vowel marks and the ا of ـًا.
const clean = (s: string) =>
  plain(s.replace(/ًا|اً/g, ''))
    .replace(/<[^<>]*>|[_*«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// One word as grammar may change it: with or without the article and the letters joined to it, ة as ت before an
// ending («مربيته»), ون as ين, and the endings above. Whole words only: «والتر» is not in «التركي».
const inflected = (word: string) => {
  const stem = word.replace(/^ال(?=\p{L}{2})/u, '');
  const tail = /\p{L}{3}ة$/u.test(stem)
    ? `${escapeRegExp(stem.slice(0, -1))}(?:ة|ات|ت${ENDING}?)`
    : /\p{L}{3}ون$/u.test(stem)
      ? `${escapeRegExp(stem.slice(0, -2))}(?:و|ي)(?:ن|${ENDING})?`
      : `${escapeRegExp(stem)}(?:${ENDING}|ات|ي?ة)?`;
  return `(?<!\\p{L})[وف]?[بكل]?(?:ال|ل)?${tail}(?!\\p{L})`;
};

// The forms that satisfy an entry: any of its alternatives, with or without what is in brackets («(جبل) أولمبوس»).
const forms = (arabic: string) =>
  split(arabic)
    .flatMap((a) => [a, a.replace(/\([^)]*\)/g, ' ')])
    .map(clean)
    .filter((a) => /[\p{L}\p{N}]{2}/u.test(a))
    .map((a) => new RegExp(a.split(' ').map(inflected).join(' '), 'u'));

export const glossary: Check = {
  name: 'glossary',
  version: 4,
  run(ctx) {
    const { rows, stale, text } = currentAlignment(ctx, ctx.chapter.number);
    const used = new Set(rows.filter((a) => !isExplained(a)).flatMap((a) => a.sourceParagraphs));
    let source: string | null = null;
    const original = ctx.sources.find((s) => s.role === 'original');
    const whole = original && ctx.sourceTexts[original.id];
    if (text && rows.length && !stale) source = text.filter((_, i) => used.has(i + 1)).join('\n');
    else if (whole && ctx.chapters.length === 1) source = whole.join('\n');
    const body = plain(ctx.chapter.body);
    const out: ReturnType<Check['run']> = [];

    for (const g of ctx.glossary) {
      // A variant that must not appear: the notes say "not X" or "variant: X". One in quotes is often an ordinary word,
      // wrong only for this term («النسبية» for "genealogical"), so it counts only where the source has the term.
      const inSource = [...split(g.english.replace(/\([^)]*\)/g, ' ')), g.originalForm].some(
        (t) => !!t?.trim() && source !== null && hasTerm(source, t.trim()),
      );
      for (const m of g.notes?.matchAll(
        /(?:\bnot\b|\bnever\b|variants?:?)\s+([«"]?)([\u0600-\u06FF][\u0600-\u06FF ]*[\u0600-\u06FF])/gi,
      ) ?? []) {
        if (m[1] && !inSource) continue;
        const variant = plain(m[2]);
        const exact = wholeWord(variant).test(body);
        if ((exact || wholeWord(variant, ENDING).test(body)) && !ctx.allow('glossary', m[2]))
          out.push({
            result: exact ? 'fail' : 'warn',
            message: `Known variant «${m[2]}» ${exact ? 'appears' : 'may appear with an ending'} (the glossary form is «${g.arabic}»).`,
            value: m[2],
          });
      }
    }
    if (source !== null) {
      const text = clean(ctx.chapter.body);
      // One name can belong to several people or places: an entry of the work replaces the general one, and of
      // several entries at the same level any form is right.
      const wanted = new Map<string, { value: string; own: boolean; forms: RegExp[]; shown: string[] }>();
      for (const g of ctx.glossary) {
        const english = split(g.english);
        const arabic = split(g.arabic);
        const pairs: [string, string][] =
          english.length === arabic.length
            ? english.map((e, i) => [e, arabic[i]])
            : english.length === 1
              ? [[english[0], g.arabic]]
              : [];
        for (const [e, a] of pairs) {
          const term = [e, g.originalForm].find(
            (t): t is string => !!t && !/[()"]/.test(t) && [...t].length >= 3 && hasTerm(source, t),
          );
          if (!term) continue;
          const own = !!g.work;
          const old = wanted.get(term);
          if (old?.own && !own) continue;
          const kept = old && old.own === own ? old : { value: e, own, forms: [], shown: [] };
          wanted.set(term, { ...kept, forms: [...kept.forms, ...forms(a)], shown: [...kept.shown, a] });
        }
      }
      for (const [term, w] of wanted)
        if (!w.forms.some((x) => x.test(text)) && !ctx.allow('glossary', w.value))
          out.push({
            result: 'fail',
            message: `«${term}» is in the source but its glossary form «${[...new Set(w.shown)].join('» or «')}» is not in the text.`,
            value: w.value,
          });
    }
    if (source === null && !out.length)
      return [{ result: 'warn', message: 'No aligned source text: names in the source were not checked.' }];
    return out;
  },
};
