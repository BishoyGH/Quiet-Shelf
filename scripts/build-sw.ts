// Writes dist/sw.js from src/sw.template.js: a precache list of the app shell plus a version hash
// of the whole build (so every deploy gets a new shell cache and readers see the update bar).
// Also writes dist/offline-manifest.json, the list the "download the library" button works from.
// Fails if a precached URL does not exist in dist/.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const dir = process.argv[2] ?? 'dist';
if (!existsSync(dir)) {
  console.error(`No ${dir}/ folder; run the build first.`);
  process.exit(1);
}

const files: string[] = [];
(function walk(d: string) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    statSync(p).isDirectory() ? walk(p) : files.push(p);
  }
})(dir);
const rel = (p: string) => '/' + relative(dir, p).split('\\').join('/');

const hash = createHash('sha256');
for (const f of files.sort()) {
  if (rel(f) === '/sw.js' || rel(f) === '/offline-manifest.json') continue;
  hash.update(rel(f)).update(readFileSync(f));
}
hash.update(readFileSync('src/sw.template.js')); // a change to the worker itself also bumps the version
const version = hash.digest('hex').slice(0, 12);

const shell = [
  '/',
  '/library/',
  '/authors/',
  '/offline/',
  '/reading/',
  '/bookmarks/',
  '/settings/',
  '/manifest.webmanifest',
];
const precache = [
  ...shell,
  // Optional reading fonts (Scheherazade, Naskh) are cached the first time they are chosen.
  ...files
    .map(rel)
    .filter((u) => /^\/(fonts|icons|_astro)\//.test(u) && !/^\/fonts\/(scheherazade|noto-naskh)/.test(u)),
];
for (const u of precache) {
  const path = u.endsWith('/') ? join(dir, u, 'index.html') : join(dir, u);
  if (!existsSync(path)) {
    console.error(`Precache URL missing from ${dir}/: ${u}`);
    process.exit(1);
  }
}

// Every page and illustration with a content hash, so a reader only fetches what changed.
// Hashed _astro names are left out of page hashes: a style change alone should not mark all pages.
const short = (data: string | Buffer) => createHash('sha256').update(data).digest('hex').slice(0, 10);
const manifest: {
  pages: { url: string; work: string | undefined; hash: string; bytes: number; gz: number }[];
  images: { url: string; hash: string; bytes: number }[];
  assets: string[];
} = { pages: [], images: [], assets: [] };
for (const f of files) {
  const u = rel(f);
  if (u.startsWith('/_astro/')) manifest.assets.push(u);
  else if (u.startsWith('/images/')) {
    const data = readFileSync(f);
    manifest.images.push({ url: u, hash: short(data), bytes: data.length });
  } else if (u.endsWith('/index.html') && u !== '/offline/index.html') {
    const data = readFileSync(f);
    const url = u.slice(0, -'index.html'.length);
    manifest.pages.push({
      url,
      work: url.match(/^\/(?:books|stories)\/([^/]+)\//)?.[1],
      hash: short(data.toString('utf8').replace(/\/_astro\/[^"' )]+/g, '')),
      bytes: data.length,
      gz: gzipSync(data).length,
    });
  }
}
writeFileSync(join(dir, 'offline-manifest.json'), JSON.stringify(manifest));
console.log(`offline-manifest.json: ${manifest.pages.length} pages, ${manifest.images.length} images.`);

const out = readFileSync('src/sw.template.js', 'utf8')
  .replace('__VERSION__', version)
  .replace('__PRECACHE__', JSON.stringify(precache, null, 2));
writeFileSync(join(dir, 'sw.js'), out);
console.log(`sw.js: version ${version}, ${precache.length} precached files.`);
