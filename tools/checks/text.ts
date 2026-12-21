// Helpers shared by the checks.
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

// Arabic with vowel marks and tatweel removed, so that two spellings of one word compare equal.
export const plain = (text: string) => text.replace(MARKS, '');

// Paragraphs as the database and `qs align` count them.
export const paragraphs = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

export const letters = (text: string) => [...text].length;

// Words with their position, split on anything that is not an Arabic letter.
export function arabicWords(text: string): { word: string; index: number }[] {
  const out: { word: string; index: number }[] = [];
  for (const m of text.matchAll(/[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FF][\u0621-\u065F\u0670-\u06D3\u0640]*/g))
    out.push({ word: plain(m[0]), index: m.index ?? 0 });
  return out;
}
