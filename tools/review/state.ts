// The state of a chapter, always calculated from the stored records ("Revision mechanism" in TASKS.md).
import { and, eq } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { CHECKS } from '../checks';
import { hashText, normalise } from '../db/hash';
import { alignedSource } from '../source/align';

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
  failedAudits: (typeof s.reviews.$inferSelect)[]; // of any chapter of this work or of its batch
  findings: (typeof s.findings.$inferSelect)[];
  ownerApprovals: (typeof s.ownerApprovals.$inferSelect)[];
  aligned: typeof s.sources.$inferSelect | undefined; // the original, or the relay if only that is aligned
  alignment: (typeof s.alignments.$inferSelect)[]; // with that source
  alignmentEdits: (typeof s.alignmentEdits.$inferSelect)[]; // of that alignment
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
  const sources = db.select().from(s.sources).where(eq(s.sources.work, work)).all();
  const source = sources.find((x) => x.role === 'original');
  const rows = db
    .select()
    .from(s.alignments)
    .where(and(eq(s.alignments.work, work), eq(s.alignments.chapter, number)))
    .orderBy(s.alignments.id)
    .all();
  const aligned = alignedSource(sources, rows);
  const alignment = rows.filter((a) => a.sourceId === aligned?.id);
  const alignmentEdits = db
    .select()
    .from(s.alignmentEdits)
    .where(and(eq(s.alignmentEdits.work, work), eq(s.alignmentEdits.chapter, number)))
    .all()
    .filter((e) => e.sourceId === aligned?.id);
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
  const batch = db.select({ batch: s.works.batch }).from(s.works).where(eq(s.works.slug, work)).get()?.batch;
  const failedAudits = db
    .select({ audit: s.reviews })
    .from(s.reviews)
    .innerJoin(s.works, eq(s.reviews.work, s.works.slug))
    .where(
      and(
        eq(s.reviews.stage, 'audit'),
        eq(s.reviews.verdict, 'failed'),
        batch ? eq(s.works.batch, batch) : eq(s.works.slug, work),
      ),
    )
    .all()
    .map((r) => r.audit);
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
  const ownerApprovals = db
    .select()
    .from(s.ownerApprovals)
    .where(and(eq(s.ownerApprovals.work, work), eq(s.ownerApprovals.chapter, number)))
    .all();
  const editors = new Set(edits.map((e) => e.session));
  if (chapter.draftSession) editors.add(chapter.draftSession);
  const sourceHash = source?.textHash ?? null;
  return {
    chapter,
    contentHash: contentHash(chapter),
    sourceHash,
    editors,
    edits,
    checks,
    reviews,
    failedAudits,
    findings,
    ownerApprovals,
    aligned,
    alignment,
    alignmentEdits,
  };
}

export const blocks = (f: { severity: string; status: string }) => f.status === 'open' && f.severity !== 'minor';

// The findings that keep the chapter from approval. Those of an unfinished audit do not count: it may never end.
// They do once a review has passed after them, because that review had to settle them.
export const blocking = (r: Records) => {
  const unfinished = new Set(r.reviews.filter((x) => x.stage === 'audit' && !x.verdict).map((x) => x.id));
  const reviewed = r.reviews
    .filter((x) => x.stage === 'review' && x.verdict === 'passed')
    .map((x) => Date.parse(x.finishedAt as string));
  // A UUIDv7 starts with the time it was made.
  const madeAt = (id: string) => Number.parseInt(id.replaceAll('-', '').slice(0, 12), 16);
  return r.findings.filter(
    (f) => blocks(f) && (!unfinished.has(f.review) || reviewed.some((at) => at >= madeAt(f.id))),
  );
};

// The checks that failed, or were not run, on the current text with the current rules.
export const checkProblems = ({ chapter, checks }: Records): string[] =>
  CHECKS.flatMap((c) => {
    const row = checks.find((r) => r.name === c.name && r.version === c.version && r.chapterHash === chapter.bodyHash);
    return !row ? [`${c.name} (not run on this text)`] : row.result === 'fail' ? [`${c.name} (failed)`] : [];
  });

export function stateOf(r: Records): State {
  if (checkProblems(r).length) return 'draft';
  if (blocking(r).length) return 'checked';
  // A failed verification sends the chapter back, and a failed audit every chapter of the batch: only later records
  // count. Sessions can overlap, so it is the time of finishing that counts.
  const failed = [...r.reviews.filter((x) => x.stage === 'verify' && x.verdict === 'failed'), ...r.failedAudits].reduce(
    (last, x) => ((x.finishedAt ?? '') > last ? (x.finishedAt as string) : last),
    '',
  );
  // Sessions, or an approval of the owner, before the last change to the alignment did not see it.
  const alignedAt =
    r.alignmentEdits
      .map((e) => e.at)
      .sort()
      .at(-1) ?? '';
  const byOwner = r.ownerApprovals.some(
    (a) => a.at > failed && a.at >= alignedAt && a.textHash === r.contentHash && a.sourceHash === r.sourceHash,
  );
  if (byOwner) return 'approved';
  const current = r.reviews.filter(
    (x) =>
      x.finishedAt !== null &&
      x.finishedAt > failed &&
      x.verdict === 'passed' &&
      x.textHashAfter === r.contentHash &&
      x.sourceHash === r.sourceHash,
  );
  const reviewed = current.filter(
    (x) => x.stage === 'review' && x.coverage === 1 && (x.finishedAt as string) >= alignedAt,
  );
  if (!reviewed.length) return 'checked';
  const reviewers = r.reviews.filter((x) => x.stage === 'review').map((x) => x.session);
  const involved = new Set([...r.editors, ...reviewers, ...r.alignmentEdits.map((e) => e.session)]);
  const verified = current.some(
    (v) =>
      v.stage === 'verify' &&
      v.sampleDoneAt !== null &&
      v.textHashBefore === v.textHashAfter &&
      !involved.has(v.session) &&
      v.startedAt >= alignedAt &&
      reviewed.some((a) => (a.finishedAt as string) <= v.startedAt),
  );
  return verified ? 'approved' : 'reviewed';
}
