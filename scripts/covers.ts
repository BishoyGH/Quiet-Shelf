// Draws the covers of the works: bun run covers [slug ...] [--force]
// Writes public/images/covers/<slug>.webp (tall) and <slug>-wide.webp for every work in data/dump/ that has none
// yet. With slugs or --force it draws again. The files are committed; after a change to scripts/covers/ or
// src/data/scenes.ts, run it with --force and look at the result.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';
import { COVERS, coverPath } from '../src/data/covers';
import { type Book, shelvesOf } from '../src/data/site';
import { type CoverWork, drawCover } from './covers/draw';

const OUT = 'public';

export function dumpedWorks(): CoverWork[] {
  return readdirSync('data/dump/works').map((slug) => {
    const row = JSON.parse(readFileSync(`data/dump/works/${slug}/work.json`, 'utf8'));
    const genres = row.genres.map((g: { genre: string }) => g.genre);
    const book = { ...row, author: row.byline, authors: row.authors.map((a: { author: string }) => a.author), genres };
    return { slug, genres, russian: shelvesOf(book as Book).some((s) => s.slug === 'russian-literature') };
  });
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const slugs = args.filter((a) => !a.startsWith('--'));
  const all = dumpedWorks();
  const unknown = slugs.filter((s) => !all.some((w) => w.slug === s));
  if (unknown.length) {
    console.error(`Not in data/dump/works/: ${unknown.join(', ')} (run "bun run qs dump" after adding a work).`);
    process.exit(1);
  }
  mkdirSync(`${OUT}/images/covers`, { recursive: true });
  let bytes = 0;
  const jobs = all
    .filter((w) => !slugs.length || slugs.includes(w.slug))
    .flatMap((w) => COVERS.map((shape) => ({ w, shape, file: OUT + coverPath(w.slug, shape.name) })))
    .filter((j) => force || slugs.length || !existsSync(j.file));
  const worker = async () => {
    for (let job = jobs.pop(); job; job = jobs.pop()) {
      const { width, height } = job.shape;
      const image = drawCover(job.w, width, height);
      const raw = { width, height, channels: 4 } as const;
      await sharp(image.data(), { raw }).removeAlpha().webp({ quality: 74, effort: 6 }).toFile(job.file);
      bytes += statSync(job.file).size;
    }
  };
  const count = jobs.length;
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(count ? `Drew ${count} covers, ${(bytes / 1024 / 1024).toFixed(1)} MB.` : 'Every work has its covers.');
}
