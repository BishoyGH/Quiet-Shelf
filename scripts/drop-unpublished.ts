// Removes from dist/ the covers and illustrations of works that have no page in this build. Astro copies all of
// public/, and "download the library" would offer them.
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { COVERS, coverPath } from '../src/data/covers';

export function dropUnpublished(dir: string): number {
  const names = (path: string) => (existsSync(join(dir, path)) ? readdirSync(join(dir, path)) : []);
  const slugs = [...names('stories'), ...names('books')];
  const keep = new Set([
    ...slugs.map((slug) => `/images/${slug}`),
    ...slugs.flatMap((slug) => COVERS.map((c) => coverPath(slug, c.name))),
  ]);
  const unused = [
    ...names('images')
      .filter((name) => name !== 'covers')
      .map((name) => `/images/${name}`),
    ...names('images/covers').map((name) => `/images/covers/${name}`),
  ].filter((path) => !keep.has(path));
  for (const path of unused) rmSync(join(dir, path), { recursive: true });
  return unused.length;
}

if (import.meta.main) {
  const dir = process.argv[2] ?? 'dist';
  if (!existsSync(dir)) {
    console.error(`No ${dir}/ folder; run the build first.`);
    process.exit(1);
  }
  console.log(`Pictures of unpublished works removed from ${dir}/: ${dropUnpublished(dir)}.`);
}
