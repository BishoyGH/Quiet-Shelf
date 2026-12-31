// Runs one stage of the revision mechanism in a Claude Code session of its own:
//   bun run session review|verify|audit <slug> <chapter>
//   bun run session verify <slug>...    every chapter of these works that is not approved, one after the other
// The new session has its own ID, so `qs review`, `qs verify` and `qs audit` can tell the stages apart (docs/revision.md).
// It is told only the work and the chapter: a verifier or auditor must not hear about the findings from here.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { messageOf } from '../src/db/client';
import { requireWork } from '../tools/commands/shared';
import { missingChapters } from '../tools/review/published';
import { blocks, failuresOf, loadRecords, recordsFor, STATES, type State, stateOf } from '../tools/review/state';
import { DATA, withDb } from '../tools/store/files';

const USAGE = 'Use: bun run session review|verify|audit <slug> <chapter>, or bun run session verify <slug>...';
const STAGES = {
  review: { before: ['checked', 'draft'], after: ['reviewed'] },
  verify: { before: ['checked', 'reviewed'], after: ['approved'] },
  audit: { before: ['approved'], after: STATES }, // it can reopen the chapter: its record shows that it was done
} satisfies Record<string, { before: State[]; after: readonly State[] }>;
export type Stage = keyof typeof STAGES;

// Without a chapter: every chapter of the works.
export type Request = { stage: Stage; slugs: string[]; chapter?: number };

export function parse(argv: string[]): Request {
  const [stage, ...rest] = argv;
  if (!stage || !Object.hasOwn(STAGES, stage)) throw new Error(USAGE);
  const last = rest.at(-1) ?? '';
  const one = rest.length === 2 && /^\d+$/.test(last);
  if (one && !/^[1-9]/.test(last)) throw new Error(`"${last}" is not a chapter number. ${USAGE}`);
  const slugs = one ? rest.slice(0, 1) : rest;
  if (!slugs.length || (!one && stage !== 'verify')) throw new Error(USAGE);
  // A number among several works is a chapter in the wrong place.
  for (const slug of slugs)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || /^\d+$/.test(slug))
      throw new Error(`"${slug}" is not a slug. ${USAGE}`);
  return { stage: stage as Stage, slugs: [...new Set(slugs)], ...(one && { chapter: Number(last) }) };
}

export const claudeArgs = (stage: Stage, slug: string, chapter: number) => [
  '-p',
  `/${stage}-work ${slug} ${chapter}`,
  // Not the user's defaults: a weaker model misses errors (docs/revision.md).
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

export type Outcome = 'passed' | 'failed' | 'stopped';

// How one check of several ended. After `stopped` no other starts: the usage limit of the plan would stop it too, and a
// folder or a branch that is not as it was needs a look first.
export function outcomeOf(before: Situation, now: Situation, code: number): Outcome {
  if (code !== 0 || now.done <= before.done || now.changes || now.branch !== before.branch) return 'stopped';
  return now.state === 'approved' ? 'passed' : 'failed';
}

// The end of a run over several works: a line for each chapter, and what all of it cost.
export type Line = { name: string; result: string; cost?: number };
export const summary = (lines: Line[]) =>
  [
    ...lines.map((l) => `${l.name}: ${l.result}${l.cost === undefined ? '' : ` ($${l.cost.toFixed(2)})`}`),
    `Checks: $${lines.reduce((sum, l) => sum + (l.cost ?? 0), 0).toFixed(2)} at list price.`,
  ].join('\n');

export function costOf(output: string): number | undefined {
  try {
    const { total_cost_usd: cost } = JSON.parse(output);
    return typeof cost === 'number' ? cost : undefined;
  } catch {
    return undefined;
  }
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

const look = (stage: Stage, slug: string, chapter: number): Promise<Situation> =>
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

type Held = ReturnType<typeof lock>;

async function runStage(claude: string, held: Held, stage: Stage, slug: string, chapter: number, before: Situation) {
  // QS_STAGE tells scripts/stop-hook.ts that this session does one stage and does not merge.
  const child = Bun.spawn([claude, ...claudeArgs(stage, slug, chapter)], {
    env: { ...process.env, QS_STAGE: stage },
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'inherit',
  });
  held.add(child.pid);
  const kill = () => child.kill();
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, kill);
  const output = await new Response(child.stdout).text();
  const code = await child.exited;
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.off(signal, kill);
  console.log(reportOf(output));
  // What the records say counts, not what the session said.
  const now = await look(stage, slug, chapter);
  const wrong = problems(stage, before, now);
  console.log(`\n${slug} chapter ${chapter} after ${stage}: ${now.state} (claude exit code ${code}).`);
  if (wrong.length) console.log(wrong.join('\n'));
  return { ok: code === 0 && !wrong.length, outcome: outcomeOf(before, now, code), cost: costOf(output) };
}

// Checks every chapter of the works that is not approved yet. A failed one does not stop the others.
async function verifyAll(claude: string, held: Held, slugs: string[]): Promise<boolean> {
  // A typing error in the last work stops all of it, before anything is paid for.
  const chapters = await withDb(DATA, async (db) => {
    for (const slug of slugs) await requireWork(db, slug);
    const missing = await missingChapters(db);
    const found: { slug: string; chapter: number; missing: boolean }[] = [];
    for (const slug of slugs) {
      const saved = [...((await loadRecords(db, slug)).get(slug)?.keys() ?? [])];
      const absent = missing.get(slug) ?? [];
      if (!saved.length && !absent.length) throw new Error(`${slug} has no chapters.`);
      for (const chapter of [...saved, ...absent].sort((a, b) => a - b))
        found.push({ slug, chapter, missing: absent.includes(chapter) });
    }
    return found;
  });
  const lines: Line[] = [];
  let ok = true;
  let stopped = false;
  for (const { slug, chapter, missing } of chapters) {
    const name = `${slug} ${chapter}`;
    if (stopped || missing) {
      ok = false;
      lines.push({ name, result: missing ? 'not started: it is not translated yet' : 'not started' });
      continue;
    }
    try {
      const before = await look('verify', slug, chapter);
      if (before.state === 'approved') {
        lines.push({ name, result: 'approved before' });
        continue;
      }
      const problem = refusal('verify', before);
      if (problem) {
        ok = false;
        lines.push({ name, result: `not started: ${problem}` });
        // These two are true for every other chapter too.
        stopped = Boolean(before.changes) || !before.branch || before.branch === 'main';
        continue;
      }
      const { outcome, cost } = await runStage(claude, held, 'verify', slug, chapter, before);
      lines.push({ name, result: outcome === 'stopped' ? 'STOPPED, see above' : outcome, cost });
      if (outcome !== 'passed') ok = false;
      stopped = outcome === 'stopped';
    } catch (error) {
      // What was checked and paid for before still has to be in the summary.
      ok = false;
      stopped = true;
      lines.push({ name, result: `STOPPED: ${messageOf(error)}` });
    }
  }
  console.log(`\n${summary(lines)}`);
  return ok;
}

async function main(argv: string[]): Promise<number> {
  const { stage, slugs, chapter } = parse(argv);
  const claude = Bun.which('claude');
  if (!claude) throw new Error('The `claude` command is not on the PATH.');
  const held = lock();
  try {
    if (chapter === undefined) return (await verifyAll(claude, held, slugs)) ? 0 : 1;
    const [slug] = slugs;
    const before = await look(stage, slug, chapter);
    const problem = refusal(stage, before);
    if (problem) throw new Error(problem);
    return (await runStage(claude, held, stage, slug, chapter, before)).ok ? 0 : 1;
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
