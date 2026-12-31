// qs status [<slug> | <batch>], qs audit
import { parseArgs } from 'node:util';
import type { Db } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { allApproved, missingChapters } from '../review/published';
import { checkProblems, loadRecords, STATES, type State, stateOf } from '../review/state';
import { dataOption, requireWork, withDb } from './shared';

type Work = typeof s.works.$inferSelect;
type ChapterStatus = { number: number; title: string; words: number; state: State; problems: string[] };
type WorkStatus = { work: Work; chapters: ChapterStatus[]; missing: number };

const NO_BATCH = 'none';
const inReadingOrder = (a: { position: number }, b: { position: number }) => a.position - b.position;

export async function statusOf(db: Db, works: Work[]): Promise<WorkStatus[]> {
  const missing = await missingChapters(db);
  const records = await loadRecords(db);
  return [...works].sort(inReadingOrder).map((work) => ({
    work,
    missing: missing.get(work.slug)?.length ?? 0,
    chapters: [...(records.get(work.slug)?.values() ?? [])]
      .sort((a, b) => inReadingOrder(a.chapter, b.chapter))
      .map((r) => {
        const c = r.chapter;
        const words = c.body.match(/\S+/g)?.length ?? 0;
        return { number: c.number, title: c.title, words, state: stateOf(r), problems: checkProblems(r) };
      }),
  }));
}

export const approvedWorks = (all: WorkStatus[]) =>
  all.filter((w) => !w.missing && allApproved(w.chapters.map((c) => c.state)));

export function pick<T>(from: T[], count: number, random = Math.random): T[] {
  const left = [...from];
  return Array.from({ length: Math.min(count, left.length) }, () =>
    left.splice(Math.floor(random() * left.length), 1),
  ).flat();
}

// Columns padded to the same width. Arabic would upset the alignment, so it only goes into the last one.
export function table(head: string[], rows: (string | number)[][]): string {
  const cells = [head, ...rows.map((r) => r.map((c) => (typeof c === 'number' ? c.toLocaleString('en-US') : c)))];
  const widths = head.map((_, i) => Math.max(...cells.map((r) => r[i].length)));
  const right = head.map((_, i) => typeof rows[0]?.[i] === 'number');
  return cells
    .map((r) =>
      r
        .map((c, i) => (right[i] ? c.padStart(widths[i]) : c.padEnd(widths[i])))
        .join('  ')
        .trimEnd(),
    )
    .join('\n');
}

const sum = (xs: number[]) => xs.reduce((n, x) => n + x, 0);
// Chapters still to translate, then those with a text.
const counts = (works: WorkStatus[]) => {
  const chapters = works.flatMap((w) => w.chapters);
  return [
    sum(works.map((w) => w.missing)),
    chapters.length,
    sum(chapters.map((c) => c.words)),
    ...STATES.map((state) => chapters.filter((c) => c.state === state).length),
  ];
};

export async function status(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: dataOption });
  const [which] = positionals;
  if (positionals.length > 1) throw new Error('Use: qs status [<slug> | <batch>]');
  return withDb(values.data, async (db) => {
    const works = await db.select().from(s.works).all();
    if (which && !/^B\d\d$/.test(which) && which !== NO_BATCH) {
      const [{ work, chapters, missing }] = await statusOf(db, [await requireWork(db, which)]);
      const rows = chapters.map((c) => [`${c.number}`, c.words, c.state, c.problems.join(', ') || '-', c.title]);
      return [
        `${work.slug}: batch ${work.batch ?? NO_BATCH}.`,
        rows.length ? table(['chapter', 'words', 'state', 'checks', 'title'], rows) : 'It has no text.',
        ...(missing ? [`Still to translate: ${missing} chapters (qs chapter outline ${work.slug} <n>).`] : []),
      ].join('\n');
    }
    const chosen = which ? works.filter((w) => (w.batch ?? NO_BATCH) === which) : works;
    if (!chosen.length) throw new Error(which ? `No work in batch ${which}.` : 'There are no works.');
    const all = await statusOf(db, chosen);
    const total = counts(all);
    if (which) {
      const sources = await db.select().from(s.sources).all();
      const languages = (slug: string) => {
        const of = (role: string) => sources.find((x) => x.work === slug && x.role === role)?.language;
        return [of('original') ?? '?', of('relay')].filter(Boolean).join(' via ');
      };
      return table(
        ['work', 'to translate', 'chapters', 'words', ...STATES, 'language'],
        [
          ...all.map(({ work, ...rest }) => [work.slug, ...counts([{ work, ...rest }]), languages(work.slug)]),
          ['total', ...total, ''],
        ],
      );
    }
    const batches = [...new Set(all.map((w) => w.work.batch ?? NO_BATCH))].sort();
    return table(
      ['batch', 'works', 'published', 'to translate', 'chapters', 'words', ...STATES],
      [
        ...batches.map((b) => {
          const own = all.filter((w) => (w.work.batch ?? NO_BATCH) === b);
          return [b, own.length, approvedWorks(own).length, ...counts(own)];
        }),
        ['total', all.length, approvedWorks(all).length, ...total],
      ],
    );
  });
}

export async function audit(argv: string[]): Promise<string> {
  const { values } = parseArgs({ args: argv, options: { ...dataOption, count: { type: 'string', default: '5' } } });
  const count = Number(values.count);
  if (!Number.isInteger(count) || count < 1) throw new Error('--count must be a whole number from 1.');
  return withDb(values.data, async (db) => {
    const published = approvedWorks(await statusOf(db, await db.select().from(s.works).all()));
    if (!published.length) return 'Nothing to audit: no work has all its chapters approved.';
    const chosen = pick(published, count);
    return [
      `Read these ${chosen.length} of ${published.length} approved works again, blind, each in a fresh session:`,
      table(
        ['work', 'batch', 'chapters', 'words'],
        chosen.map(({ work, chapters }) => [
          work.slug,
          work.batch ?? NO_BATCH,
          chapters.length,
          sum(chapters.map((c) => c.words)),
        ]),
      ),
    ].join('\n');
  });
}
