// Dates in the library come from git history, so a shallow clone (common on CI) would
// give every work the tip commit's date. Fetch the full history first if needed.
import { execFileSync } from 'node:child_process';

const git = (...a: string[]) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
try {
  if (git('rev-parse', '--is-shallow-repository') === 'true') {
    console.log('Shallow clone detected: fetching full history for added dates…');
    git('fetch', '--unshallow', '--quiet');
  }
} catch (e) {
  console.warn(
    'Could not unshallow git history; added dates may be inaccurate:',
    String((e as Error).message || e).split('\n')[0],
  );
}
