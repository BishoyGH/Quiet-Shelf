// Finds the names and terms of the glossary in a source and in its translation.
import type { Sign } from '../source/align';
import { plain } from './text';

export const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const split = (s: string) => s.split(' / ').map((x) => x.trim());

export const ENDING = '(?:ا|ي|ه|ها|هم|هما|هن|ك|كم|نا|ان|ين|ون)';

export const hasTerm = (source: string, term: string) =>
  new RegExp(`(?<!\\p{L})${escapeRegExp(term)}(?!\\p{L})`, 'u').test(source);

// The text and the forms without markup, vowel marks and the ا of ـًا.
export const clean = (s: string) =>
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
export const forms = (arabic: string) =>
  split(arabic)
    .flatMap((a) => [a, a.replace(/\([^)]*\)/g, ' ')])
    .map(clean)
    .filter((a) => /[\p{L}\p{N}]{2}/u.test(a))
    .map((a) => new RegExp(a.split(' ').map(inflected).join(' '), 'u'));

// The names and terms of the glossary, as pairs that can be looked for in the source and in the Arabic. An entry can
// list several («Simon / Matryona»), in the same order in both languages.
export function termPairs(entry: { english: string; arabic: string }): [string, string][] {
  const english = split(entry.english);
  const arabic = split(entry.arabic);
  if (english.length === arabic.length) return english.map((e, i) => [e, arabic[i]]);
  return english.length === 1 ? [[english[0], entry.arabic]] : [];
}

// The same names as signs for the aligner. A full name also counts by its parts («Lucy» for "Lucy Westenra").
// Russian names change their ending with grammar, so the last letters are left open.
export function nameSigns(glossary: { english: string; originalForm: string | null; arabic: string }[]): Sign[] {
  const signs = new Map<string, Sign>();
  const add = (term: string, arabic: string) => {
    if ([...term].length < 3 || /[()"]/.test(term) || !/^\p{Lu}/u.test(term)) return;
    const word = /\p{Script=Cyrillic}/u.test(term)
      ? `${escapeRegExp(term.replace(/[аеийоуыьэюя]{1,2}$/u, ''))}\\p{L}{0,3}`
      : escapeRegExp(term);
    const old = signs.get(term);
    signs.set(term, {
      source: new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, 'u'),
      arabic: [...(old?.arabic ?? []), ...forms(arabic)],
      weight: 2,
    });
  };
  for (const g of glossary)
    for (const [e, a] of [
      ...termPairs(g),
      ...(g.originalForm ? termPairs({ english: g.originalForm, arabic: g.arabic }) : []),
    ]) {
      add(e, a);
      const [parts, words] = [e.split(' '), a.split(' ')];
      if (parts.length > 1 && parts.length === words.length)
        parts.forEach((p, i) => {
          add(p, words[i]);
        });
    }
  return [...signs.values()];
}
