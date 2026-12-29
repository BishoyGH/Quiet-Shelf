// qs clear <slug>... --reason <text>
import { parseArgs } from 'node:util';
import { and, eq, inArray, isNotNull, notInArray, sql } from 'drizzle-orm';
import { type Db, guard, type Write, write } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { AUTO_REASON, isFurniture, SCENE_BREAK } from '../source/align';
import { toParagraphs } from '../source/fetch';
import { assertReadable, dbOption, requireWork, withDb } from './shared';

type Alignment = Pick<typeof s.alignments.$inferSelect, 'arabicParagraphs' | 'sourceParagraphs' | 'reason'>;
type Chapter = typeof s.chapters.$inferSelect;

// A title of a section is a heading, or a short line that is all bold.
const heading = (p: string) => /^#{1,4} |^\*\*[^*]{1,80}\*\*$/.test(p);
const footnote = (p: string) => /^\[\^[^\]]+\]:/.test(p);
const sceneBreak = (p: string) => SCENE_BREAK.test(p.replaceAll('\\', ''));

export function outlineOf(
  chapter: Chapter,
  rows: Alignment[],
  sourceHash: string,
): typeof s.chapterOutlines.$inferInsert {
  const inSource = rows.flatMap((a) => a.sourceParagraphs);
  if (!inSource.length)
    throw new Error(
      `${chapter.work} chapter ${chapter.number} is not aligned with its original, so its place there would be lost.`,
    );
  // The last source paragraph before each Arabic one. A note belongs to the paragraph that refers to it.
  const partner = new Map(rows.flatMap((a) => a.arabicParagraphs.map((n) => [n, a.sourceParagraphs] as const)));
  const paragraphs = toParagraphs(chapter.body);
  const upTo = (n: number) =>
    Math.max(0, ...paragraphs.slice(0, n).flatMap((_, i) => partner.get(i + 1) ?? [])) || null;
  const marks = paragraphs.flatMap((text, i) => {
    if (heading(text) || sceneBreak(text)) return [{ after: upTo(i), text }];
    if (!footnote(text)) return [];
    // Notes on lines that follow each other are one paragraph here.
    return text.split(/ (?=\[\^[^\]]+\]:)/).map((one) => {
      const name = one.slice(0, one.indexOf(']') + 1);
      const user = paragraphs.findIndex((p) => !footnote(p) && p.includes(name));
      return { after: user < 0 ? null : upTo(user + 1), text: name }; // its text is translated again from the original
    });
  });
  const skips = rows
    .filter((a) => !a.arabicParagraphs.length && a.reason && a.reason !== AUTO_REASON && !isFurniture(a.reason))
    .flatMap((a) => a.sourceParagraphs.map((paragraph) => ({ paragraph, reason: a.reason as string })))
    .sort((a, b) => a.paragraph - b.paragraph);
  return {
    work: chapter.work,
    number: chapter.number,
    position: chapter.position,
    title: chapter.title,
    sourceFrom: Math.min(...inSource),
    sourceTo: Math.max(...inSource),
    sourceHash,
    marks,
    skips,
  };
}

async function clearWork(
  db: Db,
  slug: string,
  reason: string,
  together: string[],
): Promise<{ writes: Write[]; chapters: number }> {
  const chapters = await db.select().from(s.chapters).where(eq(s.chapters.work, slug)).all();
  if (!chapters.length) throw new Error(`${slug} has no text to remove.`);
  // A failed audit takes the approval from the whole batch. Without its record the other works would have it back.
  const failed = await db
    .select()
    .from(s.reviews)
    .where(and(eq(s.reviews.work, slug), eq(s.reviews.stage, 'audit'), eq(s.reviews.verdict, 'failed')))
    .get();
  const batch = (await db.select().from(s.works).where(eq(s.works.slug, slug)).get())?.batch;
  const others = await db
    .select({ slug: s.works.slug })
    .from(s.works)
    .innerJoin(s.chapters, eq(s.chapters.work, s.works.slug))
    .where(and(eq(s.works.batch, batch ?? ''), notInArray(s.works.slug, together)))
    .get();
  if (failed && others)
    throw new Error(`An audit of ${slug} failed, and other works of its batch (${batch}) still answer for it.`);
  const original = await db
    .select()
    .from(s.sources)
    .where(and(eq(s.sources.work, slug), eq(s.sources.role, 'original')))
    .get();
  const rows = await db.select().from(s.alignments).where(eq(s.alignments.work, slug)).all();
  // Nothing may have been added since: it would go without an outline.
  const count = (table: string) => sql`(select count(*) from ${sql.raw(table)} where work = ${slug})`;
  const writes: Write[] = [];
  for (const table of ['chapters', 'reviews', 'alignments', 'owner_approvals']) {
    const [row] = await db.all<[number]>(sql`select ${count(table)}`);
    writes.push(guard(db, sql`${count(table)} = ${row![0]}`));
  }
  for (const c of chapters) {
    const own = rows.filter((a) => a.chapter === c.number && a.sourceId === original?.id);
    if (own.some((a) => a.chapterHash !== c.bodyHash || a.sourceHash !== original?.textHash))
      throw new Error(`${slug} chapter ${c.number}: align it again first, its alignment is out of date.`);
    const outline = outlineOf(c, own, original?.textHash ?? '');
    writes.push(
      // The outline is of this text.
      guard(
        db,
        sql`exists (select 1 from chapters where work = ${slug} and number = ${c.number} and body_hash = ${c.bodyHash} and title = ${c.title} and note is ${c.note})`,
      ),
      db
        .insert(s.chapterOutlines)
        .values(outline)
        // What an earlier outline says that the reader needs a note about stays.
        .onConflictDoUpdate({ target: [s.chapterOutlines.work, s.chapterOutlines.number], set: outline }),
    );
  }
  const reviews = db.select({ id: s.reviews.id }).from(s.reviews).where(eq(s.reviews.work, slug));
  writes.push(db.delete(s.findings).where(inArray(s.findings.review, reviews)));
  for (const table of [
    s.reviews,
    s.ownerApprovals,
    s.checks,
    s.alignments,
    s.alignmentEdits,
    s.chapterEdits,
    s.bibleQuotes,
    s.allowlist, // exceptions for wordings of the removed text
    s.chapters,
  ])
    writes.push(db.delete(table).where(eq(table.work, slug)));
  writes.push(
    db
      .update(s.works)
      .set({ clearedReason: reason, evidence: null, translatingSince: null })
      .where(eq(s.works.slug, slug)),
  );
  return { writes, chapters: chapters.length };
}

export async function clear(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, reason: { type: 'string' } },
  });
  if (!positionals.length || values.reason === undefined) throw new Error('Use: qs clear <slug>... --reason <text>');
  const reason = assertReadable(values.reason, '--reason').trim();
  return withDb(values.db, async (db) => {
    const slugs: string[] = [];
    for (const slug of new Set(positionals)) slugs.push((await requireWork(db, slug)).slug);
    const noted = (
      await db
        .select()
        .from(s.chapters)
        .where(and(inArray(s.chapters.work, slugs), isNotNull(s.chapters.note)))
        .all()
    ).map(
      (c) =>
        `\nIts reader note is gone. If a new text needs one, say about what: qs chapter outline ${c.work} ${c.number} --note <text in English>`,
    );
    const cleared = [];
    for (const slug of slugs) cleared.push(await clearWork(db, slug, reason, slugs));
    await write(
      db,
      cleared.flatMap((c) => c.writes),
    );
    const removed = cleared.reduce((n, c) => n + c.chapters, 0);
    return `Removed the text of ${slugs.length} works (${removed} chapters). Their outlines are kept.${noted.join('')}`;
  });
}
