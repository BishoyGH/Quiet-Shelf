// `bun run qs:import`: fills the database from site.ts, src/content/, glossary.md and the
// revision reports, then writes data/dump/. Markdown stays the source until P3.2 (TASKS.md),
// so it replaces what the database holds.
import { closeDb, type Db, openDb } from '../src/db/client';
import * as s from '../src/db/schema';
import { dump, restore } from './db/dump';
import { DB, DUMP } from './db/paths';
import { build } from './import/build';

const git = (...args: string[]) => {
  const run = Bun.spawnSync(['git', ...args]);
  if (run.exitCode !== 0) throw new Error(run.stderr.toString());
  return run.stdout.toString().trim();
};

// Added dates come from git; without the history they would be "now" and differ on each run.
function assertHistory() {
  if (git('rev-parse', '--is-shallow-repository') === 'true')
    throw new Error('This clone is shallow: fetch all history.');
  const loose = git('status', '--porcelain', '--', 'src/content');
  if (loose) throw new Error(`Commit the texts first:\n${loose}`);
}

export function load(db: Db, rows: ReturnType<typeof build>['rows']) {
  // Records about the texts would be orphaned or wrong after a reload.
  for (const table of [s.reviews, s.checks, s.alignments, s.bibleQuotes, s.allowlist])
    if (
      db
        .select()
        .from(table as typeof s.reviews)
        .limit(1)
        .all().length
    )
      throw new Error('The database already holds review records; the import would lose them.');

  db.$client.transaction(() => {
    // Children first when deleting, parents first when inserting.
    const tables = [
      [s.authors, rows.authors],
      [s.genres, rows.genres],
      [s.shelves, rows.shelves],
      [s.works, rows.works],
      [s.workAuthors, rows.workAuthors],
      [s.workGenres, rows.workGenres],
      [s.sources, rows.sources],
      [s.chapters, rows.chapters],
      [s.images, rows.images],
      [s.glossary, rows.glossary],
      [s.notes, rows.notes],
      [s.noteWorks, rows.noteWorks],
    ] as const;
    for (const [table] of [...tables].reverse()) db.delete(table as typeof s.authors).run();
    for (const [table, list] of tables)
      for (const row of list)
        db.insert(table as typeof s.authors)
          .values(row as never)
          .run();
  })();
}

if (import.meta.main) {
  try {
    assertHistory();
    const { rows, problems } = build();
    // Start from the dump, so that the guard in `load` sees every record it holds. This also
    // refuses a database with changes that were never dumped.
    restore(DB, DUMP);
    const db = openDb(DB);
    try {
      load(db, rows);
      const changed = dump(db, DUMP, DB);
      console.log(
        Object.entries(rows)
          .map(([name, list]) => `${name}: ${list.length}`)
          .join(', '),
      );
      console.log(`Wrote ${changed.length} changed files to ${DUMP}/.`);
    } finally {
      closeDb(db);
    }
    if (problems.length) console.log(`\nNot read or not matched (${problems.length}):\n  ${problems.join('\n  ')}`);
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
