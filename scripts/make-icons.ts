// Generates the app icons (public/icons/*) from the logo, "two windows": an open book whose pages are arched windows
// (also drawn in src/components/Logo.astro). Run: bun run icons
// Change the colours or shapes below, then re-run and commit the PNGs.

import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const BG = '#0b4a3d'; // the deep green of the panels
// The drawing stays inside the central circle that maskable icons keep.
const svg = (size: number, rounded: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96">
<rect width="96" height="96" rx="${rounded ? 22 : 0}" fill="${BG}"/>
<path d="M46.5 75C41 68 31 66 18 66V38a14.25 14.25 0 0 1 28.5 0z" fill="#fbf3dc"/>
<path d="M49.5 75C55 68 65 66 78 66V38a14.25 14.25 0 0 0-28.5 0z" fill="#dcb768"/></svg>`;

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
