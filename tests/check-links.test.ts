import { afterAll, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brokenLinks } from '../scripts/check-links';

const dir = mkdtempSync(join(tmpdir(), 'qs-links-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
mkdirSync(join(dir, 'a'));
writeFileSync(join(dir, 'a', 'index.html'), '<a href="/">home</a>');
writeFileSync(
  join(dir, 'index.html'),
  `<a href="/a/">ok</a> <a href="a/#top">ok</a> <a href="https://example.com/x">external</a>
<script>el.innerHTML = ' href="/from-script/"'</script>
<a href="/a">no slash</a> <img src="/missing.webp">`,
);

test('reports missing files and pages linked without a trailing slash', () => {
  expect(brokenLinks(dir).map((b) => b.link)).toEqual(['/a', '/missing.webp']);
});
