// Fails when a change takes a published work off the site by mistake, for example by editing an approved chapter:
//   bun run check:published <commit>    (compares data/ with the one in that commit)
// What was published then is asked of the code of that commit, because the checks and the files can change.
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { lostWorks } from '../tools/review/published';
import { DATA, withDb } from '../tools/store/files';

const RULE = 'tools/review/published.ts';

function run(command: string[], options: { cwd?: string; stdin?: Buffer } = {}): Buffer {
  const result = Bun.spawnSync(command, options);
  if (!result.success) throw new Error(`${command.join(' ')}: ${result.stderr.toString().trim()}`);
  return result.stdout;
}

const commit = process.argv[2];
if (!commit) {
  console.error('Use: bun run check:published <commit>');
  process.exit(1);
}
// Inside node_modules, git ignores it and the old code finds its packages.
const dir = join('node_modules', '.qs-published');
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
try {
  const archive = run(['git', 'archive', commit, 'data', 'src', 'tools']);
  run(['tar', '-xf', '-'], { cwd: dir, stdin: archive });
  if (!existsSync(join(dir, RULE))) console.log(`${commit} is older than the publishing gate: nothing to compare.`);
  else {
    const before: string[] = JSON.parse(run([process.execPath, RULE], { cwd: dir }).toString());
    const lost = await withDb(DATA, (db) => lostWorks(before, db));
    console.log(`Works published in ${commit}: ${before.length}. Lost since: ${lost.length}.`);
    if (lost.length) {
      console.error(`${lost.join('\n')}\nReview and verify them again before merging (\`bun run qs status <slug>\`).`);
      process.exitCode = 1;
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
