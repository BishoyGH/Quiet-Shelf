// Writes dist/sw.js from src/sw.template.js: a precache list of the app shell plus a version hash
// of the whole build (so every deploy gets a new shell cache and readers see the update bar).
// Fails if a precached URL does not exist in dist/.
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const dir = process.argv[2] ?? 'dist';
if (!existsSync(dir)) { console.error(`No ${dir}/ folder; run the build first.`); process.exit(1); }

const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    statSync(p).isDirectory() ? walk(p) : files.push(p);
  }
})(dir);
const rel = (p) => '/' + relative(dir, p).split('\\').join('/');

const hash = createHash('sha256');
for (const f of files.sort()) {
  if (rel(f) === '/sw.js') continue;
  hash.update(rel(f)).update(readFileSync(f));
}
hash.update(readFileSync('src/sw.template.js')); // a change to the worker itself also bumps the version
const version = hash.digest('hex').slice(0, 12);

const shell = ['/', '/offline/', '/reading/', '/bookmarks/', '/settings/', '/manifest.webmanifest'];
const precache = [
  ...shell,
  // Optional reading fonts (Scheherazade, Naskh) are cached the first time they are chosen.
  ...files.map(rel).filter((u) => /^\/(fonts|icons|_astro)\//.test(u) && !/^\/fonts\/(scheherazade|noto-naskh)/.test(u)),
];
for (const u of precache) {
  const path = u.endsWith('/') ? join(dir, u, 'index.html') : join(dir, u);
  if (!existsSync(path)) { console.error(`Precache URL missing from ${dir}/: ${u}`); process.exit(1); }
}

const out = readFileSync('src/sw.template.js', 'utf8')
  .replace('__VERSION__', version)
  .replace('__PRECACHE__', JSON.stringify(precache, null, 2));
writeFileSync(join(dir, 'sw.js'), out);
console.log(`sw.js: version ${version}, ${precache.length} precached files.`);
