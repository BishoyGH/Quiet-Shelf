// qs approve <slug> --title <title> --reason <text>
import { parseArgs } from 'node:util';
import { sql } from 'drizzle-orm';
import { guard, write } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { endClear, missingChapters } from '../review/published';
import { blocking, checkProblems, loadRecords, stateOf } from '../review/state';
import { assertReadable, dbOption, requireSession, requireWork, withDb } from './shared';

// Records the owner's approval of a whole work. All of its chapters, or none.
export async function approve(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, title: { type: 'string' }, reason: { type: 'string' }, session: { type: 'string' } },
  });
  if (positionals.length !== 1 || values.reason === undefined || values.title === undefined)
    throw new Error('Use: qs approve <slug> --title <its Arabic title> --reason <what the owner read and decided>');
  const reason = assertReadable(values.reason, '--reason').trim();
  const session = requireSession(values.session);
  return withDb(values.db, async (db) => {
    const work = await requireWork(db, positionals[0]);
    // A wrong slug would publish a text that nobody approved.
    if (values.title !== work.title) throw new Error(`The title of ${work.slug} is «${work.title}».`);
    const records = [...((await loadRecords(db, work.slug)).get(work.slug)?.values() ?? [])];
    if (!records.length) throw new Error(`${work.slug} has no chapters.`);
    const missing = (await missingChapters(db)).get(work.slug);
    if (missing) throw new Error(`${work.slug} is not complete. Still to translate: chapter ${missing.join(', ')}.`);
    const problems = records.flatMap((r) => [
      ...checkProblems(r).map((p) => `chapter ${r.chapter.number}: ${p}`),
      ...(blocking(r).length ? [`chapter ${r.chapter.number}: ${blocking(r).length} open findings`] : []),
      ...(r.sourceHash ? [] : [`chapter ${r.chapter.number}: the original source has no recorded text`]),
    ]);
    if (problems.length) throw new Error(`${work.slug} cannot be approved yet:\n${problems.join('\n')}`);
    const open = records.filter((r) => stateOf(r) !== 'approved');
    const at = new Date().toISOString();
    await write(db, [
      // What was judged must still be there.
      ...records.map((r) =>
        guard(
          db,
          sql`exists (select 1 from chapters where work = ${work.slug} and number = ${r.chapter.number} and body_hash = ${r.chapter.bodyHash} and title = ${r.chapter.title} and note is ${r.chapter.note})`,
        ),
      ),
      ...open.map((r) =>
        db.insert(s.ownerApprovals).values({
          id: Bun.randomUUIDv7(),
          work: work.slug,
          chapter: r.chapter.number,
          session,
          sourceHash: r.sourceHash as string,
          textHash: r.contentHash,
          reason,
          at,
        }),
      ),
      endClear(db, work.slug),
    ]);
    return `${work.slug}: ${open.length} of ${records.length} chapters approved by the owner.`;
  });
}
