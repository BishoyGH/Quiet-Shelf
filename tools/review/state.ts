// The state of a chapter, always calculated from the stored records ("Revision mechanism" in TASKS.md).
import { and, eq } from 'drizzle-orm';
import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core';
import type { Db } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { CHECKS } from '../checks';
import { alignedSource } from '../source/align';
import { contentHash } from '../store/hash';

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

// The records of every chapter of one work, or of all works, read in one batch.
export async function loadRecords(db: Db, only?: string): Promise<Map<string, Map<number, Records>>> {
  const own = (column: AnySQLiteColumn) => (only === undefined ? undefined : eq(column, only));
  const [chapters, sources, alignments, alignmentEdits, checks, reviews, works, audits, findings, edits, approvals] =
    await db.batch([
      db.select().from(s.chapters).where(own(s.chapters.work)).orderBy(s.chapters.work, s.chapters.number),
      db.select().from(s.sources).where(own(s.sources.work)),
      db.select().from(s.alignments).where(own(s.alignments.work)).orderBy(s.alignments.id),
      db.select().from(s.alignmentEdits).where(own(s.alignmentEdits.work)),
      db.select().from(s.checks).where(own(s.checks.work)),
      // IDs are UUIDv7, so their order is the order in which the sessions started.
      db.select().from(s.reviews).where(own(s.reviews.work)).orderBy(s.reviews.id),
      db.select({ slug: s.works.slug, batch: s.works.batch }).from(s.works).where(own(s.works.slug)),
      db
        .select({ audit: s.reviews, batch: s.works.batch })
        .from(s.reviews)
        .innerJoin(s.works, eq(s.reviews.work, s.works.slug))
        .where(and(eq(s.reviews.stage, 'audit'), eq(s.reviews.verdict, 'failed'))),
      db
        .select({ finding: s.findings, work: s.reviews.work, chapter: s.reviews.chapter })
        .from(s.findings)
        .innerJoin(s.reviews, eq(s.findings.review, s.reviews.id))
        .where(own(s.reviews.work))
        .orderBy(s.findings.id),
      db.select().from(s.chapterEdits).where(own(s.chapterEdits.work)).orderBy(s.chapterEdits.id),
      db.select().from(s.ownerApprovals).where(own(s.ownerApprovals.work)),
    ]);

  const byWork = <T extends { work: string }>(rows: T[]) => grouped(rows, (r) => r.work);
  const byChapter = <T extends { work: string; chapter: number }>(rows: T[]) =>
    grouped(rows, (r) => `${r.work}/${r.chapter}`);
  const sourcesOf = byWork(sources);
  const rowsOf = byChapter(alignments);
  const alignmentEditsOf = byChapter(alignmentEdits);
  const checksOf = byChapter(checks);
  const reviewsOf = byChapter(reviews);
  const findingsOf = byChapter(findings);
  const editsOf = byChapter(edits);
  const approvalsOf = byChapter(approvals);
  const batchOf = new Map(works.map((w) => [w.slug, w.batch]));

  const result = new Map<string, Map<number, Records>>();
  for (const chapter of chapters) {
    const { work, number } = chapter;
    const key = `${work}/${number}`;
    const workSources = sourcesOf.get(work) ?? [];
    const rows = rowsOf.get(key) ?? [];
    const aligned = alignedSource(workSources, rows);
    const chapterEdits = editsOf.get(key) ?? [];
    const editors = new Set(chapterEdits.map((e) => e.session));
    if (chapter.draftSession) editors.add(chapter.draftSession);
    const batch = batchOf.get(work);
    const records: Records = {
      chapter,
      contentHash: contentHash(chapter),
      sourceHash: workSources.find((x) => x.role === 'original')?.textHash ?? null,
      editors,
      edits: chapterEdits,
      checks: checksOf.get(key) ?? [],
      reviews: reviewsOf.get(key) ?? [],
      failedAudits: audits.filter((a) => (batch ? a.batch === batch : a.audit.work === work)).map((a) => a.audit),
      findings: (findingsOf.get(key) ?? []).map((r) => r.finding),
      ownerApprovals: approvalsOf.get(key) ?? [],
      aligned,
      alignment: rows.filter((a) => a.sourceId === aligned?.id),
      alignmentEdits: (alignmentEditsOf.get(key) ?? []).filter((e) => e.sourceId === aligned?.id),
    };
    const ofWork = result.get(work) ?? new Map<number, Records>();
    result.set(work, ofWork.set(number, records));
  }
  return result;
}

function grouped<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const list = groups.get(key(row));
    if (list) list.push(row);
    else groups.set(key(row), [row]);
  }
  return groups;
}

export async function recordsFor(db: Db, work: string, number: number): Promise<Records> {
  const records = (await loadRecords(db, work)).get(work)?.get(number);
  if (!records) throw new Error(`${work} has no chapter ${number}.`);
  return records;
}

// The sessions that made the text what it is, or answered a finding about it. None of them can verify it.
export const involvedIn = (r: Records) =>
  new Set([
    ...r.editors,
    ...r.reviews.filter((x) => x.stage === 'review').map((x) => x.session),
    ...r.alignmentEdits.map((e) => e.session),
    ...r.findings.flatMap((f) => f.settledBy ?? []),
  ]);

// How often the chapter failed a verification since it was last approved, or passed a full review. One that was only
// disturbed, for example by a change of the text, has no serious finding of its own and does not count.
export const failuresOf = (r: Records) => {
  const approved = [
    ...r.ownerApprovals.map((a) => a.at),
    ...r.reviews.filter((x) => x.stage !== 'audit' && x.verdict === 'passed').map((x) => x.finishedAt ?? ''),
  ].reduce((last, at) => (at > last ? at : last), '');
  return r.reviews.filter(
    (x) =>
      x.stage === 'verify' &&
      x.verdict === 'failed' &&
      (x.finishedAt ?? '') > approved &&
      r.findings.some((f) => f.review === x.id && f.severity !== 'minor'),
  ).length;
};

// A failed verification sends the chapter back, and a failed audit every chapter of the batch: only later records
// count. Sessions can overlap, so it is the time of finishing that counts.
export const lastFailure = (r: Records) =>
  [...r.reviews.filter((x) => x.stage === 'verify' && x.verdict === 'failed'), ...r.failedAudits].reduce(
    (last, x) => ((x.finishedAt ?? '') > last ? (x.finishedAt as string) : last),
    '',
  );
export const lastAligned = (r: Records) =>
  r.alignmentEdits
    .map((e) => e.at)
    .sort()
    .at(-1) ?? '';

export const blocks = (f: { severity: string; status: string }) => f.status === 'open' && f.severity !== 'minor';

// The findings that keep the chapter from approval. Those of an unfinished audit do not count: it may never end.
// They do once a review has passed or a verification has ended after them, or a session has answered them: those saw them.
export const blocking = (r: Records) => {
  const unfinished = new Set(r.reviews.filter((x) => x.stage === 'audit' && !x.verdict).map((x) => x.id));
  const reviewed = r.reviews
    .filter((x) => (x.stage === 'review' && x.verdict === 'passed') || (x.stage === 'verify' && x.verdict !== null))
    .map((x) => Date.parse(x.finishedAt as string));
  // A UUIDv7 starts with the time it was made.
  const madeAt = (id: string) => Number.parseInt(id.replaceAll('-', '').slice(0, 12), 16);
  return r.findings.filter(
    (f) => blocks(f) && (!unfinished.has(f.review) || f.settledBy?.length || reviewed.some((at) => at >= madeAt(f.id))),
  );
};

// The checks that failed, or were not run, on the current text with the current rules.
export const checkProblems = ({ chapter, checks }: Records): string[] => {
  // Whoever changed the text is not known, and its records are about the text before.
  if (chapter.editedSince !== null) return [`edited by hand (run \`qs save ${chapter.work}\`)`];
  return CHECKS.flatMap((c) => {
    const row = checks.find((r) => r.name === c.name && r.version === c.version && r.chapterHash === chapter.bodyHash);
    return !row ? [`${c.name} (not run on this text)`] : row.result === 'fail' ? [`${c.name} (failed)`] : [];
  });
};

export function stateOf(r: Records): State {
  if (checkProblems(r).length) return 'draft';
  if (blocking(r).length) return 'checked';
  const failed = lastFailure(r);
  // Sessions, or an approval of the owner, before the last change to the alignment did not see it.
  const alignedAt = lastAligned(r);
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
  // One verification by a session that had no part in the text is enough (owner decision, 2026-12-31). It started after
  // the last failure, so it saw every finding of that and its answer.
  const verified = current.some(
    (v) =>
      v.stage === 'verify' &&
      v.coverage === 1 &&
      v.sampleDoneAt !== null &&
      v.textHashBefore === v.textHashAfter &&
      !involvedIn(r).has(v.session) &&
      v.startedAt > failed &&
      v.startedAt >= alignedAt,
  );
  if (verified) return 'approved';
  const reviewed = current.some(
    (x) => x.stage === 'review' && x.coverage === 1 && (x.finishedAt as string) >= alignedAt,
  );
  return reviewed ? 'reviewed' : 'checked';
}
