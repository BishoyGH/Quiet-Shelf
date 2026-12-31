# Quiet Shelf tasks

The only task list for this project: platform, quality, revision, launch and Android. Per-work notes are in `data/notes.json` (`bun run qs note list <slug>`); the history of the finished PWA work is in [docs/app-pwa-plan.md](docs/app-pwa-plan.md).

**Contents:** [How to use this file](#how-to-use-this-file) · [Start here](#start-here) · [Decisions](#decisions) · [P0 Owner decisions](#p0-owner-decisions) · [Revision mechanism](#revision-mechanism) · [Data model](#data-model) · [Quality gates](#quality-gates) · [P1 Tooling](#p1-tooling-base) · [P2 Database](#p2-database-and-developer-tools) · [P3 Import](#p3-import-from-markdown) · [P4 Sources and checks](#p4-sources-and-checks) · [P5 Enforcement](#p5-enforcement) · [P6 Catalogue revision](#p6-catalogue-revision) · [P7 Launch](#p7-launch) · [P8 Later](#p8-later) · [Known bugs](#known-bugs)

## How to use this file

- Take a task whose **Needs** are all ticked. One task is one pull request, unless the task says otherwise.
- Tick the box in the same pull request, and only when everything under **Done when** is true.
- A task that turns out wrong or too big is edited here first, then worked on.
- New work goes into the right phase with the next free number. Numbers are never reused.

## Start here

These have no unfinished dependencies, in suggested order:

1. **P6.5 to P6.30** Translate the works in the order of the queue, a few at a time (`/translate`). A work is published after one independent check (P5.10); the owner's later remarks go in with `/correct`.
2. **P7** The tasks that wait only for the launch set.
3. **P0** Owner decisions, at any time. Only launch waits for them.

## Decisions

| Area | Decision |
|---|---|
| Runtime | Bun everywhere (local, CI, Cloudflare build). |
| Source of truth | The files in `data/`, with each chapter as Markdown, and git as their history. No stored database (owner decision, 2026-12-31; replaces D1, 2026-12-29). The D1 database `quiet-shelf` stays untouched as a backup until the owner asks for its removal. |
| Access to the files | `qs` and the build load them into SQLite in memory (Drizzle ORM), so that the schema refuses invalid records, and write back only what changed. Schema in `src/db/schema.ts`. |
| Website | Astro on Cloudflare static assets, as today. URLs, `qs-*` localStorage keys, service worker and offline manifest do not change. |
| Android | First a Bubblewrap TWA of the PWA on Google Play (own domain, $25 fee accepted). Later a native Kotlin app under the same listing. |
| Language | Simple Modern Standard Arabic (MSA) for narration and all speech: common words and short, connected sentences that are clear at the first reading, even where the author's style is heavy (owner decision, 2026-12-24). No dialect. Rural, child or uneducated speech uses simpler MSA. Broken speech is written in correct, simple MSA without deliberate mistakes, and a short phrase of the narrator («بإنجليزيته المكسّرة») tells the reader, once per chapter and above what the character writes (owner decision, 2026-12-28). Egyptian month names (يناير، مايو، أغسطس). |
| Bible quotations | Word for word from Van Dyck (1865), recorded with `qs quote add`. Paraphrases and allusions stay in simple MSA. |
| Names and terms | The glossary form only. |
| Natural Arabic | Natural but faithful: every idea, image and the author's tone stay, and the sentences are built as an Arabic author would build them. Literal translation always blocks approval (owner decision, 2026-12-23). |
| Authority | The original language wins. An English translation is only a helper. |
| Original editions | Public-domain text is enough, including from a later academic edition (for example Chekhov 1974–83, or Dal's Andersen). Only the author's text is used, never notes, variants or commentary, and the edition is recorded. |
| Scope | Every work is translated again from its original with `qs translate`. The 20 works of the launch set are done. The old texts of the other 195 were removed on 2026-12-24, so that they cannot influence the new ones (owner decision); they are in git, commit `afbcc89`. |
| Illustrations | None inside the works; the drawn covers stay (owner decision, 2026-12-24). The scene of a theme may appear around a work, such as at its end, never beside or between its text (owner decision, 2026-12-27). |
| Review depth | One check of every paragraph against the original by a session that had no part in the text. It judges the meaning in context, not the words. A line-by-line review before it only when the owner asks (owner decision, 2026-12-31; replaces the two stages of 2026-12-23 and the standing approval of 2026-12-29 for new texts). |
| Publishing | Only approved chapters. A work appears when all its chapters are translated and approved. |
| Growth | A target of 1,000 works, 700 stories, 150 novels and 150 non-fiction books, split by first genre (`qs candidate targets`). It is reached in stages of 50, 100, 250, 500 and 1,000 works, each with all three forms; after each one, the cost and what the owner liked decide the next. Non-fiction whose science or history is outdated gets a short note for the reader. New works wait in a separate list of candidates and enter the library only when their group is to be translated (owner decision, 2026-12-24). |
| Licence | Translations CC0, code MIT. |

## P0 Owner decisions

These need the project owner. They block only the tasks that name them. Claude researches a decision while planning and recommends an answer, the owner and Claude decide together, and then it is recorded and merged like any other task ("Unattended workflow" in `CLAUDE.md`).

- [ ] **P0.1 Egypt, Article 183.** Confirm whether the licence applies to this project.
  - Needs: nothing
  - Done when: the answer is recorded under Decisions.
- [ ] **P0.2 Site address.** Choose the custom domain. Installed apps are tied to the address, so this must be settled before launch.
  - Needs: nothing
  - Done when: the domain is recorded under Decisions.
- [x] **P0.3 App icon.** Approve the placeholder drawn by `scripts/make-icons.ts`, or supply another. The owner chose "two windows" on 2026-12-23: an open book whose pages are arched windows.
  - Needs: nothing
  - Done when: the approved icon is in `public/icons/`.
- [ ] **P0.4 Genres.** Check the genre of each work in `src/data/site.ts`; they were first guesses.
  - Needs: nothing
  - Done when: corrections are made, or the list is approved as it is.
- [x] **P0.5 Wording questions.** In Jekyll and Hyde, "Mr. Seek" is explained in brackets in the text, and "Queer Street" was «الشارع المريب». Arkham is «أركام», though «أركهام» is closer to the English sound. "Queer Street" is settled (2026-12-23): it is given by its meaning, «ورطة». The others were settled the same day: "Mr. Seek" is explained in a footnote, and Arkham stays «أركام», because the h is silent.
  - Needs: nothing
  - Done when: each answer is in the glossary.
- [x] **P0.6 Licence note.** `LICENSE-TRANSLATIONS.md` still says to choose between CC0 and CC BY before launch. The site footer already says CC0.
  - Needs: nothing
  - Done when: the note is removed and the file names the right folder.
- [ ] **P0.7 Rights of "The Challenge from Beyond".** The claim that its 1935 copyright was not renewed comes from Wikisource and was not checked against the Copyright Office records.
  - Needs: nothing
  - Done when: the result is in a report note, or the work is withdrawn.
- [x] **P0.8 Looking-Glass illustrations.** They came from Wikisource/Commons, while the rule in `CLAUDE.md` said Gutenberg only. Settled on 2026-12-24: the owner removed all illustrations.
  - Needs: nothing
  - Done when: the rule is widened, or the images are replaced or removed.
- [x] **P0.9 Two wordings that reach beyond one sentence.** (a) The title of `the-festival`: «المهرجان» is a public show, and the story is about a secret religious feast («العيد»). (b) What a narrator says who calls English his own language: The Festival said that he translates into Arabic. The owner decided on 2026-12-23: (a) «العيد»; (b) the name of the language is left out, «أنقلها بقدر ما أستطيع». The by-line of `the-outsider`, which names the title, follows with its revision (P6.4).
  - Needs: nothing
  - Done when: both are recorded as `style` notes, (b) for all works.

## Revision mechanism

Each chapter moves through these states. The state is always calculated from stored records, never typed by hand.

| State | Meaning |
|---|---|
| draft | Translated; automatic checks not yet passing |
| checked | Automatic checks pass for the current text |
| reviewed | Only when the owner asked for a full review: a session compared and corrected every paragraph, and no critical or major finding is open |
| approved | A session that had no part in the text verified every paragraph of exactly this text against exactly this source, or the owner approved it |

### Natural Arabic

Translate the meaning in its context: who speaks, to whom, in what mood, and what came before. Then write the sentence as an Arabic author would. Keep every idea, every image and the author's tone; add, cut and explain nothing.

**The question for every sentence:** what does the author mean, imply and want the reader to feel here, and does a reader who knows only Arabic get exactly that?

- **Doubt counts against the text.** A sentence passes only if the answer is a clear yes. That each word matches the source is no defence, and neither is correct grammar.
- **Rewrite the sentence, do not patch a word.** Start from its meaning in the scene, not from the old Arabic. A word exchanged for a closer dictionary word can leave the sentence as foreign as it was.
- **Every odd word needs a reason that the Arabic reader can see.** If the reader would ask "why this word here?" and only the source language answers, the sentence fails.

A translation is **literal** when its wording or structure follows the source language and an Arabic author would not write it. Typical cases:

- an idiom translated word for word («أخذ إجازته» for "he took his leave"; Arabic says «استأذن وانصرف»)
- a dictionary sense that is wrong in this context
- the word order of the source, or strings of «كان هناك» and «بشكل…»
- a noun phrase where Arabic uses a verb («كان لديه شعور بالخوف» for "he had a feeling of fear"; Arabic says «أحسّ بالخوف»)
- pronouns and passives that Arabic does not need
- a cultural, religious or historical reference used as a figure of speech, whose association an Arabic reader does not have («شجاعة هولندية» for "Dutch courage", which is the courage of a drunk man). Say what the author means by it
- irony or humour that is lost, or a tone that does not fit the speaker
- a connector or pronoun whose reference is unclear, and a word that first reads as another word

Not literal: repetition or strangeness that the author intended, an image of the author's that works in Arabic, the phrase that says a character speaks brokenly ("Language" above), Van Dyck quotations, glossary forms, and real things under their own names (a person, a place, a religious order, a myth that the story tells). A wording that a `style` note records as the owner's choice stays.

A finding of literal translation names the source phrase that was followed and gives a natural wording. Without both it is a matter of taste, not a finding.

### 1. Sources

Every work has one `original` source. A work translated through another language also has a `relay` source (for example, Garnett's English for Chekhov). Each records URL, edition, language, rights note and text hash.

- Use public-domain text. It may come from a modern scholarly edition that reprints it, but do not copy that edition's notes, variants, introductions or commentary.
- Where it is known, use the edition the translator worked from, because authors often revised their stories. Record the choice.
- If the relay is abridged or rearranged, the missing original text has to be translated. That is a translation task, not a revision.

### 2. Alignment

Arabic paragraphs are matched to the original, and to the relay if there is one. Splits and merges are allowed. A paragraph with no match needs a written reason.

### 3. Review, only when the owner asks for it (session A)

A fresh session that did not draft the text:

1. Reads the glossary entries for the work and the open points in its notes (`qs note list <slug>`).
2. Compares **every** paragraph with the **original**, sentence by sentence, using the relay only to help with difficult places: first what the sentence means in the scene, then whether the Arabic gives an Arabic reader the same ("Natural Arabic" above).
3. Reads the whole chapter again in Arabic only, as a reader would, and marks each sentence that sounds translated or whose point is unclear. Then goes back to the original and rewrites it without losing meaning.
4. Does the bug-fix pass below.
5. Records each problem as a finding, then fixes it.

A finding holds: paragraph, source quote, Arabic before and after, category, severity and status (open, fixed, or rejected with a reason).

| Severity | Examples | Blocks approval |
|---|---|---|
| critical | Missing or invented passage; meaning reversed; wrong speaker | Yes |
| major | Wrong meaning, name or tense; literal translation; dialect; garbled sentence; broken page | Yes |
| minor | A phrase that is awkward but not literal; punctuation | No, but fix it or give a reason |

Categories: omission, addition, meaning, name, register, dialect, grammar, readability, bug.

### 4. Bug-fix pass

Part of every review, for every work:

- **Text:** typos, doubled or scrambled words, agreement, punctuation and nested quotes, names spelled differently between chapters or related works.
- **Structure:** section breaks, Markdown, footnotes, verse layout, chapter titles and order.
- **Page:** how the chapter looks in the reader on phone and desktop, reader notes.
- **Metadata:** title, author, year, genres, blurb, and a source link that opens the exact text used.

A fault in the site code goes to [Known bugs](#known-bugs). A mistake likely to repeat becomes an automatic check (P4), and the whole catalogue is searched for it.

### 5. The independent check: verification (session B)

Every new text gets it, also without a review (owner decision, 2026-12-31). A fresh session that did not draft, change, align or review the text, nor answer a finding about it:

1. **First**, without opening any earlier finding, report or remark, does a blind comprehension test of the whole chapter: reads only the Arabic and writes down for each paragraph what an Arabic reader understands, and every word whose purpose is unclear. Only then reads the original and compares **every** paragraph with those notes, sentence by sentence. Each difference and each unclear place is a finding.
2. Then checks every critical and major finding and its fix.
3. Approves, or records new findings.

If session B finds a critical or major problem, the check has failed. The session that translated the work corrects the text, or keeps it with a reason, and answers each finding (`qs fix`). Then a **new** session compares the whole chapter again and judges the answers. After 3 failures the work stays unpublished and the owner is told. B never edits the text. Minor points that B finds stay open and do not cancel the approval: they are fixed when the chapter is next reopened for another reason (owner decision, 2026-12-23).

### 6. Approval

A chapter is approved only if all of these are true for the **current** Arabic hash and original-source hash:

- The automatic checks pass.
- No critical or major finding is open.
- A verification of 100% of the paragraphs passed, by a session that had no part in the text or in the answers to its findings, and that started after the last failure.

The owner's own approval of a text can take the place of the verification: `qs approve <slug> --title <its Arabic title> --reason <text>`, only on the owner's word about this text. The checks must still pass, no critical or major finding may be open, and a failed audit takes it back like any other approval. What was approved under the standing approval of 2026-12-29 stays approved for exactly its text.

Changing one word of the Arabic, or the source, cancels the approval. Scores from 1 to 5 (accuracy, completeness, MSA, readability, glossary) are kept to show trends. They do not decide anything.

### 7. Audit

Every week, 5 random published works (`qs audit` picks them) are re-read blind, each chapter in a fresh session that had no part in it, with the comprehension test of a verification on the whole chapter and a random sample of the paragraphs for word-level accuracy: at least 20%, never fewer than 10 (`qs audit start`). A critical or major finding reopens that work and every work in the same batch.

## Data model

The exact columns live in `src/db/schema.ts` once P2.2 is done. Hashes are SHA-256 of the text after normalising line endings.

| Table | Holds |
|---|---|
| `authors`, `works`, `work_authors` | Metadata now in `site.ts`, including each credited author, kind, year, blurb, cover colour and fixed `added_at`; the place in the translation queue, and why an old text was removed |
| `genres`, `work_genres`, `shelves` | The fixed genre list and the shelf rules |
| `candidates` | Works that could be translated later: title, author, year, genre, length, original text and rights. |
| `targets` | How many works the library should have of each form and genre |
| `chapters` | Order, title, reader note, body, body hash, drafting session |
| `chapter_edits` | Each change to a chapter's text, title or note, with its session |
| `chapter_outlines` | What stays of a chapter whose old text was removed: title, order, what the reader may need a note about (in English), its paragraphs in the original, headings, breaks between scenes, the places of footnotes, and source paragraphs to leave out |
| `glossary` | English, original-language form, Arabic, notes, optional work |
| `sources` | `original` or `relay`, language, URL, edition, rights note, text hash |
| `alignments` | Paragraph matches between a chapter hash and a source hash, with reasons for gaps |
| `alignment_edits` | Each change to a chapter's alignment, with its session and time |
| `checks` | Result per chapter hash, check name and check version |
| `owner_approvals` | The owner's approval of a chapter: session, source hash, text hash, reason, time |
| `reviews` | Stage (review, verify, audit), session, model, source hash, text hash before and after, coverage, scores, verdict |
| `findings` | As described under Review |
| `notes`, `note_works` | Reports, open points and style decisions; a note with no work applies everywhere |
| `bible_quotes`, `allowlist` | Quoted verses with references; accepted exceptions with reasons |

**Files.** The layout is in `docs/qs.md`. The alignment of a chapter is one entry with all its matches in one string (`1:1 2+3:2 :4` is Arabic:source), because there are tens of thousands of them. Key order is stable. Full source texts are not committed. They are fetched again from their URL and compared with the recorded hash.

## Quality gates

| When | What must pass |
|---|---|
| Pre-commit | Formatting, lint, and valid files in `data/` |
| CI on every pull request | Valid files in `data/` with nothing unrecorded, types, tests, site build and internal links (published works, and the whole catalogue), file limits, and no published work lost by mistake |
| Merge to `main` | Every check is green, and the checklist of the pull request is complete. Claude then merges without asking. Code needs a code review. A new text needs a passed verification, or the owner's own word, unless the work stays unpublished. |
| Production build | Works whose chapters are all approved, and no others (P5.5) |
| Weekly | The audit above |

## P1 Tooling base

- [x] **P1.1 Switch to Bun.** Add `bun.lock` and `packageManager`; remove `package-lock.json`, `.nvmrc` and the `engines.node` entry; convert `scripts/*.mjs` to TypeScript; set the Cloudflare build command to Bun; update `CLAUDE.md` and `README.md`.
  - Needs: nothing
  - Done when: `bun install` and `bun run build` work on a clean clone, and the built HTML is identical to the npm build.
- [x] **P1.2 Types, formatting and tests.** Add `astro check`, Biome for TypeScript, JavaScript, JSON and CSS, and `bun test`. Formatting must not touch translation text.
  - Needs: P1.1
  - Done when: `bun run check` runs all three and passes.
- [x] **P1.3 Git hooks.** Add lefthook with fast checks on staged files.
  - Needs: P1.2
  - Done when: a badly formatted file cannot be committed, and the hook takes under 5 seconds.
- [x] **P1.4 CI.** A GitHub Actions workflow runs the checks, tests, build, file limits and an internal link check, with full git history.
  - Needs: P1.2
  - Done when: a pull request with a type error or a broken internal link fails.
- [x] **P1.5 Review rules on GitHub.** Add a pull request template with separate checklists for code and text. Protect `main` so that CI must pass; today it is not protected.
  - Needs: P1.4
  - Done when: a direct push to `main` and a merge with failing CI are both refused.

## P2 Database and developer tools

- [x] **P2.1 Test Drizzle Studio with Bun.** There are reports of `drizzle-kit studio` not detecting `bun:sqlite`. Try it on a small database with the versions we will pin, on Windows.
  - Needs: P1.1
  - Done when: Studio opens the file and shows Arabic text correctly, and the result is written here. If `bun:sqlite` fails, a driver Studio accepts is added as a development-only dependency.
  - Result (2026-12-20, Windows 11, Bun 1.5.0, drizzle-orm 0.45.4, drizzle-kit 0.31.11): `bun --bun drizzle-kit studio` does not use `bun:sqlite` and stops, asking for `better-sqlite3` or `@libsql/client`. With `@libsql/client` 0.18.0 it runs under Bun and shows Arabic correctly (left-to-right cells, so punctuation at the ends of a value can look moved). On the first load the grid once showed no rows; leaving the table and returning showed them. `better-sqlite3` was not needed. The application code uses `bun:sqlite`.
- [x] **P2.2 Schema and migrations.** Write `src/db/schema.ts` for the tables above, with foreign keys, unique constraints and allowed values. Generate the first migration.
  - Needs: P2.1
  - Done when: migrating an empty file works, and tests show that invalid rows are refused.
- [x] **P2.3 Dump and restore.** Add the `qs` command-line tool (`tools/qs.ts`) with `qs dump` and `qs restore`. The dump refuses a chapter whose stored hash does not match its text, so an edit made directly in Studio cannot slip through.
  - Needs: P2.2
  - Done when: restore followed by dump changes no file, and this runs in CI and the pre-commit hook.
- [x] **P2.4 Database commands.** Add `db:generate`, `db:migrate`, `db:reset` (delete, migrate, restore from the dump), `db:studio` and `db:check` (integrity, foreign keys, hashes).
  - Needs: P2.3
  - Done when: a new clone reaches a working database in Studio with one documented command.
- [x] **P2.5 Editing commands.** `qs work add|set|show`, `qs chapter get|put`, `qs glossary find|add`. Each write is one transaction and updates the hash.
  - Needs: P2.3
  - Done when: every command has a test, including Arabic text piped in on Windows.
- [x] **P2.6 Comparison page.** A development-only page, `/dev/compare/<slug>/<n>/`, shows Arabic, original and relay side by side by paragraph, with findings and check results.
  - Needs: P3.2, P4.2
  - Done when: it works for one English and one Russian work, and is absent from the production build.
  - Result (2026-12-21): `src/pages/dev/compare/[slug]/[n].astro` and `src/data/compare.ts`. Rows follow the original's alignment (saved with `qs align --save` when it still fits the text, otherwise computed by length on the spot); the relay joins by Arabic paragraph; gaps are shaded. Checks shown are those stored for the chapter's current hash; findings come from the chapter's reviews. A source not yet fetched is listed with the command that fetches it. Tried on A Christmas Carol (English) and A Blunder (Russian); `dist/` has no `dev/` folder. Not yet tried with a relay source or any findings, since none exist (P5.2).

### Move to Cloudflare D1

Owner decision, 2026-12-29: D1 becomes the one database that is edited, so that sessions and Drizzle Studio can work at the same time. The site stays static. `data/dump/` becomes a one-way snapshot in git, for history and recovery. Accepted: text no longer has branches, and work needs the network.

Design:

- One async code path on `drizzle-orm/sqlite-proxy`, with two transports: D1 over REST (`/raw`), the default of `qs`, and `bun:sqlite` for tests and builds (`--db <file>`).
- Transactions become `db.batch`. A write that depends on a read puts its condition in the write (expected hash, state or session) and fails if no row changed. `queue start` must not let two sessions take the same work.
- At most 100 bound parameters per statement. Text is always bound.
- A build copies D1 into a throwaway local file. A deployed build fails if a work of the snapshot would no longer be published (`lostWorks`). CI builds from the snapshot and needs no token.
- `qs` and Studio take the token from `wrangler auth token`, after `wrangler login`. Account `6b312c5d5f11283c33d6c454926e49d7`.

- [x] **P2.7 Spike on a scratch D1 database.**
  - Done when: batches, the proxy driver, the migrations, Studio, the token and the time and rows of a full read are tried, and the results are written here.
  - Result (2026-12-29), on `quiet-shelf-spike` (WEUR, deleted the same day):
    - A batch with a failing statement left no row: batches are atomic over REST. Arabic came back unchanged.
    - `sqlite-proxy` worked: get (also of a missing row), batch, update with returning.
    - All migrations applied (11 s). Importing the 13,690 rows took 12 s and wrote 38,884 rows (free limit 100,000 a day).
    - A read of every table: 6 s, 13,682 rows (free limit 5 million a day). One query takes about 230 ms, so commands must not query per chapter.
    - Drizzle Studio with `d1-http` and the `wrangler` token showed the data.
    - **A migration cannot rebuild a table that others refer to:** dropping it fails on the foreign keys, also with `PRAGMA defer_foreign_keys` or `foreign_keys=OFF`, and the batch is rolled back. Over D1, make only additive changes; for anything else, import the changed data into a new database.
- [x] **P2.8 Async database code, still on the local file.** Client, `tools/`, the site loader, `scripts/` and `tests/`. `recordsFor` loads all chapters at once.
  - Needs: P2.7
  - Done when: the checks and the build pass, and nothing behaves differently.
  - Result (2026-12-29): `src/db/client.ts` runs `drizzle-orm/sqlite-proxy` on `bun:sqlite`. Transactions are batches (`write`), and a write that rests on a read starts with `guard`, which fails the batch if the data changed. `loadRecords` reads all chapters in one batch.
- [x] **P2.9 Cutover to D1.** Create `quiet-shelf` with `wrangler d1 create`, apply the migrations, import the dump, make D1 the default, add the copy step of the build and `qs snapshot`.
  - Needs: P2.8, and no other session working in this project
  - Done when: `qs snapshot` equals the old dump byte for byte, the built site has the same pages, two sessions write different works at once, two `queue start` of one work give one success, and Studio stays open while `qs` writes.
  - Result (2026-12-29): the database is `quiet-shelf` in D1 (`tools/db/paths.ts`). After the import `qs snapshot` changed no file, and the build from D1 and the one from the snapshot had the same pages. Two `queue start` of one work at once gave one success, two of different works both succeeded, and Studio showed a write of `qs` while open. A `qs` command takes 5 to 8 seconds. `db:migrate` applies migrations to D1, which may only add. Studio keeps the sign-in it started with, under an hour: for longer, put `CLOUDFLARE_API_TOKEN` in `.env`.
- [x] **P2.10 Remove the old machinery and update the rules.** `db:reset`, the `.synced` marker, the dump check of the pre-commit hook and of CI, the undumped checks of `scripts/session.ts`; adapt `scripts/stop-hook.ts`, `CLAUDE.md`, `docs/qs.md`, the skills and "Decisions" above.
  - Needs: P2.9
  - Done when: no document or script tells anyone to dump or restore in normal work.
  - Result (2026-12-29): the local database, its `.synced` marker, `db:reset`, `qs dump`, the dump check of the hook and the round trip of CI are gone. A review or verification records in D1 and takes no snapshot; the session that started it does.

### Back to files

- [x] **P2.11 Move the texts to files.** Owner decision, 2026-12-31: Markdown files in place of D1. It takes back P2.7 to P2.10.
  - Needs: P2.10, and no other session working on texts
  - Done when: the hash, title and note of every chapter and the number of records are the same before and after, the built site is the same, a chapter edited by hand leaves the published works until it is recorded and approved, two sessions cannot overwrite each other, and no document or script needs D1.
  - Result (2026-12-31): D1 and git held the same texts. After the conversion every value of the 215 works and 162 chapters was equal, and so were all 411 files of the built site. A command takes about a second. Two sessions that claim or change the same work at once: one succeeds, and the other writes nothing and says so, also from two worktrees.

## P3 Import from Markdown

- [x] **P3.1 Import script.** `tools/import.ts` reads `src/data/site.ts`, `src/content/**`, `glossary.md` and the revision reports. `added_at` comes from the first git commit of each text, as `src/data/added.ts` does now. Old reports become evidence, not approvals: they are kept as `report` notes, and their open points as `open-point` notes for the reviewer to turn into findings (a finding needs a review record, which does not exist yet). The glossary's prose decisions become `style` notes.
  - Needs: P2.3
  - Done when: 215 works and 536 text files are imported, running it again gives the same result, and anything it could not read is listed.
- [x] **P3.2 Build the site from the database.** An Astro content loader, `src/loaders/sqlite.ts`, replaces the Markdown collections. First rerun `bun run qs:import`, to pick up text changed since P3.1.
  - Needs: P3.1
  - Done when: the HTML of every page matches the Markdown build, apart from differences listed in the pull request. Page hashes in the offline manifest must match too, or readers would be offered the whole library again.
- [x] **P3.3 Remove the old sources.** Delete `src/content/`, the `books` array, `src/data/added.ts`, the unshallow script, `glossary.md` and the imported reports. Update `CLAUDE.md`.
  - Needs: P3.2, P2.5
  - Done when: the build passes without them, and `CLAUDE.md` explains how to add and edit a work with `qs`.

## P4 Sources and checks

- [x] **P4.1 Find the originals.** Find an original-language text for the 84 works in batches B10 to B16, B26 and B27: 82 Russian, one Danish, one French. Start with Wikisource and Gutenberg in each language.
  - Needs: nothing
  - Done when: each work has a URL, edition and rights note, recorded on the work (`qs work set`) or in a report note. Works with no usable text are listed here for a decision.
  - Result (2026-12-20): all 84 have one, recorded with `qs work set`; none is left for a decision. Report notes hold what revisers must know: the Chekhov edition differs from the one Garnett probably used, three Gogol translations look shorter than the Russian, and The Phantom of the Opera lacks a chapter (P4.7).
- [x] **P4.2 Fetch and align.** `qs source fetch` downloads, cleans and hashes a source, and keeps the text in the git-ignored `data/sources/`. `qs align` matches paragraphs and lists the gaps.
  - Needs: P3.1, P4.1
  - Done when: it works on Gutenberg and Wikisource texts in English, Russian, Danish and French, and a changed source is reported.
  - Result (2026-12-21): `tools/source/` (fetch, align) and `tools/commands/source.ts`. Tried on Gutenberg (A Christmas Carol), Russian Wikisource (A Blunder), the Danish kb.dk text of Andersen, French Wikisource and rvb.ru. Alignment is by paragraph length only. Known gaps: The Phantom of the Opera's French page is a contents page, so its chapters need fetching from their own pages (P4.7); Wikisource navigation lines are kept at the top of the text; PDF sources (tolstoy.ru) must be saved by hand.
- [x] **P4.3 Automatic checks.** Build `qs check <slug>` and `qs check --all` for the table below. Each check has a version and is tested with text that should pass and text that should fail.
  - Needs: P4.2
  - Done when: all checks run on the whole catalogue, and results are stored by text hash.
  - Result (2026-12-21): `tools/checks/` (one file per check, each with a `version`), run by `qs check <slug>|--all [--only <name>] [--no-links] [--verbose]`; it exits 1 on any failure. Results are in the `checks` table, one row per chapter and check for the chapter's current hash, and in the dump. First run over 536 chapters: 201 failures (13 dialect, 16 glossary, 172 leftovers: unbalanced « », Latin phrases kept from the source, 14 unmatched `*`), 2,419 warnings. Completeness, length and glossary-in-source only judge chapters saved with `qs align --save` and a fetched source; the rest warn "not aligned", so P6.3 must align first. Exceptions go in the `allowlist` table (check name + the word or phrase, scoped to a work or chapter). A doubled particle (في في) fails, other doubled words warn. A source link is dead only on 404/410; a site that blocks robots is not counted.
- [x] **P4.4 Clean the glossary.** About 35 lines still mention Egyptian, colloquial or dialect speech, which the current rule replaces. Rewrite or delete them.
  - Needs: nothing
  - Done when: no line contradicts the MSA rule.
- [x] **P4.5 Original-language names.** Add the Russian, Danish or French form of each name in the 84 works, and correct Arabic forms that follow the English spelling instead of the original sound.
  - Needs: P4.1
  - Done when: every recurring name in those works has both forms.
- [x] **P4.6 Check Bible quotations.** Record each quoted verse. The six epigraphs in "What Men Live By" were written from memory and never checked.
  - Needs: P3.1
  - Done when: every direct quotation matches Van Dyck and has its reference.
  - Result (2026-12-21): quotations in What Men Live By, The Student and Dorian Gray checked against Smith–Van Dyck (getbible `arabicsv`) and fixed; references are in each work's report note.

- [x] **P4.7 Translate the missing Phantom chapter.** Part one, chapter V of the French text, «Suite de "la loge no 5"», is not in the English relay or the Arabic. Translate it from the French and renumber the chapters after it.
  - Needs: P4.1
  - Done when: the Arabic has 27 chapters with a foreword and an epilogue, and old `/books/the-phantom-of-the-opera/chapter-NN/` addresses still lead to a chapter.
  - Result (2026-12-21): the chapter was not missing but joined to chapter IV in the English relay and the Arabic; it is now split out (no new translation), giving 29 files. Details in the work's report note.

| Check (P4.3) | Fails when |
|---|---|
| dialect | A word that is never MSA appears outside the allow-list: ده، دلوقتي، إزاي، إزيك، عايز، عاوز، كده، بتاع، أوي، علشان، عشان، مش، بقى، فين، اللي، بلاش، شوية، انتي, or a هـ/بـ prefix on a present verb. Levantine month names (تموز، كانون) fail too; آب is left out, since it is also a verb. بت… with a shadda (بتفكّر، بتدخّل) can be بـ and a verbal noun, so it only warns. Words that can also be MSA (كمان، حاجة، يعني، دي، إيه، أمال، زي، خد، ماشي) only warn. |
| completeness | A source paragraph is unmatched with no reason, or the saved alignment is older than the text or the source. Splits and merges that put the paragraph counts more than 5% apart only warn |
| length | A chapter's Arabic/source length ratio is more than 30% from the work's median, not counting unmatched paragraphs with a reason |
| glossary | A name in the source (not counting unmatched paragraphs with a reason) lacks its glossary form, or a known variant appears (one written in quotes counts only where the source has the term) |
| leftovers | Untranslated Latin or Cyrillic sentences (a Latin phrase passes when its Arabic is beside it: in brackets after it, after أي, or before it when the phrase itself is in brackets and has at most four words), doubled words, broken Markdown, unmatched quotation marks or footnotes. A quotation over several paragraphs or lines opens again with « in each; each such quotation warns, because a missing » looks the same. A picture or a `[*` note between its paragraphs does not end it |
| bible | A recorded verse is not in the chapter word for word |
| metadata | A required field is missing, a source link is dead, or an image lacks alt text |

- [x] **P4.8 Paragraph numbers and exceptions.** Show the numbered paragraphs that `qs align --from/--to` and `qs review` refer to, and record accepted exceptions to the checks. P6.3 needs both.
  - Needs: P4.3
  - Done when: `qs source show`, `qs chapter show` and `qs allow list|add|remove` have tests.
  - Result (2026-12-22): `qs allow add` takes only a value that the check reports now, for a word or phrase of dialect, glossary, leftovers, or a dead link. Findings about structure (unmatched « », brackets, `*`) have no value and cannot be accepted: fix the text, or the check if it is wrong.

## P5 Enforcement

- [x] **P5.1 Session identity.** Find out whether a tool run by Claude Code can read the session ID by itself. If not, the session states it. This prevents mistakes, not deliberate bypassing.
  - Needs: nothing
  - Done when: the method is written here.
  - Method (checked 2026-12-21): a process run by Claude Code (Bash, PowerShell, so `bun run qs ...`) reads the session ID from the environment variable `CLAUDE_CODE_SESSION_ID`. It is a UUID and equals the name of the session's transcript file in `~/.claude/projects/<project>/<id>.jsonl`. `qs review` and `qs verify` read it themselves; no session states it. If the variable is missing (a different client), the command refuses and asks for `--session <id>`. A subagent gets the same ID as the session that spawned it, so the commands cannot tell them apart: review and verification must be run in separate top-level sessions, never in subagents of the drafting or reviewing session.
- [x] **P5.2 Review commands.** `qs review start|finding|finish` and `qs verify start|finding|finish`. They enforce coverage, choose the verification sample, hide session A's findings until the sample is done, and refuse a repeated session.
  - Needs: P4.3, P5.1
  - Done when: tests cover each rule under Approval, including losing approval after a one-word edit or a source change.
  - Result (2026-12-22): `tools/commands/review.ts`, with the state calculated in `tools/review/state.ts` (`stateOf`, for P5.3 and P5.5). `qs verify sample` was added: it records that the sample was compared, and only then shows the earlier findings. `chapter_edits` keeps every session that changed a chapter's text, title or note, and none of them can review or verify it. A new source text or alignment clears the check results. `qs source record` takes a source saved by hand (a PDF). A session can hold one record per chapter, so a chapter that failed verification needs a new reviewer and a new verifier. A check that only warns does not block, so a chapter that was never aligned can be approved; P6.3 aligns first. Once aligned, a chapter must be aligned again after each edit. `qs align --source N` (or `--arabic N`) settles a gap by hand: `--reason` says why the paragraph has no partner, `--with` joins it to its real partner. `alignment_edits` records who changed an alignment and when: both stages are shown its range and the decisions made by hand, a later change needs a new review, and its session cannot verify the chapter. A verifier can withdraw its own critical or major finding only by rejecting it with a reason.
- [x] **P5.3 Status and audit.** `qs status` shows the state of each work and batch. `qs audit` picks 5 random published works.
  - Needs: P5.2
  - Done when: the tables under "Revision backlog" are generated by `qs status` and removed from this file. The batch tasks stay.
  - Result (2026-12-23): `qs status` lists the batches, `qs status B05` the works of one, and `qs status <slug>` the chapters with the checks they fail. A work's batch and what its old report supports (`evidence`) are columns of `works`, filled from the old tables. `qs audit` picks from the works whose chapters are all approved; it does not record an audit (P5.6).
- [x] **P5.4 Project skills.** `/review-work <slug>` and `/verify-work <slug>` guide a session through the mechanism above.
  - Needs: P5.2
  - Done when: a fresh session can review a short story using only the skill.
  - Progress (2026-12-23): both skills are in `.claude/skills/`, and `qs note list --kind style` gives a verifier the style decisions without the reports. The steps from `review start` to `approved` were tried on a copy of the database. Then `the-cats-of-ulthar` was reviewed and verified in two fresh sessions that had only the skills (P6.2).
- [x] **P5.5 Publishing gate.** The production build includes only approved works. The development site shows the rest with a "draft" banner. CI applies the merge rules under Quality gates.
  - Needs: P5.2, P3.2, P1.5
  - Done when: editing an approved chapter removes its work from the next production build, and a build with no approved works still succeeds.
  - Result (2026-12-23): `publishedWorks` in `tools/review/published.ts` is the one rule, used by the site (`src/loaders/sqlite.ts`) and by `qs status`. `scripts/drop-unpublished.ts` takes the pictures of the other works out of `dist/`. `QS_DRAFTS=1` builds the whole catalogue for testing, and CI builds and checks both. CI also runs `bun run check:published`, which fails if a pull request takes a published work off the site, unless a failed verification or audit did so. A check with a new version must be run on the published works in the same pull request, or they leave the site.

- [x] **P5.6 Audit records.** `qs audit` only picks works. Record an audit like a verification (the `audit` stage exists in `reviews`), and when it finds a critical or major problem, reopen every work of the same batch.
  - Needs: P5.3
  - Done when: tests show that a failed audit takes the approval from the work and from its whole batch.
  - Result (2026-12-23): `qs audit start|sample|finding|finish <slug> <n>`, the skill `/audit-work` and `bun run session audit <slug> <n>`. An audit works like a verification with a new sample, on approved text only. A failed one needs a critical or major finding; then every chapter of the batch needs a new review and verification. This is calculated from the audit's record (`failedAudits` in `tools/review/state.ts`), so nothing is stored on the other works. A passed audit changes no state. `check:published` accepts works that an audit took down.

- [x] **P5.7 Unattended workflow.** After the plan is approved, Claude works up to the merge without a prompt, and starts the review and verification sessions itself.
  - Needs: P5.2
  - Done when: the rules are in `CLAUDE.md`, a session started by a script has its own ID and can run the skills, and a hook sends Claude back when it stops with unfinished work.
  - Result (2026-12-23): `bun run session review|verify <slug> <n>` (`scripts/session.ts`) starts `claude -p` in auto mode and then reads the state of the chapter from the database. The hook is `scripts/stop-hook.ts`, set in `.claude/settings.json`. The permission to merge and to start sessions is in the owner's own Claude Code settings (`autoMode.allow`), because project files cannot give it.
- [x] **P5.8 Rule against literal translation.** Reviews let literal phrases through: a calque was only `minor`, nobody read the Arabic without the source, and the verifier compared "word by word".
  - Needs: P5.4
  - Done when: "Natural Arabic" above holds the rule, and the review, verification and audit skills follow it.
- [x] **P5.9 Check every sentence for its meaning in context.** "أشدّ الخبث اليسوعي" in `vanka` (for "the most Jesuitical malice", said of a dog) passed two reviews, a verification and an audit under P5.8. One review had even changed the noun beside it to match the Russian. Every step asked whether the words match; the verification's sample left the paragraph out.
  - Needs: P5.8
  - Done when: the review judges each sentence by its meaning in the scene, the verification tests the comprehension of every paragraph, and a fresh session finds such phrases without a hint.
- [x] **P5.10 One independent check of every new text.** Owner decision, 2026-12-31: a new translation is compared with its original, every paragraph, by a fresh session before it is published. It replaces the standing approval for new texts and the review that a verification needed.
  - Needs: P2.11
  - Done when: tests show that the drafter cannot check its own text, a partial comparison cannot pass, and a changed word or source cancels the approval; `/translate` runs the check; and one short work went through it, with its time and cost written here.
  - Result (2026-12-31): `agafya` (Russian, 3,107 words, one chapter) went through it. The translation took 8.3 minutes and $1.70 at list price, and nothing of its own report was open. The first two checks failed: each found one major fault that the translation and the automatic checks had missed (a dialect idiom, and a Russian exclamation translated word for word), with 10 minor ones. After the corrections the third check passed. Each check took under 6 minutes and cost $1.86, $1.68 and $1.40, so the checks of this work cost about three times its translation. `qs draft --plan` counts one check.
- [x] **P5.11 Rules that stop repeated mistakes.** Owner decision, 2026-12-31. A correction was approved with nothing but the correcting session's word, and nothing made sure that the same fault was looked for elsewhere.
  - Needs: P5.10
  - Done when: only the changed paragraphs of a correction are compared with the original, by calls that did not make them, and a serious remark blocks publishing; `/correct` gives every reported mistake one outcome and searches all published works; the quotations of published works that the report notes name are recorded, so that the Bible check has something to compare; and BUG.9 has its check.

## P6 Catalogue revision

Every work belongs to exactly one batch, B01 to B27 (`qs status B01` lists its works). The catalogue is about 1.47 million Arabic words in 537 chapters. At roughly 6,500 Arabic words (8,000 to 10,000 English) per session, that is about 230 review sessions, plus verification.

Since 2026-12-24 a batch is translated again, not revised: its old texts are gone (P6.37). "Approved" in its task means as in P6.36, by the owner after reading some of the works, or by the independent check (P5.10); from 2026-12-29 to 2026-12-31 also by the standing approval (P6.41). The word counts are those of the old texts. The order of work is the queue (`qs queue`), not the number of the batch: tick a batch when its last work is approved.

For every batch: one work per pull request for long works, several short stories together otherwise. Commit as `translate: <slug>`.

- [x] **P6.1 Remove leftover dialect.** The change to MSA on 2026-12-19 was not complete. On 2026-12-20, Egyptian dialogue was still found in `a-dogs-tale`, `a-happy-ending`, `at-the-barbers`, `darkness`, `gusev`, `minds-in-ferment`, `overdoing-it`, `sorrow` and `what-men-live-by`. Read all the dialogue in each work, not only the matching words, and look for other works the word scan missed. Also found and fixed: `a-daughter-of-albion`, `a-work-of-art`, `boots`, `the-californians-tale`, `the-story-of-the-bad-little-boy` and `alices-adventures-in-wonderland`. Dialect that uses no tell-tale word can still be left; review sessions check for it.
  - Needs: nothing
  - Done when: all nine are in simple MSA, their reports say so, and a repeated scan finds only false matches.
- [x] **P6.2 Pilot.** Take `the-cats-of-ulthar` (English), `vanka` (Russian) and chapter 1 of `jekyll-and-hyde` through review and verification.
  - Needs: P5.4, P4.1
  - Done when: all three are approved, the time taken and the problems are written here, and the mechanism is corrected. Their approvals count towards their batches.
  - Progress (2026-12-23): `the-cats-of-ulthar` (985 words) is approved. The review took 4 minutes and the verification 2, both started with `bun run session`. The review fixed 14 findings (2 major), although the old report said "line by line". Problem: the verifier found 3 minor points, one of them in a fix of the review. They stay open, because an edit would cancel the approval. Decide at the end of the pilot whether to collect such points for one later pass.
  - Result (2026-12-23): all three are approved. Every review took 4 to 8 minutes and every verification 1 to 4, so a chapter of 1,000 to 1,700 words needs about 10 minutes when nothing goes wrong. The reviews fixed 13 major and 77 minor findings: 7 major in `vanka` (translated through English, never revised), 4 in Jekyll chapter 1 and 2 in the cats, though the old reports of the last two said "line by line". The verifiers found nothing major, and 8 minor points.
  - Corrections: `vanka` needed a second review, because the first session looked at the whole page only after `finish` and then had to edit the text. The skill now says to see the whole page first, at phone width too. Minor points of a verifier wait for the next time the chapter is reopened ("Verification" above). The reviews also found BUG.5 and BUG.6.
- [x] **P6.3 Catalogue-wide scripted fixes.** Run every check on all works and fix what it finds before reading begins, so that review sessions are not spent on mechanical errors.
  - Needs: P4.3, P6.1
  - Done when: `qs check --all` passes, or each remaining failure is a listed exception or belongs to The Phantom of the Opera (P6.32, P6.30) or Andersen (P6.29). Those two were added on 2026-12-23: what fails there is mostly missing text, which a script cannot fix, and their tasks wait for this one.
  - Progress (2026-12-22): the checks were wrong about quotations over several paragraphs and about بـ before a verbal noun; both are corrected, and two names and three verbal nouns are exceptions. Failing chapters went from 189 to 103, in 47 works: 54 chapters with foreign phrases, 37 with quotation marks, 16 with a glossary variant, and a few others. Then the quotation marks were corrected in 35 chapters (marks only, unclear places compared with the source), and the check now skips a picture or a note that interrupts a quotation (2 chapters). The glossary check now finds a variant only as a whole word (with an ending it warns): of its 16 failures one was a real error (Dracula chapter 1, plum), and two are exceptions. 35 terms of The King in Yellow were filed under Dorian Gray and have moved. Doubled words and stray marks are settled too: six chapters corrected, seven exceptions, and the check no longer takes `* * *` inside a line, or a bracket that closes in a later paragraph, for an error. The foreign phrases are settled last: the check reads accented letters and verse as one phrase and accepts a phrase with its Arabic beside it, nine chapters were corrected (English left in three, translations added in six), and the rest, mostly chants, book titles and phrases translated nearby, are exceptions. Then 342 of the 537 chapters were aligned with their originals: those with no gap whose paragraph lengths follow the source closely (matching chapters with the wrong chapter on purpose passes that test about once in 600). Completeness and length had no failures there (a claim corrected below), but the glossary check, which can now read the source, fails in 146 chapters. Many of these are faults of the glossary, not of the text: a form that names two people (Mary is ماريا in the Russian works only), or a form written with a note or alternatives («القلعة (شلوس)»). Those 146 are settled: the check allows for the article, endings, words in brackets and alternatives, and an entry of the work replaces a general one; `qs glossary set` corrects an entry, and 24 were corrected and 5 added (general entries that belonged to one work, and forms the texts do not use). 49 chapters were corrected, nearly all for a name spelled in two ways (Westenra, Transylvania, Kingsport, Atlantis, Aeneas, «الأستاذ» for the Professor in Dracula 23 to 27, and Russian names that did not yet follow the glossary), and 36 places are exceptions. `qs check --all` now has no failure. Left for the reviser of Frankenstein: "the fiend" and "the daemon" are both «الشيطان». The other 195 chapters are described in the next line.
  - Progress (2026-12-22, all 537 chapters aligned): "no completeness failure" for the first 342 chapters proved little. In a test that deleted 87 paragraphs on purpose, the aligner found none of them, because it hid a missing paragraph by joining its neighbours. It now also compares names, questions, dialogue, pictures and numbered headings, and finds most deleted paragraphs (about 95% of long ones, 80% of short ones). All 537 chapters were aligned again with it. Restored from the originals: a paragraph or passage in Through the Looking-Glass 8, At the Mountains of Madness, The Rats in the Walls, The Loved Dead, The Nose (the cathedral scene, which the English took from the censored printing, and the policeman's bribe), Diary of a Madman and Ward No. 6, and the epigraphs of In the Graveyard, White Nights and The Queen of Spades (all seven). Removed: teaser lines under ten titles that are in no source; one more was shortened to the source's. 237 Levantine month names became Egyptian ones, and the dialect check now fails on them. Names and terms that did not follow the glossary were corrected in 16 more chapters. The missing sources are recorded (Andersen, Ward No. 6, Three Questions), and the fetcher handles page numbers inside a paragraph and the menus of rvb.ru. `qs check --all` has failures only in The Phantom of the Opera (29 chapters, 146 gaps) and Andersen (15 chapters, 58 gaps). There the English used for the translation cut or changed the original, so most of the gaps are real, and they stay open for P6.32 and P6.29. Limit: the aligner compares whole paragraphs, so a sentence missing inside one is still for the reviser to find.
- [x] **P6.35 New translation method: pilot.** The owner finds the present Arabic literal, and a review with its verification costs several times more than a new translation. Translate 10 varied chapters again from their originals with `qs translate`, and let the owner compare a passage of each with the present text, unlabelled (owner decision, 2026-12-24).
  - Needs: nothing
  - Done when: the command and its tests are in `main`, the owner has judged the 10 pairs, and the result is written here. At least 8 of 10 for the new text: plan the rewrite of the catalogue. Fewer: change the method and repeat. Until then the texts in the database do not change, and P6.33 and P6.4 wait.
  - Result (2026-12-24): three blind rounds, new text preferred in 6, 7 and 6 of 10, so the target of 8 was never reached and the whole catalogue is not planned. Joining choppy sentences (round 3) did not help. What the owner asked for is simple phrasing: they confirmed a sample, and then read all of `the-festival` in it and found it easy for the most part, with no sentence marked as unclear. That level is now the rule in `tools/translate/prompts.ts`. The cost was about $0.50 per 1,000 source words at list price. The owner chose to continue with the launch set only: P6.36.
- [x] **P6.36 The launch set in simple phrasing.** Translate the 20 works of B01 (45 chapters) again with `qs translate` at the level settled in P6.35. The owner reads them before anything changes in the database.
  - Needs: P6.35
  - Done when: the owner has judged the new texts, the approved ones are in the database and aligned, their glossary terms and the quotations in `src/data/quotes.ts` match them, and how such a text is reviewed and verified is decided and written here. P6.33 and P6.4 wait until then.
  - Progress (2026-12-24): all 45 chapters are translated, for about $56.50 at list price. The checks left no critical or major remark open. The owner then read some of the works, found them easy, and approved the set with one note: a character who does not master the language must sound so at once (the landlady in `cool-air`). That is now a rule of the prompts. The owner chose to let their own approval plus the automatic checks stand for the review and the verification of these 20 works (`qs approve`). Not every work was read by a person, so an audit is the way to find what remains.
- [x] **P6.33 Redo what was approved before P5.9.** Audit `vanka` (B12) under the new rule (B01 was translated again in P6.36).
  - Needs: P5.9
  - Done when: no text that was approved before P5.9 is still published.
  - Result (2026-12-24): B01 was translated again (P6.36), and the old text of `vanka` was removed instead of audited (P6.37).
- [x] **P6.37 A clean start for the rest of the catalogue.** Remove the old translations of the 195 works outside the launch set, with the old reports and all illustrations, and keep what the new translations need (owner decision, 2026-12-24).
  - Needs: P6.36
  - Done when: the texts are out of the database and its dump, every removed chapter has an outline, the 20 works of the launch set are still published, and `qs queue` lists the works in the order of translation.
  - Result (2026-12-24): 492 chapters removed with `qs clear`. Kept: metadata, sources, covers, glossary, style notes, and the outlines (62 reader notes, 716 headings, 200 footnotes, scene breaks). The glossary forms of these works come from the old translations: check them with each new text. The titles, reader notes and footnotes in the outlines are old Arabic too: rewrite them simply when they are used.
  - Second pass (2026-12-24): also removed the reviews and findings of the replaced launch texts, the old style notes, and the ordinary words in the glossary of the 195 works. Of the glossary, only names stay, and 153 names that were only in the style notes moved into it. `data/dump/works/` still has a folder for each work: for the 195, it holds only `work.json` (metadata, source, outlines).
  - Third pass (2026-12-24, owner decision): the old wording of the 62 reader notes and 200 footnotes is gone too. 42 of the notes described the removed translations, and the footnotes were literal. The outlines keep the place of each footnote and, in English, what a reader note may be needed for. Footnotes are translated from the original together with the work; a reader note is one or two short sentences, only where needed, written after the new text.
- [x] **P6.38 Translation batches from Claude Code, for few tokens.** The owner runs the batches in Claude Code. Give a session everything it needs from the repository, and keep mechanical work out of the conversation (owner request, 2026-12-24).
  - Needs: P6.37
  - Done when: one command takes a work from the queue to a checked text, two skills guide a batch before and after the owner's reading, and `CLAUDE.md` holds only what every session needs.
  - Result (2026-12-24): `qs draft`, the skills `translate-batch` and `publish-batch`, `docs/qs.md` and `.claude/rules/site.md`; `CLAUDE.md` is half as long. Of the $56.50 of P6.36, about half was input, paid at twice its price for a prompt cache that was never read. Without that cache `the-cats-of-ulthar` cost $0.50 instead of $0.73. A cheaper model for the check of the meaning is not worth it: of 24 errors planted in 5 chapters, Opus found 22, Haiku 20 (with 11 remarks elsewhere) and Sonnet 17.
- [x] **P6.39 Candidates for new works.** Keep a list of works to translate later, apart from the library, and the target of each form and genre (owner decision, 2026-12-24).
  - Needs: P6.37
  - Done when: `qs candidate` lists the first 150, `qs candidate targets` shows the target of 1,000 works, the nine new genres have shelves and cover scenes, and no candidate appears on the site.
  - Result (2026-12-24): 100 stories (about 460,000 words), 20 novels and 30 non-fiction books (about 3 million words), all with their original text on Project Gutenberg, whose page for each says that it is in the public domain in the USA. The word counts of the long works are rounded. The years, and the death year of Yei Theodora Ozaki, are from memory: check them when a work is added. The Arabic titles are first suggestions. `flatland`, `the-chemical-history-of-a-candle` and `relativity` need drawings or equations, which the rule on illustrations does not allow: the owner decides before they are added. Whether a non-fiction book still holds up was judged from general knowledge, not by an expert.
- [ ] **P6.34 "Stygian".** «ستيجي» stands for "Stygian" (pitch dark) in `at-the-mountains-of-madness`, `imprisoned-with-the-pharaohs`, `the-case-of-charles-dexter-ward`, `the-festival` and `the-rats-in-the-walls`. An Arabic reader does not know the word. Settle it when each work is translated.
  - Needs: P5.9
  - Done when: none of the five uses it as a figure of speech.
- [ ] **P6.40 Broken speech in published works.** Find every character in a published work whose speech has deliberate mistakes (`cool-air` is known) and write it in correct, simple Arabic, with a short phrase of the narrator once per chapter that says the language is broken (owner decision, 2026-12-28, under "Language").
  - Needs: nothing; best after Dracula is published, which shows the owner's judgement of the result.
  - Done when: no published work has deliberate mistakes in speech, and the changed passages are published. The standing approval (P6.41) covers them: the owner does not read them first (owner decision, 2026-12-29). Each changed paragraph passes `qs correction` first (P5.11).
- [x] **P6.41 One command for a batch.** Translate and publish with one command, on a fixed model, without the owner's reading (owner decision, 2026-12-29: the owner saw samples, trusts the quality and no longer reads every text).
  - Needs: P6.38
  - Done when: `/translate` takes works from the queue to the merge, `/correct` applies later remarks, and the rules on approval say the same everywhere.
  - Result (2026-12-29): a work is published if its checks pass and no critical or major remark is open; otherwise it stays unpublished and is reported. Without titles, `/translate` takes the next 5 works, up to about $10 at list price. Tested: the model of a skill holds for the whole turn when the user types it, but not after a wait in the background, and not when Claude calls the skill itself. So both skills wait inside the turn, and only the owner can start them. `bun run session` always uses Opus at high effort.
- [x] **P6.4 Batch B01, Launch set: English, short or well checked already.** 20 works, about 95,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
  - Progress (2026-12-23): `the-tell-tale-heart`, `the-cask-of-amontillado`, `the-masque-of-the-red-death` and `the-black-cat` are approved. The reviews took 5 to 13 minutes each and the verifications 1. They fixed 36 major and 130 minor findings; the old state of all four was "draft only". The verifiers left 7 minor points open. The reviews also found BUG.9.
  - Done by P6.36 (2026-12-24): new translations of all 20 works, approved by the owner.
- [ ] **P6.5 Batch B02, Lovecraft: tales checked only by structure.** 12 works, about 69,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.6 Batch B03, Lovecraft: novellas.** 4 works, about 67,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.7 Batch B04, Lovecraft: At the Mountains of Madness and Charles Dexter Ward.** 2 works, about 66,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.8 Batch B05, Lovecraft: Dreamlands.** 15 works, about 62,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.9 Batch B06, Lovecraft: other stories.** 27 works, about 81,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.10 Batch B07, Lovecraft: long collaborations.** 13 works, about 99,000 words. Some reports still ask for light Levantine speech. That advice is out of date; use MSA.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.11 Batch B08, Lovecraft: short collaborations.** 17 works, about 40,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.12 Batch B09, Mark Twain.** 8 works, about 12,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [x] **P6.13 Batch B10, Chekhov: very short stories (old batches 01 to 03).** 19 works, about 15,000 words.
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [x] **P6.14 Batch B11, Chekhov: short stories (old batches 04 to 07).** 24 works, about 29,000 words.
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.15 Batch B12, Chekhov: other short stories.** 18 works, about 33,000 words.
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.16 Batch B13, Chekhov: longer and late stories.** 9 works, about 41,000 words. `ward-no-6` is long enough for its own sessions.
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.17 Batch B14, Tolstoy.** 6 works, about 43,000 words. Read the dialogue with special care: it was changed to dialect and back on 2026-12-19.
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.18 Batch B15, Gogol and Pushkin.** 4 works, about 26,000 words.
  - Needs: P6.2, P6.3, P4.5
  - Note: the English version shortens sentences in The Nose, The Overcoat and Diary of a Madman (for example the advertisements in the newspaper office, and the evening walk in The Overcoat). Compare every sentence with the Russian.
  - Done when: every chapter is approved against the original language.
- [ ] **P6.19 Batch B16, Dostoevsky and Turgenev.** 2 works, about 20,000 words.
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.20 Batch B17, Frankenstein.** 1 work, about 52,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [x] **P6.21 Batch B18, Dracula.** 1 work, about 115,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.22 Batch B19, The Picture of Dorian Gray.** 1 work, about 57,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.23 Batch B20, The King in Yellow.** 1 work, about 53,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.24 Batch B21, H. G. Wells.** 2 works, about 67,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.25 Batch B22, Dickens, James and Machen.** 3 works, about 67,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.26 Batch B23, Lewis Carroll.** 2 works, about 42,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.27 Batch B24, Vikram and the Vampire.** 1 work, about 53,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [x] **P6.28 Batch B25, Myths of Greece and Rome.** 1 work, about 77,000 words.
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.29 Batch B26, Andersen's Fairy Tales.** 1 work, about 39,000 words. The English is Mrs. Paull's 1872 version; check each tale against the Danish for changes she made.
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [x] **P6.32 Translate what is missing from The Phantom of the Opera.** The English that the old translation followed cut passages of the French.
  - Needs: P6.3, P4.5
  - Done when: no text with these gaps is left.
  - Result (2026-12-24): the old text was removed (P6.37). `qs translate` works from the French, so nothing that the English cut can be missing.
- [ ] **P6.30 Batch B27, The Phantom of the Opera.** 1 work, about 59,000 words.
  - Needs: P6.2, P6.32, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.31 Weekly audit.** Run `qs audit` each week once works are published.
  - Needs: P5.6, P7.2
  - Done when: it has run four weeks in a row. After that it continues as routine.

## P7 Launch

- [ ] **P7.1 Site address.** Set `site` in `astro.config.mjs` to the final address and connect the domain.
  - Needs: P0.2
  - Done when: canonical URLs use it.
- [ ] **P7.2 First deployment.** Build with Bun and run `wrangler deploy`.
  - Needs: P7.1, P5.5, P0.1, P0.4, P0.6, P6.4, P7.11
  - Done when: the live site shows only approved works, and shelves left empty or thin have been checked.
- [ ] **P7.3 Test on real devices.** Android Chrome: install, airplane mode, update bar. iPhone Safari: add to home screen, offline, storage after several days. Desktop Chrome and one small phone. Also check the bottom tab bar.
  - Needs: P7.2, P0.3
  - Done when: results are recorded, and faults are fixed or listed under Known bugs.
- [ ] **P7.4 Manifest screenshots.** Add real phone screenshots for Android's fuller install screen.
  - Needs: P7.2
  - Done when: Chrome shows them when installing.
- [ ] **P7.5 Android app, first version (TWA).** Build a signed AAB with Bubblewrap (needs a JDK and the Android SDK; use Node only if Bubblewrap fails under Bun). Publish `public/.well-known/assetlinks.json` with the Play signing fingerprint. Prepare the listing in Arabic and English, a privacy policy page (no data collected) and the content rating.
  - Needs: P7.3
  - Done when: the app opens without a browser bar from a closed test track.
- [ ] **P7.6 Play release.** Run the closed test with at least 12 testers for 14 days, then publish. Check the current Play rule first.
  - Needs: P7.5
  - Done when: the app is public on Google Play.

Redesign, approved by the owner from mockups on 2026-12-23. The reference is `docs/mockups/redesign.html` (open it in a browser). Day is pale green with white cards, night is emerald and gold, paper stays warm; titles were in Aref Ruqaa until P7.12. URLs, `qs-*` keys, theme values and offline behaviour do not change. The home page and library must look full with 20 works and stay usable with 215.

- [x] **P7.7 Redesign: artwork.** A drawn cover for every work, tall and wide, made by `bun run covers` (`src/covers/`).
  - Needs: nothing
  - Done when: every work has both covers, and a test fails if one is missing.
- [x] **P7.8 Redesign: foundation, logo and home.** Theme variables and styles split by area, sidebar and bottom tab bar, the "two windows" logo and icons, a `Cover` component, and the new home page (three arches, pick by time, continue reading, shelves).
  - Needs: P7.7
  - Done when: the home page matches the reference in all three themes, on a phone and a desktop.
- [x] **P7.9 Redesign: library, shelves, authors and work pages.** The library moves to `/library/`. Includes P8.4.
  - Needs: P7.8
  - Done when: these pages match the reference, and the library and authors pages open offline.
- [x] **P7.10 Redesign: reader.** Both reading pages together, with the settings panel, side column and end of chapter.
  - Needs: P7.8
  - Done when: the reader matches the reference, and nothing moves beside the text.
- [x] **P7.11 Redesign: my reading, settings and motion.** Reading totals from saved progress, bookmarks, settings with a motion switch (it follows the device by default), offline and 404 pages, and the cover moving into the work page.
  - Needs: P7.9, P7.10
  - Done when: settings, progress and bookmarks saved by the old design still appear, and contrast, keyboard use and reduced motion have been checked.
- [x] **P7.12 Titles in IBM Plex Sans Arabic.** Owner decision, 2026-12-24, after comparing six fonts in the browser: some words were hard to read in Aref Ruqaa. Titles and the site's name use the interface font in weight 600, and long titles take a second line instead of being cut.
  - Needs: P7.11
  - Done when: no page uses Aref Ruqaa, and no title is cut on a phone, a tablet or a desktop.

Living scenes, approved by the owner from a mockup on 2026-12-27. The reference is `docs/mockups/scenes/` (`bun docs/mockups/scenes/serve.ts` shows it over the pages of a build). Every motion is slow, uses only `transform` and `opacity`, rests off screen and stops with the motion setting. Nothing moves beside the text while reading.

- [x] **P7.13 Twelve themes, each with a scene.** Nine new themes, «مع الوقت» (the theme follows the hour), a drawn scene for each theme, and pickers that show them. The scene stands in an arched window at the end of a text and on pages with nothing to show.
  - Needs: P7.12
  - Done when: every theme passes the contrast test, themes saved before still work, and the scenes are still with motion off.
- [x] **P7.14 The richer interface.** On the home page a wide scene with the date and a quote of the day in place of the greeting, and «لحظة هدوء»; a low scene behind page titles and on the horizon above the footer; a glow behind a work's page; cards that tilt; sections that fade in.
  - Needs: P7.13
  - Done when: the quote is readable on every scene, the owner has the list of quotes in the pull request, and the home page runs at 55 frames per second or more on the owner's PC.
- [x] **P7.15 The cover engine.** Covers drawn in the browser from layers, with subtle motion, particles and parallax, by the same code that draws the still files (`src/covers/`).
  - Needs: P7.14
  - Done when: no still file changed, all scenes move in the gallery without gaps, and the library runs at 55 frames per second or more on the owner's PC.
- [x] **P7.16 New cover scenes.** Library, waterfall, balloon, harbour and Nile, given only to works that they suit better than their present scene.
  - Needs: P7.15
  - Done when: the pull request shows each changed cover before and after.
- [x] **P7.17 Nine more cover scenes.** Campfire, violin, mirror, clock, cave, swamp, samovar, sleigh and pond, for works whose present scene says nothing about them; bats over castles and graves. Asked for by the owner on 2026-12-27.
  - Needs: P7.16
  - Done when: the pull request shows each changed cover before and after.
- [x] **P7.18 Four more themes.** Sand, forest, the deep sea and space, each with its own scene and new motions. Asked for by the owner on 2026-12-27.
  - Needs: P7.13
  - Done when: every theme passes the contrast test, the pickers fit on a phone and on a low desktop window, and the quote is readable on every scene.

## P8 Later

- [ ] **P8.1 Book packs.** `qs export packs` writes `catalog.sqlite` and one `packs/<slug>.sqlite` per approved work, each with a version hash.
  - Needs: P5.5
  - Done when: the packs are served as static files within Cloudflare's limits.
- [ ] **P8.2 Native Android app.** Kotlin and Jetpack Compose, RTL, with Amiri and IBM Plex Sans Arabic. Room reads the packs; a separate local database holds progress, bookmarks and settings. Packs download when a book is opened or saved, and update when their hash changes.
  - Needs: P8.1, P7.6
  - Done when: it replaces the TWA as an update with the same package name and signing key.
- [ ] **P8.3 Second Lovecraft pass.** One more fresh line-by-line session for each Lovecraft work, since this is the project's leading collection.
  - Needs: P6.4, P6.5, P6.6, P6.7, P6.8, P6.9, P6.10, P6.11
  - Done when: each has a second review and verification.
- [x] **P8.4 Authors page.** `/authors/`, one row per author. It was planned for about 15 authors, and the catalogue now has more.
  - Needs: P3.2
  - Done when: it is linked from the library.
- [ ] **P8.5 Search inside texts.** Test whether Pagefind, or an alternative, handles Arabic (diacritics, alef, ya and ta marbuta) and works offline.
  - Needs: P3.2
  - Done when: a decision is recorded here.

## Known bugs

Faults found outside a review session. Anyone can add one.

- [x] **BUG.1 Dracula quotation style.** Chapters 21 and 22 use different quotation marks for dialogue from chapters 17 to 20 (noted in the report notes, `qs note list dracula`).
  - Needs: nothing
  - Done when: the faulty text or pictures are gone.
  - Result (2026-12-24): removed with the old texts and illustrations (P6.37).
- [x] **BUG.2 Myths image positions.** In chapters 19 to 29 of Myths of Greece and Rome, images were placed by section, so some may be a paragraph off.
  - Needs: nothing
  - Done when: the faulty text or pictures are gone.
  - Result (2026-12-24): removed with the old texts and illustrations (P6.37).
- [x] **BUG.3 Alice and Looking-Glass lines.** In Alice, "look at the picture" (chapter 9) was translated before the illustrations were added, and a line of the jaws stanza (chapter 5) is awkward. In Looking-Glass, the un-birthday arithmetic is marked doubtful.
  - Needs: nothing
  - Done when: the faulty text or pictures are gone.
  - Result (2026-12-24): removed with the old texts and illustrations (P6.37).
- [x] **BUG.4 Missing illustrations.** The project rule is to include a work's illustrations, but some were skipped: Leech's in `a-christmas-carol`, one each in `the-curse-of-yig` and `the-horror-in-the-burying-ground`, and three in `the-phantom-of-the-opera` (chapters XIII, XX and XXII).
  - Needs: nothing
  - Done when: the faulty text or pictures are gone.
  - Result (2026-12-24): removed with the old texts and illustrations (P6.37).
- [x] **BUG.5 Indented lines shown as code.** A line that starts with four or more spaces is shown as a grey code block, with its `_` marks visible. Found in `dracula`, chapters 11, 13 and 15 (11 lines), and in `vanka`; all are fixed, and the check "leftovers" fails on such a line.
  - Needs: nothing
  - Done when: the Dracula lines have no leading spaces and look right on the page, and an automatic check fails on such a line. The text can be fixed in batch B18.
- [x] **BUG.6 English text labelled as the original.** For a work translated through English, the source line on its page says «النص الأصلي» but links to the English relay (`src/loaders/sqlite.ts`, `src/components/SourceLink.astro`). Seen on `vanka`.
  - Needs: nothing
  - Done when: such a page links to the original under that label, and names the English version separately if it is still shown.
- [x] **BUG.7 Gaps inside slanted words.** On a narrow page, a slanted (`_..._`) line that is justified shows gaps between joined letters. Seen at 390 px in Chrome on the first line of `vanka`; the upright text beside it is right.
  - Needs: nothing
  - Done when: slanted Arabic keeps its letters joined at every width (`src/styles/reader.css`).
  - Result (2026-12-23): the slant was not the cause. On a justified line, Chrome puts some of the space inside words where Amiri kerns across a word space, in upright text too and at every width. Justified text now has no kerning.
- [x] **BUG.8 English heading over footnotes.** Under a chapter with footnotes, the heading is the English word "Footnotes", and the link back has an English label. Seen on `jekyll-and-hyde` chapter 2; it is the same in the other 16 chapters that have footnotes.
  - Needs: nothing
  - Done when: both are Arabic.
- [x] **BUG.9 Slanted words after a joined prefix.** Markdown does not read `_` as slanting when a letter stands right before it, so a form such as `و_كلمة_` or `لـ_كلمة_` shows its `_` marks on the page. A search on 2026-12-23 found about 95 places in 25 works, most in `the-dunwich-horror`, `the-haunter-of-the-dark`, `the-turn-of-the-screw`, `myths-of-greece-and-rome`, `dracula` and `at-the-mountains-of-madness`.
  - Needs: nothing
  - Done when: an automatic check fails on such a form, and each place is fixed (put the prefix inside the marks: `_وكلمة_`). The text can be fixed in each work's batch.
  - Note (2026-12-24): the old texts with these places are gone (P6.37), and `qs translate` now puts the prefix inside the marks. The automatic check is still missing.
  - Result (2026-12-31): the check "leftovers" fails on every `_` that the page would show. None of the 162 chapters has one.
- [x] **BUG.10 Short name of the installed app.** Phones showed only «الرف» under the icon, the `short_name` of the manifest (on iPhone, `apple-mobile-web-app-title`).
  - Needs: nothing
  - Done when: both are the full name, «الرف الهادئ».
- [x] **BUG.11 Hover on the current page in the side menu.** The hover style replaced the background of the current page and kept its text colour: dark green on dark green at night, white on white by day.
  - Needs: nothing
  - Done when: the current page keeps its own colours on hover, and no other link or button has unreadable text on hover in any theme.
- [x] **BUG.12 Poems run together.** The lines of a stanza are plain line breaks in the text, and the page showed them as spaces, so a poem read as one paragraph of prose.
  - Needs: nothing
  - Done when: each line of a poem starts on a line of its own, and prose looks as before.
