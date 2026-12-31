// qs approve <slug> --title <title> --reason <text> [--correction]
import { parseArgs } from 'node:util';
import { eq } from 'drizzle-orm';
import { write } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { endClear, missingChapters } from '../review/published';
import { blocking, checkProblems, lastAligned, lastFailure, loadRecords, stateOf } from '../review/state';
import { assertReadable, dataOption, requireSession, requireWork, withDb } from './shared';

// Records the owner's approval of a whole work. All of its chapters, or none.
export async function approve(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dataOption,
      title: { type: 'string' },
      reason: { type: 'string' },
      session: { type: 'string' },
      correction: { type: 'boolean' },
    },
  });
  if (positionals.length !== 1 || values.reason === undefined || values.title === undefined)
    throw new Error('Use: qs approve <slug> --title <its Arabic title> --reason <what the owner read and decided>');
  const reason = assertReadable(values.reason, '--reason').trim();
  const session = requireSession(values.session);
  return withDb(values.data, async (db) => {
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
    if (values.correction) {
      // The last comparison of exactly this text counts, and it started from a text that was approved.
      const made = await db.select().from(s.corrections).where(eq(s.corrections.work, work.slug)).all();
      const failed = open.filter((r) => {
        const last = made
          .filter((c) => c.chapter === r.chapter.number && c.textHashAfter === r.contentHash)
          .sort((a, b) => (a.at < b.at ? -1 : 1))
          .at(-1);
        // One before a failed audit or a new alignment did not know of it.
        const current =
          last && last.at > lastFailure(r) && last.at >= lastAligned(r) && last.sourceHash === r.sourceHash;
        return !current || last.verdict !== 'passed';
      });
      if (failed.length)
        throw new Error(
          `The changed paragraphs have not passed the comparison with the original: ${failed.map((r) => `qs correction ${work.slug} ${r.chapter.number}`).join(', ')}.`,
        );
    } else if (/standing approval/i.test(reason) && open.length)
      throw new Error(
        `The standing approval ended for new texts (owner decision, 2026-12-31). Have each chapter checked: bun run session verify ${work.slug} <chapter>. This command is for the owner's own word about this text.`,
      );
    const at = new Date().toISOString();
    await write(db, [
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
