import { arabicWords } from './text';
import type { Check, Finding } from './types';

// A repeated particle is a typo; a repeated interjection or adverb (ها ها، قطعة قطعة) is usually style, so it only warns.
const PARTICLES = new Set([
  'في',
  'من',
  'على',
  'إلى',
  'الى',
  'عن',
  'أن',
  'ان',
  'إن',
  'ما',
  'لا',
  'قد',
  'أو',
  'او',
  'ثم',
  'هذا',
  'هذه',
  'ذلك',
  'التي',
  'الذي',
  'كان',
  'مع',
  'بعد',
  'قبل',
  'إذا',
  'اذا',
  'لم',
  'لن',
  'كل',
]);

// A quotation may run over several paragraphs or lines of verse: each opens with « and only the last closes it.
// So « at the start of a line inside a quotation either opens it again or opens one inside it: both readings are
// followed, as the depths that are possible (true: only by reading some « as opening again). A » that is missing
// before another quotation looks the same as opening again, so those places are returned as well.
function quotes(body: string): { bad?: string; runs: { start: string; count: number }[] } {
  const paras = body
    .split(/\n\s*\n/) // a block quotation (>) is one paragraph
    .map((p) => p.replace(/^\s*(?:>[ \t]*)+/gm, '').trim())
    .filter((p) => p && !/^(?:\\?\*\s*)+$/.test(p)); // a section break does not end a quotation
  const runs: { start: string; count: number }[] = [];
  let depths = new Map([[0, false]]);
  let run: (typeof runs)[number] | undefined;
  let carried = false;
  for (const [i, p] of paras.entries()) {
    for (const line of p.split('\n')) {
      for (const [at, c] of [...line.trim()].entries()) {
        if (c !== '«' && c !== '»') continue;
        const next = new Map<number, boolean>();
        const reach = (depth: number, again: boolean) => next.set(depth, again && (next.get(depth) ?? true));
        for (const [depth, again] of depths) {
          if (c === '«') reach(depth + 1, again);
          else if (depth > 0) reach(depth - 1, again);
          if (c === '«' && at === 0 && depth > 0) reach(depth, true);
        }
        if (!next.size) return { bad: p, runs };
        depths = next;
      }
    }
    const again = depths.get(0);
    const goesOn = (paras[i + 1] ?? '').startsWith('«');
    if (again === undefined) {
      if (!goesOn) return { bad: p, runs };
      if (!run) {
        run = { start: p, count: 1 };
        runs.push(run);
      }
      run.count++;
    } else {
      if (again && !run) runs.push({ start: p, count: 1 });
      run = undefined;
      // The reading in which the quotation is still open stays possible for one paragraph, if that can go on with it.
      // Longer, and it would take in a stray » far away.
      carried = goesOn && !carried && depths.size > 1;
      depths = new Map([...(carried ? depths : []), [0, false]]);
    }
  }
  return { runs };
}

function unmatched(body: string, open: string, close: string): boolean {
  let depth = 0;
  for (const c of body) {
    if (c === open) depth++;
    else if (c === close && --depth < 0) return true;
  }
  return depth !== 0;
}

export const leftovers: Check = {
  name: 'leftovers',
  version: 2,
  run({ chapter, allow }) {
    const out: Finding[] = [];
    const fail = (message: string, value?: string) => out.push({ result: 'fail', message, ...(value && { value }) });
    const body = chapter.body;

    const cyr = body.match(/[\u0400-\u04FF]+(?:\s+[\u0400-\u04FF]+)*/g) ?? [];
    for (const c of cyr) if (!allow('leftovers', c)) fail(`Cyrillic text left in: «${c.slice(0, 40)}».`, c);

    // Two or more Latin words in a row are a sentence that was not translated. A single word is a name or a term.
    for (const line of body.split('\n')) {
      const text = line.replace(/\]\([^)]*\)|<[^>]*>|https?:\/\/\S+/g, ' ');
      const run = text.match(/\b[A-Za-z][A-Za-z'’-]*(?:[\s,.;:!?]+[A-Za-z][A-Za-z'’-]*)+/g) ?? [];
      for (const r of run) if (!allow('leftovers', r)) fail(`Latin sentence left in: «${r.slice(0, 40)}».`, r);
    }

    const words = arabicWords(body);
    for (let i = 1; i < words.length; i++) {
      const [a, b] = [words[i - 1], words[i]];
      // Only the same word with nothing but space between: a repeated word across a comma or full stop is style.
      if (a.word === b.word && a.word.length > 1 && /^[ \t]+$/.test(body.slice(a.index + a.word.length, b.index)))
        if (!allow('leftovers', `${a.word} ${b.word}`))
          out.push({
            result: PARTICLES.has(a.word) ? 'fail' : 'warn',
            message: `Doubled word «${a.word} ${b.word}».`,
            value: `${a.word} ${b.word}`,
          });
    }

    const text = body.replace(/\\\*/g, '').replace(/^\s*(?:\*\s*){3,}$/gm, '');
    const flat = text.replace(/\*\*\*|\*\*|__/g, (m) => (m === '***' ? '**' : m));
    if ((flat.match(/\*\*/g) ?? []).length % 2) fail('Unmatched ** (bold).');
    if ((text.replace(/\*\*/g, '').match(/\*/g) ?? []).length % 2) fail('Unmatched * (italic).');
    const bare = body.replace(/\[\^[^\]\n]+\]:?/g, '').replace(/\[[^\][\n]*\]/g, '');
    if (/[[\]]/.test(bare)) fail('An unmatched [ or ] (broken link or footnote).');
    if (/\]\([^)\n]*$/m.test(body)) fail('A Markdown link is not closed.');
    const { bad, runs } = quotes(body);
    const start = (p: string) => p.replace(/\s+/g, ' ').slice(0, 60);
    if (bad) fail(`Unmatched « » quotation marks in the paragraph that starts: ${start(bad)}`);
    for (const r of runs)
      out.push({
        result: 'warn',
        message: `A quotation opens again ${r.count > 1 ? `over ${r.count} paragraphs` : 'inside its paragraph'}, or a » is missing in it. It starts: ${start(r.start)}`,
      });
    if (unmatched(body, '(', ')')) fail('Unmatched parentheses.');
    if ((body.match(/"/g) ?? []).length % 2) fail('Unmatched " quotation mark.');

    const refs = new Set([...body.matchAll(/\[\^([^\]]+)\](?!:)/g)].map((m) => m[1]));
    const defs = new Set([...body.matchAll(/^\[\^([^\]]+)\]:/gm)].map((m) => m[1]));
    for (const r of refs) if (!defs.has(r)) fail(`Footnote [^${r}] has no text.`);
    for (const d of defs) if (!refs.has(d)) fail(`Footnote [^${d}] is never used.`);
    return out;
  },
};
