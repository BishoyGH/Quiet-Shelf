// The steps of a translation: brief, translate, polish, two checks, and a repair of the paragraphs they name.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Mark } from '../../src/db/schema';
import { SCENE_BREAK } from '../source/align';
import * as prompt from './prompts';

export type Paragraph = { n: number; text: string };
export type Issue = { n: number; severity: 'critical' | 'major' | 'minor' | 'reader'; note: string };
export type Ask = (step: string, text: string) => Promise<string>;
export type Input = { about: string; names: string; source: Paragraph[] };
export type Result = {
  brief: string;
  notes: string;
  draft: Paragraph[];
  text: Paragraph[];
  issues: Issue[];
  open: Issue[];
};

export const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
export const toXml = (list: Paragraph[]) => list.map((p) => `<p n="${p.n}">${p.text}</p>`).join('\n');
export const between = (text: string, tag: string) => {
  const found = text.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  if (!found) throw new Error(`The answer has no <${tag}>.`);
  return found[1].trim();
};

// The paragraphs of an answer, which must be exactly those that were asked for.
export function parse(answer: string, wanted: number[]): Paragraph[] {
  const list = [...between(answer, 'translation').matchAll(/<p n="(\d+)">([\s\S]*?)<\/p>/g)].map((m) => ({
    n: Number(m[1]),
    text: m[2].trim(),
  }));
  const got = list.map((p) => p.n).join();
  if (got !== wanted.join()) throw new Error(`Asked for paragraphs ${wanted.join()}, got ${got || 'none'}.`);
  if (list.some((p) => !p.text)) throw new Error('A paragraph is empty.');
  return list;
}

// Parts of at most `limit` words, cut between paragraphs.
export function split(source: Paragraph[], limit = 3000): Paragraph[][] {
  const total = words(source.map((p) => p.text).join(' '));
  const size = total / Math.ceil(total / limit);
  const parts: Paragraph[][] = [[]];
  let count = 0;
  for (const p of source) {
    if (count >= size * parts.length) parts.push([]);
    parts[parts.length - 1].push(p);
    count += words(p.text);
  }
  return parts;
}

const latin = (text: string) => text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

// One remark in a line. A line that names a paragraph but cannot be read is an error, so that no remark is lost.
export function parseIssues(answer: string, known: number[], kind: 'meaning' | 'reader'): Issue[] {
  return between(answer, 'issues')
    .split('\n')
    .filter((line) => line.includes('|'))
    .map((line): Issue => {
      const cells = line.split('|').map((c) => c.trim());
      const n = Number(latin(cells[0]).match(/\d+/)?.[0]);
      const severity =
        kind === 'reader' ? 'reader' : (cells[1].toLowerCase().match(/critical|major|minor/)?.[0] as Issue['severity']);
      if (!known.includes(n) || !severity || cells.length < 3) throw new Error(`Cannot read the remark: ${line}`);
      return { n, severity, note: cells.slice(kind === 'reader' ? 1 : 2).join(' | ') };
    });
}

// A second try, for an answer in the wrong form.
async function attempt<T>(ask: Ask, step: string, text: string, read: (answer: string) => T): Promise<T> {
  try {
    return read(await ask(step, text));
  } catch (error) {
    console.error(`${step}: ${error instanceof Error ? error.message : error} Trying once more.`);
    return read(await ask(step, text));
  }
}

// Remembers the answers, so that a run that failed late goes on from where it stopped.
export function remember(
  ask: Ask,
  load: (key: string) => string | undefined,
  save: (key: string, a: string) => void,
): Ask {
  const used = new Set<string>();
  return async (step, text) => {
    const key = `${step}-${Bun.hash(text).toString(36)}`;
    // The same question asked twice in one run means that the first answer was of no use.
    const known = used.has(key) ? undefined : load(key);
    used.add(key);
    if (known !== undefined) return known;
    const answer = await ask(step, text);
    save(key, answer);
    return answer;
  };
}

export async function translateChapter({ about, names, source }: Input, ask: Ask): Promise<Result> {
  const brief = await ask('brief', prompt.brief(about, toXml(source)));
  const notes: string[] = [];
  const draft: Paragraph[] = [];
  const parts = split(source);
  for (const part of parts) {
    const text = prompt.translate({ about, brief, names, before: toXml(draft.slice(-4)), source: toXml(part) });
    const done = await attempt(ask, 'translate', text, (answer) => ({
      notes: between(answer, 'notes'),
      list: parse(
        answer,
        part.map((p) => p.n),
      ),
    }));
    notes.push(done.notes);
    draft.push(...done.list);
  }
  const of = (list: Paragraph[], part: Paragraph[]) => list.filter((p) => part.some((s) => s.n === p.n));
  const polished = await Promise.all(
    parts.map((part) =>
      attempt(ask, 'polish', prompt.polish({ brief, names, source: toXml(part), draft: toXml(of(draft, part)) }), (a) =>
        parse(
          a,
          part.map((p) => p.n),
        ),
      ),
    ),
  );
  let text = polished.flat();
  const known = source.map((p) => p.n);
  const checkMeaning = async (list: Paragraph[]) =>
    (
      await Promise.all(
        parts.map((part) => {
          const own = of(list, part);
          if (!own.length) return [];
          return attempt(ask, 'meaning', prompt.meaning(toXml(of(part, own)), toXml(own)), (a) =>
            parseIssues(a, known, 'meaning'),
          );
        }),
      )
    ).flat();
  const [wrong, unclear] = await Promise.all([
    checkMeaning(text),
    attempt(ask, 'reader', prompt.reader(toXml(text)), (a) => parseIssues(a, known, 'reader')),
  ]);
  const issues = [...wrong, ...unclear];
  // Every remark is repaired once; what is then still serious, once more.
  let open = issues;
  for (let round = 0; round < 2; round++) {
    const now = round ? open.filter((i) => i.severity !== 'minor') : open;
    const bad = known.filter((n) => now.some((i) => i.n === n));
    if (!bad.length) break;
    const items = bad
      .map((n) => {
        const own = now.filter((i) => i.n === n).map((i) => `- ${i.note}`);
        const at = (list: Paragraph[]) => list.find((p) => p.n === n)?.text;
        return `<item n="${n}">\n<source>${at(source)}</source>\n<current>${at(text)}</current>\n<issues>\n${own.join('\n')}\n</issues>\n</item>`;
      })
      .join('\n\n');
    const fixed = await attempt(ask, 'repair', prompt.repair({ brief, names, items }), (a) => parse(a, bad));
    text = text.map((p) => fixed.find((f) => f.n === p.n) ?? p);
    // Only what was rewritten is compared again.
    open = [...open.filter((i) => !bad.includes(i.n)), ...(await checkMeaning(fixed))];
  }
  return { brief, notes: notes.join('\n\n'), draft, text, issues, open };
}

// Markdown opens «_» only at the start of a word: a prefix before it («بـ_جسده_») goes inside («_بجسده_»).
export const wholeWords = (text: string) =>
  text.replace(
    /([\p{L}\p{M}ـ]*)_([^_\n]+)_([\p{L}\p{M}]*)/gu,
    (_, before: string, inside: string, after: string) => `_${before.replace(/ـ+$/, '')}${inside}${after}_`,
  );

const isBreak = (text: string) => SCENE_BREAK.test(text.replaceAll('\\', ''));
const isNumber = (text: string) => /^(?:[IVXLC]+|\d+)\.?$/.test(text.trim());
const CHAPTER = /^(?:chapter|part|book|stave|section|глава|часть|kapitel|chapitre|partie|livre)(?!\p{L})/iu;
// A number, or a short line that is in capitals, starts as a chapter does, or does not end as a sentence does.
const isHeading = (text: string) => {
  const line = text.trim();
  if (isNumber(line)) return true;
  const capitals = /\p{L}/u.test(line) && line === line.toUpperCase() && !/^[—–\-"“«]/.test(line);
  return words(line) <= 12 && (capitals || CHAPTER.test(line) || (words(line) <= 8 && !/[.!?…:;,»"”]$/.test(line)));
};

// Puts back what the outline of the chapter kept: headings and breaks between scenes. A heading that the source has too
// was translated with it: its new wording stays, with the mark of the old one. `old` are headings with the old wording.
export function withMarks(
  text: Paragraph[],
  source: Paragraph[],
  marks: Mark[],
  breaks: number[],
): { text: Paragraph[]; breaks: number[]; old: string[]; footnotes: Mark[] } {
  const out = text.map((p) => ({ ...p }));
  const allBreaks = [...breaks];
  const old: string[] = [];
  const used = new Set<number>();
  const last = new Map<number, number>(); // where the last heading after a paragraph went
  for (const { after, text: mark } of marks.filter((m) => !m.text.startsWith('[^'))) {
    const at = after ?? 0;
    const next = source.find((p) => p.n > at && !used.has(p.n));
    if (isBreak(mark)) {
      const following = source.find((p) => p.n > at)?.n ?? Number.POSITIVE_INFINITY;
      if (at && !breaks.some((b) => b > at && b < following)) allBreaks.push(at + 0.5);
      continue;
    }
    const own = next && isHeading(next.text) && out.find((p) => p.n === next.n);
    if (own) {
      used.add(own.n);
      last.set(at, own.n);
      const [, hashes, bold] = mark.match(/^(?:(#{1,4} )|(\*\*))/) ?? [];
      own.text = isNumber(next.text) ? mark : bold ? `**${own.text}**` : `${hashes ?? ''}${own.text}`;
      continue;
    }
    // Several headings in one place keep their order, also after one that the source has.
    const n = (last.get(at) ?? at) + 0.6;
    const place = out.findIndex((p) => p.n > n);
    out.splice(place < 0 ? out.length : place, 0, { n, text: mark });
    old.push(mark);
  }
  const footnotes = marks.filter((m) => m.text.startsWith('[^'));
  return { text: out, breaks: allBreaks.sort((a, b) => a - b), old, footnotes };
}

// The chapter as Markdown. A break between scenes is not translated, so it is put back from its place in the source.
export const toMarkdown = (text: Paragraph[], breaks: number[]) =>
  text
    .flatMap((p, i) => {
      const before = text[i - 1];
      const broken = before && breaks.some((b) => b > before.n && b < p.n);
      return [...(broken ? ['* * *'] : []), wholeWords(p.text)];
    })
    .join('\n\n');

// The default system prompt and the user's settings would add about 6,000 tokens to every call.
const COMMAND = [
  ...['claude', '-p', '--system-prompt', 'أنت كاتب ومترجم أدبي عربي.', '--tools', '', '--output-format', 'json'],
  ...['--setting-sources', '', '--strict-mcp-config', '--no-session-persistence'],
];

export type Usage = { step: string; cost: number; ms: number; output: number };

// Every prompt is new, so a prompt cache is written and never read. For a plan it is the one-hour cache, which costs
// twice the input price. An API key would take the place of the plan without a word, so it is used only when asked for.
export function environment(apiKey: boolean, env: Record<string, string | undefined> = process.env) {
  if (apiKey && !env.ANTHROPIC_API_KEY) throw new Error('--api-key needs ANTHROPIC_API_KEY in the environment.');
  return { ...env, DISABLE_PROMPT_CACHING: '1', ANTHROPIC_API_KEY: apiKey ? env.ANTHROPIC_API_KEY : undefined };
}

// Asks Claude in an empty folder and without tools, so that it sees nothing but the prompt.
export function claude(model: string, usage: Usage[], apiKey = false): Ask {
  const env = environment(apiKey);
  return async (step, text) => {
    const cwd = mkdtempSync(join(tmpdir(), 'qs-translate-'));
    try {
      const child = Bun.spawn(COMMAND.concat('--model', model), {
        cwd,
        env,
        stdin: new Blob([text]),
        stdout: 'pipe',
        stderr: 'pipe',
      });
      const [out, err] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()]);
      if ((await child.exited) !== 0) throw new Error(`claude failed: ${(err || out).slice(0, 400)}`);
      const answer = JSON.parse(out);
      if (answer.is_error || typeof answer.result !== 'string') throw new Error(`claude failed: ${out.slice(0, 400)}`);
      usage.push({
        step,
        cost: answer.total_cost_usd,
        ms: answer.duration_ms,
        output: answer.usage?.output_tokens ?? 0,
      });
      return answer.result;
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  };
}
