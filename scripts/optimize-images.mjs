// Usage: npm run images            (processes every image in image-src/<book>/)
// Source images (any format) live in image-src/<book>/illus-NN.<ext>.
// Output: public/images/<book>/illus-NN.avif + illus-NN.webp (2 files per image).
// Prints the <figure> snippet (with real width/height) to paste into the chapter.
import sharp from 'sharp';
import { readdir, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'image-src', OUT = 'public/images';
const MAX_WIDTH = 720;            // CSS shows ~600px; 720 covers 1.2x screens
const AVIF_QUALITY = 42, WEBP_QUALITY = 50;
const kb = (n) => (n / 1024).toFixed(1) + ' KB';

for (const book of await readdir(SRC).catch(() => [])) {
  for (const file of (await readdir(path.join(SRC, book))).sort()) {
    if (!/\.(png|jpe?g|webp|tiff?|gif|avif)$/i.test(file)) continue;
    const name = path.parse(file).name;
    const src = path.join(SRC, book, file);
    await mkdir(path.join(OUT, book), { recursive: true });

    const stats = await sharp(src).stats();
    // Greyscale sources (scans of old illustrations) compress far better as 1 channel.
    const grey = stats.channels.length < 3 ||
      Math.max(...stats.channels.slice(0, 3).map((c) => c.mean)) - Math.min(...stats.channels.slice(0, 3).map((c) => c.mean)) < 3;
    const base = () => {
      let p = sharp(src).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true });
      return grey ? p.greyscale() : p;
    };
    const { width, height } = await base().toBuffer({ resolveWithObject: true }).then((r) => r.info);
    const avif = path.join(OUT, book, name + '.avif'), webp = path.join(OUT, book, name + '.webp');
    await base().avif({ quality: AVIF_QUALITY, effort: 9 }).toFile(avif);
    await base().webp({ quality: WEBP_QUALITY, effort: 6, smartSubsample: true }).toFile(webp);

    console.log(`${book}/${file}: source ${kb((await stat(src)).size)} -> avif ${kb((await stat(avif)).size)}, webp ${kb((await stat(webp)).size)} (${width}x${height}${grey ? ', greyscale' : ''})`);
    console.log(`<figure>\n<picture>\n<source srcset="/images/${book}/${name}.avif" type="image/avif">\n<img src="/images/${book}/${name}.webp" alt="ALT" width="${width}" height="${height}" loading="lazy" decoding="async">\n</picture>\n<figcaption>CAPTION</figcaption>\n</figure>\n`);
  }
}
