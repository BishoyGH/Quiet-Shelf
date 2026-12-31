---
paths:
  - "src/**"
  - "public/**"
  - "scripts/build-sw.ts"
  - "scripts/covers.ts"
---

# The site

## Adding or changing a work

A work is a folder in `data/works/`: `work.json` has its authors, genres and sources, and each chapter is a Markdown file. Add or change it with `qs` and commit `data/`.

- `qs work add <slug>` and `work set`: metadata. Genres must come from `GENRES` in `src/data/site.ts` (add new genres there first). Draw its covers with `bun run covers`, and look at them: the scene is chosen from the slug and genres in `src/data/scenes.ts`, and a slug can be added there. A source is required: `--source` is the URL of the exact original text, shown on the work's page. A work translated through an English version has that too (`--source-role relay`), shown under its own label.
- `qs chapter put <slug> <n> --file <file> --title <title>`: text. A story is chapter 1.
- `kind: 'story'` is served at `/stories/<slug>/`. `kind: 'novel'` (multi-chapter fiction), `'collection'` (linked or framed story collection) and `'book'` (non-fiction) are served at `/books/<slug>/chapter-NN/`; only the library label and filter differ. Use `isMultiChapter()` from `site.ts`, not `kind === 'book'`.

The library is `/library/` (`src/components/Library.astro`); its filters live in the URL hash, and `/authors/` links to it with one. A book's page (`/books/<slug>/`) shows its chapters; a story has only its reading page.

The library's added date is the work's `added_at`, set by `work add`. Pages get the works from `getBooks()` in `src/data/catalogue.ts`, in catalogue order (`position`).

Shelves (curated collections shown on `/shelves/` and the home page) are defined in `shelves` in `src/data/site.ts` and filled by author or genre, so new works usually join automatically; when adding a new author, check whether a shelf's `match.authors` should include them. A shelf with fewer than two works is hidden. Per-work data is built in `src/data/works.ts`.

Content schemas are in `src/content.config.ts` (`note` is an optional reader warning). A work is published when it has chapters, none is still to translate, and all are approved (`tools/review/published.ts`); every other work is left out of the production build, so a list or shelf can be short or empty. `data/shelves.json` and `data/genres.json` are not read by the site; `site.ts` defines both.

## Client side

No UI framework. The styles are plain CSS in `src/styles/`, joined by `global.css`: colours only from the variables in `theme.css`. `home.css`, `library.css`, `work.css`, `reader.css` and `mine.css` are imported by their pages, after `Base`, so that they win. The day theme is saved as `green`. A single line break inside a paragraph of a text is shown (`white-space: pre-line` on `.prose p`): it is a line of a poem. Motion must stop under `data-motion="off"`, which `Base.astro` sets from `qs-motion` or the device.

A theme is a block in `theme.css`, a label and a browser colour in `src/data/theme.ts`, and a scene in `src/data/themeScenes/` (one file per theme, drawn from `parts.ts`, moved by the classes in `scenes.css`). `tests/themes.test.ts` checks all of them and the contrast. `qs-theme` may also be `auto` (the device) or `time` (the hour: `DAY_THEMES`, used by `theme.ts` and the inline script in `Base.astro`). `Scene.astro` shows the scene of the chosen theme; with motion off it is paused, not stopped.

`Band.astro` puts words on a scene (the home page, and `low` for page titles); `Base.astro` adds the scene above the footer, but never on reading pages. `src/data/near.ts` tells the styles where the pointer is (`--px`, `--py`): scenes shift, cards tilt. Parts of a page below the screen fade in (`.soon`, set only by the script).

The home page (`src/pages/index.astro`) holds lists chosen at build time, and its scripts pick from them by the reader's date. Quotations are copied from the translations into `src/data/quotes.ts`; one that no longer matches its text is left out.

Covers are drawn by `src/covers/`, for the files (`scripts/covers.ts`) and again in the browser, where their parts move. A scene (`scenes/`, one file per kind, put together from `parts/`) draws on `x.c` and calls `x.lay(name, depth, motion)` before each part that moves by itself: depth 0 is the sky, 1.3 the front. In the files `lay` does nothing, so a change to a scene that only divides it must not change a pixel. Rules for a scene: a new layer after a glow if something stands in front of it, and `x.cover()` before a wall that hides the sky. A motion is a class in `live.css`, a member of `Motion` and a worth in `stack.ts`: `join` joins the layers that lose least until a cover has 8 canvases (6 on a phone).

`watch.ts` moves only covers on the screen that are at least 90 px wide, 6 at a time (3 on a phone), never on reading pages. A cover carries its scene and colours in `data-cover` (`plan.ts`), so the script names no unpublished work. What clips a cover has `overflow: clip`, since `hidden` would stop the movement with the scroll. Look at all scenes in `/dev/covers/` and `/dev/covers/wide/` (dev server only, motion switched on in the settings).

Behaviour is plain scripts in `src/components/`, and reader state lives only in `localStorage` under `qs-*` keys (settings, per-page scroll position `qs-pos:<url>`, `qs-last`). `/reading/`, `/bookmarks/` and `/settings/` are built from that state; reading pages also write `qs-seen` (url → last opened, for ordering). Shared progress logic is in `src/data/progress.ts`. Saved settings are applied by an inline script in `src/layouts/Base.astro` before first paint. Keep existing key names so readers' saved data survives.

The scroll-position script is duplicated in `src/pages/stories/[slug].astro` and `src/pages/books/[book]/[chapter].astro`; change both together.

Between a card and its work's page the cover moves by the browser's own page transition: `Base.astro` gives the pressed cover the name `cover`, which the work's page has in its styles.

Do not add Astro's client router: it breaks the inline scripts (page transitions use native `@view-transition`).

## Service worker

`scripts/build-sw.ts` also writes `dist/offline-manifest.json` (page and image hashes) for the "download the library" button on `/settings/`; download logic is in `src/data/offline.ts`, shared with `SaveBook`. A change to shared page markup changes every page hash, so readers who downloaded the library are offered all of it again.

`src/sw.template.js` is the source; `scripts/build-sw.ts` reads it by path (nothing imports it, so dead-code tools flag it) and fills in a content hash and precache list. Navigations are network-first; fonts, icons and images are cache-first and survive deploys. It deliberately does not call `skipWaiting()` on install, so text never changes mid-chapter; the update bar in `Pwa.astro` triggers it. The optional reading fonts (Scheherazade, Noto Naskh) are excluded from precache.

`trailingSlash: 'always'` is set, so internal URLs need the trailing slash (cache keys depend on it).

Justified text has no kerning: Chrome puts some of the space of a justified line inside words where Amiri kerns across a word space, so letters that belong together come apart.

## Service worker

`src/sw.template.js` becomes `dist/sw.js`. If a faulty worker ever reaches readers, publish one that unregisters itself (`self.registration.unregister()` when it activates, after deleting its caches): old pages stay on their phones otherwise. `sw.js` is served with `no-cache` (`public/_headers`), so that they get it. Astro's client router is not used: it would break the inline scripts. An app installed on an iPhone has a storage of its own, so what was saved in Safari does not appear in it.
