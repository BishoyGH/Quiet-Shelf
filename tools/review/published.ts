// Which works are published: those with chapters, all of them approved ("Decisions" in TASKS.md).
import type { Db } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { recordsFor, reviewState, type State, stateOf } from './state';

export const allApproved = (states: State[]) => states.length > 0 && states.every((state) => state === 'approved');

function chaptersByWork(db: Db): Map<string, number[]> {
  const rows = db.select({ work: s.chapters.work, number: s.chapters.number }).from(s.chapters).all();
  const works = new Map<string, number[]>();
  for (const { work, number } of rows) works.set(work, [...(works.get(work) ?? []), number]);
  return works;
}

function worksWhere(db: Db, approved: (work: string, chapter: number) => boolean): Set<string> {
  const works = [...chaptersByWork(db)];
  return new Set(works.filter(([work, chapters]) => chapters.every((n) => approved(work, n))).map(([work]) => work));
}

export const publishedWorks = (db: Db) => worksWhere(db, (work, n) => stateOf(recordsFor(db, work, n)) === 'approved');

// The works published before a change that the change takes off the site, except where a new failed verification or
// audit did it on purpose. The rules of the checks may be newer than `before`, so its check results are not read.
export function lostWorks(before: Db, after: Db): string[] {
  const published = publishedWorks(after);
  const chapters = chaptersByWork(after);
  const known = new Set(
    before
      .select()
      .from(s.reviews)
      .all()
      .filter((r) => r.verdict === 'failed')
      .map((r) => r.id),
  );
  const reopened = (work: string) => {
    const lost = (chapters.get(work) ?? [])
      .map((n) => recordsFor(after, work, n))
      .filter((r) => stateOf(r) !== 'approved');
    return (
      lost.length > 0 &&
      lost.every((r) => r.reviews.some((x) => x.stage !== 'review' && x.verdict === 'failed' && !known.has(x.id)))
    );
  };
  return [...worksWhere(before, (work, n) => reviewState(recordsFor(before, work, n)) === 'approved')]
    .filter((work) => !published.has(work) && !reopened(work))
    .sort();
}
