// qs save [<slug>...]: records chapters that were edited by hand, in their files
import { parseArgs } from 'node:util';
import { and, eq } from 'drizzle-orm';
import { messageOf, write } from '../../src/db/client';
import { alignments, chapterEdits, chapterOutlines, chapters, checks, sources } from '../../src/db/schema';
import { type Fetcher, fetchUrl } from '../source/fetch';
import { tidy } from '../store/files';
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

  // The form first: it says nothing about the text.
  const common = ['--data', values.data, '--dir', values.dir];
  await withDb(values.data, (db) => Promise.all(positionals.map((slug) => requireWork(db, slug))));
  const lines = (await tidy(values.data, positionals)).map((path) => `Wrote ${path} in the usual form.`);

  const todo = await withDb(values.data, async (db) => {
    const list = [];
    for (const c of await db.select().from(chapters).all()) {
      const named = positionals.includes(c.work);
      const edited = c.editedSince !== null;
      if (positionals.length ? !named : !edited) continue;
      const at = and(eq(chapters.work, c.work), eq(chapters.number, c.number));
      if (edited) {
        const name = `${c.work} chapter ${c.number}`;
        assertArabic(c.body, `text of ${name}`, 'Save the file as UTF-8.');
        assertArabic(c.title, `title of ${name}`, 'Save the file as UTF-8.');
        await write(db, [
          db.update(chapters).set({ editedSince: null }).where(at),
          db.insert(chapterEdits).values({ id: Bun.randomUUIDv7(), work: c.work, chapter: c.number, session }),
          clearChecks(db, c.work, c.number),
        ]);
      }
      // Where the chapter is in the original: from its outline, or from the alignment that it had.
      const rows = await db
        .select({ paragraphs: alignments.sourceParagraphs, hash: alignments.sourceHash, text: alignments.chapterHash })
        .from(alignments)
        .innerJoin(sources, eq(alignments.sourceId, sources.id))
        .where(and(eq(alignments.work, c.work), eq(alignments.chapter, c.number), eq(sources.role, 'original')))
        .all();
      const outline = await db
        .select()
        .from(chapterOutlines)
        .where(and(eq(chapterOutlines.work, c.work), eq(chapterOutlines.number, c.number)))
        .get();
      const original = await db
        .select()
        .from(sources)
        .where(and(eq(sources.work, c.work), eq(sources.role, 'original')))
        .get();
      // An earlier `qs save` may have stopped after the text was recorded.
      const align = edited || !rows.length || rows.some((r) => r.text !== c.bodyHash);
      const checked = await db
        .select()
        .from(checks)
        .where(and(eq(checks.work, c.work), eq(checks.chapter, c.number), eq(checks.chapterHash, c.bodyHash)))
        .all();
      if (!align && checked.length) continue;
      const used = rows.filter((r) => r.hash === original?.textHash).flatMap((r) => r.paragraphs);
      const range = outline || !used.length ? [] : ['--from', `${Math.min(...used)}`, '--to', `${Math.max(...used)}`];
      // Paragraph numbers of another source text could hide a missing passage.
      const lost = align && !outline && rows.length > 0 && !used.length;
      list.push({ work: c.work, number: c.number, edited, align, range, lost });
    }
    return list;
  });
  if (!todo.length) return [...lines, 'No edit is left to record.'].join('\n');

  for (const c of todo) if (c.edited) lines.push(`Saved ${c.work} chapter ${c.number}.`);
  for (const slug of new Set(todo.map((c) => c.work))) {
    let open = false;
    const settle = async (what: string, run: () => Promise<unknown>) => {
      try {
        await run();
      } catch (e) {
        open = true;
        process.exitCode = 1;
        lines.push(`${what}: ${messageOf(e)}`);
      }
    };
    await settle(slug, async () => {
      if (!(await source(['status', slug, ...common])).includes(': ok')) await source(['fetch', slug, ...common], get);
    });
    for (const c of open ? [] : todo.filter((x) => x.work === slug && x.align))
      await settle(`${slug} chapter ${c.number}`, async () => {
        if (c.lost)
          throw new Error(
            `The source changed since the chapter was aligned. Run: bun run qs align ${slug} ${c.number} --from N --to N --save`,
          );
        const options = [...c.range, '--save', '--session', session, ...common];
        const aligned = await alignCommand([slug, `${c.number}`, ...options]);
        if (!aligned.includes('No gaps.')) lines.push(aligned);
      });
    if (!open) await settle(slug, async () => lines.push(await check([slug, '--no-links', ...common])));
    if (open) lines.push(`The text of ${slug} is saved, but the rest is not done. Then run \`qs save ${slug}\` again.`);
  }
  return [...lines, 'A changed text has no approval: `qs status <slug>` shows its state.'].join('\n');
}
