import { markdownToHtml } from 'satteri';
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

// The depths of quotation that are possible at a point (true: only by reading some « as opening again).
type Depths = Map<number, boolean>;

const AGAIN_INSIDE = 'opens again inside its paragraph, or a » is missing in it';

// The depths after a paragraph, or undefined if none is possible: a » too many.
function readQuotes(paragraph: string, before: Depths): Depths | undefined {
  let depths = before;
  for (const line of paragraph.split('\n')) {
    for (const [at, c] of [...line.trim()].entries()) {
      if (c !== '«' && c !== '»') continue;
      const next: Depths = new Map();
      const reach = (depth: number, again: boolean) => next.set(depth, again && (next.get(depth) ?? true));
      for (const [depth, again] of depths) {
        if (c === '«') reach(depth + 1, again);
        else if (depth > 0) reach(depth - 1, again);
        if (c === '«' && at === 0 && depth > 0) reach(depth, true);
      }
      if (!next.size) return undefined;
      depths = next;
    }
  }
  return depths;
}

// A quotation may run over several paragraphs or lines of verse: each opens with « and only the last closes it.
// So « at the start of a line inside a quotation either opens it again or opens one inside it, and both readings
// are followed. Text that balances in either never fails, since a failure here cannot be accepted as an exception;
// where a missing or extra » would look the same, it warns.
function quotes(body: string): { bad?: string; doubts: { start: string; what: string }[] } {
  const all = body
    .split(/\n\s*\n/) // a block quotation (>) is one paragraph
    .map((p) => p.replace(/^\s*(?:>[ \t]*)+/gm, '').trim())
    .filter((p) => p && !/^(?:\\?\*\s*)+$/.test(p)); // a section break does not end a quotation
  const doubts: { start: string; what: string }[] = [];
  const closed: Depths = new Map([[0, false]]);
  // A figure or a note between two paragraphs is not part of a quotation it interrupts, so it is read on its own.
  const aside = (p: string) => /^<figure[\s>][\s\S]*<\/figure>$|^\[\s*\\?\*[^\]]*\]$/.test(p);
  for (const p of all.filter(aside)) {
    const again = readQuotes(p, closed)?.get(0);
    if (again === undefined) return { bad: p, doubts };
    if (again) doubts.push({ start: p, what: AGAIN_INSIDE });
  }
  const paras = all.filter((p) => !aside(p));
  let depths = closed;
  let long: { start: string; count: number } | undefined;
  const endLong = () => {
    if (long)
      doubts.push({ start: long.start, what: `opens again over ${long.count} paragraphs, or a » is missing in it` });
    long = undefined;
  };
  for (const [i, p] of paras.entries()) {
    const after = readQuotes(p, depths);
    const goesOn = (paras[i + 1] ?? '').startsWith('«');
    const again = after?.get(0);
    if (!after || (again === undefined && !goesOn)) {
      endLong();
      return { bad: p, doubts };
    }
    if (again === undefined) {
      long ??= { start: p, count: 1 };
      long.count++;
      depths = after;
      continue;
    }
    if (depths.has(0) && !readQuotes(p, closed))
      doubts.push({ start: p, what: 'was open before this paragraph, or a » is one too many in it' });
    else if (again && !long) doubts.push({ start: p, what: AGAIN_INSIDE });
    endLong();
    depths = goesOn ? new Map([...after, [0, false]]) : closed;
  }
  return { doubts };
}

function unmatched(body: string, open: string, close: string): boolean {
  let depth = 0;
  for (const c of body) {
    if (c === open) depth++;
    else if (c === close && --depth < 0) return true;
  }
  return depth !== 0;
}

const LATIN = String.raw`[\p{Script=Latin}][\p{Script=Latin}\p{M}'’-]*`;
const PHRASE = new RegExp(
  String.raw`(?<![\p{Script=Latin}\p{M}])${LATIN}(?:(?:(?!\n\s*\n)[\s,.;:!?…])+${LATIN})+`,
  'gu',
);

// Two or more Latin words in a row are a sentence that was not translated, unless its Arabic is beside it: the
// original is often kept with a translation. A single word is a name or a term. Lines of verse are one phrase.
function foreignPhrases(body: string): string[] {
  const text = body.replace(/^[ \t]*(?:>[ \t]*)+/gm, '').replace(/\]\([^)\n]*\)|<[^<>]*>|https?:\/\/\S+/g, ' ');
  const out: string[] = [];
  for (const m of text.matchAll(PHRASE)) {
    const before = text.slice(0, m.index);
    const after = text.slice(m.index + m[0].length);
    const translated =
      /^(?:(?!\n\s*\n)[^\p{L}\p{N}()[\]]){0,12}(?:\([^()]*\p{Script=Arabic}|\[[^[\]]*\p{Script=Arabic})/u.test(after) || // phrase (ترجمة)
      // After a blank line, as below a stanza, the brackets must hold the whole paragraph, or all but an attribution.
      /^[^\p{L}\p{N}()[\]]{0,12}\([^()]*\p{Script=Arabic}[^()]*\)[^\p{L}\p{N}\n]*(?:—[^\n]*)?(?:\n|$)/u.test(after) ||
      /^[^\p{L}\p{N}\n]{0,4}(?:،\s*أي\s|\s*أي\s*«)/u.test(after) || // phrase، أي ترجمة or phrase أي «ترجمة»
      (m[0].split(/\s+/).length <= 4 && // a longer one is more likely an aside that was not translated
        /\p{Script=Arabic}[^\p{L}\p{N}\n]{0,6}\([^\p{L}\p{N}\n]{0,3}$/u.test(before) &&
        /^[^\p{L}\p{N}(]{0,6}\)/u.test(after)); // ترجمة (phrase)
    if (!translated) out.push(m[0].replace(/\s+/g, ' '));
  }
  return out;
}

// The first line that a reader would see as a block of code: indented by four spaces or a tab, in most places.
// The site's own Markdown library decides, because the exceptions (footnotes, lists, verse) are many.
const shownAsCode = (html: string) => /<pre><code[^>]*>\s*([^\n]*)/.exec(html)?.[1];

// Words with a _ that a reader would see: Markdown does not read it as slanting when a letter stands right before or
// after the marks, as in و_كلمة_ (BUG.9). A \_ is meant to be seen.
const shownMarks = (body: string) =>
  markdownToHtml(body.replaceAll('\\_', ' '))
    .html.replace(/<[^>]*>|https?:\/\/\S+/g, ' ')
    .match(/\S*_\S*/g) ?? [];

export const leftovers: Check = {
  name: 'leftovers',
  version: 8,
  run({ chapter, allow }) {
    const out: Finding[] = [];
    const fail = (message: string, value?: string) => out.push({ result: 'fail', message, ...(value && { value }) });
    const body = chapter.body;

    const cyr = body.match(/[\u0400-\u04FF]+(?:\s+[\u0400-\u04FF]+)*/g) ?? [];
    for (const c of cyr) if (!allow('leftovers', c)) fail(`Cyrillic text left in: «${c.slice(0, 40)}».`, c);

    for (const p of foreignPhrases(body))
      if (!allow('leftovers', p)) fail(`Latin sentence left in: «${p.slice(0, 40)}».`, p);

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

    // Three or more asterisks standing alone are a break, or a pause inside a line: * * *
    const pause = /(?<=^|\s)\*(?:[ \t]*\*){2,}(?=\\?\s|\\?$)/gm;
    const text = body.replace(/\\\*/g, '\\').replace(pause, '');
    const flat = text.replace(/\*\*\*|\*\*|__/g, (m) => (m === '***' ? '**' : m));
    if ((flat.match(/\*\*/g) ?? []).length % 2) fail('Unmatched ** (bold).');
    if ((text.replace(/\*\*/g, '').match(/\*/g) ?? []).length % 2) fail('Unmatched * (italic).');
    const bare = body
      .replace(/\[\^[^\]\n]+\]:?/g, '')
      .replace(/\[[^\][\n]*\]/g, '')
      // An editor's note around a poem opens at the start of a paragraph and closes at the end of a later one.
      .replace(/(?<=^\s*|\n\s*\n)\[(?!\^)[^\][]*\](?=\s*$|\s*\n\s*\n)/g, '');
    if (/[[\]]/.test(bare)) fail('An unmatched [ or ] (broken link or footnote).');
    if (/\]\([^)\n]*$/m.test(body)) fail('A Markdown link is not closed.');
    const { bad, doubts } = quotes(body);
    const start = (p: string) => p.replace(/\s+/g, ' ').slice(0, 60);
    const code = shownAsCode(markdownToHtml(body).html);
    if (code !== undefined) fail(`Shown as code, because of the spaces before it: ${start(code)}`);
    if (bad) fail(`Unmatched « » quotation marks in the paragraph that starts: ${start(bad)}`);
    for (const d of doubts) out.push({ result: 'warn', message: `A quotation ${d.what}: ${start(d.start)}` });
    for (const m of new Set(shownMarks(body)))
      if (!allow('leftovers', m))
        fail(`A _ is shown on the page in «${m.slice(0, 40)}». Put the whole word inside the marks: _وكلمة_.`, m);
    if (unmatched(body, '(', ')')) fail('Unmatched parentheses.');
    if ((body.match(/"/g) ?? []).length % 2) fail('Unmatched " quotation mark.');

    const refs = new Set([...body.matchAll(/\[\^([^\]]+)\](?!:)/g)].map((m) => m[1]));
    const defs = new Set([...body.matchAll(/^\[\^([^\]]+)\]:/gm)].map((m) => m[1]));
    for (const r of refs) if (!defs.has(r)) fail(`Footnote [^${r}] has no text.`);
    for (const d of defs) if (!refs.has(d)) fail(`Footnote [^${d}] is never used.`);
    return out;
  },
};
