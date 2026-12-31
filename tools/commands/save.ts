// qs save [<slug>...]: records chapters that were edited by hand, in their files
import { parseArgs } from 'node:util';
import { and, eq, isNotNull } from 'drizzle-orm';
import { messageOf, write } from '../../src/db/client';
import { alignments, chapterEdits, chapterOutlines, chapters, sources } from '../../src/db/schema';
import { type Fetcher, fetchUrl } from '../source/fetch';
import { check } from './check';
import { assertArabic, clearChecks, currentSession, dataOption, requireWork, withDb } from './shared';
import { alignCommand, SOURCES, source } from './source';

export async function save(argv: string[], get: Fetcher = fetchUrl): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dataOption, session: { type: 'string' }, dir: { type: 'string', default: SOURCES } },
  });
  // The owner may run this in a terminal, outside a Claude session. That edit has an ID of its own.
  const session = currentSession() ?? values.session ?? `terminal-${Bun.randomUUIDv7()}`;

  const saved = await withDb(values.data, async (db) => {
    for (const slug of positionals) await requireWork(db, slug);
    const edited = (await db.select().from(chapters).where(isNotNull(chapters.editedSince)).all()).filter(
      (c) => !positionals.length || positionals.includes(c.work),
    );
    const list = [];
    for (const c of edited) {
      const name = `${c.work} chapter ${c.number}`;
      assertArabic(c.body, `text of ${name}`, 'Save the file as UTF-8.');
      assertArabic(c.title, `title of ${name}`, 'Save the file as UTF-8.');
      await write(db, [
        db
          .update(chapters)
          .set({ editedSince: null })
          .where(and(eq(chapters.work, c.work), eq(chapters.number, c.number))),
        db.insert(chapterEdits).values({ id: Bun.randomUUIDv7(), work: c.work, chapter: c.number, session }),
        clearChecks(db, c.work, c.number),
      ]);
      // Where the chapter is in the original: from its outline, or from the alignment that it had.
      const at = and(eq(alignments.work, c.work), eq(alignments.chapter, c.number));
      const rows = await db
        .select({ paragraphs: alignments.sourceParagraphs })
        .from(alignments)
        .innerJoin(sources, eq(alignments.sourceId, sources.id))
        .where(and(at, eq(sources.role, 'original')))
        .all();
      const outline = await db
        .select()
        .from(chapterOutlines)
        .where(and(eq(chapterOutlines.work, c.work), eq(chapterOutlines.number, c.number)))
        .get();
      const used = rows.flatMap((r) => r.paragraphs);
      const range = outline || !used.length ? [] : ['--from', `${Math.min(...used)}`, '--to', `${Math.max(...used)}`];
      list.push({ work: c.work, number: c.number, range });
    }
    return list;
  });
  if (!saved.length) return 'Nothing was edited by hand.';

  const lines: string[] = [];
  const common = ['--data', values.data, '--dir', values.dir];
  for (const slug of new Set(saved.map((c) => c.work))) {
    try {
      if (!(await source(['status', slug, ...common])).includes(': ok')) await source(['fetch', slug, ...common], get);
      for (const c of saved.filter((x) => x.work === slug)) {
        lines.push(`Saved ${slug} chapter ${c.number}.`);
        const aligned = await alignCommand([
          slug,
          `${c.number}`,
          ...c.range,
          '--save',
          '--session',
          session,
          ...common,
        ]);
        if (!aligned.includes('No gaps.')) lines.push(aligned);
      }
      lines.push(await check([slug, '--no-links', ...common]));
    } catch (e) {
      process.exitCode = 1;
      lines.push(`${slug}: the edit is saved, but this is still to settle: ${messageOf(e)}`);
    }
  }
  return [...lines, 'A changed text has no approval: `qs status <slug>` shows its state.'].join('\n');
}
