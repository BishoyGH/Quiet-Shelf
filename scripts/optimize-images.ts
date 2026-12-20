// Usage: bun run images   (processes every image in image-src/<book>/)
// Source images (any format) live in image-src/<book>/illus-NN.<ext>. image-src/ is
// gitignored: originals stay on your machine, the repo holds one file per image.
// Output: public/images/<book>/illus-NN.webp  (exactly ONE file per image).
// For each image it tries lossless, near-lossless and a lossy quality sweep, keeps the
// smallest result whose PSNR vs the resized reference is >= MIN_PSNR, and prints the
// <img> snippet with real width/height.

import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp, { type WebpOptions } from 'sharp';

const SRC = 'image-src',
  OUT = 'public/images';
const MAX_WIDTH = 720; // CSS shows ~600px; 720 covers 1.2x screens
const MIN_PSNR = 28; // dB vs the (often already lossy) source; checked by eye: q30 of a 510px halftone scan still shows all hatching
const kb = (n: number) => (n / 1024).toFixed(1) + ' KB';

const psnr = (a: Buffer, b: Buffer) => {
  let se = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    se += d * d;
  }
  return se === 0 ? Infinity : 10 * Math.log10((255 * 255) / (se / a.length));
};
const webpOpts = { effort: 6, smartSubsample: true, smartDeblock: true, alphaQuality: 100 };

for (const book of await readdir(SRC).catch(() => [])) {
  for (const file of (await readdir(path.join(SRC, book))).sort()) {
    if (!/\.(png|jpe?g|webp|tiff?|gif|avif)$/i.test(file)) continue;
    const name = path.parse(file).name;
    const src = path.join(SRC, book, file);
    await mkdir(path.join(OUT, book), { recursive: true });

    const stats = await sharp(src).stats();
    const means = stats.channels.slice(0, 3).map((c) => c.mean);
    // Greyscale scans of old illustrations compress far better as one channel.
    const grey = stats.channels.length < 3 || Math.max(...means) - Math.min(...means) < 3;
    const base = () => {
      const p = sharp(src).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true });
      return grey ? p.greyscale() : p; // sharp drops metadata by default
    };
    const ref = await base().raw().toBuffer({ resolveWithObject: true });
    const { width, height } = ref.info;

    const tries: { label: string; o: WebpOptions }[] = [{ label: 'lossless', o: { lossless: true } }];
    for (const q of [100, 90, 80, 70, 60])
      tries.push({ label: `near-lossless ${q}`, o: { lossless: true, nearLossless: true, quality: q } });
    for (let q = 80; q >= 20; q -= 5) tries.push({ label: `lossy q${q}`, o: { quality: q } });

    let best = null;
    for (const t of tries) {
      const buf = await base()
        .webp({ ...webpOpts, ...t.o })
        .toBuffer();
      const dec = await sharp(buf).raw().toBuffer({ resolveWithObject: true });
      const db = psnr(
        ref.data,
        dec.data.length === ref.data.length
          ? dec.data
          : await sharp(buf)
              .toColourspace(grey ? 'b-w' : 'srgb')
              .raw()
              .toBuffer(),
      );
      if (process.env.DEBUG) console.log(t.label, buf.length, db.toFixed(1));
      if (db >= MIN_PSNR && (!best || buf.length < best.buf.length)) best = { ...t, buf, db };
    }
    best ??= {
      label: 'lossless',
      buf: await base()
        .webp({ ...webpOpts, lossless: true })
        .toBuffer(),
      db: Infinity,
    };

    const out = path.join(OUT, book, name + '.webp');
    await writeFile(out, best.buf);
    console.log(
      `${book}/${file}: source ${kb((await stat(src)).size)} -> ${kb(best.buf.length)} WebP [${best.label}, PSNR ${best.db === Infinity ? '∞' : best.db.toFixed(1)} dB] (${width}x${height}${grey ? ', greyscale' : ''})`,
    );
    console.log(
      `<figure>\n<img src="/images/${book}/${name}.webp" alt="ALT" width="${width}" height="${height}" loading="lazy" decoding="async">\n<figcaption>CAPTION</figcaption>\n</figure>\n`,
    );
  }
}
