// Which works are published: those with chapters, all of them approved ("Decisions" in TASKS.md).
// Run as a script, it prints those of the dump in this folder (for scripts/check-published.ts).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { withDb } from '../commands/shared';
import { build, readDump } from '../db/dump';
import { DUMP } from '../db/paths';
import { loadRecords, type Records, type State, stateOf } from './state';

export const allApproved = (states: State[]) => states.length > 0 && states.every((state) => state === 'approved');

async function chaptersByWork(db: Db): Promise<Map<string, number[]>> {
  const rows = await db.select({ work: s.chapters.work, number: s.chapters.number }).from(s.chapters).all();
  const works = new Map<string, number[]>();
  for (const { work, number } of rows) works.set(work, [...(works.get(work) ?? []), number]);
  return works;
}

// The chapters of each work that still have to be translated: an outline, and no text.
export async function missingChapters(db: Db): Promise<Map<string, number[]>> {
  const written = await chaptersByWork(db);
  const missing = new Map<string, number[]>();
  for (const o of await db.select().from(s.chapterOutlines).orderBy(s.chapterOutlines.number).all())
    if (!written.get(o.work)?.includes(o.number)) missing.set(o.work, [...(missing.get(o.work) ?? []), o.number]);
  return missing;
}

// Whether a work with these chapters, and no chapter still to translate, is published.
export const published = (records: Records[]) => allApproved(records.map(stateOf));

export async function publishedWorks(db: Db): Promise<Set<string>> {
  const missing = await missingChapters(db);
  const all = await loadRecords(db);
  return new Set([...all].filter(([work, own]) => !missing.has(work) && published([...own.values()])).map(([w]) => w));
}

// For a batch in which a work becomes published: the reason of `qs clear` excuses it only until then.
export const endClear = (db: Db, work: string) =>
  db.update(s.works).set({ clearedReason: null }).where(eq(s.works.slug, work));

// Of the works that were published, those that no longer are, except where they were taken down on purpose: `qs clear`
// removed the text and the new one is not published yet, or a failed verification or audit is the latest one of each chapter
// that lost its approval.
export async function lostWorks(before: string[], db: Db): Promise<string[]> {
  const current = await publishedWorks(db);
  const records = await loadRecords(db);
  const cleared = new Set((await db.select().from(s.works).all()).filter((w) => w.clearedReason).map((w) => w.slug));
  const reopened = (work: string) => {
    const lost = [...(records.get(work)?.values() ?? [])].filter((r) => stateOf(r) !== 'approved');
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
  return before.filter((work) => !current.has(work) && !cleared.has(work) && !reopened(work)).sort();
}

// Reads the dump, not the database of the project, which another program may be using.
export async function withDump<T>(run: (db: Db) => T | Promise<T>): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'qs-published-'));
  try {
    const path = join(dir, 'dump.sqlite');
    await build(path, readDump(DUMP));
    return await withDb(path, run);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.main) console.log(JSON.stringify([...(await withDump(publishedWorks))]));
