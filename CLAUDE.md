# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Quiet Shelf (الرف الهادئ): free Arabic translations of public-domain works, made with Claude. An Astro static site (RTL, installable PWA) for Cloudflare Workers static assets. Not deployed yet. All planned work is in `TASKS.md`: pick tasks there, tick them in the same pull request, and do not start a second plan or checklist elsewhere.

## Commands

Bun is the runtime and package manager (version in `packageManager`). Install with `bun install`.

- `bun run dev`: local dev server
- `bun run build`: Astro build, then generates `dist/sw.js`, then checks Cloudflare's file-count and file-size limits
- `bun run preview`: serve the built `dist/` (needed to test the service worker)
- `bun run images`: compress `image-src/<book>/*` into `public/images/<book>/*.webp`
- `bun run icons`: regenerate `public/icons/`
- `bun run check`: `astro check`, Biome (TS, JS, JSON, CSS; `bun run lint`) and `bun test` (`tests/`)

Verify changes with `bun run check` and `bun run build`. A lefthook pre-commit hook (`lefthook.yml`, installed by `bun install`) runs Biome on staged files.

## Database (being introduced, P2 and P3 in `TASKS.md`)

Until P3.2 is done, the site is still built from `src/data/site.ts` and the Markdown files; add and change works there, and terms in `glossary.md`. `data/dump/` is a snapshot of them that `bun run qs:import` rewrites (commit the texts first), replacing what the database holds. The database will take over as the source of truth.

`data/quiet-shelf.sqlite` is git-ignored and rebuilt from the text dump in `data/dump/`, which is committed. The schema is in `src/db/schema.ts`.

- `bun run db:studio`: view it in Drizzle Studio (builds it first if missing)
- `bun run qs dump`: write database changes to `data/dump/`; the pre-commit hook refuses a commit while they differ
- `bun run db:reset`: rebuild it from the dump, for example after a pull (`--force` discards undumped changes)
- `bun run qs work add|set|show`, `qs chapter get|put`, `qs glossary find|add`, `qs note list|add`: edit it (`bun run qs` lists the options). Pass chapter text with `--file <utf-8 file>`: Windows PowerShell 5.1 pipes Arabic as question marks, which `qs` refuses
- `bun run db:check`: integrity, foreign keys and chapter hashes
- `bun run db:generate`, then `bun run db:migrate`: after changing the schema

## Architecture

### Adding or changing a work

A work exists in two places that must agree on the slug:

1. Metadata in the `books` array in `src/data/site.ts`. `genres` must come from the `GENRES` list in the same file (add new genres there first). `source` is required: the URL of the exact English text translated from, shown on the work's page.
2. Text in Markdown:
   - `kind: 'story'` → `src/content/stories/<slug>.md` → `/stories/<slug>/`
   - `kind: 'novel'` (multi-chapter fiction), `kind: 'collection'` (linked or framed story collection) or `kind: 'book'` (non-fiction) → `src/content/chapters/<slug>/chapter-NN.md` → `/books/<slug>/chapter-NN/`. All three share the same routes; only the library label and filter differ. Use `isMultiChapter()` from `site.ts`, not `kind === 'book'`.

A work's added date (library sort) is derived at build time from the first git commit of its text files (`src/data/added.ts`); there is no field to maintain. Needs full git history on the build host.

Shelves (curated collections shown on `/shelves/` and the home page) are defined in `shelves` in `src/data/site.ts` and filled by author or genre, so new works usually join automatically; when adding a new author, check whether a shelf's `match.authors` should include them. A shelf with fewer than two works is hidden. Per-work data is built in `src/data/works.ts`.

Frontmatter schemas are in `src/content.config.ts` (chapters need `title` and `order`; `note` is an optional reader warning). The home page hides a `site.ts` entry that has no text, but the story and chapter routes assume every text file has a `site.ts` entry.

### Client side

No UI framework. Behaviour is plain scripts in `src/components/`, and reader state lives only in `localStorage` under `qs-*` keys (settings, per-page scroll position `qs-pos:<url>`, `qs-last`). `/reading/`, `/bookmarks/` and `/settings/` are built from that state; reading pages also write `qs-seen` (url → last opened, for ordering). Shared progress logic is in `src/data/progress.ts`. Saved settings are applied by an inline script in `src/layouts/Base.astro` before first paint. Keep existing key names so readers' saved data survives.

The scroll-position script is duplicated in `src/pages/stories/[slug].astro` and `src/pages/books/[book]/[chapter].astro`; change both together.

Do not add Astro's client router: it breaks the inline scripts (page transitions use native `@view-transition`).

### Service worker

`scripts/build-sw.ts` also writes `dist/offline-manifest.json` (page and image hashes) for the "download the library" button on `/settings/`; download logic is in `src/data/offline.ts`, shared with `SaveBook`. A change to shared page markup changes every page hash, so readers who downloaded the library are offered all of it again.

`src/sw.template.js` is the source; `scripts/build-sw.ts` reads it by path (nothing imports it, so dead-code tools flag it) and fills in a content hash and precache list. Navigations are network-first; fonts, icons and images are cache-first and survive deploys. It deliberately does not call `skipWaiting()` on install, so text never changes mid-chapter; the update bar in `Pwa.astro` triggers it. The optional reading fonts (Scheherazade, Noto Naskh) are excluded from precache.

`trailingSlash: 'always'` is set, so internal URLs need the trailing slash (cache keys depend on it).

## Translation work

- Source text is Project Gutenberg where available, otherwise a period printing (e.g. Wikisource transcriptions of Weird Tales), never a modern edited edition. Record the source in the revision report.
- `glossary.md` fixes the Arabic form of names and terms, plus per-work decisions on dialect and forms of address. Check it before translating and add new terms to it.
- No dialect: all speech, including rural or uneducated speech, is simple Modern Standard Arabic (short sentences, common words). Narration is Modern Standard Arabic.
- The original language is the authority. 84 works (Russian, Danish, French) were translated through an English version; they are revised against the original, with the English only as a helper.
- Each translation is revised line by line in a fresh session, then verified by a second fresh session. A session never approves text it translated, revised or changed. Method, severities and bug-fix list: "Revision mechanism" in `TASKS.md`. Reports go in `docs/revision-<slug>.md`; status per work is in the backlog in `TASKS.md`.
- Bible quotations are copied word for word from the Van Dyck translation (1865), with the reference noted in the revision report. Paraphrases stay in simple Modern Standard Arabic.
- Illustrations must be free of copyright and come from Gutenberg: one WebP per image, `<figure>` markup. Procedure in `docs/images.md`.
- Translations are CC0, code is MIT.
