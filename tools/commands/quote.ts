// qs quote list|add|remove: Bible quotations, which the check "bible" compares word for word with the text
import { parseArgs } from 'node:util';
import { eq } from 'drizzle-orm';
import { write } from '../../src/db/client';
import { bibleQuotes } from '../../src/db/schema';
import { bible } from '../checks/bible';
import { recordsFor } from '../review/state';
import { check } from './check';
import { assertArabic, assertReadable, dataOption, requireWork, withDb } from './shared';

const text = { type: 'string' } as const;
const USE =
  'Use: qs quote add <slug> <chapter> --reference <English reference> --text <words of Van Dyck>, qs quote list [<slug>], or qs quote remove <id>';

export async function quote(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dataOption, reference: text, text },
  });
  const [action, slug, n] = positionals;

  if (action === 'list')
    return withDb(values.data, async (db) => {
      const work = slug && (await requireWork(db, slug)).slug;
      const rows = (await db.select().from(bibleQuotes).all()).filter((q) => !work || q.work === work);
      return rows.map((q) => `${q.id}  ${q.work} ${q.chapter}, ${q.reference}: «${q.text}»`).join('\n') || 'None.';
    });

  if (action === 'add') {
    if (!values.reference || !values.text || !/^[1-9]\d*$/.test(n ?? '')) throw new Error(USE);
    const row = {
      reference: assertReadable(values.reference, '--reference').trim(),
      text: assertArabic(values.text, '--text').trim(),
    };
    const work = await withDb(values.data, async (db) => {
      const { chapter } = await recordsFor(db, (await requireWork(db, slug)).slug, Number(n));
      const [problem] = bible.run({ chapter, bibleQuotes: [row] } as never);
      if (problem) throw new Error(`${problem.message} Copy it into the text from Van Dyck (1865) first.`);
      await write(db, [
        db.insert(bibleQuotes).values({ id: Bun.randomUUIDv7(), work: chapter.work, chapter: chapter.number, ...row }),
      ]);
      return chapter.work;
    });
    return `Recorded ${row.reference} in ${work} chapter ${n}.`;
  }

  if (action === 'remove') {
    const work = await withDb(values.data, async (db) => {
      const row = await db
        .select()
        .from(bibleQuotes)
        .where(eq(bibleQuotes.id, slug ?? ''))
        .get();
      if (!row) throw new Error(USE);
      await write(db, [db.delete(bibleQuotes).where(eq(bibleQuotes.id, row.id))]);
      return row.work;
    });
    await check([work, '--only', 'bible', '--no-links', '--data', values.data]);
    return 'Removed.';
  }

  throw new Error(USE);
}
