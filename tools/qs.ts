// The `qs` command: `bun run qs <command>`.
import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { closeDb, messageOf, openDb } from '../src/db/client';
import { allow } from './commands/allow';
import { approve } from './commands/approve';
import { candidate } from './commands/candidate';
import { chapter } from './commands/chapter';
import { check } from './commands/check';
import { clear } from './commands/clear';
import { draft } from './commands/draft';
import { glossary } from './commands/glossary';
import { note } from './commands/note';
import { queue } from './commands/queue';
import { auditStage, review, verify } from './commands/review';
import { withDb } from './commands/shared';
import { alignCommand, source } from './commands/source';
import { audit, status } from './commands/status';
import { translate } from './commands/translate';
import { work } from './commands/work';
import { difference, dump, importDump, restore } from './db/dump';

import { DB, DUMP } from './db/paths';

const USAGE = `Usage: bun run qs <command>
  snapshot [--check]              write the text of the database to ${DUMP}/, or only compare the two
  restore [--force]               fill an empty D1 database, or rebuild a --db file, from ${DUMP}/
  work add|set|show <slug>        --kind --title --original --byline --byline-original --year --blurb
                                  --color [--author]... [--genre]... [--source --source-role --source-language
                                  --source-edition --source-rights --batch]
  chapter get|show|put <slug> <n> show numbers the paragraphs [--from --to]; put reads --file or standard input
                                  [--title --note --position --session]; what is left out comes from the outline
  chapter outline <slug> <n>      what was kept of a chapter whose text was removed; --note <English text> records what
                                  the reader may need a note about
  clear <slug>... --reason <text> remove the texts of these works and all records about them, keeping an outline of
                                  each chapter; only on the owner's word
  queue                           the works still to translate, in order, and where each stands
  queue add|remove <slug>... | start|stop <slug>  add takes [--at N]; start marks a work as being translated
  candidate [--genre --kind]      works that could be translated later, shortest first; they are not in the library
  candidate add <slug>            --kind --title --original --byline --byline-original --year --genre --blurb
                                  --words --language --source --rights; \`work add\` with the same slug takes it off the list
  candidate remove <slug>...
  candidate targets | target story|novel|book <genre> <number>  how many works each form and genre has, and should have
  glossary find <text> | add | set <id>  [--english --arabic --original-form --notes --work]
  source fetch|record|status|show <slug>  [--role original|relay] [--accept]; text goes to data/sources/;
                                  record takes a text saved there by hand; show numbers the paragraphs [--from --to]
  align <slug> <n>                match a chapter with its source [--role --from --to --save];
                                  --save --fresh forgets the decisions made by hand;
                                  --source N | --arabic N settles a gap: --reason says why it has no partner,
                                  --with N joins it to the paragraph on the other side that it belongs to
  draft <slug>...                 translate the missing chapters of these works, save, align and check them [--chapter N];
                                  --plan only shows the words, the cost and the names that the translator is given
  translate <slug> <n>            translate a chapter from its original into data/translations/ [--from --to --model --out --api-key];
                                  the database does not change
  check <slug> | --all            run the automatic checks [--only <name> --no-links --verbose]; results are stored by text hash
  allow list|add <slug> | remove <id>  exceptions to the checks: list shows the exact values that can be
                                  accepted; add takes --check --value --reason [--chapter]
  status [<slug> | <batch>]       chapters in each state, by batch, by work or by chapter
  audit [--count 5]               pick random published works to read again (audit start, below, records one)
  review start|finding|finish <slug> <n>          one session reads the whole chapter
  verify start|sample|finding|finish <slug> <n>   another session checks every paragraph, then the findings
  audit start|sample|finding|finish <slug> <n>    the same for approved text; one that fails reopens the whole batch
                                  start: --model; sample, review finish: --paragraphs 1-40|all
                                  finding: --category --severity [--paragraph --source-quote --before --after
                                  --status open|fixed|rejected --reason], or --id <finding> to change one
                                  finish: --verdict passed|failed [--score accuracy=4]...
  approve <slug> --title <its title> --reason <text>  record that the owner approved every chapter of a new translation as it is now,
                                  in place of a review and a verification; only on the owner's word,
                                  or under the standing approval (CLAUDE.md)
  note list [<slug>] [--kind] | add  --kind (--text | --file) [--heading] [--work]...
--api-key (draft, translate) bills ANTHROPIC_API_KEY; without it the plan is used, even if the key is set.
Options for every command: --db <file> instead of D1; snapshot and restore also take
 --dir <folder> (default ${DUMP})`;

const COMMANDS: Record<string, (argv: string[]) => string | Promise<string>> = {
  work,
  chapter,
  glossary,
  note,
  check,
  source,
  align: alignCommand,
  allow,
  approve,
  candidate,
  clear,
  draft: (argv) => draft(argv),
  queue,
  review,
  verify,
  translate,
  status,
  audit: async (argv) => (/^[a-z]/.test(argv[0] ?? '') ? await auditStage(argv) : await audit(argv)),
};

// The commit takes what is staged, so a dump that was written but not added would be left behind.
function assertStaged(dir: string) {
  const git = Bun.spawnSync([
    'git',
    'ls-files',
    '--modified',
    '--deleted',
    '--others',
    '--exclude-standard',
    '--',
    dir,
  ]);
  if (git.exitCode !== 0) throw new Error(git.stderr.toString());
  const left = git.stdout.toString().trim();
  if (left) throw new Error(`Not staged, run \`git add ${dir}\`:\n${left}`);
}

async function main(argv: string[]) {
  const run = COMMANDS[argv[0] ?? ''];
  if (run) {
    const out = await run(argv.slice(1));
    // A chapter comes out exactly as stored, so that get and put round-trip.
    process.stdout.write(argv[0] === 'chapter' && argv[1] === 'get' ? out : `${out}\n`);
    return;
  }
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      db: { type: 'string', default: DB },
      dir: { type: 'string', default: DUMP },
      check: { type: 'boolean' },
      force: { type: 'boolean' },
      'if-present': { type: 'boolean' },
      staged: { type: 'boolean' },
    },
  });
  const [command] = positionals;

  if (command === 'restore') {
    if (values.db === DB) await withDb(DB, (db) => importDump(db, values.dir));
    else await restore(values.db, values.dir, { force: values.force });
    console.log(`Restored ${values.db} from ${values.dir}/.`);
  } else if (command === 'snapshot' || command === 'dump') {
    if (values.staged) assertStaged(values.dir);
    // The pre-commit hook asks only about a local file: D1 is ahead of the snapshot until it is taken.
    if (values['if-present'] && !existsSync(values.db)) return;
    if (values.db !== DB && !existsSync(values.db)) throw new Error(`No database at ${values.db}.`);
    const db = openDb(values.db);
    try {
      if (values.check) {
        const changed = await difference(db, values.dir);
        if (changed.length)
          throw new Error(
            `The database and ${values.dir}/ differ:\n  ${changed.join('\n  ')}\n` +
              'Run `bun run qs snapshot` to take the database into the files.',
          );
      } else {
        console.log(
          `Wrote ${(await dump(db, values.dir, values.db === DB ? undefined : values.db)).length} changed files to ${values.dir}/.`,
        );
      }
    } finally {
      closeDb(db);
    }
  } else {
    throw new Error(USAGE);
  }
}

try {
  await main(Bun.argv.slice(2));
} catch (e) {
  console.error(messageOf(e));
  process.exit(1);
}
