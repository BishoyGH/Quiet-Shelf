// Claude Code runs this when Claude is about to end its turn (`Stop` in .claude/settings.json). If the branch
// holds unfinished work, it sends Claude back once ("Unattended workflow" in CLAUDE.md).
import { Database } from 'bun:sqlite';
import { existsSync } from 'node:fs';
import { DB } from '../tools/db/paths';

type Task = { type?: string; status?: string; command?: string };
export type StopInput = {
  session_id?: string;
  stop_hook_active?: boolean;
  permission_mode?: string;
  background_tasks?: Task[];
};
export type Repo = { branch: string; changes: number; unmerged: number };

// Servers run until they are stopped: they are not work that Claude waits for.
const SERVER = /\b(bun run (dev|preview|db:studio)|astro (dev|preview))\b/;

export function reasonToContinue(input: StopInput, repo: Repo, stage: boolean): string | undefined {
  if (stage || input.stop_hook_active || input.permission_mode === 'plan') return;
  if (input.background_tasks?.some((t) => !SERVER.test(t.command ?? ''))) return;
  const left = [
    repo.changes ? `${repo.changes} uncommitted files` : '',
    repo.branch !== 'main' && repo.unmerged ? `${repo.unmerged} commits that are not in origin/main` : '',
  ].filter(Boolean);
  if (!left.length) return;
  // A batch of translations waits, committed, until the owner has read it (.claude/skills/translate-batch).
  if (repo.branch.startsWith('text/') && !repo.changes) return;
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
// user started with /review-work or /verify-work has a record in the database.
function isStage(session: string | undefined): boolean {
  if (process.env.QS_STAGE) return true;
  if (!session || !existsSync(DB)) return false;
  const db = new Database(DB, { readonly: true });
  try {
    return db.query('select 1 from reviews where session = ?').get(session) !== null;
  } catch {
    return false; // a database without the table
  } finally {
    db.close();
  }
}

if (import.meta.main) {
  const input = (await Bun.stdin.json()) as StopInput;
  const repo = {
    branch: git('branch', '--show-current'),
    changes: git('status', '--porcelain').split('\n').filter(Boolean).length,
    unmerged: Number(git('rev-list', '--count', 'origin/main..HEAD')),
  };
  const reason = reasonToContinue(input, repo, isStage(input.session_id));
  if (reason) console.log(JSON.stringify({ decision: 'block', reason }));
}
