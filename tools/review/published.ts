// Which works are published: those with chapters, all of them approved ("Decisions" in TASKS.md).
// Run as a script, it prints those of the dump in this folder (for scripts/check-published.ts).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

export function publishedWorks(db: Db): Set<string> {
  const approved = ([work, chapters]: [string, number[]]) =>
    chapters.every((n) => stateOf(recordsFor(db, work, n)) === 'approved');
  return new Set([...chaptersByWork(db)].filter(approved).map(([work]) => work));
}

// Of the works that were published, those that no longer are, except where a failed verification or audit took them
// down on purpose: it is then the latest one of each chapter that lost its approval.
export function lostWorks(before: string[], db: Db): string[] {
  const published = publishedWorks(db);
  const chapters = chaptersByWork(db);
  const reopened = (work: string) => {
    const lost = (chapters.get(work) ?? [])
      .map((n) => recordsFor(db, work, n))
      .filter((r) => stateOf(r) !== 'approved');
    const latest = (r: (typeof lost)[number]) =>
      r.reviews
        .filter((x) => x.stage !== 'review' && x.finishedAt !== null)
        .sort((a, b) => ((a.finishedAt as string) < (b.finishedAt as string) ? -1 : 1))
        .at(-1);
    return lost.length > 0 && lost.every((r) => latest(r)?.verdict === 'failed');
  };
  return before.filter((work) => !published.has(work) && !reopened(work)).sort();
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
