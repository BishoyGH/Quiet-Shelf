// qs chapter get|show|outline|put
import { parseArgs } from 'node:util';
import { and, eq } from 'drizzle-orm';
import { type Db, type Write, write } from '../../src/db/client';
import { chapterEdits, chapterOutlines, chapters } from '../../src/db/schema';
import { toParagraphs } from '../source/fetch';
import { hashText } from '../store/hash';
import {
  assertReadable,
  clearChecks,
  dataOption,
  numbered,
  readText,
  requireSession,
  requireWork,
  withDb,
} from './shared';

const text = { type: 'string' } as const;

export async function chapter(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dataOption,
      file: text,
      title: text,
      note: text,
      position: text,
      session: text,
      from: text,
      to: text,
    },
  });
  const [action, slug, n] = positionals;
  const number = Number(n);
  if (
    (action !== 'get' && action !== 'show' && action !== 'outline' && action !== 'put') ||
    !Number.isInteger(number) ||
    number < 1
  )
    throw new Error('Use: qs chapter get|show|outline|put <slug> <number>');
  if (values.position !== undefined && !/^[1-9]\d*$/.test(values.position))
    throw new Error('--position must be a whole number from 1.');
  const position = values.position === undefined ? undefined : Number(values.position);
  const title = values.title === undefined ? undefined : assertReadable(values.title, 'title');
  // --note "" removes the note.
  const note = values.note === undefined ? undefined : values.note === '' ? null : assertReadable(values.note, 'note');

  const body = action === 'put' ? readText(values.file) : '';
  const bodyHash = hashText(body);

  const run = async (db: Db): Promise<string> => {
    const work = await requireWork(db, slug);
    const here = and(eq(chapters.work, work.slug), eq(chapters.number, number));
    const old = await db.select().from(chapters).where(here).get();
    // What was kept of the chapter when its old text was removed.
    const outline = await db
      .select()
      .from(chapterOutlines)
      .where(and(eq(chapterOutlines.work, work.slug), eq(chapterOutlines.number, number)))
      .get();
    if (action === 'outline') {
      if (!outline) throw new Error(`${work.slug} has no outline of a chapter ${number}.`);
      if (note !== undefined) {
        await db
          .update(chapterOutlines)
          .set({ note })
          .where(and(eq(chapterOutlines.work, work.slug), eq(chapterOutlines.number, number)))
          .run();
        outline.note = note;
      }
      return JSON.stringify(outline, null, 2);
    }
    if (action !== 'put') {
      if (!old) throw new Error(`${work.slug} has no chapter ${number}.`);
      return action === 'get' ? old.body : numbered(toParagraphs(old.body), values);
    }
    if (old && old.editedSince !== null && old.bodyHash !== bodyHash)
      throw new Error(
        `${work.slug} chapter ${number} was edited by hand, and this would undo it. Run \`qs save ${work.slug}\` first.`,
      );
    const changed =
      !old ||
      old.editedSince !== null ||
      old.bodyHash !== bodyHash ||
      (title !== undefined && old.title !== title) ||
      (note !== undefined && old.note !== note);
    // A change must say whose it is: that session can no longer review or verify the chapter.
    const session = changed || values.session !== undefined ? requireSession(values.session) : undefined;
    const writes: Write[] = [];
    if (old) {
      writes.push(db.update(chapters).set({ body, bodyHash, title, note, position, editedSince: null }).where(here));
      // The checks look at the title too, but their results are stored by the hash of the body.
      if (changed) writes.push(clearChecks(db, work.slug, number));
    } else {
      const newTitle = title ?? outline?.title;
      if (!newTitle) throw new Error('A new chapter needs --title.');
      writes.push(
        db.insert(chapters).values({
          work: work.slug,
          number,
          position: position ?? outline?.position ?? number,
          title: newTitle,
          note,
          body,
          bodyHash,
          draftSession: session,
        }),
      );
    }
    if (old && changed && session)
      writes.push(
        db.insert(chapterEdits).values({ id: Bun.randomUUIDv7(), work: work.slug, chapter: number, session }),
      );
    await write(db, writes);
    const due =
      !old && note === undefined && outline?.note
        ? `\nThe reader may need a note about: ${outline.note}. Write one or two short sentences: --note <text>.`
        : '';
    return `Saved ${work.slug} chapter ${number} (${bodyHash.slice(0, 12)}).${due}`;
  };
  return withDb(values.data, run);
}
