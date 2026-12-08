# Quiet Shelf (الرف الهادئ)

Free Arabic translations of public-domain works, made with Claude. Astro static site for Cloudflare Workers static assets.

- `npm install && npm run dev`: local site
- `npm run build`: builds `dist/` and checks the file count (warns at 15,000; limit 20,000)
- Short stories: `src/content/stories/<slug>.md` → `/stories/<slug>/` (`kind: 'story'` in `src/data/site.ts`)
- Multi-chapter books: `src/content/chapters/<book>/chapter-NN.md` → `/books/<book>/chapter-NN/` (`kind: 'book'`)
- Names and terms: `glossary.md`
- Licences: code MIT (`LICENSE`), translations CC0 (`LICENSE-TRANSLATIONS.md`)
- Not deployed yet; see `docs/launch-checklist.md`
- Images: see `docs/images.md` (small WebP in `public/images/<book>/`, `<figure>` markup with lazy loading)
