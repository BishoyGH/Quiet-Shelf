// Which works a session is translating (`qs queue start`). A branch does not show that to another worktree, so it is
// kept beside the git data that all worktrees of this computer share. A claim stays when the text is saved: until the
// branch is merged, the other worktrees still see the work as waiting.
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export type Claims = Map<string, string>; // slug → since when, and in which folder

const real = (path: string) => realpathSync.native(resolve(path)).replaceAll('\\', '/');

function folderOf(dir: string): string {
  const git = Bun.spawnSync([
    'git',
    '-C',
    dir,
    'rev-parse',
    '--path-format=absolute',
    '--show-toplevel',
    '--git-common-dir',
  ]);
  const [top, common] = git.success ? git.stdout.toString().trim().split('\n') : [];
  // Only for the catalogue itself. A copy for a trial or a test keeps its own, so it cannot end a real claim.
  if (top && common && existsSync(join(top, 'data')) && real(join(top, 'data')) === real(dir))
    return join(common, 'qs-claims');
  return join(resolve(dir), '.claims');
}

export const newClaim = (dir: string) => `${new Date().toISOString()} in ${real(dir)}`;
// Whether another worktree has this work. Its text may be there already, and is not visible here.
export const isElsewhere = (claim: string, dir: string) => !claim.endsWith(` in ${real(dir)}`);

export function claimsOf(dir: string) {
  const folder = folderOf(dir);
  const all = (): Claims =>
    new Map(
      (existsSync(folder) ? readdirSync(folder) : []).map((slug) => [slug, readFileSync(join(folder, slug), 'utf8')]),
    );
  const before = all();
  // Adds the new claims. Of two sessions that claim one work at once, the second gets an error.
  const add = (now: Claims) => {
    const added: string[] = [];
    const undo = () => {
      for (const slug of added) rmSync(join(folder, slug), { force: true });
    };
    for (const [slug, since] of now) {
      if (before.has(slug)) continue;
      mkdirSync(folder, { recursive: true });
      try {
        writeFileSync(join(folder, slug), since, { flag: 'wx' });
      } catch {
        undo();
        throw new Error(`Another session just started ${slug}, so nothing was written.`);
      }
      added.push(slug);
    }
    return undo;
  };
  // Ends those of `works` that are not in `now`. Another branch can have claims on works that this one does not know.
  const drop = (now: Claims, works: string[]) => {
    for (const slug of works) if (before.has(slug) && !now.has(slug)) rmSync(join(folder, slug), { force: true });
  };
  return { all: before, add, drop };
}
