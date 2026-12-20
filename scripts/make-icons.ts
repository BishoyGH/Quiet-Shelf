// Generates the app icons (public/icons/*) from one drawn SVG: a small shelf of books.
// No fonts are needed, so the result is identical on every machine. Run: bun run icons
// Change the colours or shapes below, then re-run and commit the PNGs.

import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const BG = '#F5EFE0'; // paper theme background
const SHELF = '#3B3328'; // paper theme text colour
// Everything sits inside the central ~60% so the same artwork is safe for maskable icons.
const books = [
  { x: 168, y: 190, w: 42, h: 122, c: '#6b3a2e' },
  { x: 214, y: 168, w: 38, h: 144, c: '#2f4a3f' },
  { x: 256, y: 200, w: 46, h: 112, c: '#3d3d5c' },
  { x: 306, y: 176, w: 40, h: 136, c: '#8a5a2b' },
];
const rects = books
  .map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="5" fill="${b.c}"/>`)
  .join('');
const svg = (
  size: number,
  rounded: boolean,
) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${BG}"/>${rects}
<rect x="148" y="312" width="216" height="12" rx="6" fill="${SHELF}"/></svg>`;

mkdirSync('public/icons', { recursive: true });
const png = (name: string, size: number) =>
  sharp(Buffer.from(svg(512, false)))
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(`public/icons/${name}`);
await png('icon-192.png', 192);
await png('icon-512.png', 512);
await png('icon-maskable-512.png', 512);
await png('apple-touch-icon.png', 180);
writeFileSync('public/icons/icon.svg', svg(512, true));
console.log('Wrote public/icons/*');
