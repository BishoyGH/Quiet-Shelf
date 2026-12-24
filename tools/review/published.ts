// Which works are published: those with chapters, all of them approved ("Decisions" in TASKS.md).
// Run as a script, it prints those of the dump in this folder (for scripts/check-published.ts).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { withDb } from '../commands/shared';
import { restore } from '../db/dump';
import { DUMP } from '../db/paths';
import { recordsFor, type State, stateOf } from './state';

export const allApproved = (states: State[]) => states.length > 0 && states.every((state) => state === 'approved');

function chaptersByWork(db: Db): Map<string, number[]> {
  const rows = db.select({ work: s.chapters.work, number: s.chapters.number }).from(s.chapters).all();
  const works = new Map<string, number[]>();
  for (const { work, number } of rows) works.set(work, [...(works.get(work) ?? []), number]);
  return works;
}

// The chapters of each work that still have to be translated: an outline, and no text.
export function missingChapters(db: Db): Map<string, number[]> {
  const written = chaptersByWork(db);
  const missing = new Map<string, number[]>();
  for (const o of db.select().from(s.chapterOutlines).orderBy(s.chapterOutlines.number).all())
    if (!written.get(o.work)?.includes(o.number)) missing.set(o.work, [...(missing.get(o.work) ?? []), o.number]);
  return missing;
}

export function publishedWorks(db: Db): Set<string> {
  const missing = missingChapters(db);
  const approved = ([work, chapters]: [string, number[]]) =>
    !missing.has(work) && chapters.every((n) => stateOf(recordsFor(db, work, n)) === 'approved');
  return new Set([...chaptersByWork(db)].filter(approved).map(([work]) => work));
}

// To call when a chapter was approved. The reason of `qs clear` excuses a work only until it is published again.
export function endClear(db: Db, work: string) {
  if (publishedWorks(db).has(work)) db.update(s.works).set({ clearedReason: null }).where(eq(s.works.slug, work)).run();
}

// Of the works that were published, those that no longer are, except where they were taken down on purpose: `qs clear`
// removed the text and the new one is not published yet, or a failed verification or audit is the latest one of each chapter
// that lost its approval.
export function lostWorks(before: string[], db: Db): string[] {
  const published = publishedWorks(db);
  const chapters = chaptersByWork(db);
  const cleared = new Set(
    db
      .select()
      .from(s.works)
      .all()
      .filter((w) => w.clearedReason)
      .map((w) => w.slug),
  );
  const reopened = (work: string) => {
    const lost = (chapters.get(work) ?? [])
      .map((n) => recordsFor(db, work, n))
      .filter((r) => stateOf(r) !== 'approved');
    // The last verification failed, or a failed audit of the batch is later than the review or the verification that
    // the approval rested on, or than the owner's. A chapter that never had either, such as one added since, had no
    // approval to lose.
    const onPurpose = (r: (typeof lost)[number]) => {
      const last = (stage: 'review' | 'verify') =>
        r.reviews
          .filter((x) => x.stage === stage && x.finishedAt !== null && (stage === 'verify' || x.verdict === 'passed'))
          .sort((a, b) => ((a.finishedAt as string) < (b.finishedAt as string) ? -1 : 1))
          .at(-1);
      const verified = last('verify');
      const owner =
        r.ownerApprovals
          .map((a) => a.at)
          .sort()
          .at(-1) ?? '';
      if (verified?.verdict === 'failed' && (verified.finishedAt as string) > owner) return true;
      const [reviewed] =
        verified?.verdict === 'passed'
          ? [last('review')?.finishedAt ?? '', verified.finishedAt as string].sort()
          : [''];
      const since = [reviewed, owner].sort().at(-1);
      if (!since) return false;
      return r.failedAudits.some((x) => (x.finishedAt as string) > since);
    };
    return lost.length > 0 && lost.every(onPurpose);
  };
  return before.filter((work) => !published.has(work) && !cleared.has(work) && !reopened(work)).sort();
}

// Reads the dump, not the database of the project, which another program may be using.
export function withDump<T>(run: (db: Db) => T): T {
  const dir = mkdtempSync(join(tmpdir(), 'qs-published-'));
  try {
    const path = join(dir, 'dump.sqlite');
    restore(path, DUMP);
    return withDb(path, run);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.main) console.log(JSON.stringify([...withDump(publishedWorks)]));
