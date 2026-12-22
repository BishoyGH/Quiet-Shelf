// qs source fetch|record|status, qs align
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { and, eq } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import { alignments, chapters, sources } from '../../src/db/schema';
import { hashText } from '../db/hash';
import { AUTO_REASON, align, gaps, isExplained, isGap } from '../source/align';
import { type Fetcher, fetchSource, fetchUrl, readSource, toParagraphs } from '../source/fetch';
import { assertReadable, clearChecks, dbOption, readUtf8, requireWork, withDb } from './shared';

export const SOURCES = 'data/sources';
const text = { type: 'string' } as const;
export const sourceFile = (slug: string, role: string) => join(SOURCES, slug, `${role}.txt`);

function findSource(db: Db, slug: string | undefined, role: string) {
  const work = requireWork(db, slug);
  const row = db
    .select()
    .from(sources)
    .where(and(eq(sources.work, work.slug), eq(sources.role, role as 'original' | 'relay')))
    .get();
  if (!row) throw new Error(`${work.slug} has no ${role} source. Add one with \`qs work set\`.`);
  return { work, row };
}

export async function source(argv: string[], get: Fetcher = fetchUrl): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, role: text, accept: { type: 'boolean' }, dir: text },
  });
  const [action, slug] = positionals;
  const role = values.role ?? 'original';
  if (action !== 'fetch' && action !== 'record' && action !== 'status')
    throw new Error('Use: qs source fetch|record|status <slug> [--role original|relay] [--accept]');
  const dir = values.dir ?? SOURCES;
  const file = join(dir, slug ?? '', `${role}.txt`);
  const { row } = withDb(values.db, (db) => findSource(db, slug, role));

  if (action === 'status') {
    if (!existsSync(file)) return `${slug} ${role}: not fetched (${row.url}).`;
    const now = hashText(readSource(file));
    if (!row.textHash) return `${slug} ${role}: fetched, hash not recorded yet (${now.slice(0, 12)}).`;
    return now === row.textHash
      ? `${slug} ${role}: ok (${now.slice(0, 12)}).`
      : `${slug} ${role}: the stored text differs from the recorded hash.`;
  }

  // `record` takes a text saved by hand, for a source that cannot be fetched (a PDF).
  if (action === 'record' && !existsSync(file)) throw new Error(`Save the text as ${file} first.`);
  const body = action === 'record' ? readUtf8(file) : `${(await fetchSource(row.url, get)).join('\n\n')}\n`;
  const hash = hashText(body);
  if (row.textHash && row.textHash !== hash && !values.accept) {
    throw new Error(
      `${slug} ${role}: the source CHANGED since it was recorded (${row.textHash.slice(0, 12)} → ${hash.slice(0, 12)}). Nothing was written. Look at ${row.url}, then run again with --accept.`,
    );
  }
  if (action === 'fetch') {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, body);
  }
  if (row.textHash !== hash)
    withDb(values.db, (db) =>
      db.$client.transaction(() => {
        db.update(sources).set({ textHash: hash }).where(eq(sources.id, row.id)).run();
        clearChecks(db, row.work); // they looked at the old source
      })(),
    );
  const count = toParagraphs(body).length;
  return `${action === 'fetch' ? 'Saved' : 'Recorded'} ${file}: ${count} paragraphs (${hash.slice(0, 12)})${row.textHash === hash ? ', unchanged' : row.textHash ? ', change accepted' : ''}.`;
}

type Alignment = typeof alignments.$inferSelect;
const gapName = (a: { arabicParagraphs: number[]; sourceParagraphs: number[] }) =>
  a.sourceParagraphs.length ? `source ${a.sourceParagraphs.join('+')}` : `arabic ${a.arabicParagraphs.join('+')}`;

// Records why a paragraph has no partner, in the saved alignment.
function explainGap(
  db: Db,
  saved: Alignment[],
  given: { source?: string; arabic?: string; reason?: string },
  current: { chapterHash: string; sourceHash: string | null },
): string {
  if ((given.source === undefined) === (given.arabic === undefined) || given.reason === undefined)
    throw new Error('Use: qs align <slug> <chapter> --source N | --arabic N --reason <why it has no partner>');
  const reason = assertReadable(given.reason, '--reason').trim();
  if (!saved.length) throw new Error('The chapter has no saved alignment. Run `qs align` with --save first.');
  if (saved.some((a) => a.chapterHash !== current.chapterHash || a.sourceHash !== current.sourceHash))
    throw new Error('The saved alignment is out of date. Run `qs align` with --save again first.');
  const name = given.source === undefined ? `arabic ${Number(given.arabic)}` : `source ${Number(given.source)}`;
  const gap = saved.find((a) => isGap(a) && gapName(a) === name);
  if (!gap) throw new Error(`The saved alignment has no gap at ${name}.`);
  db.$client.transaction(() => {
    db.update(alignments).set({ reason }).where(eq(alignments.id, gap.id)).run();
    clearChecks(db, gap.work, gap.chapter);
  })();
  return `Recorded the reason for ${name}. Run \`qs check ${gap.work}\` again.`;
}

// qs align <slug> <n> [--role] [--from <paragraph>] [--to <paragraph>] [--save]
// qs align <slug> <n> [--role] --source <paragraph> | --arabic <paragraph> --reason <text>
export function alignCommand(argv: string[]): string {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dbOption,
      role: text,
      from: text,
      to: text,
      save: { type: 'boolean' },
      dir: text,
      source: text,
      arabic: text,
      reason: text,
    },
  });
  const [slug, n] = positionals;
  const number = Number(n);
  if (!Number.isInteger(number) || number < 1)
    throw new Error('Use: qs align <slug> <chapter> [--from N --to N] [--save]');
  const role = values.role ?? 'original';
  const file = join(values.dir ?? SOURCES, slug ?? '', `${role}.txt`);
  return withDb(values.db, (db) => {
    const { work, row } = findSource(db, slug, role);
    const chapter = db
      .select()
      .from(chapters)
      .where(and(eq(chapters.work, work.slug), eq(chapters.number, number)))
      .get();
    if (!chapter) throw new Error(`${work.slug} has no chapter ${number}.`);
    const ofChapter = and(
      eq(alignments.work, work.slug),
      eq(alignments.chapter, number),
      eq(alignments.sourceId, row.id),
    );
    const saved = db.select().from(alignments).where(ofChapter).all();
    if (values.source !== undefined || values.arabic !== undefined || values.reason !== undefined) {
      if (values.save || values.from !== undefined || values.to !== undefined)
        throw new Error('Record a reason on its own, without --save, --from or --to.');
      return explainGap(db, saved, values, { chapterHash: chapter.bodyHash, sourceHash: row.textHash });
    }
    if (!existsSync(file)) throw new Error(`Fetch the source first: qs source fetch ${work.slug} --role ${role}`);
    const raw = readSource(file);
    if (!row.textHash || hashText(raw) !== row.textHash)
      throw new Error('The stored source text does not match its recorded hash. Run `qs source fetch` again.');
    const all = toParagraphs(raw);
    const from = values.from ? Number(values.from) : 1;
    const to = values.to ? Number(values.to) : all.length;
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > all.length)
      throw new Error(`--from and --to must be paragraph numbers from 1 to ${all.length}.`);
    const arabic = toParagraphs(chapter.body);
    const beads = align(arabic, all.slice(from - 1, to)).map((b) => ({
      ...b,
      source: b.source.map((x) => x + from - 1),
    }));
    const bad = gaps(beads);
    // A reason stays with its paragraph only while the text on that side is the same: otherwise the
    // number may now mean another paragraph.
    const explained = saved.filter(isExplained);
    const reasons = new Map(
      explained
        .filter((a) => (a.sourceParagraphs.length ? a.sourceHash === row.textHash : a.chapterHash === chapter.bodyHash))
        .map((a) => [gapName(a), a.reason]),
    );
    const nameOf = (b: (typeof beads)[number]) => gapName({ arabicParagraphs: b.arabic, sourceParagraphs: b.source });
    const reasonOf = (b: (typeof beads)[number]) =>
      b.arabic.length && b.source.length ? null : (reasons.get(nameOf(b)) ?? AUTO_REASON);
    const kept = new Set(beads.filter((b) => (reasonOf(b) ?? AUTO_REASON) !== AUTO_REASON).map(nameOf));
    const lost = explained.filter((a) => !kept.has(gapName(a)));
    if (values.save) {
      db.$client.transaction(() => {
        db.delete(alignments).where(ofChapter).run();
        for (const b of beads)
          db.insert(alignments)
            .values({
              id: Bun.randomUUIDv7(),
              work: work.slug,
              chapter: number,
              sourceId: row.id,
              chapterHash: chapter.bodyHash,
              sourceHash: row.textHash as string,
              arabicParagraphs: b.arabic,
              sourceParagraphs: b.source,
              reason: reasonOf(b),
            })
            .run();
        clearChecks(db, work.slug, number); // completeness and length read the alignment
      })();
    }
    const chars = (ps: string[]) => ps.reduce((n, p) => n + p.length, 0);
    const shorter = chars(all.slice(from - 1, to)) < chars(arabic) * 0.3;
    const show = (xs: number[]) => (xs.length ? xs.join('+') : '-');
    const lines = bad.map(
      (b) =>
        `  arabic ${show(b.arabic)} ↔ source ${show(b.source)}${b.arabic.length && b.source.length ? ' (lengths far apart)' : kept.has(nameOf(b)) ? ` (explained: ${reasonOf(b)})` : ' (no partner)'}`,
    );
    return [
      `${work.slug} chapter ${number}: ${arabic.length} Arabic paragraphs, ${to - from + 1} source paragraphs, ${beads.length} matches${values.save ? ', saved' : ''}.`,
      bad.length
        ? `${bad.length} to look at:\n${lines.slice(0, 20).join('\n')}${lines.length > 20 ? `\n  … and ${lines.length - 20} more` : ''}`
        : 'No gaps.',
      lost.length
        ? `Reasons ${values.save ? 'not kept' : 'that --save will not keep'}; record them again if they still apply:\n${lost.map((a) => `  ${gapName(a)}: ${a.reason}`).join('\n')}`
        : '',
      shorter
        ? 'Warning: the source is much shorter than the chapter. It may be a contents page, or a chapter needs --from and --to.'
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  });
}
