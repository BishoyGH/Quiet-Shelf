// qs translate: translates a chapter from its original with the steps in tools/translate/. It writes to a folder,
// never to the text of the work, and gives the translator nothing of the text that is there now.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { and, eq, isNull, or } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import { alignments, glossary, sources } from '../../src/db/schema';
import { furniture, SCENE_BREAK } from '../source/align';
import { readSource, toParagraphs } from '../source/fetch';
import { hashText } from '../store/hash';
import {
  type Ask,
  claude,
  remember,
  toMarkdown,
  translateChapter,
  type Usage,
  withMarks,
  words,
} from '../translate/run';
import { dataOption, outlineFor, paragraphRange, requireWork, withDb } from './shared';
import { SOURCES } from './source';

const text = { type: 'string' } as const;
// Words that start many names and sentences: they do not show that a name is in the text.
const COMMON = new Set([
  'The',
  'And',
  'But',
  'For',
  'Der',
  'Die',
  'Das',
  'Les',
  'Une',
  'Den',
  'Det',
  'Mrs',
  'Miss',
  'Sir',
]);
export const FOLDER = 'data/translations'; // git-ignored

// What the translator is given for a chapter.
export async function prepare(
  db: Db,
  slug: string | undefined,
  number: number,
  values: { from?: string; to?: string; dir?: string } = {},
) {
  const work = await requireWork(db, slug);
  const original = await db
    .select()
    .from(sources)
    .where(and(eq(sources.work, work.slug), eq(sources.role, 'original')))
    .get();
  if (!original) throw new Error(`${work.slug} has no original source.`);
  const file = join(values.dir ?? SOURCES, work.slug, 'original.txt');
  if (!existsSync(file)) throw new Error(`Fetch the source first: qs source fetch ${work.slug}`);
  const raw = readSource(file);
  if (hashText(raw) !== original.textHash)
    throw new Error(`${file} is not the recorded source. Fetch it again: qs source fetch ${work.slug}`);
  const all = toParagraphs(raw);
  // Without --from and --to, the range that the chapter was aligned with: its numbers only, not its text.
  const aligned = (
    await db
      .select()
      .from(alignments)
      .where(and(eq(alignments.work, work.slug), eq(alignments.chapter, number), eq(alignments.sourceId, original.id)))
      .all()
  ).flatMap((a) => {
    if (a.sourceHash !== original.textHash)
      throw new Error('The source changed after the chapter was aligned with it: align it again.');
    return a.sourceParagraphs;
  });
  // A chapter whose old text was removed has an outline instead.
  const given = values.from !== undefined && values.to !== undefined;
  const outline = given ? undefined : await outlineFor(db, work.slug, number, original.textHash);
  if (!aligned.length && outline) aligned.push(outline.sourceFrom, outline.sourceTo);
  const skipped = new Set(outline?.skips.map((x) => x.paragraph));
  if (!aligned.length && (!values.from || !values.to)) throw new Error('Give the source range: --from N --to N.');
  const [from, to] = paragraphRange(
    { from: values.from ?? `${Math.min(...aligned)}`, to: values.to ?? `${Math.max(...aligned)}` },
    all.length,
  );
  const source = all
    .map((t, i) => ({ n: i + 1, text: t }))
    .slice(from - 1, to)
    .filter((p) => !furniture('source', p.text) && !skipped.has(p.n));
  const whole = source.map((p) => p.text).join('\n');
  // Names only: a phrase in the glossary was worded for the old text. A surname alone is enough for a full name.
  const parts = (t: string) => (t.match(/\p{Lu}[\p{L}\p{M}'’-]{2,}/gu) ?? []).filter((w) => !COMMON.has(w));
  const inSource = new Set(parts(whole));
  const entries = (
    await db
      .select()
      .from(glossary)
      .where(or(eq(glossary.work, work.slug), isNull(glossary.work)))
      .all()
  ).map((g) => ({ ...g, form: original.language === 'en' ? g.english : (g.originalForm ?? '') }));
  const own = new Set(entries.filter((g) => g.work).map((g) => g.form));
  const named = entries.filter((g) => /^\p{Lu}/u.test(g.form) && (g.work || !own.has(g.form)));
  const names = named
    .filter((g) => whole.includes(g.form) || parts(g.form).some((w) => inSource.has(w)))
    .map((g) => `${g.form} = ${g.arabic}`)
    .join('\n');
  const unknown = entries.filter((g) => g.work && !g.form && /^\p{Lu}/u.test(g.english)).map((g) => g.english);
  const about = `${work.original}، ${work.bylineOriginal}، ${work.year}`;
  const breaks = all.flatMap((t, i) => (SCENE_BREAK.test(t.trim()) ? [i + 1] : []));
  return {
    slug: work.slug,
    number,
    about,
    names,
    source,
    breaks,
    marks: outline?.marks ?? [],
    note: outline?.note,
    unknown,
  };
}

export type Prepared = Awaited<ReturnType<typeof prepare>>;
export const wordsOf = (input: Prepared) => words(input.source.map((p) => p.text).join(' '));

// Translates the chapter into `out`. `todo` is what a person or a session still has to look at.
export async function translateTo(out: string, input: Prepared, makeAsk: (usage: Usage[]) => Ask) {
  if (input.unknown.length)
    console.error(`Not given to the translator, no original form in the glossary: ${input.unknown.join('; ')}`);
  const usage: Usage[] = [];
  const folder = join(out, input.slug);
  const steps = join(folder, `steps-${input.number}`);
  mkdirSync(steps, { recursive: true });
  const ask = remember(
    makeAsk(usage),
    (key) => (existsSync(join(steps, key)) ? readFileSync(join(steps, key), 'utf8') : undefined),
    (key, answer) => writeFileSync(join(steps, key), answer),
  );
  const result = await translateChapter(input, ask);
  const name = join(folder, `chapter-${String(input.number).padStart(2, '0')}`);
  const marked = withMarks(result.text, input.source, input.marks, input.breaks);
  writeFileSync(`${name}.md`, `${toMarkdown(marked.text, marked.breaks)}\n`);
  writeFileSync(
    `${name}.json`,
    `${JSON.stringify({ ...result, names: input.names, source: input.source, usage }, null, 2)}\n`,
  );
  return {
    file: `${name}.md`,
    // Only a run that failed needs the answers of its steps. To call when the text is safe.
    forget: () => rmSync(steps, { recursive: true }),
    paragraphs: result.text.length,
    calls: usage.length,
    cost: usage.reduce((sum, u) => sum + u.cost, 0),
    remarks: result.issues.length,
    todo: [
      ...result.open
        .filter((i) => i.severity !== 'minor')
        .map((i) => `source ${i.n}: a ${i.severity} remark is still open: ${i.note}`),
      ...marked.old.map((t) => `heading with its old wording (look for a second one beside it): ${t}`),
      ...marked.footnotes.map(
        (f) =>
          `footnote ${f.text.slice(0, f.text.indexOf(']') + 1)} belongs to source ${f.after}: write it from the original`,
      ),
    ],
  };
}

export async function translate(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dataOption,
      from: text,
      to: text,
      model: { ...text, default: 'opus' },
      out: { ...text, default: FOLDER },
      'api-key': { type: 'boolean' },
    },
  });
  const [slug, n] = positionals;
  const number = Number(n);
  if (!Number.isInteger(number) || number < 1) throw new Error('Use: qs translate <slug> <chapter>');
  const input = await withDb(values.data, (db) => prepare(db, slug, number, values));
  const done = await translateTo(values.out, input, (usage) => claude(values.model, usage, values['api-key']));
  done.forget();
  return [
    `${done.file}: ${done.paragraphs} paragraphs, ${done.calls} calls, $${done.cost.toFixed(2)} at list price.`,
    `${done.remarks} remarks, repaired.`,
    ...done.todo,
  ].join('\n');
}
