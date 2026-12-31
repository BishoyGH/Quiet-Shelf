// Which works a session is translating (`qs queue start`). A branch does not show that to another worktree, so it is
// kept beside the git data that all worktrees of this computer share. A claim stays when the text is saved: until the
// branch is merged, the other worktrees still see the work as waiting.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export type Claims = Map<string, string>; // slug → since when

function folderOf(dir: string): string {
  const git = Bun.spawnSync(['git', '-C', dir, 'rev-parse', '--path-format=absolute', '--git-common-dir']);
  // A folder outside a repository, such as that of a test, keeps its own.
  return git.success ? join(git.stdout.toString().trim(), 'qs-claims') : join(resolve(dir), '.claims');
}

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
