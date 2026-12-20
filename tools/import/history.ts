// The same dates as src/data/added.ts, from one `git log` instead of one per work.
export function addedDates(dir = 'src/content'): (path: string) => string {
  const run = Bun.spawnSync([
    'git',
    '-c',
    'core.quotepath=off',
    'log',
    '--no-renames',
    '--diff-filter=A',
    '--format=>%aI',
    '--name-only',
    '--',
    dir,
  ]);
  if (run.exitCode !== 0) throw new Error(run.stderr.toString());
  const first = new Map<string, number>();
  let time = 0;
  for (const line of run.stdout.toString().split('\n')) {
    if (line.startsWith('>')) time = Date.parse(line.slice(1));
    else if (line) first.set(line, Math.min(time, first.get(line) ?? time));
  }
  return (path) => {
    const times = [...first].filter(([file]) => file === path || file.startsWith(`${path}/`)).map(([, t]) => t);
    if (!times.length) throw new Error(`git has no record of ${path}`);
    return new Date(Math.min(...times)).toISOString();
  };
}
