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

export const glossary: Check = {
  name: 'glossary',
  version: 3,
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
      // A variant that must not appear: the notes say "not X" or "variant: X".
      for (const m of g.notes?.matchAll(
        /(?:\bnot\b|\bnever\b|variants?:?)\s+([\u0600-\u06FF][\u0600-\u06FF ]*[\u0600-\u06FF])/gi,
      ) ?? []) {
        const variant = plain(m[1]);
        const exact = wholeWord(variant).test(body);
        if ((exact || wholeWord(variant, ENDING).test(body)) && !ctx.allow('glossary', m[1]))
          out.push({
            result: exact ? 'fail' : 'warn',
            message: `Known variant «${m[1]}» ${exact ? 'appears' : 'may appear with an ending'} (the glossary form is «${g.arabic}»).`,
            value: m[1],
          });
      }
      if (source === null) continue;
      const terms = [split(g.english)];
      const arabic = split(g.arabic);
      const english = terms[0];
      const pairs: [string, string][] =
        english.length === arabic.length
          ? english.map((e, i) => [e, arabic[i]])
          : english.length === 1
            ? [[english[0], g.arabic]]
            : [];
      for (const [e, a] of pairs) {
        for (const term of [e, g.originalForm].filter((t): t is string => !!t && !/[()"]/.test(t))) {
          if ([...term].length < 3) continue;
          if (!new RegExp(`(?<![\\p{L}])${escapeRegExp(term)}(?![\\p{L}])`, 'u').test(source)) continue;
          if (!body.includes(plain(a)) && !ctx.allow('glossary', e))
            out.push({
              result: 'fail',
              message: `«${term}» is in the source but its glossary form «${a}» is not in the text.`,
              value: e,
            });
          break;
        }
      }
    }
    if (source === null && !out.length)
      return [{ result: 'warn', message: 'No aligned source text: names in the source were not checked.' }];
    return out;
  },
};
