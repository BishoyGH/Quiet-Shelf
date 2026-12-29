// Data for the development-only comparison page (/dev/compare/<slug>/<n>/): the Arabic text
// beside its original and relay sources, paragraph by paragraph, with findings and check results.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { and, eq, isNull, or } from 'drizzle-orm';
import { nameSigns } from '../../tools/checks/terms';
import { align, type Bead } from '../../tools/source/align';
import { toParagraphs } from '../../tools/source/fetch';
import type { Db } from '../db/client';
import * as s from '../db/schema';

export type Side = { role: 'original' | 'relay'; language: string; url: string; paragraphs: string[]; saved: boolean };
export type Row = { arabic: number[]; original: number[]; relay: number[]; gap: boolean };
export type Comparison = {
  work: string;
  chapter: number;
  title: string;
  arabic: string[];
  sides: Side[]; // sources that have been fetched
  missing: string[]; // sources that have not (with the command that fetches them)
  rows: Row[];
  checks: { name: string; version: number; result: string; details: string | null }[];
  findings: {
    id: string;
    stage: string;
    paragraph: number | null;
    category: string;
    severity: string;
    status: string;
    sourceQuote: string | null;
    before: string | null;
    after: string | null;
    reason: string | null;
  }[];
};

const sameSet = (a: number[], b: number[]) => a.some((x) => b.includes(x));

// Beads of one source: the saved alignment when it still fits the text, otherwise a fresh one.
async function beadsFor(
  db: Db,
  chapter: typeof s.chapters.$inferSelect,
  source: typeof s.sources.$inferSelect,
  arabic: string[],
  paragraphs: string[],
): Promise<{ beads: Bead[]; saved: boolean }> {
  const saved = (
    await db
      .select()
      .from(s.alignments)
      .where(
        and(
          eq(s.alignments.work, chapter.work),
          eq(s.alignments.chapter, chapter.number),
          eq(s.alignments.sourceId, source.id),
        ),
      )
      .all()
  ).filter((a) => a.chapterHash === chapter.bodyHash && a.sourceHash === source.textHash);
  if (saved.length) {
    const beads = saved.map((a) => ({ arabic: a.arabicParagraphs, source: a.sourceParagraphs, cost: 0 }));
    beads.sort((x, y) => (x.arabic[0] ?? 1e9) - (y.arabic[0] ?? 1e9) || (x.source[0] ?? 0) - (y.source[0] ?? 0));
    return { beads, saved: true };
  }
  const terms = await db
    .select()
    .from(s.glossary)
    .where(or(isNull(s.glossary.work), eq(s.glossary.work, chapter.work)))
    .all();
  return { beads: align(arabic, paragraphs, nameSigns(terms)), saved: false };
}

export async function compare(
  db: Db,
  slug: string,
  number: number,
  sourcesDir = 'data/sources',
): Promise<Comparison | null> {
  const chapter = await db
    .select()
    .from(s.chapters)
    .where(and(eq(s.chapters.work, slug), eq(s.chapters.number, number)))
    .get();
  if (!chapter) return null;
  const arabic = toParagraphs(chapter.body);
  const sides: Side[] = [];
  const missing: string[] = [];
  const beads: Record<string, Bead[]> = {};
  for (const source of await db.select().from(s.sources).where(eq(s.sources.work, slug)).all()) {
    const file = join(sourcesDir, slug, `${source.role}.txt`);
    if (!existsSync(file)) {
      missing.push(`${source.role}: bun run qs source fetch ${slug} --role ${source.role}`);
      continue;
    }
    const paragraphs = toParagraphs(readFileSync(file, 'utf8'));
    const result = await beadsFor(db, chapter, source, arabic, paragraphs);
    beads[source.role] = result.beads;
    sides.push({ role: source.role, language: source.language, url: source.url, paragraphs, saved: result.saved });
  }
  // Rows follow the original's beads (the relay's when there is no original), then the relay joins by Arabic paragraph.
  const lead = beads.original ?? beads.relay ?? arabic.map((_, i) => ({ arabic: [i + 1], source: [], cost: 0 }));
  const rows: Row[] = lead.map((b) => ({
    arabic: b.arabic,
    original: beads.original ? b.source : [],
    relay: beads.original
      ? (beads.relay ?? []).filter((r) => sameSet(r.arabic, b.arabic)).flatMap((r) => r.source)
      : b.source,
    gap: !b.arabic.length || (!b.source.length && !!beads.original) || b.cost > 3,
  }));
  const found = await db
    .select({ finding: s.findings, stage: s.reviews.stage })
    .from(s.findings)
    .innerJoin(s.reviews, eq(s.findings.review, s.reviews.id))
    .where(and(eq(s.reviews.work, slug), eq(s.reviews.chapter, number)))
    .orderBy(s.reviews.id, s.findings.id)
    .all();
  const findings = found.map(({ finding: f, stage }) => ({
    id: f.id,
    stage,
    paragraph: f.paragraph,
    category: f.category,
    severity: f.severity,
    status: f.status,
    sourceQuote: f.sourceQuote,
    before: f.arabicBefore,
    after: f.arabicAfter,
    reason: f.reason,
  }));
  const checks = (
    await db
      .select()
      .from(s.checks)
      .where(and(eq(s.checks.work, slug), eq(s.checks.chapter, number), eq(s.checks.chapterHash, chapter.bodyHash)))
      .all()
  ).map(({ name, version, result, details }) => ({ name, version, result, details }));
  return { work: slug, chapter: number, title: chapter.title, arabic, sides, missing, rows, checks, findings };
}
