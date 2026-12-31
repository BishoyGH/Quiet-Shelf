// Claude Code runs this when Claude is about to end its turn (`Stop` in .claude/settings.json). If the branch
// holds unfinished work, it sends Claude back once ("Unattended workflow" in CLAUDE.md).
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { reviews } from '../src/db/schema';
import { DATA, withDb } from '../tools/store/files';

type Task = { type?: string; status?: string; command?: string };
export type StopInput = {
  session_id?: string;
  stop_hook_active?: boolean;
  permission_mode?: string;
  background_tasks?: Task[];
};
export type Repo = { branch: string; changes: number; unmerged: number };

// Servers run until they are stopped: they are not work that Claude waits for.
const SERVER = /\b(bun run (dev|preview)|astro (dev|preview))\b/;

export function reasonToContinue(input: StopInput, repo: Repo, stage: boolean): string | undefined {
  if (stage || input.stop_hook_active || input.permission_mode === 'plan') return;
  if (input.background_tasks?.some((t) => !SERVER.test(t.command ?? ''))) return;
  const left = [
    repo.changes ? `${repo.changes} uncommitted files` : '',
    repo.branch !== 'main' && repo.unmerged ? `${repo.unmerged} commits that are not in origin/main` : '',
  ].filter(Boolean);
  if (!left.length) return;
  return [
    `Branch ${repo.branch || '(none)'} has ${left.join(' and ')}.`,
    'If this is a task the user gave you, continue the "Unattended workflow" in CLAUDE.md now, up to the merge, without asking.',
    'Stop only if the user just asked a question or told you to stop, if the work is not yours, or if one of the reasons there to leave a pull request open applies; then say which.',
  ].join(' ');
}

function git(...args: string[]): string {
  const run = Bun.spawnSync(['git', ...args]);
  return run.success ? run.stdout.toString().trim() : '';
}

// A session that reviews or verifies does only that stage. `bun run session` marks the ones it starts; one that the
// user started with /review-work or /verify-work has a record in data/.
async function isStage(session: string | undefined): Promise<boolean> {
  if (process.env.QS_STAGE) return true;
  if (!session) return false;
  try {
    // The session may be in any folder of the project.
    const own = await withDb(join(git('rev-parse', '--show-toplevel'), DATA), (db) =>
      db.select().from(reviews).where(eq(reviews.session, session)).all(),
    );
    return own.length > 0;
  } catch {
    return false; // a file cannot be read: better to send a session back once than to say nothing
  }
}

if (import.meta.main) {
  const input = (await Bun.stdin.json()) as StopInput;
  const repo = {
    branch: git('branch', '--show-current'),
    changes: git('status', '--porcelain').split('\n').filter(Boolean).length,
    unmerged: Number(git('rev-list', '--count', 'origin/main..HEAD')),
  };
  // The files are read only if there would be something to say.
  let reason = reasonToContinue(input, repo, Boolean(process.env.QS_STAGE));
  if (reason && (await isStage(input.session_id))) reason = undefined;
  if (reason) console.log(JSON.stringify({ decision: 'block', reason }));
}
