// Runs one stage of the revision mechanism in a Claude Code session of its own:
//   bun run session review|verify|audit <slug> <chapter>
// The new session has its own ID, so `qs review`, `qs verify` and `qs audit` can tell the stages apart (P5.1 in TASKS.md).
// It is told only the work and the chapter: a verifier or auditor must not hear about the findings from here.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { messageOf } from '../src/db/client';
import { blocks, failuresOf, recordsFor, STATES, type State, stateOf } from '../tools/review/state';
import { DATA, withDb } from '../tools/store/files';

const USAGE = 'Use: bun run session review|verify|audit <slug> <chapter>';
const STAGES = {
  review: { before: ['checked', 'draft'], after: ['reviewed'] },
  verify: { before: ['checked', 'reviewed'], after: ['approved'] },
  audit: { before: ['approved'], after: STATES }, // it can reopen the chapter: its record shows that it was done
} satisfies Record<string, { before: State[]; after: readonly State[] }>;
export type Stage = keyof typeof STAGES;

export function parse(argv: string[]): { stage: Stage; slug: string; chapter: number } {
  const [stage, slug, chapter] = argv;
  if (argv.length !== 3 || !Object.hasOwn(STAGES, stage)) throw new Error(USAGE);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`"${slug}" is not a slug. ${USAGE}`);
  if (!/^[1-9]\d*$/.test(chapter)) throw new Error(`"${chapter}" is not a chapter number. ${USAGE}`);
  return { stage: stage as Stage, slug, chapter: Number(chapter) };
}

export const claudeArgs = (stage: Stage, slug: string, chapter: number) => [
  '-p',
  `/${stage}-work ${slug} ${chapter}`,
  // Not the user's defaults: a weaker model misses errors (P6.38 in TASKS.md).
  '--model',
  'opus',
  '--effort',
  'high',
  '--permission-mode',
  'auto',
  '--permission-prompts',
  'none',
  '--output-format',
  'json', // it also gives the cost
];

// `changes` are uncommitted files.
// `done` counts the finished records of this stage, `failures` the verifications that failed since the last approval,
// and `open` the critical and major findings that nobody answered.
export type Situation = {
  state: State;
  branch: string;
  changes: string;
  done: number;
  failures: number;
  open: number;
};
const MOST_FAILURES = 3; // then something else is wrong ("Unattended workflow" in CLAUDE.md)

// Why the stage cannot start, or undefined.
export function refusal(stage: Stage, { state, branch, changes, failures, open }: Situation): string | undefined {
  if (!branch || branch === 'main') return 'Switch to the branch of the revision first (revise/<slug>).';
  if (changes) return `Commit these changes first:\n${changes}`;
  if (!(STAGES[stage].before as State[]).includes(state))
    return `The chapter is "${state}"; ${stage} starts from ${STAGES[stage].before.join(' or ')}.`;
  if (stage !== 'verify') return;
  if (open) return `Answer the ${open} open critical or major findings first: bun run qs fix <slug> <chapter>.`;
  if (failures >= MOST_FAILURES)
    return `The chapter failed ${failures} verifications. Leave the work unpublished and report it to the owner.`;
}

// What is wrong after the stage. The stage commits what it changed in the folder, on the caller's branch.
export function problems(stage: Stage, before: Situation, now: Situation): string[] {
  return [
    (STAGES[stage].after as State[]).includes(now.state) ? '' : `The chapter did not reach ${STAGES[stage].after}.`,
    stage !== 'review' && now.done <= before.done ? `The session finished no ${stage}. This is not a failed one.` : '',
    now.branch === before.branch ? '' : `The session moved from branch ${before.branch} to ${now.branch || '(none)'}.`,
    now.changes && `Left uncommitted:\n${now.changes}`,
  ].filter(Boolean);
}

// What the session said at its end, its cost and its time.
export function reportOf(output: string): string {
  try {
    const { result, total_cost_usd: cost, duration_ms: ms } = JSON.parse(output);
    // An error has another form: show all of it.
    if (typeof result !== 'string' || typeof cost !== 'number' || typeof ms !== 'number') return output;
    return `${result}\n\nCost: $${Number(cost).toFixed(2)} at list price, ${Math.round(ms / 6000) / 10} minutes.`;
  } catch {
    return output;
  }
}

function git(...args: string[]): string {
  const run = Bun.spawnSync(['git', ...args]);
  if (!run.success) throw new Error(run.stderr.toString().trim());
  return run.stdout.toString().trim();
}

function running(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

// Stages share one working folder, so only one runs at a time. The lock holds the IDs of this
// process and of the Claude session it started, which can outlive it.
function lock() {
  const file = git('rev-parse', '--git-path', 'qs-session.lock');
  if (existsSync(file)) {
    const pid = readFileSync(file, 'utf8')
      .split(' ')
      .map(Number)
      .find((p) => p > 0 && running(p));
    if (pid) throw new Error(`Another stage is running (process ${pid}). Wait for it.`);
    rmSync(file);
  }
  writeFileSync(file, `${process.pid}`, { flag: 'wx' });
  return {
    add: (pid: number) => writeFileSync(file, `${process.pid} ${pid}`),
    release: () => rmSync(file, { force: true }),
  };
}

async function main(argv: string[]): Promise<number> {
  const { stage, slug, chapter } = parse(argv);
  const claude = Bun.which('claude');
  if (!claude) throw new Error('The `claude` command is not on the PATH.');
  const look = (): Promise<Situation> =>
    withDb(DATA, async (db) => {
      const records = await recordsFor(db, slug, chapter);
      return {
        state: stateOf(records),
        branch: git('branch', '--show-current'),
        changes: git('status', '--porcelain'),
        done: records.reviews.filter((x) => x.stage === stage && x.verdict !== null).length,
        failures: failuresOf(records),
        open: records.findings.filter(blocks).length,
      };
    });
  const held = lock();
  try {
    const before = await look();
    const problem = refusal(stage, before);
    if (problem) throw new Error(problem);
    // QS_STAGE tells scripts/stop-hook.ts that this session does one stage and does not merge.
    const child = Bun.spawn([claude, ...claudeArgs(stage, slug, chapter)], {
      env: { ...process.env, QS_STAGE: stage },
      stdin: 'ignore',
      stdout: 'pipe',
      stderr: 'inherit',
    });
    held.add(child.pid);
    for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill());
    const output = await new Response(child.stdout).text();
    const code = await child.exited;
    console.log(reportOf(output));
    // What the records say counts, not what the session said.
    const now = await look();
    const wrong = problems(stage, before, now);
    console.log(`\n${slug} chapter ${chapter} after ${stage}: ${now.state} (claude exit code ${code}).`);
    if (wrong.length) console.log(wrong.join('\n'));
    return code === 0 && !wrong.length ? 0 : 1;
  } finally {
    held.release();
  }
}

if (import.meta.main) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    console.error(messageOf(error));
    process.exitCode = 1;
  }
}
