// Draws the covers of the works: bun run covers [slug ...] [--force]
// Writes public/images/covers/<slug>.webp (tall) and <slug>-wide.webp for every work in data/dump/ that has none
// yet. With slugs or --force it draws again. The files are committed; after a change to src/covers/ or
// src/data/scenes.ts, run it with --force and look at the result.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { type Canvas, createCanvas } from '@napi-rs/canvas';
import sharp from 'sharp';
import { draw, grain } from '../src/covers/draw';
import type { CoverPlan } from '../src/covers/plan';
import { type Canvas2D, flat } from '../src/covers/stack';
import { COVERS, coverPath } from '../src/data/covers';
import { planOf } from '../src/data/scenes';
import { type Book, isRussian } from '../src/data/site';

const OUT = 'public';

export function dumpedWorks(): CoverPlan[] {
  return readdirSync('data/dump/works').map((slug) => {
    const row = JSON.parse(readFileSync(`data/dump/works/${slug}/work.json`, 'utf8'));
    const genres = row.genres.map((g: { genre: string }) => g.genre);
    const book = { ...row, author: row.byline, authors: row.authors.map((a: { author: string }) => a.author), genres };
    return planOf({ slug, genres, russian: isRussian(book as Book) });
  });
}

let paper: Canvas | undefined;
function grained() {
  if (paper) return paper;
  paper = createCanvas(160, 160);
  const c = paper.getContext('2d');
  const dots = c.createImageData(160, 160);
  grain(160, dots.data);
  c.putImageData(dots, 0, 0);
  return paper;
}

export function drawCover(plan: CoverPlan, width: number, height: number): Canvas {
  const canvas = createCanvas(width, height);
  const c = canvas.getContext('2d');
  draw(plan, width, height, flat(c as unknown as Canvas2D));
  c.globalCompositeOperation = 'overlay';
  c.fillStyle = c.createPattern(grained(), 'repeat') as CanvasPattern;
  c.fillRect(0, 0, width, height);
  return canvas;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const slugs = args.filter((a) => !a.startsWith('--'));
  const all = dumpedWorks();
  const unknown = slugs.filter((s) => !all.some((w) => w.slug === s));
  if (unknown.length) {
    console.error(`Not in data/dump/works/: ${unknown.join(', ')} (run "bun run qs snapshot" after adding a work).`);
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
