# Images in translations

Rule: if the original work has illustrations, include them (small, free of copyright).

1. Check the illustration is public domain (Gutenberg's transcriber note, publication year, artist). Record the source in the book's revision report.
2. Convert to WebP, greyscale if the original is, ideally under 150 KB, width about 600 px.
3. Save as `public/images/<book>/illus-NN.webp`.
4. In the chapter, on its own lines (blank line before and after):

```html
<figure>
<img src="/images/<book>/illus-NN.webp" alt="Arabic description" width="510" height="500" loading="lazy" decoding="async">
<figcaption>Arabic caption (the original caption, translated)</figcaption>
</figure>
```

   Width and height are the real pixel size (prevents layout jumps). CSS makes the image responsive, centred and dimmed slightly in the night theme.
5. Run `npm run build`; the file-count check still applies (each image counts as one file).
