// The `qs` command: `bun run qs <command>`.
import { messageOf } from '../src/db/client';
import { allow } from './commands/allow';
import { approve } from './commands/approve';
import { candidate } from './commands/candidate';
import { chapter } from './commands/chapter';
import { check } from './commands/check';
import { clear } from './commands/clear';
import { correction } from './commands/correction';
import { draft } from './commands/draft';
import { glossary } from './commands/glossary';
import { note } from './commands/note';
import { queue } from './commands/queue';
import { quote } from './commands/quote';
import { auditStage, fix, review, verify } from './commands/review';
import { save } from './commands/save';
import { alignCommand, source } from './commands/source';
import { audit, status } from './commands/status';
import { translate } from './commands/translate';
import { work } from './commands/work';
import { DATA } from './store/files';

const USAGE = `Usage: bun run qs <command>
  save [<slug>...]                record chapters that were edited by hand in ${DATA}/works/, match them with the original
                                  and check them; without a slug, every work with such a chapter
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
                                  the text of the work does not change
  check <slug> | --all            run the automatic checks [--only <name> --no-links --verbose]; results are stored by text hash
  allow list|add <slug> | remove <id>  exceptions to the checks: list shows the exact values that can be
                                  accepted; add takes --check --value --reason [--chapter]
  status [<slug> | <batch>]       chapters in each state, by batch, by work or by chapter
  audit [--count 5]               pick random published works to read again (audit start, below, records one)
  review start|finding|finish <slug> <n>          one session reads the whole chapter and corrects it
  verify start|sample|finding|finish <slug> <n>   a session that had no part in the text compares every
                                  paragraph, then judges the earlier findings; passed: the chapter is approved
  audit start|sample|finding|finish <slug> <n>    the same for approved text; one that fails reopens the whole batch
                                  start: --model; sample, review finish: --paragraphs 1-40|all
                                  finding: --category --severity [--paragraph --source-quote --before --after
                                  --status open|fixed|rejected --reason], or --id <finding> to change one
                                  finish: --verdict passed|failed [--score accuracy=4]...
  fix <slug> <n>                  the open findings of a chapter; --id <finding> with --after <new wording> (or --reason),
                                  or --status rejected --reason, answers one after the text was corrected
  approve <slug> --title <its title> --reason <text>  record that the owner approved every chapter as it is now, in place
                                  of a verification; only on the owner's word about this text;
                                  --correction: only the paragraphs that passed the comparison below changed
  correction <slug> <n>           what changed in an approved text, before and after; compares only these paragraphs with
                                  the original, in calls without tools [--since <commit with the approved text>, or main]
  quote list [<slug>] | add <slug> <n> | remove <id>  Bible quotations that the text must have word for word:
                                  --reference "Luke 22:62" --text <words of Van Dyck>
  note list [<slug>] [--kind] | add  --kind (--text | --file) [--heading] [--work]...
--api-key (draft, translate) bills ANTHROPIC_API_KEY; without it the plan is used, even if the key is set.
For every command: --data <folder> instead of ${DATA}/`;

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
  correction,
  fix,
  quote,
  review,
  save: (argv) => save(argv),
  verify,
  translate,
  status,
  audit: async (argv) => (/^[a-z]/.test(argv[0] ?? '') ? await auditStage(argv) : await audit(argv)),
};

async function main(argv: string[]) {
  const run = COMMANDS[argv[0] ?? ''];
  if (!run) throw new Error(USAGE);
  const out = await run(argv.slice(1));
  // A chapter comes out exactly as stored, so that get and put round-trip.
  process.stdout.write(argv[0] === 'chapter' && argv[1] === 'get' ? out : `${out}\n`);
}

try {
  await main(Bun.argv.slice(2));
} catch (e) {
  console.error(messageOf(e));
  process.exit(1);
}
