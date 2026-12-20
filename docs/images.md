# Images in translations

Rule: if the original work has illustrations, include them (small, free of copyright). Exactly **one file per image** is committed: a single compressed WebP.

1. Check the illustration is public domain (Gutenberg's transcriber note, publication year, artist). Record the source in a report note on the work (`qs note add --kind report`).
2. Put the original in `image-src/<book>/illus-NN.<png|jpg|webp>`. `image-src/` is gitignored: originals are not committed and not served (keep them locally or note their source URL in the revision report).
3. Run `bun run images`. For each source it:
   - resizes to at most 720 px wide (never enlarges), strips all metadata,
   - converts greyscale scans to one channel,
   - tries lossless, near-lossless and a lossy quality sweep (WebP effort 6, smart subsampling and deblocking), and keeps the smallest result with PSNR >= 28 dB against the source,
   - writes `public/images/<book>/illus-NN.webp` (the only output),
   - prints the `<figure>` snippet with the real `width`/`height` (prevents layout shift).
   Tune `MAX_WIDTH` / `MIN_PSNR` at the top of `scripts/optimize-images.ts`; check the result by eye.
4. Paste the snippet into the chapter on its own lines (blank line before and after), fill in the Arabic `alt` and caption:

```html
<figure>
<img src="/images/<book>/illus-NN.webp" alt="Arabic description" width="510" height="500" loading="lazy" decoding="async">
<figcaption>Arabic caption (the original caption, translated)</figcaption>
</figure>
```

   Use `loading="lazy"` for all images; only an image visible without scrolling on first load may drop it (use `loading="eager"`). CSS makes the image responsive, centred and dimmed slightly in the night theme.
5. Run `bun run build`; the file-count check still applies.

Sizes (Cool Air illustration, 510x500): the previous pipeline shipped 49 KB AVIF + 75 KB WebP (two files, 125 KB); the original scan was 87 KB WebP. Now one 64 KB WebP (-27% vs the original, -49% vs the two files shipped before).
