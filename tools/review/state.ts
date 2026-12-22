// The state of a chapter, always calculated from the stored records ("Revision mechanism" in TASKS.md).
import { and, eq } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { CHECKS } from '../checks';
import { hashText, normalise } from '../db/hash';

export const STATES = ['draft', 'checked', 'reviewed', 'approved'] as const;
export type State = (typeof STATES)[number];

export type Records = {
  chapter: typeof s.chapters.$inferSelect;
  contentHash: string;
  sourceHash: string | null; // of the original
  editors: Set<string>; // sessions that drafted the chapter or changed it
  edits: (typeof s.chapterEdits.$inferSelect)[]; // oldest first
  checks: (typeof s.checks.$inferSelect)[];
  reviews: (typeof s.reviews.$inferSelect)[]; // oldest first
  findings: (typeof s.findings.$inferSelect)[];
};

// What a review approves: everything of the chapter that a reader sees.
export const contentHash = (c: { title: string; note: string | null; body: string }) =>
  hashText(JSON.stringify([c.title, c.note ?? '', normalise(c.body)]));

export function recordsFor(db: Db, work: string, number: number): Records {
  const chapter = db
    .select()
    .from(s.chapters)
    .where(and(eq(s.chapters.work, work), eq(s.chapters.number, number)))
    .get();
  if (!chapter) throw new Error(`${work} has no chapter ${number}.`);
  const source = db
    .select()
    .from(s.sources)
    .where(and(eq(s.sources.work, work), eq(s.sources.role, 'original')))
    .get();
  const checks = db
    .select()
    .from(s.checks)
    .where(and(eq(s.checks.work, work), eq(s.checks.chapter, number)))
    .all();
  // IDs are UUIDv7, so their order is the order in which the sessions started.
  const reviews = db
    .select()
    .from(s.reviews)
    .where(and(eq(s.reviews.work, work), eq(s.reviews.chapter, number)))
    .orderBy(s.reviews.id)
    .all();
  const findings = db
    .select({ finding: s.findings })
    .from(s.findings)
    .innerJoin(s.reviews, eq(s.findings.review, s.reviews.id))
    .where(and(eq(s.reviews.work, work), eq(s.reviews.chapter, number)))
    .orderBy(s.findings.id)
    .all()
    .map((r) => r.finding);
  const edits = db
    .select()
    .from(s.chapterEdits)
    .where(and(eq(s.chapterEdits.work, work), eq(s.chapterEdits.chapter, number)))
    .orderBy(s.chapterEdits.id)
    .all();
  const editors = new Set(edits.map((e) => e.session));
  if (chapter.draftSession) editors.add(chapter.draftSession);
  const sourceHash = source?.textHash ?? null;
  return { chapter, contentHash: contentHash(chapter), sourceHash, editors, edits, checks, reviews, findings };
}

export const blocks = (f: { severity: string; status: string }) => f.status === 'open' && f.severity !== 'minor';

// The checks that failed, or were not run, on the current text with the current rules.
export const checkProblems = ({ chapter, checks }: Records): string[] =>
  CHECKS.flatMap((c) => {
    const row = checks.find((r) => r.name === c.name && r.version === c.version && r.chapterHash === chapter.bodyHash);
    return !row ? [`${c.name} (not run on this text)`] : row.result === 'fail' ? [`${c.name} (failed)`] : [];
  });

export function stateOf(r: Records): State {
  if (checkProblems(r).length) return 'draft';
  if (r.findings.some(blocks)) return 'checked';
  // A failed verification or audit sends the chapter back: only later records count.
  // Sessions can overlap, so it is the time of finishing that counts.
  const failed = r.reviews
    .filter((x) => x.stage !== 'review' && x.verdict === 'failed')
    .reduce((last, x) => ((x.finishedAt ?? '') > last ? (x.finishedAt as string) : last), '');
  const current = r.reviews.filter(
    (x) =>
      x.finishedAt !== null &&
      x.finishedAt > failed &&
      x.verdict === 'passed' &&
      x.textHashAfter === r.contentHash &&
      x.sourceHash === r.sourceHash,
  );
  const reviewed = current.filter((x) => x.stage === 'review' && x.coverage === 1);
  if (!reviewed.length) return 'checked';
  const reviewers = r.reviews.filter((x) => x.stage === 'review').map((x) => x.session);
  const involved = new Set([...r.editors, ...reviewers]);
  const verified = current.some(
    (v) =>
      v.stage === 'verify' &&
      v.sampleDoneAt !== null &&
      v.textHashBefore === v.textHashAfter &&
      !involved.has(v.session) &&
      reviewed.some((a) => (a.finishedAt as string) <= v.startedAt),
  );
  return verified ? 'approved' : 'reviewed';
}
