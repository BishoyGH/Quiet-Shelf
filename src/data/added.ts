import { execFileSync } from 'node:child_process';

// Date a work was first committed to git (earliest add of any of its text files).
// Falls back to build time when git has no record (uncommitted work) or is unavailable.
export function addedDate(paths: string[]): string {
  try {
    const out = execFileSync('git', ['log', '--diff-filter=A', '--format=%aI', '--', ...paths], { encoding: 'utf8' });
    const times = out
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Date.parse(s))
      .filter((n) => !Number.isNaN(n));
    if (times.length) return new Date(Math.min(...times)).toISOString();
  } catch {}
  return new Date().toISOString();
}
