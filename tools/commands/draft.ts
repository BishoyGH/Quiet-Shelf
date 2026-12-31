// qs draft <slug>...: everything between the queue and the owner's reading, without a session having to look at it:
// fetch the source, translate each missing chapter, save it, match it with the source and check it.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { eq } from 'drizzle-orm';
import { messageOf } from '../../src/db/client';
import { alignments, chapterOutlines, chapters, glossary, works } from '../../src/db/schema';
import { missingChapters } from '../review/published';
import { type Fetcher, fetchUrl } from '../source/fetch';
import { isElsewhere, newClaim } from '../store/claims';
import { type Ask, claude, type Usage } from '../translate/run';
import { chapter } from './chapter';
import { check } from './check';
import { currentSession, dataOption, requireWork, withDb } from './shared';
import { alignCommand, SOURCES, source } from './source';
import { FOLDER, type Prepared, prepare, translateTo, wordsOf } from './translate';

const USE = 'Use: qs draft <slug>... [--plan] [--chapter N] [--api-key]';
// Dollars at list price for 1,000 words of the original, measured on agafya (3,107 words, 2026-12-31).
const RATE = 0.55;
const CHECK_RATE = 0.6; // one independent check of every paragraph (`bun run session verify`)
const AT_ONCE = 3; // works

export async function draft(
  argv: string[],
  makeAsk?: (usage: Usage[]) => Ask,
  get: Fetcher = fetchUrl,
): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dataOption,
      plan: { type: 'boolean' },
      chapter: { type: 'string' },
      model: { type: 'string', default: 'opus' },
      dir: { type: 'string', default: SOURCES },
      out: { type: 'string', default: FOLDER },
      'api-key': { type: 'boolean' },
    },
  });
  const slugs = [...new Set(positionals)];
  const only = values.chapter === undefined ? undefined : Number(values.chapter);
  if (!slugs.length || (only !== undefined && (!Number.isInteger(only) || only < 1 || slugs.length > 1)))
    throw new Error(USE);
  // The owner may run this in a terminal, outside a Claude session. That text has an ID of its own.
  const session = ['--session', currentSession() ?? `terminal-${Bun.randomUUIDv7()}`];
  // A typing error in the last work stops all of it, before anything is paid for.
  const missing = await withDb(values.data, async (db) => {
    for (const slug of slugs) await requireWork(db, slug);
    return missingChapters(db);
  });
  const ask = makeAsk ?? ((usage: Usage[]) => claude(values.model, usage, values['api-key']));
  const at = ['--data', values.data];
  const dir = ['--dir', values.dir];
  let stopped = '';
  const planned: number[] = []; // the words of each work in the plan
  let failed = 0;

  const fetched = async (slug: string) => {
    const status = await source(['status', slug, ...dir, ...at]);
    if (!status.includes(': ok')) await source(['fetch', slug, ...dir, ...at], get);
  };

  // What was left to settle, for a session that did not start the translation itself.
  const reportFile = (slug: string) => join(values.out, slug, 'report.txt');
  const lastReport = (slug: string) =>
    existsSync(reportFile(slug)) ? ['Report of the translation:', readFileSync(reportFile(slug), 'utf8').trim()] : [];

  const match = async (slug: string, n: string) => {
    const aligned = await alignCommand([slug, n, '--save', ...dir, ...session, ...at]);
    return aligned.includes('No gaps.') ? [] : [`  chapter ${n}: ${aligned.split('\n').slice(1).join('\n  ')}`];
  };
  // Chapters that a run saved, and then stopped before they were matched with the source.
  const unmatched = (slug: string) =>
    withDb(values.data, async (db) => {
      const matched = await db.select().from(alignments).where(eq(alignments.work, slug)).all();
      const outlines = await db.select().from(chapterOutlines).where(eq(chapterOutlines.work, slug)).all();
      const saved = await db.select().from(chapters).where(eq(chapters.work, slug)).all();
      return saved
        .map((c) => c.number)
        .filter((n) => outlines.some((o) => o.number === n) && !matched.some((a) => a.chapter === n));
    });

  const one = async (slug: string): Promise<string> => {
    const lines: string[] = [];
    try {
      const numbers = (missing.get(slug) ?? []).filter((n) => only === undefined || n === only);
      const late = values.plan ? [] : await unmatched(slug);
      if (numbers.length || late.length) await fetched(slug);
      for (const n of late) lines.push(...(await match(slug, `${n}`)));
      if (!numbers.length) return [`${slug}: nothing to translate.`, ...lines, ...lastReport(slug)].join('\n');
      const inputs = await withDb(values.data, (db) =>
        Promise.all(numbers.map((n) => prepare(db, slug, n, { dir: values.dir }))),
      );
      if (values.plan) {
        planned.push(inputs.reduce((sum, i) => sum + wordsOf(i), 0));
        return planOf(values.data, slug, inputs);
      }
      await withDb(values.data, async (db) => {
        const { translatingSince: claim } = await requireWork(db, slug);
        if (claim && isElsewhere(claim, values.data))
          throw new Error(`Another worktree is translating it (${claim}). If not, \`qs queue stop ${slug}\` first.`);
        if (!claim)
          await db
            .update(works)
            .set({ translatingSince: newClaim(values.data) })
            .where(eq(works.slug, slug))
            .run();
      });
      let cost = 0;
      for (const input of inputs) {
        if (stopped) throw new Error(stopped);
        const done = await translateTo(values.out, input, ask);
        cost += done.cost;
        const n = `${input.number}`;
        const left = done.todo.map((t) => `  chapter ${n}: ${t}`);
        if (input.note) left.push(`  chapter ${n}: the reader may need a note about: ${input.note}`);
        lines.push(...left);
        // Before the text is saved: after that the chapter is no longer missing, and the next run passes it by.
        if (left.length) appendFileSync(reportFile(slug), `${left.join('\n')}\n`);
        await chapter(['put', slug, n, '--file', done.file, ...session, ...at]);
        done.forget();
        console.error(`${slug} chapter ${n}: saved, $${done.cost.toFixed(2)}.`);
        lines.push(...(await match(slug, n)));
      }
      // Dead links are looked for once, in the check before the approval.
      const checked = await check([slug, '--no-links', ...dir, ...at]).catch(messageOf);
      lines.push(...checked.split('\n').map((l) => `  ${l}`));
      return [
        `${slug}: ${inputs.length} chapters translated and saved, $${cost.toFixed(2)} at list price.`,
        ...lines,
      ].join('\n');
    } catch (error) {
      const why = messageOf(error);
      failed++;
      // A limit of the plan or a lost sign-in stops the other works too.
      if (why.startsWith('claude failed')) stopped = 'not started, because Claude failed in another chapter.';
      process.exitCode = 1;
      return [`${slug}: STOPPED: ${why} Run the same command again: it goes on from here.`, ...lines].join('\n');
    }
  };

  const reports: string[] = [];
  const waiting = slugs.map((slug, i) => ({ slug, i }));
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let next = waiting.shift(); next; next = waiting.shift()) reports[next.i] = await one(next.slug);
    }),
  );
  if (values.plan && slugs.length > 1) {
    const total = planned.reduce((sum, n) => sum + n, 0);
    reports.push(
      `Total: ${planned.length} works, ${total.toLocaleString('en-US')} words, about ${dollars(total, RATE + CHECK_RATE)} at list price.${failed ? ` NOT COUNTED: ${failed} works that stopped, see above.` : ''}`,
    );
  }
  return reports.join('\n');
}

const dollars = (words: number, rate: number) => `$${((words / 1000) * rate).toFixed(2)}`;

// What a session has to settle before the translation, because the translator uses it as it is.
async function planOf(data: string, slug: string, inputs: Prepared[]): Promise<string> {
  return withDb(data, async (d) => {
    const total = inputs.reduce((sum, i) => sum + wordsOf(i), 0);
    const outlines = await d.select().from(chapterOutlines).where(eq(chapterOutlines.work, slug)).all();
    const used = new Set(inputs.flatMap((i) => i.names.split('\n').filter(Boolean)));
    const ids = new Map(
      (await d.select().from(glossary).all())
        .filter((g) => !g.work || g.work === slug)
        .flatMap((g) => [g.english, g.originalForm].filter(Boolean).map((form) => [`${form} = ${g.arabic}`, g.id])),
    );
    return [
      `${slug}: ${inputs.length} chapters, ${total.toLocaleString('en-US')} words, about ${dollars(total, RATE + CHECK_RATE)} at list price: ${dollars(total, RATE)} for the translation and ${dollars(total, CHECK_RATE)} for one check.`,
      ...outlines
        .filter((o) => inputs.some((i) => i.number === o.number))
        .map((o) => `  title ${o.number}: ${o.title}`),
      ...[...used].map((name) => `  name: ${name} (${ids.get(name) ?? '?'})`),
      ...(inputs[0].unknown.length ? [`  names without an original form: ${inputs[0].unknown.join('; ')}`] : []),
    ].join('\n');
  });
}
