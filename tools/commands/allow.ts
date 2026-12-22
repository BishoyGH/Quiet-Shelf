// qs allow list|add|remove: exceptions that the automatic checks accept
import { parseArgs } from 'node:util';
import { eq } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import { allowlist } from '../../src/db/schema';
import { contextsFor, fetchLinker, type Linker, linkStatuses, runOne } from '../checks/run';
import { assertReadable, clearChecks, dbOption, requireWork, withDb } from './shared';
import { SOURCES } from './source';

const text = { type: 'string' } as const;

// What the checks report now and an exception could accept, with the exact value it needs.
function open(db: Db, work: string, dir: string, links: Awaited<ReturnType<typeof linkStatuses>> = new Map()) {
  return contextsFor(db, work, { sourcesDir: dir, links }).flatMap((ctx) =>
    runOne(ctx).checks.flatMap((c) =>
      c.findings.flatMap((f) =>
        f.value === undefined ? [] : [{ chapter: ctx.chapter.number, check: c.name, value: f.value, result: f.result }],
      ),
    ),
  );
}

export async function allow(argv: string[], linker: Linker = fetchLinker): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, check: text, value: text, reason: text, chapter: text, dir: text },
  });
  const [action, slug] = positionals;
  const dir = values.dir ?? SOURCES;
  const chapter = values.chapter === undefined ? undefined : Number(values.chapter);
  if (chapter !== undefined && (!Number.isInteger(chapter) || chapter < 1))
    throw new Error('--chapter must be a whole number from 1.');
  const here = (n: number) => chapter === undefined || n === chapter;

  if (action === 'list')
    return withDb(values.db, (db) => {
      const work = requireWork(db, slug).slug;
      const accepted = db
        .select()
        .from(allowlist)
        .all()
        .filter((a) => (a.work === null || a.work === work) && (a.chapter === null || here(a.chapter)));
      const left = open(db, work, dir).filter((f) => here(f.chapter));
      return [
        accepted.length ? 'Accepted:' : 'Nothing is accepted yet.',
        ...accepted.map(
          (a) => `  ${a.id}  ${a.check}${a.chapter ? `, chapter ${a.chapter}` : ''}: «${a.value}» (${a.reason})`,
        ),
        left.length ? 'Reported, and can be fixed or accepted:' : 'Nothing reported can be accepted.',
        ...new Set(left.map((f) => `  ${f.result} ${f.check}, chapter ${f.chapter}: ${f.value}`)),
      ].join('\n');
    });

  if (action === 'add') {
    if (!values.check || !values.value || !values.reason)
      throw new Error('Use: qs allow add <slug> --check <name> --value <exact text> --reason <why> [--chapter N]');
    const { check } = values;
    const { value } = values; // compared with what the check reports, so a damaged one is refused below
    // Only a link that is dead now can be accepted. `list` tries none, so it does not show them.
    const links = await linkStatuses(check === 'metadata' ? [value] : [], linker);
    const reason = assertReadable(values.reason, 'reason').trim();
    return withDb(values.db, (db) => {
      const work = requireWork(db, slug).slug;
      return db.$client
        .transaction(() => {
          // An exception that matches nothing is a typing mistake, and would do nothing without a word.
          if (!open(db, work, dir, links).some((f) => f.check === check && f.value === value && here(f.chapter)))
            throw new Error(
              `The ${check} check does not report exactly «${value}» there. \`qs allow list ${work}\` shows what can be accepted.`,
            );
          db.insert(allowlist)
            .values({ id: Bun.randomUUIDv7(), work, chapter: chapter ?? null, check, value, reason })
            .run();
          clearChecks(db, work, chapter, check);
          return `Accepted «${value}». Run \`qs check ${work}\` again.`;
        })
        .immediate();
    });
  }

  if (action === 'remove')
    return withDb(values.db, (db) =>
      db.$client
        .transaction(() => {
          const row = db
            .select()
            .from(allowlist)
            .where(eq(allowlist.id, slug ?? ''))
            .get();
          if (!row) throw new Error('Use: qs allow remove <id>, with an ID from `qs allow list <slug>`.');
          db.delete(allowlist).where(eq(allowlist.id, row.id)).run();
          clearChecks(db, row.work ?? undefined, row.chapter ?? undefined, row.check);
          return `«${row.value}» is no longer accepted. Run \`qs check ${row.work ?? '--all'}\` again.`;
        })
        .immediate(),
    );

  throw new Error('Use: qs allow list|add <slug>, or qs allow remove <id>');
}
