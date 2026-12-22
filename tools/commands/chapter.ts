// qs chapter get|put
import { parseArgs } from 'node:util';
import { and, eq } from 'drizzle-orm';
import { chapters, reviews } from '../../src/db/schema';
import { hashText } from '../db/hash';
import { assertReadable, currentSession, dbOption, readText, requireWork, withDb } from './shared';

const text = { type: 'string' } as const;

export function chapter(argv: string[]): string {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, file: text, title: text, note: text, position: text, session: text },
  });
  const [action, slug, n] = positionals;
  const number = Number(n);
  if ((action !== 'get' && action !== 'put') || !Number.isInteger(number) || number < 1)
    throw new Error('Use: qs chapter get|put <slug> <number>');
  if (values.position !== undefined && !/^[1-9]\d*$/.test(values.position))
    throw new Error('--position must be a whole number from 1.');
  const position = values.position === undefined ? undefined : Number(values.position);
  const title = values.title === undefined ? undefined : assertReadable(values.title, 'title');
  // --note "" removes the note.
  const note = values.note === undefined ? undefined : values.note === '' ? null : assertReadable(values.note, 'note');

  return withDb(values.db, (db) => {
    const work = requireWork(db, slug);
    const here = and(eq(chapters.work, work.slug), eq(chapters.number, number));
    const old = db.select().from(chapters).where(here).get();
    if (action === 'get') {
      if (!old) throw new Error(`${work.slug} has no chapter ${number}.`);
      return old.body;
    }
    const body = readText(values.file);
    const bodyHash = hashText(body);
    // Whoever changes the text outside a review counts as its drafter, so cannot review or verify it.
    // A session with a review record is barred from the other stage by that record.
    const session = values.session ?? currentSession();
    const reviewing =
      session !== undefined &&
      db
        .select({ session: reviews.session })
        .from(reviews)
        .where(and(eq(reviews.work, work.slug), eq(reviews.chapter, number)))
        .all()
        .some((r) => r.session === session);
    const changed = old?.bodyHash !== bodyHash;
    const draftSession = values.session ?? (changed && !reviewing ? session : undefined);
    db.$client.transaction(() => {
      if (old) {
        db.update(chapters).set({ body, bodyHash, title, note, position, draftSession }).where(here).run();
      } else {
        if (!title) throw new Error('A new chapter needs --title.');
        db.insert(chapters)
          .values({
            work: work.slug,
            number,
            position: position ?? number,
            title,
            note,
            body,
            bodyHash,
            draftSession,
          })
          .run();
      }
    })();
    return `Saved ${work.slug} chapter ${number} (${bodyHash.slice(0, 12)}).`;
  });
}
