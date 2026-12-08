# Images in translations

Rule: if the original work has illustrations, include them (small, free of copyright).

1. Check the illustration is public domain (Gutenberg's transcriber note, publication year, artist). Record the source in the book's revision report.
2. Put the original in `image-src/<book>/illus-NN.<png|jpg|webp>` (commit it; it is not served).
3. Run `npm run images`. For each source it:
   - resizes to at most 720 px wide (never enlarges),
   - converts greyscale scans to one channel,
   - writes `public/images/<book>/illus-NN.avif` (quality 42) and `illus-NN.webp` (quality 50, fallback) — 2 files per image, so the file-count limit is barely touched,
   - prints the `<figure>` snippet with the real `width`/`height` (prevents layout shift).
   Tune `MAX_WIDTH` / quality at the top of `scripts/optimize-images.mjs`.
4. Paste the snippet into the chapter on its own lines (blank line before and after), fill in the Arabic `alt` and caption:

```html
<figure>
<picture>
<source srcset="/images/<book>/illus-NN.avif" type="image/avif">
<img src="/images/<book>/illus-NN.webp" alt="Arabic description" width="510" height="500" loading="lazy" decoding="async">
</picture>
<figcaption>Arabic caption (the original caption, translated)</figcaption>
</figure>
```

   Use `loading="lazy"` for all images; only an image visible without scrolling on first load may drop it (use `loading="eager"`). CSS makes the image responsive, centred and dimmed slightly in the night theme.
5. Run `npm run build`; the file-count check still applies.

Sizes (Cool Air illustration, 510x500): before 87 KB WebP; now 49 KB AVIF (-44%) for modern browsers, 75 KB WebP (-14%) as fallback. The original was already lossy, so gains beyond this would visibly hurt the picture.
