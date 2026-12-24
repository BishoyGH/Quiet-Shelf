// qs source fetch|record|status|show, qs align
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { and, eq, isNull, or } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import { alignmentEdits, alignments, chapters, glossary, sources } from '../../src/db/schema';
import { nameSigns } from '../checks/terms';
import { hashText } from '../db/hash';
import { AUTO_REASON, align, furniture, gaps, isFurniture, isGap, isJudged } from '../source/align';
import { type Fetcher, fetchSource, fetchUrl, readSource, toParagraphs } from '../source/fetch';
import {
  assertReadable,
  clearAlignmentChecks,
  clearChecks,
  dbOption,
  numbered,
  outlineFor,
  paragraphRange,
  readUtf8,
  requireSession,
  requireWork,
  withDb,
} from './shared';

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
    options: { ...dbOption, role: text, accept: { type: 'boolean' }, dir: text, from: text, to: text },
  });
  const [action, slug] = positionals;
  const role = values.role ?? 'original';
  if (action !== 'fetch' && action !== 'record' && action !== 'status' && action !== 'show')
    throw new Error(
      'Use: qs source fetch|record|status|show <slug> [--role original|relay] [--accept] [--from N --to N]',
    );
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

  if (action === 'show') {
    const raw = existsSync(file) ? readSource(file) : undefined;
    if (raw === undefined || hashText(raw) !== row.textHash)
      throw new Error(
        `${file} is missing or is not the recorded source text. Run \`qs source fetch ${slug} --role ${role}\` first.`,
      );
    return numbered(toParagraphs(raw), values);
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

// After a change to the alignment of one chapter with one source.
function recordEdit(db: Db, work: string, chapter: number, sourceId: string, session: string) {
  db.insert(alignmentEdits)
    .values({ id: Bun.randomUUIDv7(), work, chapter, sourceId, session, at: new Date().toISOString() })
    .run();
  clearAlignmentChecks(db, work, chapter);
}

// Settles a gap of the saved alignment by hand: --reason says why the paragraph has no partner, and --with
// joins it to its real partner, a paragraph on the other side that the aligner did not match it with.
function settleGap(
  db: Db,
  saved: Alignment[],
  given: { source?: string; arabic?: string; reason?: string; with?: string; session?: string },
  current: { chapterHash: string; sourceHash: string | null },
): string {
  if (
    (given.source === undefined) === (given.arabic === undefined) ||
    (given.reason === undefined) === (given.with === undefined)
  )
    throw new Error(
      'Use: qs align <slug> <chapter> --source N | --arabic N, with --reason <why it has no partner> or --with <paragraph on the other side>',
    );
  const session = requireSession(given.session);
  if (!saved.length) throw new Error('The chapter has no saved alignment. Run `qs align` with --save first.');
  if (saved.some((a) => a.chapterHash !== current.chapterHash || a.sourceHash !== current.sourceHash))
    throw new Error('The saved alignment is out of date. Run `qs align` with --save again first.');
  const name = given.source === undefined ? `arabic ${Number(given.arabic)}` : `source ${Number(given.source)}`;
  const gap = saved.find((a) => isGap(a) && gapName(a) === name);
  if (!gap) throw new Error(`The saved alignment has no gap at ${name}.`);
  recordEdit(db, gap.work, gap.chapter, gap.sourceId, session);
  const next = `Run \`qs check ${gap.work}\` again.`;

  if (given.reason !== undefined) {
    const reason = assertReadable(given.reason, '--reason').trim();
    db.update(alignments).set({ reason }).where(eq(alignments.id, gap.id)).run();
    return `Recorded the reason for ${name}. ${next}`;
  }
  const other = given.source === undefined ? 'sourceParagraphs' : 'arabicParagraphs';
  const partner = saved.find((a) => a[other].includes(Number(given.with)));
  const otherName = `${given.source === undefined ? 'source' : 'arabic'} ${given.with}`;
  if (!partner) throw new Error(`The saved alignment has no ${otherName}.`);
  const joined = `${name} joined by hand to ${otherName}`;
  const sorted = (a: number[], b: number[]) => [...a, ...b].sort((x, y) => x - y);
  db.delete(alignments).where(eq(alignments.id, gap.id)).run();
  db.update(alignments)
    .set({
      arabicParagraphs: sorted(partner.arabicParagraphs, gap.arabicParagraphs),
      sourceParagraphs: sorted(partner.sourceParagraphs, gap.sourceParagraphs),
      // A reason why the partner had none is no longer true.
      reason: !isGap(partner) && isJudged(partner) ? `${partner.reason}; ${joined}` : joined,
    })
    .where(eq(alignments.id, partner.id))
    .run();
  return `Recorded: ${joined}. ${next}`;
}

// qs align <slug> <n> [--role] [--from <paragraph>] [--to <paragraph>] [--save [--fresh]]
// qs align <slug> <n> [--role] --source <paragraph> | --arabic <paragraph>, --reason <text> | --with <paragraph>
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
      fresh: { type: 'boolean' },
      dir: text,
      source: text,
      arabic: text,
      reason: text,
      with: text,
      session: text,
    },
  });
  const [slug, n] = positionals;
  const number = Number(n);
  if (!Number.isInteger(number) || number < 1)
    throw new Error('Use: qs align <slug> <chapter> [--from N --to N] [--save]');
  const role = values.role ?? 'original';
  const file = join(values.dir ?? SOURCES, slug ?? '', `${role}.txt`);
  const run = (db: Db): string => {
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
    if ([values.source, values.arabic, values.reason, values.with].some((v) => v !== undefined)) {
      if (values.save || values.fresh || values.from !== undefined || values.to !== undefined)
        throw new Error('Settle a gap on its own, without --save, --fresh, --from or --to.');
      return settleGap(db, saved, values, { chapterHash: chapter.bodyHash, sourceHash: row.textHash });
    }
    if (!existsSync(file)) throw new Error(`Fetch the source first: qs source fetch ${work.slug} --role ${role}`);
    const raw = readSource(file);
    if (!row.textHash || hashText(raw) !== row.textHash)
      throw new Error('The stored source text does not match its recorded hash. Run `qs source fetch` again.');
    const all = toParagraphs(raw);
    // A new text of a chapter whose old one was removed: its place in the original is in the outline.
    const outline =
      role === 'original' && values.from === undefined && values.to === undefined
        ? outlineFor(db, work.slug, number, row.textHash)
        : undefined;
    const range = outline ? { from: `${outline.sourceFrom}`, to: `${outline.sourceTo}` } : values;
    const [from, to] = paragraphRange(range, all.length);
    const arabic = toParagraphs(chapter.body);
    const terms = db
      .select()
      .from(glossary)
      .where(or(isNull(glossary.work), eq(glossary.work, work.slug)))
      .all();
    let beads = align(arabic, all.slice(from - 1, to), nameSigns(terms)).map((b) => ({
      ...b,
      source: b.source.map((x) => x + from - 1),
    }));
    const judged = saved.filter(isJudged);
    // Decisions made by hand stay while the text they are about is the same: otherwise a number may now mean
    // another paragraph. A join is about both sides, and has to be made of whole new matches.
    const joins = new Map<(typeof beads)[number], string | null>();
    for (const a of values.fresh ? [] : judged) {
      if (isGap(a) || a.chapterHash !== chapter.bodyHash || a.sourceHash !== row.textHash) continue;
      const inside = beads.filter(
        (b) =>
          b.arabic.some((x) => a.arabicParagraphs.includes(x)) || b.source.some((x) => a.sourceParagraphs.includes(x)),
      );
      const covers = (parts: number[], whole: number[]) => String(parts.sort((x, y) => x - y)) === String(whole);
      if (
        !covers(
          inside.flatMap((b) => b.arabic),
          a.arabicParagraphs,
        ) ||
        !covers(
          inside.flatMap((b) => b.source),
          a.sourceParagraphs,
        )
      )
        continue;
      const joined = { arabic: a.arabicParagraphs, source: a.sourceParagraphs, cost: 0 };
      joins.set(joined, a.reason);
      beads = beads.flatMap((b) => (b === inside[0] ? [joined] : inside.includes(b) ? [] : [b]));
    }
    const bad = gaps(beads);
    const reasons = new Map(
      (values.fresh ? [] : judged)
        .filter(isGap)
        .filter((a) => (a.sourceParagraphs.length ? a.sourceHash === row.textHash : a.chapterHash === chapter.bodyHash))
        .map((a) => [gapName(a), a.reason]),
    );
    const nameOf = (b: (typeof beads)[number]) => gapName({ arabicParagraphs: b.arabic, sourceParagraphs: b.source });
    const known = (b: (typeof beads)[number]) =>
      b.arabic.length ? furniture('arabic', arabic[b.arabic[0] - 1]) : furniture('source', all[b.source[0] - 1]);
    const skipped = (b: (typeof beads)[number]) => {
      const found = b.source.map((n) => outline?.skips.find((x) => x.paragraph === n)?.reason);
      return found.every(Boolean) ? found[0] : undefined;
    };
    const reasonOf = (b: (typeof beads)[number]) =>
      b.arabic.length && b.source.length
        ? (joins.get(b) ?? null)
        : (reasons.get(nameOf(b)) ?? known(b) ?? skipped(b) ?? AUTO_REASON);
    const kept = new Set(beads.filter((b) => isJudged({ reason: reasonOf(b) })).map(nameOf));
    const lost = judged.filter((a) => !kept.has(gapName(a)) && !isFurniture(a.reason));
    const next = beads.map((b) => ({
      chapterHash: chapter.bodyHash,
      sourceHash: row.textHash as string,
      arabicParagraphs: b.arabic,
      sourceParagraphs: b.source,
      reason: reasonOf(b),
    }));
    const key = (a: (typeof next)[number]) =>
      JSON.stringify([a.chapterHash, a.sourceHash, a.arabicParagraphs, a.sourceParagraphs, a.reason]);
    const same = JSON.stringify(saved.map(key).sort()) === JSON.stringify(next.map(key).sort());
    // Saving the same alignment again changes nothing, so it must not cancel a review.
    if (values.save && !same) {
      const session = requireSession(values.session);
      db.delete(alignments).where(ofChapter).run();
      for (const a of next)
        db.insert(alignments)
          .values({ id: Bun.randomUUIDv7(), work: work.slug, chapter: number, sourceId: row.id, ...a })
          .run();
      recordEdit(db, work.slug, number, row.id, session);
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
      joins.size ? `Joined by hand:\n${[...joins.values()].map((reason) => `  ${reason}`).join('\n')}` : '',
      lost.length
        ? `Decisions ${values.save ? 'not kept' : 'that --save will not keep'}; record them again if they still apply:\n${lost.map((a) => `  ${gapName(a)}: ${a.reason}`).join('\n')}`
        : '',
      shorter
        ? 'Warning: the source is much shorter than the chapter. It may be a contents page, or a chapter needs --from and --to.'
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  };
  // A change reads and writes in one transaction: a parallel run must not work from the rows as they were
  // before this one. Only looking takes no lock.
  const changes = values.save || values.source !== undefined || values.arabic !== undefined;
  return withDb(values.db, (db) => (changes ? db.$client.transaction(() => run(db)).immediate() : run(db)));
}
