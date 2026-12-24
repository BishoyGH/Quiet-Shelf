# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Quiet Shelf (الرف الهادئ): free Arabic translations of public-domain works, made with Claude. An Astro static site (RTL, installable PWA) for Cloudflare Workers static assets. Not deployed yet. All planned work is in `TASKS.md`: pick tasks there, tick them in the same pull request, and do not start a second plan or checklist elsewhere.

## Unattended workflow

The user gives a task, and approving its plan is the only checkpoint. After that, work through to the merge without asking to continue, commit, open the pull request or merge. A small task given without a plan goes the same way. Do the tasks the user named, then stop and report.

1. **Plan.** Research first, and ask every question here. An owner decision (P0 in `TASKS.md`) works the same way: find the facts, show the sources, what is uncertain and a recommendation, and decide with the user. The verdict goes in the plan; after approval, record it where the task says. If a task depends on an open P0 decision, settle that in the same plan.
2. **Work** on a new branch from an up-to-date `main`, one pull request per task. If another Claude session is working in this folder (`ListAgents`), use a git worktree of your own: a branch switch or a database change would reach that session too. For a small open choice, take the sensible option and note it in the pull request.
3. **Check:** `bun run check`, `bun run build`, `bun run check:links`. Fix and repeat until they pass.
4. **Review.** Code: the `code-review` skill, then fix the real problems. Text: `bun run session review <slug> <n>`, then `bun run session verify <slug> <n>`, on the branch `revise/<slug>`. Each runs one stage in a new Claude session, takes long (run it in the background), and exits 0 only if the chapter reached `reviewed` or `approved`. Until it ends, change nothing in this folder or the database and do not switch branches: the session shares them. Never do a stage in a subagent, and do not edit a chapter between its stages. After a failed verification, start again with a new review. If a review says that the page was not seen, look at it yourself.
5. **Commit, push and open the pull request.** Tick the task in the same pull request, only if its "Done when" is true, and a checklist item only if it was done. Keep review findings out of commit messages and the pull request text until the chapter is verified.
6. **Wait for every check** (`gh pr checks <n> --watch`), including the Cloudflare build. If one fails, fix it and push again.
7. **Merge** with `gh pr merge <n> --merge --match-head-commit <sha>` when all checks are green and the checklist is complete. Then update local `main`, and run `bun run db:reset` only if `bun run qs dump --check` finds a difference. If the database file is busy, another program has it open: find out which, and never stop one that you did not start.

Leave the pull request open, with the reason in it, only if:

- something only the user can do is needed: a payment, a password or key, an account step
- a major decision appears that the plan did not settle, and a wrong guess would be hard to undo
- the work needs a deployment that the plan did not include
- the same check still fails after 3 real attempts
- a chapter failed verification 3 times, or its source has changed

Then commit everything, switch back to `main`, do the same check of the database (it still holds the unmerged work), go on with the other named tasks, and report it at the end. Never use `--admin`, skip hooks, weaken a check, force-push `main`, or tick something that was not done.

A `Stop` hook (`scripts/stop-hook.ts`) sends Claude back once when a branch holds unfinished work. A session started by `bun run session` does only its stage: it commits, and does not push, open a pull request or merge.

## Commands

Bun is the runtime and package manager (version in `packageManager`). Install with `bun install`.

- `bun run dev`: local dev server, with all works; those not published have a "draft" banner
- `bun run build`: Astro build of the published works only, then removes the pictures of the others from `dist/`, generates `dist/sw.js`, and checks Cloudflare's file-count and file-size limits. `QS_DRAFTS=1 bun run build` (Git Bash) builds the whole catalogue, for testing only: never deploy it
- `bun run preview`: serve the built `dist/` (needed to test the service worker)
- `bun run icons`: regenerate `public/icons/`
- `bun run covers [slug ...] [--force]`: draw the missing covers into `public/images/covers/` (tall and wide, committed)
- `bun run check:published <commit>`: fails if a work published in that commit no longer is (CI runs it on pull requests)
- `bun run check`: `astro check`, Biome (TS, JS, JSON, CSS; `bun run lint`) and `bun test` (`tests/`)

Verify changes with `bun run check` and `bun run build`. A lefthook pre-commit hook (`lefthook.yml`, installed by `bun install`) runs Biome on staged files.

## Database

The database is the source of truth: the site is built from it (`src/loaders/sqlite.ts`). Works, texts, the glossary and old revision reports all live in it.

`data/quiet-shelf.sqlite` is git-ignored and rebuilt from the text dump in `data/dump/`, which is committed. `bun run dev`, `build` and `check` rebuild it from the dump first, unless it holds undumped changes, which are then built as they are. The schema is in `src/db/schema.ts`.

- `bun run db:studio`: view it in Drizzle Studio (builds it first if missing)
- `bun run qs dump`: write database changes to `data/dump/`; the pre-commit hook refuses a commit while they differ
- `bun run db:reset`: rebuild it from the dump, for example after a pull (`--force` discards undumped changes)
- `bun run qs work add|set|show`, `qs chapter get|put`, `qs glossary find|add|set`, `qs note list|add`: edit it (`bun run qs` lists the options). Pass chapter text with `--file <utf-8 file>`: Windows PowerShell 5.1 pipes Arabic as question marks, which `qs` refuses
- `bun run qs source fetch <slug> [--role relay]`: download a work's source into git-ignored `data/sources/` and record its hash; a source that changed since is reported, and kept out until `--accept`. `qs source record <slug>` does the same for a text saved there by hand (a PDF). `qs source show <slug>` and `qs chapter show <slug> <n>` print the numbered paragraphs (`--from`, `--to`). `bun run qs align <slug> <n> [--from N --to N] [--save]`: match a chapter's paragraphs with the source's by length and list the gaps (a multi-chapter work needs `--from`/`--to`; a Wikisource contents page gives only the contents). After an edit, an aligned chapter must be aligned again; `qs align <slug> <n> --source N|--arabic N` settles a gap, with `--reason <text>` (left out on purpose) or `--with N` (translated inside paragraph N of the other side); `--save --fresh` forgets those decisions
- `bun run qs translate <slug> <n>` (method and result: P6.35, P6.36): translate a chapter again from its original into git-ignored `data/translations/`, without changing the database. Each step is a `claude -p` call without tools, so the present Arabic text is never read; it costs money or plan usage
- `bun run qs queue`: the works to translate, in order, with a calculated state (waiting, being translated, ready to read, published). `queue add <slug>... [--at N]` places works, `queue remove` takes them out, `queue start|stop <slug>` marks one as being translated
- `bun run qs candidate [--genre <genre>]`: works that could be translated later, each checked for an original text and rights. They are a separate list, not in the library or the queue; `candidate add|remove` changes it, and `qs work add` with the same slug takes a work off it. Add one to the library only when its group is to be translated. `candidate targets` counts the works of each genre against the target of 1,000
- `bun run qs clear <slug>... --reason <text>`: remove the text of works and every record about it, only on the owner's word. Each chapter leaves an outline (`qs chapter outline <slug> <n>`): title, order, reader note, its paragraphs in the original, headings, scene breaks, footnotes and source paragraphs to leave out. `qs translate`, `qs align` and `qs chapter put` read it, so a new text needs no `--from`, `--to` or `--title`; put the headings, breaks and footnotes back by hand, and simplify the old Arabic in it
- `bun run qs check <slug>|--all`: run the automatic checks and store the results. `qs allow list <slug>` shows the accepted exceptions and the exact values that can be accepted; `qs allow add <slug> --check <name> --value <text> --reason <why> [--chapter N]` accepts one, only when the text is right as it is
- `bun run qs review start|finding|finish <slug> <n>` and `qs verify start|sample|finding|finish <slug> <n>`: record a review and a verification. They read the session ID themselves and refuse a session that drafted, changed or already reviewed the chapter; a verification covers every paragraph, and `qs verify sample` then reveals the earlier findings. The skills `/review-work <slug>` and `/verify-work <slug>` guide a session through them; each runs in its own fresh session, started with `bun run session review|verify <slug> <n>` or by the user. The chapter's state is calculated in `tools/review/state.ts`, never stored
- `bun run qs approve <slug> --title <its Arabic title> --reason <text>`: record the owner's own approval of a text made with `qs translate`, in place of the review and the verification. Only when the owner said so for these works; it counts for exactly this text
- `bun run qs status [<batch>|<slug>]`: chapters in each state. `qs audit` picks random published works to read again; `qs audit start|sample|finding|finish <slug> <n>` records an audit (skill `/audit-work`, started with `bun run session audit <slug> <n>`), and a failed one takes the approval from every work of the batch
- `bun run db:check`: integrity, foreign keys and chapter hashes
- `bun run db:generate`, then `bun run db:migrate`: after changing the schema

## Architecture

### Adding or changing a work

A work is a row in the database with its authors, genres, sources and chapters. Add or change it with `qs`, then `bun run qs dump` and commit `data/dump/`.

- `qs work add <slug>` and `work set`: metadata. Genres must come from `GENRES` in `src/data/site.ts` (add new genres there first). Draw its covers with `bun run covers` after the dump, and look at them: the scene is chosen from the slug and genres in `src/data/scenes.ts`, and a slug can be added there. A source is required: `--source` is the URL of the exact original text, shown on the work's page. A work translated through an English version has that too (`--source-role relay`), shown under its own label.
- `qs chapter put <slug> <n> --file <file> --title <title>`: text. A story is chapter 1.
- `kind: 'story'` is served at `/stories/<slug>/`. `kind: 'novel'` (multi-chapter fiction), `'collection'` (linked or framed story collection) and `'book'` (non-fiction) are served at `/books/<slug>/chapter-NN/`; only the library label and filter differ. Use `isMultiChapter()` from `site.ts`, not `kind === 'book'`.

The library is `/library/` (`src/components/Library.astro`); its filters live in the URL hash, and `/authors/` links to it with one. A book's page (`/books/<slug>/`) shows its chapters; a story has only its reading page.

The library's added date is the work's `added_at`, set by `work add`. Pages get the works from `getBooks()` in `src/data/catalogue.ts`, in catalogue order (`position`).

Shelves (curated collections shown on `/shelves/` and the home page) are defined in `shelves` in `src/data/site.ts` and filled by author or genre, so new works usually join automatically; when adding a new author, check whether a shelf's `match.authors` should include them. A shelf with fewer than two works is hidden. Per-work data is built in `src/data/works.ts`.

Content schemas are in `src/content.config.ts` (`note` is an optional reader warning). A work is published when it has chapters, none is still to translate, and all are approved (`tools/review/published.ts`); every other work is left out of the production build, so a list or shelf can be short or empty. The `shelves` and `genres` tables are not read by the site; `site.ts` defines both.

### Client side

No UI framework. The styles are plain CSS in `src/styles/`, joined by `global.css`: colours only from the variables in `theme.css`. `home.css`, `library.css`, `work.css`, `reader.css` and `mine.css` are imported by their pages, after `Base`, so that they win. The day theme is saved as `green`. Motion must stop under `data-motion="off"`, which `Base.astro` sets from `qs-motion` or the device.

The home page (`src/pages/index.astro`) holds lists chosen at build time, and its scripts pick from them by the reader's date. Quotations are copied from the translations into `src/data/quotes.ts`; one that no longer matches its text is left out.

Behaviour is plain scripts in `src/components/`, and reader state lives only in `localStorage` under `qs-*` keys (settings, per-page scroll position `qs-pos:<url>`, `qs-last`). `/reading/`, `/bookmarks/` and `/settings/` are built from that state; reading pages also write `qs-seen` (url → last opened, for ordering). Shared progress logic is in `src/data/progress.ts`. Saved settings are applied by an inline script in `src/layouts/Base.astro` before first paint. Keep existing key names so readers' saved data survives.

The scroll-position script is duplicated in `src/pages/stories/[slug].astro` and `src/pages/books/[book]/[chapter].astro`; change both together.

Between a card and its work's page the cover moves by the browser's own page transition: `Base.astro` gives the pressed cover the name `cover`, which the work's page has in its styles.

Do not add Astro's client router: it breaks the inline scripts (page transitions use native `@view-transition`).

### Service worker

`scripts/build-sw.ts` also writes `dist/offline-manifest.json` (page and image hashes) for the "download the library" button on `/settings/`; download logic is in `src/data/offline.ts`, shared with `SaveBook`. A change to shared page markup changes every page hash, so readers who downloaded the library are offered all of it again.

`src/sw.template.js` is the source; `scripts/build-sw.ts` reads it by path (nothing imports it, so dead-code tools flag it) and fills in a content hash and precache list. Navigations are network-first; fonts, icons and images are cache-first and survive deploys. It deliberately does not call `skipWaiting()` on install, so text never changes mid-chapter; the update bar in `Pwa.astro` triggers it. The optional reading fonts (Scheherazade, Noto Naskh) are excluded from precache.

`trailingSlash: 'always'` is set, so internal URLs need the trailing slash (cache keys depend on it).

## Translation work

- Source text is Project Gutenberg where available, otherwise a period printing (e.g. Wikisource transcriptions of Weird Tales), never a modern edited edition. An original in another language may come from a later academic edition, using the author's text only. Record the source on the work (`qs work set <slug> --source`, with `--source-edition` and `--source-rights`).
- The glossary fixes the Arabic form of names and terms, and `style` notes hold per-work decisions on voice and forms of address. Check both before translating (`qs glossary find <text> --work <slug>`, `qs note list <slug>`) and add new terms with `qs glossary add`.
- Simple phrasing comes first: common words and short, connected sentences, clear at the first reading, even where the author writes heavily (the level is in `tools/translate/prompts.ts`). Simplify the language, not the story.
- No dialect: all speech, including rural or uneducated speech, is simple Modern Standard Arabic (short sentences, common words). Narration is Modern Standard Arabic.
- Natural but faithful: for every sentence, ask what the author means, implies and wants the reader to feel in this scene, then write that as an Arabic author would. A reader who knows only Arabic must get exactly that; doubt counts against the text, and matching words are no defence. Keep every idea, image and the author's tone, and add nothing. Literal translation is a major finding and blocks approval; the full rule is "Natural Arabic" in `TASKS.md`.
- The original language is the authority. 84 works (Russian, Danish, French) also have an English version as a source; it is only a helper.
- Each translation is revised line by line in a fresh session, then verified by a second fresh session. A session never approves text it translated, revised or changed; only the owner can approve without these two sessions (`qs approve`). Method, severities and bug-fix list: "Revision mechanism" in `TASKS.md`. Reports are notes (`qs note add --kind report --work <slug> --file <file>`); `qs status` shows the state of each batch, work and chapter.
- Bible quotations are copied word for word from the Van Dyck translation (1865), with the reference noted in the report note. Paraphrases stay in simple Modern Standard Arabic.
- No illustrations inside the works; only the drawn covers (owner decision, 2026-12-24).
- Translations are CC0, code is MIT.
