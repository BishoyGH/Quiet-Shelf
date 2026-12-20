// Fails when a page in dist/ links to an internal file or page that was not built.
// Pages must be linked with a trailing slash (`trailingSlash: 'always'`). Run: bun run check:links
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ORIGIN = 'https://dist.invalid';

export function brokenLinks(dir: string): { page: string; link: string }[] {
  const broken: { page: string; link: string }[] = [];
  const isFile = (path: string) => existsSync(path) && statSync(path).isFile();
  for (const name of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
    if (!name.endsWith('.html')) continue;
    const page = `/${relative(dir, join(dir, name)).replaceAll('\\', '/')}`.replace(/index\.html$/, '');
    // Links built by inline scripts are not real links, so script and style bodies are dropped.
    const html = readFileSync(join(dir, name), 'utf8').replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2>/gi, '$1');
    for (const [, link = ''] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      const url = new URL(link.replaceAll('&amp;', '&'), ORIGIN + page);
      if (url.origin !== ORIGIN) continue;
      const path = decodeURIComponent(url.pathname);
      if (!isFile(join(dir, path.endsWith('/') ? `${path}index.html` : path))) broken.push({ page, link });
    }
  }
  return broken;
}

if (import.meta.main) {
  const dir = process.argv[2] ?? 'dist';
  if (!existsSync(dir)) {
    console.error(`No ${dir}/ folder; run the build first.`);
    process.exit(1);
  }
  const broken = brokenLinks(dir);
  for (const { page, link } of broken) console.error(`${page}: broken link ${link}`);
  console.log(`Internal links: ${broken.length} broken.`);
  if (broken.length) process.exit(1);
}
