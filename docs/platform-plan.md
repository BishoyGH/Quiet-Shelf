# Quiet Shelf platform plan: Bun, SQLite, enforced quality, Android

Status: proposal, 2026-12-20. Replaces `docs/quality-plan.md` (folded in below).

## 0. Decisions

| Area | Decision |
|---|---|
| Runtime | Bun only, everywhere (local, CI, Cloudflare build). No Node, no `.nvmrc`, no `package-lock.json`. |
| Source of truth | One SQLite database, `data/quiet-shelf.sqlite`, via `bun:sqlite`. No Markdown content files. |
| History / review | Text dump committed with every change: `data/dump/` (one JSON file per work + one per table). The `.sqlite` file is rebuilt from the dump and is git-ignored. |
| Website | Astro, built with `bun --bun`, pages loaded from SQLite through a custom content loader. Cloudflare static assets as today. |
| Android, phase 1 | Bubblewrap TWA of the PWA on Google Play (own domain, $25 fee accepted). |
| Android, phase 2 | Native Kotlin + Compose app reading per-book SQLite packs exported from the same database; ships as an update to the same Play listing. |
| Language | Modern Standard Arabic everywhere, simple style. No Egyptian or any other dialect. Exceptions: Egyptian month names; Bible quotations copied from Van Dyck. |
| Quality | Every chapter needs a passing fresh-session revision tied to the exact text hash, or it is not published. |

## 1. Database

### 1.1 Schema (first version)

```sql
CREATE TABLE authors   (id INTEGER PRIMARY KEY, slug TEXT UNIQUE, name_ar TEXT, name_en TEXT);
CREATE TABLE works     (id INTEGER PRIMARY KEY, slug TEXT UNIQUE, kind TEXT CHECK (kind IN ('story','novel','collection','book')),
                        title_ar TEXT, title_en TEXT, author_id INTEGER REFERENCES authors,
                        source_url TEXT NOT NULL, source_note TEXT, cover_color TEXT,
                        added_at TEXT NOT NULL, draft INTEGER DEFAULT 1);
CREATE TABLE work_genres (work_id INTEGER REFERENCES works, genre TEXT, PRIMARY KEY (work_id, genre));
CREATE TABLE genres    (slug TEXT PRIMARY KEY, name_ar TEXT);
CREATE TABLE shelves   (slug TEXT PRIMARY KEY, title_ar TEXT, match_json TEXT, sort INTEGER);
CREATE TABLE chapters  (id INTEGER PRIMARY KEY, work_id INTEGER REFERENCES works, ord INTEGER,
                        title TEXT, note TEXT, body_md TEXT NOT NULL, body_hash TEXT NOT NULL,
                        updated_at TEXT, UNIQUE (work_id, ord));
CREATE TABLE images    (id INTEGER PRIMARY KEY, work_id INTEGER, file TEXT, caption TEXT, source_url TEXT);
CREATE TABLE glossary  (id INTEGER PRIMARY KEY, en TEXT, ar TEXT, notes TEXT, work_id INTEGER NULL);
CREATE TABLE revisions (id INTEGER PRIMARY KEY, chapter_id INTEGER REFERENCES chapters, body_hash TEXT,
                        method TEXT CHECK (method IN ('line-by-line','structural','spot-check')),
                        fresh_session INTEGER, pass INTEGER, kind TEXT CHECK (kind IN ('first','second','audit')),
                        date TEXT, s_accuracy INT, s_completeness INT, s_msa INT, s_readability INT, s_glossary INT,
                        report_md TEXT);
CREATE TABLE checks    (chapter_id INTEGER, body_hash TEXT, name TEXT, ok INTEGER, details_json TEXT, run_at TEXT);
CREATE TABLE bible_quotes (chapter_id INTEGER, reference TEXT, van_dyck TEXT);
CREATE TABLE allowlist (chapter_id INTEGER NULL, word TEXT, reason TEXT);
```

`body_hash` = SHA-256 of `body_md` after normalising line endings.

### 1.2 Dump format (what git sees)

- `data/dump/works/<slug>.json`: work row, genres, chapters (body as a string), images, revisions, bible quotes.
- `data/dump/glossary.json`, `authors.json`, `genres.json`, `shelves.json`, `allowlist.json`.
- Stable key order and one chapter body per field, so diffs read like text diffs.
- `bun qs dump` writes it; `bun qs restore` rebuilds the database from it. A pre-commit hook runs `dump` and fails if the dump and database disagree.

### 1.3 CLI: `bun qs <command>` (`tools/qs.ts`)

| Command | Does |
|---|---|
| `qs restore` / `qs dump` | dump ⇄ database |
| `qs work add/set/show <slug>` | metadata |
| `qs chapter get <slug> <n>` | prints body to stdout (or `--out file`) |
| `qs chapter put <slug> <n>` | reads body from stdin/file, updates hash, in one transaction |
| `qs glossary find/add` | term lookup |
| `qs check <slug>` | runs all mechanical checks (§3.2) and stores them in `checks` |
| `qs revise <slug> --report file` | records a revision row for the current hashes (refuses if checks fail) |
| `qs status` | per-work table: draft / owed / revised / second pass |
| `qs export site` | used by the Astro loader |
| `qs export packs` | Android packs (§5.2) |

## 2. Migration from Markdown (one time, while there are 227 works)

1. `tools/import.ts` reads `src/data/site.ts`, `src/content/**`, `glossary.md`, `docs/revision-*.md`, `docs/launch-checklist.md`.
2. `added_at` comes from the first git commit of each work's files (same logic as today's `src/data/added.ts`), stored once.
3. Each existing revision report becomes a `revisions` row with `method` set from the report (structural/spot-check where it says so) and no scores; these count as **owed** under the new rules (§4) unless re-scored.
4. Glossary: rows imported; the 27 old Egyptian/colloquial notes are rewritten to the MSA rule or deleted during import, by hand.
5. Verify: build the site from the database and diff the rendered HTML of every page against today's build. Zero differences (except intended ones) before deleting Markdown.
6. Delete `src/content/`, the `books` array in `site.ts`, `glossary.md`, `docs/revision-*.md`; keep `docs/*-plan.md`.

## 3. Language rules and checks

### 3.1 Rules (in CLAUDE.md and the `glossary` header)

- Narration and all speech in simple Modern Standard Arabic: short sentences, common words. Rural, child, foreign-accented and uneducated speech is shown through simpler or broken MSA, never dialect.
- Egyptian month names (يناير، فبراير، مايو، أغسطس…).
- Bible quotations: copied word for word from Van Dyck (1865), with the reference recorded in `bible_quotes`. Paraphrases and allusions stay in simple MSA.
- Names and terms: the glossary form only.

### 3.2 Mechanical checks (`qs check`)

| Check | Fails when |
|---|---|
| dialect | a hard-list word appears (ده، دلوقتي، إزاي، عايز، عاوز، كده، بتاع، أوي، علشان، عشان، مش، بقى، إيه، فين، اللي، هـ/بـ + present verb), outside allow-list and Bible quotes. Warn-only list: كمان، حاجة، يعني، دي |
| completeness | Arabic paragraph count differs from the English source by more than 5% |
| length | chapter's Arabic/English length ratio is outside the work's median ±30% |
| glossary | an English name in the source has no matching glossary form, or a known variant spelling appears |
| leftovers | Latin-script sentences, doubled words, broken Markdown |
| bible | a `bible_quotes` row's text is not found verbatim in the chapter |

English source text for comparison is fetched once per work into `data/sources/<slug>.txt` (git-ignored, re-fetchable from `source_url`).

## 4. Revision enforcement

- A chapter is **publishable** only if a `revisions` row exists with: its current `body_hash`, `fresh_session = 1`, `method = 'line-by-line'`, every score ≥ 4, and all `checks` for that hash passing.
- A work is published only when every chapter is publishable and `draft = 0`. `qs revise` sets `draft = 0` automatically when the last chapter passes.
- Any edit to a chapter changes its hash, so it silently returns to "owed".
- The build (`bun run build`) runs `qs check --all` and excludes non-publishable works from production. `bun run dev` shows them with a "draft" banner.
- Rubric (1–5): accuracy, completeness, MSA (no dialect, correct grammar), readability, glossary.
- CLAUDE.md rule: a translation session never revises its own work. Revision is a separate fresh session that ends with `qs revise`.
- Weekly audit: 5 random published works re-revised blind (`kind = 'audit'`). A drop below 4 reopens that batch.

## 5. Website and Android

### 5.1 Website

- Astro content loader (`src/loaders/sqlite.ts`) reads works and chapters from the database; routes, URLs, `qs-*` localStorage keys, service worker and offline manifest stay as they are, so readers keep their saved data.
- Build: `bun --bun astro build && bun tools/build-sw.ts && bun tools/check-file-count.ts`.
- Cloudflare: build with Bun; custom domain set before the Android app ships.

### 5.2 Android phase 1: Bubblewrap TWA

1. Domain live; `site` in `astro.config.mjs` updated.
2. PWA audit passes (manifest, 512px icon, offline page).
3. `bunx @bubblewrap/cli init --manifest https://<domain>/manifest.webmanifest`, `build` → signed AAB (needs a JDK and the Android SDK; if Bubblewrap misbehaves under Bun, run that one tool with Node; nothing else needs it).
4. `public/.well-known/assetlinks.json` with the Play App Signing fingerprint.
5. Play listing (Arabic + English), privacy policy page (no data collected), content rating.
6. Closed test with 12+ testers for 14 days, then production.

### 5.3 Android phase 2: native Kotlin

- `qs export packs` writes `catalog.sqlite` (metadata only) and `packs/<slug>.sqlite` (chapters of one work) with a version hash each, served as static files.
- Kotlin + Jetpack Compose, Room for packs and a separate local database for progress, bookmarks and settings. Bundled Amiri and IBM Plex Sans Arabic, RTL.
- App ships with the catalog, downloads a pack when a book is opened or saved, updates packs whose hash changed.
- Released as an update to the same Play package name and signing key, replacing the TWA.

## 6. Full-catalog revision

1. After migration, `qs status` sorts every work into: A (no fresh-session revision), B (structural or spot-check only), C (revised before 2026-12-19, when dialect was allowed), D (revised after with rubric, needs scores only).
2. Order: fix all dialect hits across the catalog (scripted list, manual edits) → A short stories → A novels chapter by chapter → B → C → re-score D.
3. One fresh session per ~8–10k English words. Each session: `qs check`, line-by-line revision, `qs chapter put` for fixes, `qs check` again, `qs revise` with report and scores, commit `revise: <slug>`.
4. Second pass (line-by-line, fresh) for the Lovecraft complete works once A–D are done.

## 7. Order of work (each step a PR)

1. **This PR:** add this plan; mark `docs/quality-plan.md` superseded.
2. Switch to Bun: `bun.lock`, `packageManager`, scripts to `.ts`, CI and Cloudflare build on Bun; confirm the current site builds unchanged.
3. Schema, `qs` CLI (restore/dump/get/put), pre-commit hook.
4. Import script; site built from the database via the loader; HTML diff is clean; Markdown deleted.
5. `qs check` (all checks) and glossary cleanup; fix hard dialect hits.
6. Enforcement in the build, `qs revise`, `qs status`; launch checklist generated from status.
7. Catalog revision (§6), ongoing.
8. Domain, deploy, Bubblewrap TWA, Play closed test, launch with published works only.
9. Pack export and native Kotlin app.
