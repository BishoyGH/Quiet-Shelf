// qs approve <slug> --reason <text>
import { parseArgs } from 'node:util';
import { eq } from 'drizzle-orm';
import * as s from '../../src/db/schema';
import { blocking, checkProblems, recordsFor, stateOf } from '../review/state';
import { assertReadable, dbOption, requireSession, requireWork, withDb } from './shared';

// Records the owner's approval of a whole work. All of its chapters, or none.
export function approve(argv: string[]): string {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, reason: { type: 'string' }, session: { type: 'string' } },
  });
  if (positionals.length !== 1 || values.reason === undefined)
    throw new Error('Use: qs approve <slug> --reason <what the owner read and decided>');
  const reason = assertReadable(values.reason, '--reason').trim();
  const session = requireSession(values.session);
  return withDb(values.db, (db) => {
    const work = requireWork(db, positionals[0]);
    const chapters = db.select({ number: s.chapters.number }).from(s.chapters).where(eq(s.chapters.work, work.slug));
    const records = chapters.all().map((c) => recordsFor(db, work.slug, c.number));
    if (!records.length) throw new Error(`${work.slug} has no chapters.`);
    const problems = records.flatMap((r) => [
      ...checkProblems(r).map((p) => `chapter ${r.chapter.number}: ${p}`),
      ...(blocking(r).length ? [`chapter ${r.chapter.number}: ${blocking(r).length} open findings`] : []),
      ...(r.sourceHash ? [] : [`chapter ${r.chapter.number}: the original source has no recorded text`]),
    ]);
    if (problems.length) throw new Error(`${work.slug} cannot be approved yet:\n${problems.join('\n')}`);
    const open = records.filter((r) => stateOf(r) !== 'approved');
    const at = new Date().toISOString();
    db.$client.transaction(() => {
      for (const r of open)
        db.insert(s.ownerApprovals)
          .values({
            id: Bun.randomUUIDv7(),
            work: work.slug,
            chapter: r.chapter.number,
            session,
            sourceHash: r.sourceHash as string,
            textHash: r.contentHash,
            reason,
            at,
          })
          .run();
    })();
    return `${work.slug}: ${open.length} of ${records.length} chapters approved by the owner.`;
  });
}
