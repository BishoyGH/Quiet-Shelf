// The `qs` command: `bun run qs <command>`.
import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { closeDb, openDb } from '../src/db/client';
import { difference, dump, restore } from './db/dump';

const DB = 'data/quiet-shelf.sqlite';
const DUMP = 'data/dump';

const USAGE = `Usage: bun run qs <command>
  dump [--check] [--if-present]   write the database to ${DUMP}/, or only compare the two
  restore [--force]               rebuild the database from ${DUMP}/
Options for every command: --db <file> (default ${DB}), --dir <folder> (default ${DUMP})`;

function main(argv: string[]) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      db: { type: 'string', default: DB },
      dir: { type: 'string', default: DUMP },
      check: { type: 'boolean' },
      force: { type: 'boolean' },
      'if-present': { type: 'boolean' },
    },
  });
  const [command] = positionals;

  if (command === 'restore') {
    restore(values.db, values.dir, { force: values.force });
    console.log(`Restored ${values.db} from ${values.dir}/.`);
  } else if (command === 'dump') {
    if (!existsSync(values.db)) {
      if (values['if-present']) return;
      throw new Error(`No database at ${values.db}. Run \`bun run qs restore\` first.`);
    }
    const db = openDb(values.db);
    try {
      if (values.check) {
        const changed = difference(db, values.dir);
        if (changed.length)
          throw new Error(
            `The database and ${values.dir}/ differ:\n  ${changed.join('\n  ')}\n` +
              'Run `bun run qs dump` to keep the database, or `bun run qs restore` to keep the files.',
          );
      } else {
        console.log(`Wrote ${dump(db, values.dir, values.db).length} changed files to ${values.dir}/.`);
      }
    } finally {
      closeDb(db);
    }
  } else {
    throw new Error(USAGE);
  }
}

try {
  main(Bun.argv.slice(2));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
