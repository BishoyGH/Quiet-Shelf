// qs translate: translates a chapter from its original with the steps in tools/translate/. It writes to a folder,
// never to the database, and gives the translator nothing of the text that is there now.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { and, eq, isNull, or } from 'drizzle-orm';
import { alignments, chapterOutlines, glossary, sources } from '../../src/db/schema';
import { hashText } from '../db/hash';
import { furniture, SCENE_BREAK } from '../source/align';
import { readSource, toParagraphs } from '../source/fetch';
import { claude, remember, toMarkdown, translateChapter, type Usage } from '../translate/run';
import { dbOption, paragraphRange, requireWork, withDb } from './shared';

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
const FOLDER = 'data/translations'; // git-ignored

export async function translate(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dbOption,
      from: text,
      to: text,
      model: { ...text, default: 'opus' },
      out: { ...text, default: FOLDER },
    },
  });
  const [slug, n] = positionals;
  const number = Number(n);
  if (!Number.isInteger(number) || number < 1) throw new Error('Use: qs translate <slug> <chapter>');
  const input = withDb(values.db, (db) => {
    const work = requireWork(db, slug);
    const original = db
      .select()
      .from(sources)
      .where(and(eq(sources.work, work.slug), eq(sources.role, 'original')))
      .get();
    if (!original) throw new Error(`${work.slug} has no original source.`);
    const file = `data/sources/${work.slug}/original.txt`;
    if (!existsSync(file)) throw new Error(`Fetch the source first: qs source fetch ${work.slug}`);
    const raw = readSource(file);
    if (hashText(raw) !== original.textHash)
      throw new Error(`${file} is not the recorded source. Fetch it again: qs source fetch ${work.slug}`);
    const all = toParagraphs(raw);
    // Without --from and --to, the range that the chapter was aligned with: its numbers only, not its text.
    const aligned = db
      .select()
      .from(alignments)
      .where(and(eq(alignments.work, work.slug), eq(alignments.chapter, number), eq(alignments.sourceId, original.id)))
      .all()
      .flatMap((a) => {
        if (a.sourceHash !== original.textHash)
          throw new Error('The source changed after the chapter was aligned with it: align it again.');
        return a.sourceParagraphs;
      });
    // A chapter whose old text was removed has an outline instead.
    const outline = db
      .select()
      .from(chapterOutlines)
      .where(and(eq(chapterOutlines.work, work.slug), eq(chapterOutlines.number, number)))
      .get();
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
    const entries = db
      .select()
      .from(glossary)
      .where(or(eq(glossary.work, work.slug), isNull(glossary.work)))
      .all()
      .map((g) => ({ ...g, form: original.language === 'en' ? g.english : (g.originalForm ?? '') }));
    const own = new Set(entries.filter((g) => g.work).map((g) => g.form));
    const named = entries.filter((g) => /^\p{Lu}/u.test(g.form) && (g.work || !own.has(g.form)));
    const names = named
      .filter((g) => whole.includes(g.form) || parts(g.form).some((w) => inSource.has(w)))
      .map((g) => `${g.form} = ${g.arabic}`)
      .join('\n');
    const unknown = entries.filter((g) => g.work && !g.form && /^\p{Lu}/u.test(g.english)).map((g) => g.english);
    if (unknown.length)
      console.error(`Not given to the translator, no original form in the glossary: ${unknown.join('; ')}`);
    const about = `${work.original}، ${work.bylineOriginal}، ${work.year}`;
    const breaks = all.flatMap((t, i) => (SCENE_BREAK.test(t.trim()) ? [i + 1] : []));
    return { slug: work.slug, about, names, source, breaks };
  });
  const usage: Usage[] = [];
  const folder = join(values.out, input.slug);
  const steps = join(folder, `steps-${number}`);
  mkdirSync(steps, { recursive: true });
  const ask = remember(
    claude(values.model, usage),
    (key) => (existsSync(join(steps, key)) ? readFileSync(join(steps, key), 'utf8') : undefined),
    (key, answer) => writeFileSync(join(steps, key), answer),
  );
  const result = await translateChapter(input, ask);
  const name = join(folder, `chapter-${String(number).padStart(2, '0')}`);
  writeFileSync(`${name}.md`, `${toMarkdown(result.text, input.breaks)}\n`);
  writeFileSync(
    `${name}.json`,
    `${JSON.stringify({ ...result, names: input.names, source: input.source, usage }, null, 2)}\n`,
  );
  rmSync(steps, { recursive: true }); // only a run that failed needs them
  const cost = usage.reduce((sum, u) => sum + u.cost, 0);
  const left = result.open.filter((i) => i.severity !== 'minor');
  return [
    `${name}.md: ${result.text.length} paragraphs, ${usage.length} calls, $${cost.toFixed(2)} at list price.`,
    `${result.issues.length} remarks, repaired. ${left.length ? `Still open: ${left.map((i) => `${i.n} (${i.severity})`).join(', ')}` : 'No serious one is open.'}`,
  ].join('\n');
}
