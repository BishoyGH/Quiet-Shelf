// Warns when the build output nears Cloudflare's static-assets limits
// (20,000 files per version, 25 MiB per file). Warns at 15,000 files; fails at 20,000.
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const WARN = 15000,
  LIMIT = 20000,
  MAX_BYTES = 25 * 1024 * 1024;
const dir: string = process.argv[2] ?? 'dist';
if (!existsSync(dir)) {
  console.error(`No ${dir}/ folder; run the build first.`);
  process.exit(1);
}

let count = 0;
const big: string[] = [];
(function walk(d: string) {
  for (const n of readdirSync(d)) {
    const p = join(d, n),
      s = statSync(p);
    if (s.isDirectory()) walk(p);
    else {
      count++;
      if (s.size > MAX_BYTES) big.push(p);
    }
  }
})(dir);

console.log(`Static assets: ${count} files (warn at ${WARN}, limit ${LIMIT}).`);
if (big.length) {
  console.error(`Files over 25 MiB:\n${big.join('\n')}`);
  process.exit(1);
}
if (count >= LIMIT) {
  console.error('Over the file limit: consider alternatives (e.g. R2 or Pages).');
  process.exit(1);
}
if (count >= WARN) console.warn('WARNING: approaching the 20,000-file limit. Time to plan alternatives.');
