// Fails when a change takes a published work off the site by mistake, for example by editing an approved chapter:
//   bun scripts/check-published.ts <commit>    (compares data/dump/ with the one in that commit)
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withDb } from '../tools/commands/shared';
import { restore } from '../tools/db/dump';
import { DUMP } from '../tools/db/paths';
import { lostWorks } from '../tools/review/published';

const commit = process.argv[2];
if (!commit) {
  console.error('Use: bun scripts/check-published.ts <commit>');
  process.exit(1);
}
const dir = mkdtempSync(join(tmpdir(), 'qs-published-'));
try {
  // Relative paths, because `tar` on Windows takes "C:" for the name of a computer.
  const archive = Bun.spawnSync(['git', 'archive', commit, DUMP]);
  if (!archive.success) throw new Error(archive.stderr.toString().trim());
  const unpack = Bun.spawnSync(['tar', '-xf', '-'], { cwd: dir, stdin: archive.stdout });
  if (!unpack.success) throw new Error(unpack.stderr.toString().trim());
  const [before, after] = [join(dir, 'before.sqlite'), join(dir, 'after.sqlite')];
  restore(before, join(dir, DUMP));
  restore(after, DUMP);
  const lost = withDb(before, (b) => withDb(after, (a) => lostWorks(b, a)));
  console.log(`Published works lost since ${commit}: ${lost.length}.`);
  if (lost.length) {
    console.error(`${lost.join('\n')}\nReview and verify them again before merging (\`bun run qs status <slug>\`).`);
    process.exitCode = 1;
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
