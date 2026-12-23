# Quiet Shelf tasks

The only task list for this project: platform, quality, revision, launch and Android. Per-work notes are in the database (`bun run qs note list <slug>`); the history of the finished PWA work is in [docs/app-pwa-plan.md](docs/app-pwa-plan.md).

**Contents:** [How to use this file](#how-to-use-this-file) · [Start here](#start-here) · [Decisions](#decisions) · [P0 Owner decisions](#p0-owner-decisions) · [Revision mechanism](#revision-mechanism) · [Data model](#data-model) · [Quality gates](#quality-gates) · [P1 Tooling](#p1-tooling-base) · [P2 Database](#p2-database-and-developer-tools) · [P3 Import](#p3-import-from-markdown) · [P4 Sources and checks](#p4-sources-and-checks) · [P5 Enforcement](#p5-enforcement) · [P6 Catalogue revision](#p6-catalogue-revision) · [P7 Launch](#p7-launch) · [P8 Later](#p8-later) · [Known bugs](#known-bugs) · [Revision backlog](#revision-backlog)

## How to use this file

- Take a task whose **Needs** are all ticked. One task is one pull request, unless the task says otherwise.
- Tick the box in the same pull request, and only when everything under **Done when** is true.
- A task that turns out wrong or too big is edited here first, then worked on.
- New work goes into the right phase with the next free number. Numbers are never reused.

## Start here

These have no unfinished dependencies, in suggested order:

1. **P5.4** Project skills for review and verification. The pilot (P6.2) waits for them.
2. **P5.3** Status and audit.
3. **P0** Owner decisions, at any time. Only launch waits for them.

## Decisions

| Area | Decision |
|---|---|
| Runtime | Bun everywhere (local, CI, Cloudflare build). |
| Source of truth | One SQLite database, `data/quiet-shelf.sqlite`, git-ignored and rebuilt from a text dump in `data/dump/`, which is committed. |
| Database access | Drizzle ORM (`drizzle-orm/bun-sqlite`), with the schema in `src/db/schema.ts` and generated migrations. Drizzle Studio for viewing. |
| Website | Astro on Cloudflare static assets, as today. URLs, `qs-*` localStorage keys, service worker and offline manifest do not change. |
| Android | First a Bubblewrap TWA of the PWA on Google Play (own domain, $25 fee accepted). Later a native Kotlin app under the same listing. |
| Language | Simple Modern Standard Arabic (MSA) for narration and all speech. No dialect. Rural, child, foreign-accented or uneducated speech uses simpler or broken MSA. Egyptian month names (يناير، مايو، أغسطس). |
| Bible quotations | Word for word from Van Dyck (1865), with the reference recorded. Paraphrases and allusions stay in simple MSA. |
| Names and terms | The glossary form only. |
| Authority | The original language wins. An English translation is only a helper. |
| Original editions | Public-domain text is enough, including from a later academic edition (for example Chekhov 1974–83, or Dal's Andersen). Only the author's text is used, never notes, variants or commentary, and the edition is recorded. |
| Scope of revision | All 215 works, including the 131 written in English and those already marked "revised". |
| Review depth | A line-by-line review, then verification by a second fresh session. |
| Publishing | Only approved chapters. A work appears when all its chapters are approved. The 84 works translated through another language wait for their original-language revision. |
| Licence | Translations CC0, code MIT. |

## P0 Owner decisions

These need the project owner. They block only the tasks that name them.

- [ ] **P0.1 Egypt, Article 183.** Confirm whether the licence applies to this project.
  - Needs: nothing
  - Done when: the answer is recorded under Decisions.
- [ ] **P0.2 Site address.** Choose the custom domain. Installed apps are tied to the address, so this must be settled before launch.
  - Needs: nothing
  - Done when: the domain is recorded under Decisions.
- [ ] **P0.3 App icon.** Approve the placeholder drawn by `scripts/make-icons.ts`, or supply another.
  - Needs: nothing
  - Done when: the approved icon is in `public/icons/`.
- [ ] **P0.4 Genres.** Check the genre of each work in `src/data/site.ts`; they were first guesses.
  - Needs: nothing
  - Done when: corrections are made, or the list is approved as it is.
- [ ] **P0.5 Wording questions.** In Jekyll and Hyde, "Mr. Seek" is explained in brackets in the text, and "Queer Street" is «الشارع المريب». Arkham is «أركام», though «أركهام» is closer to the English sound.
  - Needs: nothing
  - Done when: each answer is in the glossary.
- [ ] **P0.6 Licence note.** `LICENSE-TRANSLATIONS.md` still says to choose between CC0 and CC BY before launch, The site footer already says CC0.
  - Needs: nothing
  - Done when: the note is removed and the file names the right folder.
- [ ] **P0.7 Rights of "The Challenge from Beyond".** The claim that its 1935 copyright was not renewed comes from Wikisource and was not checked against the Copyright Office records.
  - Needs: nothing
  - Done when: the result is in a report note, or the work is withdrawn.
- [ ] **P0.8 Looking-Glass illustrations.** They come from Wikisource/Commons, while the rule in `CLAUDE.md` says Gutenberg only.
  - Needs: nothing
  - Done when: the rule is widened or the images are replaced.

## Revision mechanism

Each chapter moves through these states. The state is always calculated from stored records, never typed by hand.

| State | Meaning |
|---|---|
| draft | Translated; automatic checks not yet passing |
| checked | Automatic checks pass for the current text |
| reviewed | Session A compared every paragraph and no critical or major finding is open |
| approved | Session B verified exactly this text against exactly this source |

### 1. Sources

Every work has one `original` source. A work translated through another language also has a `relay` source (for example, Garnett's English for Chekhov). Each records URL, edition, language, rights note and text hash.

- Use public-domain text. It may come from a modern scholarly edition that reprints it, but do not copy that edition's notes, variants, introductions or commentary.
- Where it is known, use the edition the translator worked from, because authors often revised their stories. Record the choice.
- If the relay is abridged or rearranged, the missing original text has to be translated. That is a translation task, not a revision.

### 2. Alignment

Arabic paragraphs are matched to the original, and to the relay if there is one. Splits and merges are allowed. A paragraph with no match needs a written reason.

### 3. Review (session A)

A fresh session that did not draft the text:

1. Reads the glossary entries for the work and the open points in its notes (`qs note list <slug>`).
2. Compares **every** paragraph with the **original**, line by line, using the relay only to help with difficult places.
3. Does the bug-fix pass below.
4. Records each problem as a finding, then fixes it.

A finding holds: paragraph, source quote, Arabic before and after, category, severity and status (open, fixed, or rejected with a reason).

| Severity | Examples | Blocks approval |
|---|---|---|
| critical | Missing or invented passage; meaning reversed; wrong speaker | Yes |
| major | Wrong meaning, name or tense; dialect; garbled sentence; broken page | Yes |
| minor | Awkward phrase, calque, punctuation | No, but fix it or give a reason |

Categories: omission, addition, meaning, name, register, dialect, grammar, readability, bug.

### 4. Bug-fix pass

Part of every review, for every work:

- **Text:** typos, doubled or scrambled words, agreement, punctuation and nested quotes, names spelled differently between chapters or related works.
- **Structure:** section breaks, Markdown, footnotes, verse layout, chapter titles and order.
- **Page:** how the chapter looks in the reader on phone and desktop, images with alt text and captions, reader notes.
- **Metadata:** title, author, year, genres, blurb, and a source link that opens the exact text used.

A fault in the site code goes to [Known bugs](#known-bugs). A mistake likely to repeat becomes an automatic check (P4), and the whole catalogue is searched for it.

### 5. Verification (session B)

A second fresh session, neither drafter nor reviewer:

1. **First**, without opening session A's findings, compares a random sample with the original: at least 20% of the paragraphs and never fewer than 10 (all of them in very short works). The tool picks the sample.
2. Then checks every critical and major finding and its fix.
3. Approves, or records new findings.

The chapter goes back to review if session B finds a new critical or major problem, or changes the text. B never approves its own edits.

### 6. Approval

A chapter is approved only if all of these are true for the **current** Arabic hash and original-source hash:

- The automatic checks pass.
- The review covers 100% of paragraphs.
- No critical or major finding is open.
- A verification passed, from a different session than the draft and the review.

Changing one word of the Arabic, or the source, cancels the approval. Scores from 1 to 5 (accuracy, completeness, MSA, readability, glossary) are kept to show trends. They do not decide anything.

### 7. Audit

Every week, 5 random published works are re-read blind in a fresh session. A critical or major finding reopens that work and every work in the same batch.

### What old reports are worth

No existing report records which text it approved, so none counts as approval. They stay useful as a list of known weak points. All 215 works start as owed.

## Data model

The exact columns live in `src/db/schema.ts` once P2.2 is done. Hashes are SHA-256 of the text after normalising line endings.

| Table | Holds |
|---|---|
| `authors`, `works`, `work_authors` | Metadata now in `site.ts`, including each credited author, kind, year, blurb, cover colour and fixed `added_at` |
| `genres`, `work_genres`, `shelves` | The fixed genre list and the shelf rules |
| `chapters` | Order, title, reader note, body, body hash, drafting session |
| `chapter_edits` | Each change to a chapter's text, title or note, with its session |
| `images` | File, alt text, caption, source |
| `glossary` | English, original-language form, Arabic, notes, optional work |
| `sources` | `original` or `relay`, language, URL, edition, rights note, text hash |
| `alignments` | Paragraph matches between a chapter hash and a source hash, with reasons for gaps |
| `alignment_edits` | Each change to a chapter's alignment, with its session and time |
| `checks` | Result per chapter hash, check name and check version |
| `reviews` | Stage (review, verify, audit), session, model, source hash, text hash before and after, coverage, scores, verdict |
| `findings` | As described under Review |
| `notes`, `note_works` | Old reports, open points and style decisions; a note with no work applies everywhere |
| `bible_quotes`, `allowlist` | Quoted verses with references; accepted exceptions with reasons |

**Dump format.** `data/dump/works/<slug>/work.json` holds metadata, sources, reviews and findings. Each chapter is written as its own `chapter-NN.md`, because a chapter stored inside JSON would show in git as one changed line and could not be reviewed. Shared tables get one JSON file each. The alignment of a chapter is one entry with all its matches in one string (`1:1 2+3:2 :4` is Arabic:source), because there are tens of thousands of them. Key order is stable. These Markdown files are generated; the database is the source of truth. Full source texts are not committed. They are fetched again from their URL and compared with the recorded hash.

## Quality gates

| When | What must pass |
|---|---|
| Pre-commit | Formatting, lint, and the dump matches the database |
| CI on every pull request | Types, tests, migrations, dump/restore round trip, content checks on changed works, site build, internal links, file limits |
| Merge to `main` | CI is green. Code needs a code review. Changed chapters need review and verification records, unless the work stays unpublished. |
| Production build | Approved chapters only |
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
- [ ] **P5.3 Status and audit.** `qs status` shows the state of each work and batch. `qs audit` picks 5 random published works.
  - Needs: P5.2
  - Done when: the tables under [Revision backlog](#revision-backlog) are generated by `qs status` and removed from this file. The batch tasks stay.
- [ ] **P5.4 Project skills.** `/review-work <slug>` and `/verify-work <slug>` guide a session through the mechanism above.
  - Needs: P5.2
  - Done when: a fresh session can review a short story using only the skill.
  - Progress (2026-12-23): both skills are in `.claude/skills/`, and `qs note list --kind style` gives a verifier the style decisions without the reports. The steps from `review start` to `approved` were tried on a copy of the database. Still to do: a real review in a fresh session, which can be the first work of the pilot (P6.2). Tick this when it worked.
- [ ] **P5.5 Publishing gate.** The production build includes only approved works. The development site shows the rest with a "draft" banner. CI applies the merge rules under Quality gates.
  - Needs: P5.2, P3.2, P1.5
  - Done when: editing an approved chapter removes its work from the next production build, and a build with no approved works still succeeds.

## P6 Catalogue revision

Every work belongs to exactly one batch, B01 to B27. The catalogue is about 1.48 million Arabic words in 536 files. At roughly 6,500 Arabic words (8,000 to 10,000 English) per session, that is about 230 review sessions, plus verification.

For every batch: one work per pull request for long works, several short stories together otherwise. Commit as `revise: <slug>`.

- [x] **P6.1 Remove leftover dialect.** The change to MSA on 2026-12-19 was not complete. On 2026-12-20, Egyptian dialogue was still found in `a-dogs-tale`, `a-happy-ending`, `at-the-barbers`, `darkness`, `gusev`, `minds-in-ferment`, `overdoing-it`, `sorrow` and `what-men-live-by`. Read all the dialogue in each work, not only the matching words, and look for other works the word scan missed. Also found and fixed: `a-daughter-of-albion`, `a-work-of-art`, `boots`, `the-californians-tale`, `the-story-of-the-bad-little-boy` and `alices-adventures-in-wonderland`. Dialect that uses no tell-tale word can still be left; review sessions check for it.
  - Needs: nothing
  - Done when: all nine are in simple MSA, their reports say so, and a repeated scan finds only false matches.
- [ ] **P6.2 Pilot.** Take `the-cats-of-ulthar` (English), `vanka` (Russian) and chapter 1 of `jekyll-and-hyde` through review and verification.
  - Needs: P5.4, P4.1
  - Done when: all three are approved, the time taken and the problems are written here, and the mechanism is corrected. Their approvals count towards their batches.
- [x] **P6.3 Catalogue-wide scripted fixes.** Run every check on all works and fix what it finds before reading begins, so that review sessions are not spent on mechanical errors.
  - Needs: P4.3, P6.1
  - Done when: `qs check --all` passes, or each remaining failure is a listed exception or belongs to The Phantom of the Opera (P6.32, P6.30) or Andersen (P6.29). Those two were added on 2026-12-23: what fails there is mostly missing text, which a script cannot fix, and their tasks wait for this one.
  - Progress (2026-12-22): the checks were wrong about quotations over several paragraphs and about بـ before a verbal noun; both are corrected, and two names and three verbal nouns are exceptions. Failing chapters went from 189 to 103, in 47 works: 54 chapters with foreign phrases, 37 with quotation marks, 16 with a glossary variant, and a few others. Then the quotation marks were corrected in 35 chapters (marks only, unclear places compared with the source), and the check now skips a picture or a note that interrupts a quotation (2 chapters). The glossary check now finds a variant only as a whole word (with an ending it warns): of its 16 failures one was a real error (Dracula chapter 1, plum), and two are exceptions. 35 terms of The King in Yellow were filed under Dorian Gray and have moved. Doubled words and stray marks are settled too: six chapters corrected, seven exceptions, and the check no longer takes `* * *` inside a line, or a bracket that closes in a later paragraph, for an error. The foreign phrases are settled last: the check reads accented letters and verse as one phrase and accepts a phrase with its Arabic beside it, nine chapters were corrected (English left in three, translations added in six), and the rest, mostly chants, book titles and phrases translated nearby, are exceptions. Then 342 of the 537 chapters were aligned with their originals: those with no gap whose paragraph lengths follow the source closely (matching chapters with the wrong chapter on purpose passes that test about once in 600). Completeness and length had no failures there (a claim corrected below), but the glossary check, which can now read the source, fails in 146 chapters. Many of these are faults of the glossary, not of the text: a form that names two people (Mary is ماريا in the Russian works only), or a form written with a note or alternatives («القلعة (شلوس)»). Those 146 are settled: the check allows for the article, endings, words in brackets and alternatives, and an entry of the work replaces a general one; `qs glossary set` corrects an entry, and 24 were corrected and 5 added (general entries that belonged to one work, and forms the texts do not use). 49 chapters were corrected, nearly all for a name spelled in two ways (Westenra, Transylvania, Kingsport, Atlantis, Aeneas, «الأستاذ» for the Professor in Dracula 23 to 27, and Russian names that did not yet follow the glossary), and 36 places are exceptions. `qs check --all` now has no failure. Left for the reviser of Frankenstein: "the fiend" and "the daemon" are both «الشيطان». The other 195 chapters are described in the next line.
  - Progress (2026-12-22, all 537 chapters aligned): "no completeness failure" for the first 342 chapters proved little. In a test that deleted 87 paragraphs on purpose, the aligner found none of them, because it hid a missing paragraph by joining its neighbours. It now also compares names, questions, dialogue, pictures and numbered headings, and finds most deleted paragraphs (about 95% of long ones, 80% of short ones). All 537 chapters were aligned again with it. Restored from the originals: a paragraph or passage in Through the Looking-Glass 8, At the Mountains of Madness, The Rats in the Walls, The Loved Dead, The Nose (the cathedral scene, which the English took from the censored printing, and the policeman's bribe), Diary of a Madman and Ward No. 6, and the epigraphs of In the Graveyard, White Nights and The Queen of Spades (all seven). Removed: teaser lines under ten titles that are in no source; one more was shortened to the source's. 237 Levantine month names became Egyptian ones, and the dialect check now fails on them. Names and terms that did not follow the glossary were corrected in 16 more chapters. The missing sources are recorded (Andersen, Ward No. 6, Three Questions), and the fetcher handles page numbers inside a paragraph and the menus of rvb.ru. `qs check --all` has failures only in The Phantom of the Opera (29 chapters, 146 gaps) and Andersen (15 chapters, 58 gaps). There the English used for the translation cut or changed the original, so most of the gaps are real, and they stay open for P6.32 and P6.29. Limit: the aligner compares whole paragraphs, so a sentence missing inside one is still for the reviser to find.
- [ ] **P6.4 Batch B01, Launch set: English, short or well checked already.** 20 works, about 95,000 words. [List](#b01)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.5 Batch B02, Lovecraft: tales checked only by structure.** 12 works, about 69,000 words. [List](#b02)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.6 Batch B03, Lovecraft: novellas.** 4 works, about 67,000 words. [List](#b03)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.7 Batch B04, Lovecraft: At the Mountains of Madness and Charles Dexter Ward.** 2 works, about 66,000 words. [List](#b04)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.8 Batch B05, Lovecraft: Dreamlands.** 15 works, about 62,000 words. [List](#b05)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.9 Batch B06, Lovecraft: other stories.** 27 works, about 81,000 words. [List](#b06)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.10 Batch B07, Lovecraft: long collaborations.** 13 works, about 99,000 words. Some reports still ask for light Levantine speech. That advice is out of date; use MSA. [List](#b07)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.11 Batch B08, Lovecraft: short collaborations.** 17 works, about 40,000 words. [List](#b08)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.12 Batch B09, Mark Twain.** 8 works, about 12,000 words. [List](#b09)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.13 Batch B10, Chekhov: very short stories (old batches 01 to 03).** 19 works, about 15,000 words. [List](#b10)
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.14 Batch B11, Chekhov: short stories (old batches 04 to 07).** 24 works, about 29,000 words. [List](#b11)
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.15 Batch B12, Chekhov: other short stories.** 18 works, about 33,000 words. [List](#b12)
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.16 Batch B13, Chekhov: longer and late stories.** 9 works, about 41,000 words. `ward-no-6` is long enough for its own sessions. [List](#b13)
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.17 Batch B14, Tolstoy.** 6 works, about 43,000 words. Read the dialogue with special care: it was changed to dialect and back on 2026-12-19. [List](#b14)
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.18 Batch B15, Gogol and Pushkin.** 4 works, about 26,000 words. [List](#b15)
  - Needs: P6.2, P6.3, P4.5
  - Note: the English version shortens sentences in The Nose, The Overcoat and Diary of a Madman (for example the advertisements in the newspaper office, and the evening walk in The Overcoat). Compare every sentence with the Russian.
  - Done when: every chapter is approved against the original language.
- [ ] **P6.19 Batch B16, Dostoevsky and Turgenev.** 2 works, about 20,000 words. [List](#b16)
  - Needs: P6.2, P6.3, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.20 Batch B17, Frankenstein.** 1 work, about 52,000 words. [List](#b17)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.21 Batch B18, Dracula.** 1 work, about 115,000 words. [List](#b18)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.22 Batch B19, The Picture of Dorian Gray.** 1 work, about 57,000 words. [List](#b19)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.23 Batch B20, The King in Yellow.** 1 work, about 53,000 words. [List](#b20)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.24 Batch B21, H. G. Wells.** 2 works, about 67,000 words. [List](#b21)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.25 Batch B22, Dickens, James and Machen.** 3 works, about 67,000 words. [List](#b22)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.26 Batch B23, Lewis Carroll.** 2 works, about 42,000 words. [List](#b23)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.27 Batch B24, Vikram and the Vampire.** 1 work, about 53,000 words. [List](#b24)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.28 Batch B25, Myths of Greece and Rome.** 1 work, about 77,000 words. [List](#b25)
  - Needs: P6.2, P6.3
  - Done when: every chapter is approved.
- [ ] **P6.29 Batch B26, Andersen's Fairy Tales.** 1 work, about 39,000 words. The English is Mrs. Paull's 1872 version; check each tale against the Danish for changes she made. [List](#b26)
  - Needs: P6.2, P6.3, P4.5
  - Note: 58 paragraphs have no partner (`qs check andersens-fairy-tales --verbose` lists them). First sort them: give a reason to those that are not missing text, and if passages are missing, add a translation task here.
  - Done when: every chapter is approved against the original language.
- [ ] **P6.32 Translate what is missing from The Phantom of the Opera.** The English that the translation follows cut passages of the French. Missing text is a translation task, not a revision.
  - Needs: P6.3, P4.5
  - Work: go through the 146 gaps that `qs check the-phantom-of-the-opera --verbose` lists. Translate real cuts from the French. Give a reason to a gap that is not missing text (a chapter subtitle, a footnote, the author's signature). The session that does this cannot review the book.
  - Done when: `qs check the-phantom-of-the-opera` has no failures.
- [ ] **P6.30 Batch B27, The Phantom of the Opera.** 1 work, about 59,000 words. The passages that the English cut are translated in P6.32. [List](#b27)
  - Needs: P6.2, P6.32, P4.5
  - Done when: every chapter is approved against the original language.
- [ ] **P6.31 Weekly audit.** Run `qs audit` each week once works are published.
  - Needs: P5.3, P7.2
  - Done when: it has run four weeks in a row. After that it continues as routine.

## P7 Launch

- [ ] **P7.1 Site address.** Set `site` in `astro.config.mjs` to the final address and connect the domain.
  - Needs: P0.2
  - Done when: canonical URLs use it.
- [ ] **P7.2 First deployment.** Build with Bun and run `wrangler deploy`.
  - Needs: P7.1, P5.5, P0.1, P0.4, P0.6, P6.4
  - Done when: the live site shows only approved works, and shelves left empty or thin have been checked.
- [ ] **P7.3 Test on real devices.** Android Chrome: install, airplane mode, update bar. iPhone Safari: add to home screen, offline, storage after several days. Desktop Chrome and one small phone. Also check the bottom tab bar, which appears only in the installed app.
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
- [ ] **P8.4 Authors page.** `/authors/`, one row per author. It was planned for about 15 authors, and the catalogue now has more.
  - Needs: P3.2
  - Done when: it is linked from the library.
- [ ] **P8.5 Search inside texts.** Test whether Pagefind, or an alternative, handles Arabic (diacritics, alef, ya and ta marbuta) and works offline.
  - Needs: P3.2
  - Done when: a decision is recorded here.

## Known bugs

Faults found outside a review session. Anyone can add one.

- [ ] **BUG.1 Dracula quotation style.** Chapters 21 and 22 use different quotation marks for dialogue from chapters 17 to 20 (noted in the report notes, `qs note list dracula`).
  - Needs: nothing
  - Done when: all 27 chapters use one style. Can be fixed in batch B18.
- [ ] **BUG.2 Myths image positions.** In chapters 19 to 29 of Myths of Greece and Rome, images were placed by section, so some may be a paragraph off.
  - Needs: nothing
  - Done when: each image sits where it does in the source. Can be fixed in batch B25.
- [ ] **BUG.3 Alice and Looking-Glass lines.** In Alice, "look at the picture" (chapter 9) was translated before the illustrations were added, and a line of the jaws stanza (chapter 5) is awkward. In Looking-Glass, the un-birthday arithmetic is marked doubtful.
  - Needs: nothing
  - Done when: the three places are checked and fixed. Can be fixed in batch B23.

- [ ] **BUG.4 Missing illustrations.** The project rule is to include a work's illustrations, but some were skipped: Leech's in `a-christmas-carol`, one each in `the-curse-of-yig` and `the-horror-in-the-burying-ground`, and three in `the-phantom-of-the-opera` (chapters XIII, XX and XXII).
  - Needs: nothing
  - Done when: each is added as `docs/images.md` describes, or the reason for leaving it out is in the work's report.

## Revision backlog

Temporary: P5.3 replaces these tables with `qs status`. "Words" counts the Arabic. Old reports are notes: `bun run qs note list <slug>`. "Earlier evidence" says what the old report really supports. **None of it is an approval.**

| Label | Meaning |
|---|---|
| line by line | A separate session compared the whole text with the English |
| partial | Part of the text was compared, or the comparison was not clearly complete |
| structural | Paragraph counts and sample passages only |
| draft only | Never revised in a fresh session |
| no report | Nothing was recorded |

Totals: 96 draft only, 94 line by line, 17 structural, 6 no report, 2 partial.

### B01

Launch set: English, short or well checked already. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `jekyll-and-hyde` | 10 | 18,124 | [Gutenberg #43](https://www.gutenberg.org/ebooks/43) | line by line |
| `carmilla` | 17 | 20,117 | [Gutenberg #10007](https://www.gutenberg.org/ebooks/10007) | line by line |
| `the-cats-of-ulthar` | 1 | 990 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_7/Issue_2/The_Cats_of_Ulthar) | line by line |
| `dagon` | 1 | 1,730 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_2/Issue_3/Dagon) | line by line |
| `the-outsider` | 1 | 2,017 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_7/Issue_4/The_Outsider) | line by line |
| `the-music-of-erich-zann` | 1 | 2,660 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_5/Issue_5/The_Music_of_Erich_Zann) | line by line |
| `the-picture-in-the-house` | 1 | 2,615 | [Gutenberg #79405](https://www.gutenberg.org/ebooks/79405) | line by line |
| `cool-air` | 1 | 2,799 | [Gutenberg #73177](https://www.gutenberg.org/ebooks/73177) | line by line |
| `the-rats-in-the-walls` | 1 | 6,207 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_3/Issue_3/The_Rats_in_the_Walls) | line by line |
| `the-statement-of-randolph-carter` | 1 | 1,906 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_5/Issue_2/The_Statement_of_Randolph_Carter) | line by line |
| `the-tell-tale-heart` | 1 | 1,513 | [Gutenberg #2148](https://www.gutenberg.org/ebooks/2148) | draft only |
| `the-fall-of-the-house-of-usher` | 1 | 5,036 | [Gutenberg #2148](https://www.gutenberg.org/ebooks/2148) | draft only |
| `the-cask-of-amontillado` | 1 | 1,550 | [Gutenberg #2148](https://www.gutenberg.org/ebooks/2148) | draft only |
| `the-black-cat` | 1 | 2,658 | [Gutenberg #2148](https://www.gutenberg.org/ebooks/2148) | draft only |
| `the-masque-of-the-red-death` | 1 | 1,629 | [Gutenberg #2148](https://www.gutenberg.org/ebooks/2148) | draft only |
| `the-pit-and-the-pendulum` | 1 | 4,356 | [Gutenberg #2148](https://www.gutenberg.org/ebooks/2148) | draft only |
| `the-monkeys-paw` | 1 | 2,756 | [Gutenberg #12122](https://www.gutenberg.org/ebooks/12122) | draft only |
| `the-signal-man` | 1 | 3,506 | [Gutenberg #1289](https://www.gutenberg.org/ebooks/1289) | draft only |
| `the-yellow-wallpaper` | 1 | 4,379 | [Gutenberg #1952](https://www.gutenberg.org/ebooks/1952) | draft only |
| `the-legend-of-sleepy-hollow` | 1 | 8,551 | [Gutenberg #41](https://www.gutenberg.org/ebooks/41) | draft only |

### B02

Lovecraft: tales checked only by structure. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-call-of-cthulhu` | 1 | 9,411 | [Gutenberg #68283](https://www.gutenberg.org/ebooks/68283) | structural |
| `the-colour-out-of-space` | 1 | 9,328 | [Gutenberg #68236](https://www.gutenberg.org/ebooks/68236) | structural |
| `the-shunned-house` | 1 | 8,309 | [Gutenberg #31469](https://www.gutenberg.org/ebooks/31469) | structural |
| `the-haunter-of-the-dark` | 1 | 7,351 | [Gutenberg #73233](https://www.gutenberg.org/ebooks/73233) | structural |
| `the-thing-on-the-doorstep` | 1 | 8,260 | [Gutenberg #73230](https://www.gutenberg.org/ebooks/73230) | structural |
| `the-lurking-fear` | 1 | 6,234 | [Gutenberg #70486](https://www.gutenberg.org/ebooks/70486) | structural |
| `the-festival` | 1 | 2,855 | [Gutenberg #68553](https://www.gutenberg.org/ebooks/68553) | structural |
| `he` | 1 | 3,182 | [Gutenberg #68547](https://www.gutenberg.org/ebooks/68547) | structural |
| `the-quest-of-iranon` | 1 | 1,948 | [Gutenberg #73182](https://www.gutenberg.org/ebooks/73182) | structural |
| `the-temple` | 1 | 4,110 | [Gutenberg #79842](https://www.gutenberg.org/ebooks/79842) | structural |
| `pickmans-model` | 1 | 4,260 | [Gutenberg #79401](https://www.gutenberg.org/ebooks/79401) | structural |
| `the-silver-key` | 1 | 3,784 | [Gutenberg #70478](https://www.gutenberg.org/ebooks/70478) | structural |

### B03

Lovecraft: novellas. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-dunwich-horror` | 1 | 13,369 | [Gutenberg #50133](https://www.gutenberg.org/ebooks/50133) | structural |
| `the-shadow-over-innsmouth` | 1 | 13,042 | [Gutenberg #73181](https://www.gutenberg.org/ebooks/73181) | structural |
| `the-whisperer-in-darkness` | 8 | 20,293 | [Wikisource](https://en.wikisource.org/wiki/The_Whisperer_in_Darkness) | draft only |
| `the-shadow-out-of-time` | 8 | 19,950 | [hplovecraft.com](https://www.hplovecraft.com/writings/texts/fiction/sot.aspx) | draft only |

### B04

Lovecraft: At the Mountains of Madness and Charles Dexter Ward. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `at-the-mountains-of-madness` | 1 | 32,204 | [Gutenberg #70652](https://www.gutenberg.org/ebooks/70652) | structural |
| `the-case-of-charles-dexter-ward` | 1 | 34,092 | [Gutenberg #73547](https://www.gutenberg.org/ebooks/73547) | structural |

### B05

Lovecraft: Dreamlands. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-dream-quest-of-unknown-kadath` | 1 | 31,864 | [Wikisource](https://en.wikisource.org/wiki/The_Dream-Quest_of_Unknown_Kadath) | draft only |
| `through-the-gates-of-the-silver-key` | 1 | 10,889 | [Wikisource](https://en.wikisource.org/wiki/Through_the_Gates_of_the_Silver_Key_%28unknown%29) | no report |
| `celephais` | 1 | 1,833 | [hplovecraft.com](https://www.hplovecraft.com/writings/texts/fiction/c.aspx) | draft only |
| `the-white-ship` | 1 | 1,737 | [Gutenberg #30637](https://www.gutenberg.org/ebooks/30637) | draft only |
| `polaris` | 1 | 1,149 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_30/Issue_6/Polaris) | draft only |
| `hypnos` | 1 | 2,096 | [hplovecraft.com](https://www.hplovecraft.com/writings/texts/fiction/hy.aspx) | draft only |
| `the-doom-that-came-to-sarnath` | 1 | 1,895 | [Wikisource](https://en.wikisource.org/wiki/The_Doom_That_Came_to_Sarnath) | draft only |
| `the-other-gods` | 1 | 1,457 | [Wikisource](https://en.wikisource.org/wiki/The_Other_Gods) | draft only |
| `the-strange-high-house-in-the-mist` | 1 | 2,869 | [Wikisource](https://en.wikisource.org/wiki/The_Strange_High_House_in_the_Mist) | draft only |
| `beyond-the-wall-of-sleep` | 1 | 3,263 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_31/Issue_3/Beyond_the_Wall_of_Sleep) | draft only |
| `ex-oblivione` | 1 | 507 | [Wikisource](https://en.wikisource.org/wiki/The_United_Amateur/March_1921/Ex_Oblivione) | draft only |
| `azathoth` | 1 | 366 | [Wikisource](https://en.wikisource.org/wiki/Azathoth) | draft only |
| `memory` | 1 | 257 | [Wikisource](https://en.wikisource.org/wiki/Memory_%28Lovecraft%29) | draft only |
| `what-the-moon-brings` | 1 | 561 | [hplovecraft.com](https://www.hplovecraft.com/writings/texts/fiction/wmb.aspx) | draft only |
| `nyarlathotep` | 1 | 882 | [Gutenberg #30637](https://www.gutenberg.org/ebooks/30637) | draft only |

### B06

Lovecraft: other stories. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-horror-at-red-hook` | 1 | 6,438 | [Gutenberg #72966](https://www.gutenberg.org/ebooks/72966) | no report |
| `in-the-vault` | 1 | 2,591 | [Wikisource](https://en.wikisource.org/wiki/In_the_Vault) | line by line |
| `the-unnamable` | 1 | 2,346 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_6/Issue_1/The_Unnamable) | line by line |
| `the-hound` | 1 | 2,350 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_3/Issue_2/The_Hound) | line by line |
| `the-nameless-city` | 1 | 3,901 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_32/Issue_5/The_Nameless_City) | line by line |
| `herbert-west-reanimator` | 1 | 9,297 | [Wikisource](https://en.wikisource.org/wiki/Herbert_West:_Reanimator) | draft only |
| `facts-concerning-the-late-arthur-jermyn` | 1 | 2,827 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_25/Issue_5/Arthur_Jermyn) | draft only |
| `the-tomb` | 1 | 3,075 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_7/Issue_1/The_Tomb) | draft only |
| `the-dreams-in-the-witch-house` | 1 | 11,639 | [Wikisource](https://en.wikisource.org/wiki/The_Dreams_in_the_Witch-House) | draft only |
| `the-beast-in-the-cave` | 1 | 1,790 | [Wikisource](https://en.wikisource.org/wiki/The_Beast_in_the_Cave) | draft only |
| `the-alchemist` | 1 | 2,544 | [Wikisource](https://en.wikisource.org/wiki/The_United_Amateur/November_1916/The_Alchemist) | draft only |
| `the-transition-of-juan-romero` | 1 | 2,080 | [Wikisource](https://en.wikisource.org/wiki/The_Transition_of_Juan_Romero) | draft only |
| `the-terrible-old-man` | 1 | 937 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_8/Issue_2/The_Terrible_Old_Man) | draft only |
| `the-tree` | 1 | 1,217 | [Wikisource](https://en.wikisource.org/wiki/The_Tree_%28Lovecraft%29) | draft only |
| `the-street` | 1 | 1,697 | [Wikisource](https://en.wikisource.org/wiki/The_Wolverine/Number_8/The_Street) | draft only |
| `the-moon-bog` | 1 | 2,500 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_7/Issue_6/The_Moon-Bog) | draft only |
| `from-beyond` | 1 | 2,286 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_31/Issue_2/From_Beyond) | draft only |
| `old-bugs` | 1 | 2,233 | [hplovecraft.com](https://www.hplovecraft.com/writings/texts/fiction/ob.aspx) | draft only |
| `the-descendant` | 1 | 1,152 | [Wikisource](https://en.wikisource.org/wiki/The_Descendant_%28Lovecraft%29) | draft only |
| `the-very-old-folk` | 1 | 1,892 | [Wikisource](https://en.wikisource.org/wiki/The_Very_Old_Folk) | draft only |
| `history-of-the-necronomicon` | 1 | 571 | [Wikisource](https://en.wikisource.org/wiki/History_of_the_Necronomicon) | draft only |
| `ibid` | 1 | 1,409 | [Wikisource](https://en.wikisource.org/wiki/The_O-Wash-Ta-Nong/Volume_3/Number_1/Ibid) | draft only |
| `sweet-ermengarde` | 1 | 2,067 | [Wikisource](https://en.wikisource.org/wiki/Sweet_Ermengarde_%28Beyond_the_Wall_of_Sleep%29) | draft only |
| `the-book` | 1 | 897 | [Wikisource](https://en.wikisource.org/wiki/The_Book_%28Lovecraft%29) | draft only |
| `the-evil-clergyman` | 1 | 1,277 | [Wikisource](https://en.wikisource.org/wiki/The_Evil_Clergyman) | draft only |
| `imprisoned-with-the-pharaohs` | 1 | 8,235 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_4/Issue_2/Imprisoned_with_the_Pharaohs) | draft only |
| `a-reminiscence-of-dr-samuel-johnson` | 1 | 1,573 | [Wikisource](https://en.wikisource.org/wiki/The_United_Amateur/November_1917/A_Reminiscence_of_Dr._Samuel_Johnson) | line by line |

### B07

Lovecraft: long collaborations. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-curse-of-yig` | 1 | 5,204 | [Gutenberg #70912](https://www.gutenberg.org/ebooks/70912) | no report |
| `the-horror-in-the-burying-ground` | 1 | 4,402 | [Gutenberg #76113](https://www.gutenberg.org/ebooks/76113) | no report |
| `the-trap` | 1 | 6,544 | [Gutenberg #73243](https://www.gutenberg.org/ebooks/73243) | no report |
| `medusas-coil` | 1 | 11,937 | [Gutenberg #70899](https://www.gutenberg.org/ebooks/70899) | draft only |
| `the-man-of-stone` | 1 | 4,593 | [Wikisource](https://en.wikisource.org/wiki/The_Man_of_Stone) | line by line |
| `winged-death` | 1 | 7,372 | [Wikisource](https://en.wikisource.org/wiki/Winged_Death) | draft only |
| `out-of-the-aeons` | 1 | 7,805 | [Wikisource](https://en.wikisource.org/wiki/Out_of_the_Aeons) | draft only |
| `the-night-ocean` | 1 | 7,257 | [Wikisource](https://en.wikisource.org/wiki/The_Night_Ocean) | draft only |
| `the-electric-executioner` | 1 | 5,886 | [Wikisource](https://en.wikisource.org/wiki/The_Electric_Executioner) | draft only |
| `the-last-test` | 1 | 14,273 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_12/Issue_5/The_Last_Test) | draft only |
| `the-diary-of-alonzo-typer` | 1 | 6,296 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_31/Issue_2/The_Diary_of_Alonzo_Typer) | draft only |
| `in-the-walls-of-eryx` | 1 | 8,779 | [Wikisource](https://en.wikisource.org/wiki/In_the_Walls_of_Eryx) | draft only |
| `the-horror-in-the-museum` | 1 | 8,686 | [Wikisource](https://en.wikisource.org/wiki/The_Horror_in_the_Museum) | line by line |

### B08

Lovecraft: short collaborations. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-green-meadow` | 1 | 1,771 | [Wikisource](https://en.wikisource.org/wiki/The_Green_Meadow) | line by line |
| `the-crawling-chaos` | 1 | 2,277 | [Wikisource](https://en.wikisource.org/wiki/The_Crawling_Chaos) | line by line |
| `poetry-and-the-gods` | 1 | 1,878 | [Wikisource](https://en.wikisource.org/wiki/The_United_Amateur/September_1920/Poetry_and_the_Gods) | line by line |
| `two-black-bottles` | 1 | 3,486 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_10/Issue_2/Two_Black_Bottles) | line by line |
| `the-sorcery-of-aphlar` | 1 | 711 | [Wikisource](https://en.wikisource.org/wiki/The_Sorcery_of_Aphlar) | line by line |
| `four-oclock` | 1 | 1,382 | [Wikisource](https://en.wikisource.org/wiki/Four_O%27Clock) | line by line |
| `till-a-the-seas` | 1 | 2,598 | [Wikisource](https://en.wikisource.org/wiki/Till_A%27_the_Seas) | line by line |
| `the-tree-on-the-hill` | 1 | 3,162 | [Wikisource](https://en.wikisource.org/wiki/The_Tree_on_the_Hill) | line by line |
| `the-disinterment` | 1 | 3,342 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_29/Issue_1/The_Disinterment) | draft only |
| `the-loved-dead` | 1 | 2,967 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_4/Issue_2/The_Loved_Dead) | draft only |
| `the-ghost-eater` | 1 | 2,886 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_3/Issue_4/The_Ghost-Eater) | draft only |
| `the-challenge-from-beyond` | 5 | 4,746 | [Wikisource](https://en.wikisource.org/wiki/The_Challenge_from_Beyond_%28Moore,_Merritt,_Lovecraft,_Howard,_and_Long%29) | partial |
| `the-horror-at-martins-beach` | 1 | 1,854 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_2/Issue_4/The_Invisible_Monster) | line by line |
| `ashes` | 1 | 2,293 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_3/Issue_3/Ashes) | line by line |
| `deaf-dumb-and-blind` | 1 | 3,627 | [Wikisource](https://en.wikisource.org/wiki/Weird_Tales/Volume_5/Issue_4/Deaf,_Dumb_and_Blind) | line by line |
| `the-battle-that-ended-the-century` | 1 | 949 | [Wikisource](https://en.wikisource.org/wiki/The_Battle_That_Ended_the_Century) | line by line |
| `collapsing-cosmoses` | 1 | 513 | [Wikisource](https://en.wikisource.org/wiki/Collapsing_Cosmoses) | line by line |

### B09

Mark Twain. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `my-watch` | 1 | 856 | [Gutenberg #3189](https://www.gutenberg.org/ebooks/3189) | line by line |
| `the-jumping-frog` | 1 | 1,689 | [Gutenberg #3189](https://www.gutenberg.org/ebooks/3189) | line by line |
| `the-story-of-the-bad-little-boy` | 1 | 921 | [Gutenberg #3189](https://www.gutenberg.org/ebooks/3189) | line by line |
| `the-story-of-the-good-little-boy` | 1 | 1,377 | [Gutenberg #3189](https://www.gutenberg.org/ebooks/3189) | line by line |
| `how-i-edited-an-agricultural-paper` | 1 | 1,581 | [Gutenberg #3189](https://www.gutenberg.org/ebooks/3189) | line by line |
| `a-dogs-tale` | 1 | 2,896 | [Gutenberg #142](https://www.gutenberg.org/ebooks/142) | line by line |
| `the-californians-tale` | 1 | 2,153 | [Gutenberg #142](https://www.gutenberg.org/ebooks/142) | line by line |
| `the-five-boons-of-life` | 1 | 571 | [Gutenberg #142](https://www.gutenberg.org/ebooks/142) | line by line |

### B10

Chekhov: very short stories (old batches 01 to 03). Original language: Russian, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `joy` | 1 | 513 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `a-country-cottage` | 1 | 493 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `a-blunder` | 1 | 470 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `an-enigmatic-nature` | 1 | 622 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `the-album` | 1 | 537 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `an-inquiry` | 1 | 607 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `in-the-graveyard` | 1 | 592 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `ladies` | 1 | 952 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `hush` | 1 | 821 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `in-an-hotel` | 1 | 737 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `the-orator` | 1 | 925 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `at-the-barbers` | 1 | 832 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `oh-the-public` | 1 | 953 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `a-peculiar-man` | 1 | 1,129 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `overdoing-it` | 1 | 1,091 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `a-tripping-tongue` | 1 | 903 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `malingerers` | 1 | 980 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `a-tragic-actor` | 1 | 941 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | line by line |
| `small-fry` | 1 | 913 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | line by line |

### B11

Chekhov: short stories (old batches 04 to 07). Original language: Russian, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `after-the-theatre` | 1 | 780 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | line by line |
| `a-slander` | 1 | 1,022 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `minds-in-ferment` | 1 | 988 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `nerves` | 1 | 1,025 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `a-daughter-of-albion` | 1 | 1,024 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `the-lion-and-the-sun` | 1 | 1,084 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `the-looking-glass` | 1 | 1,115 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `darkness` | 1 | 1,064 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `a-happy-ending` | 1 | 1,054 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `gone-astray` | 1 | 991 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `an-avenger` | 1 | 1,225 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `a-pink-stocking` | 1 | 954 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `old-age` | 1 | 1,426 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `the-beggar` | 1 | 1,402 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `a-story-without-a-title` | 1 | 1,116 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `the-first-class-passenger` | 1 | 1,886 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | line by line |
| `a-transgression` | 1 | 1,179 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | line by line |
| `the-requiem` | 1 | 1,411 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | line by line |
| `in-trouble` | 1 | 1,702 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `frost` | 1 | 1,742 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | line by line |
| `champagne` | 1 | 1,540 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | line by line |
| `sorrow` | 1 | 1,502 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | line by line |
| `boots` | 1 | 1,041 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |
| `the-marshals-widow` | 1 | 1,059 | [Gutenberg #13412](https://www.gutenberg.org/ebooks/13412) | line by line |

### B12

Chekhov: other short stories. Original language: Russian, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `misery` | 1 | 1,440 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | draft only |
| `vanka` | 1 | 1,087 | [Gutenberg #13417](https://www.gutenberg.org/ebooks/13417) | draft only |
| `the-huntsman` | 1 | 1,176 | [Gutenberg #1944](https://www.gutenberg.org/ebooks/1944) | draft only |
| `a-trifle-from-life` | 1 | 1,390 | [Gutenberg #13413](https://www.gutenberg.org/ebooks/13413) | draft only |
| `the-lottery-ticket` | 1 | 1,291 | [Gutenberg #1883](https://www.gutenberg.org/ebooks/1883) | draft only |
| `the-grasshopper` | 1 | 6,931 | [Gutenberg #1883](https://www.gutenberg.org/ebooks/1883) | draft only |
| `the-schoolmistress` | 1 | 2,414 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | draft only |
| `sleepy` | 1 | 1,510 | [Gutenberg #13417](https://www.gutenberg.org/ebooks/13417) | draft only |
| `oysters` | 1 | 1,002 | [Gutenberg #13417](https://www.gutenberg.org/ebooks/13417) | draft only |
| `a-chameleon` | 1 | 875 | [Gutenberg #13417](https://www.gutenberg.org/ebooks/13417) | draft only |
| `a-malefactor` | 1 | 1,003 | [Gutenberg #1944](https://www.gutenberg.org/ebooks/1944) | draft only |
| `agafya` | 1 | 2,806 | [Gutenberg #1944](https://www.gutenberg.org/ebooks/1944) | draft only |
| `the-death-of-a-government-clerk` | 1 | 733 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `fat-and-thin` | 1 | 532 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `a-joke` | 1 | 1,160 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `a-work-of-art` | 1 | 1,028 | [Gutenberg #13414](https://www.gutenberg.org/ebooks/13414) | line by line |
| `rothschilds-fiddle` | 1 | 2,882 | [Gutenberg #13418](https://www.gutenberg.org/ebooks/13418) | line by line |
| `gusev` | 1 | 3,680 | [Gutenberg #1944](https://www.gutenberg.org/ebooks/1944) | line by line |

### B13

Chekhov: longer and late stories. Original language: Russian, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-bet` | 1 | 1,946 | [Gutenberg #1732](https://www.gutenberg.org/ebooks/1732) | draft only |
| `the-lady-with-the-dog` | 1 | 4,708 | [Gutenberg #13415](https://www.gutenberg.org/ebooks/13415) | draft only |
| `the-darling` | 1 | 3,405 | [Gutenberg #13416](https://www.gutenberg.org/ebooks/13416) | draft only |
| `the-kiss` | 1 | 5,200 | [Gutenberg #13413](https://www.gutenberg.org/ebooks/13413) | draft only |
| `the-man-in-a-case` | 1 | 3,626 | [Gutenberg #1883](https://www.gutenberg.org/ebooks/1883) | draft only |
| `gooseberries` | 1 | 3,103 | [Gutenberg #1883](https://www.gutenberg.org/ebooks/1883) | draft only |
| `about-love` | 1 | 2,707 | [Gutenberg #1883](https://www.gutenberg.org/ebooks/1883) | draft only |
| `the-student` | 1 | 1,087 | [Gutenberg #1944](https://www.gutenberg.org/ebooks/1944) | draft only |
| `ward-no-6` | 1 | 15,052 | [Gutenberg #13409](https://www.gutenberg.org/ebooks/13409) | draft only |

### B14

Tolstoy. Original language: Russian, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-death-of-ivan-ilyich` | 1 | 16,568 | [Gutenberg #79990](https://www.gutenberg.org/ebooks/79990) | draft only |
| `master-and-man` | 1 | 13,415 | [Gutenberg #986](https://www.gutenberg.org/ebooks/986) | draft only |
| `how-much-land-does-a-man-need` | 1 | 4,044 | [Gutenberg #6157](https://www.gutenberg.org/ebooks/6157) | draft only |
| `what-men-live-by` | 1 | 5,554 | [Gutenberg #6157](https://www.gutenberg.org/ebooks/6157) | line by line |
| `three-questions` | 1 | 1,039 | [Gutenberg #6157](https://www.gutenberg.org/ebooks/6157) | line by line |
| `the-coffee-house-of-surat` | 1 | 1,907 | [Gutenberg #6157](https://www.gutenberg.org/ebooks/6157) | line by line |

### B15

Gogol and Pushkin. Original language: Russian, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-overcoat` | 1 | 7,603 | [Gutenberg #36238](https://www.gutenberg.org/ebooks/36238) | draft only |
| `the-nose` | 1 | 6,191 | [Gutenberg #36238](https://www.gutenberg.org/ebooks/36238) | draft only |
| `diary-of-a-madman` | 1 | 5,511 | [Gutenberg #36238](https://www.gutenberg.org/ebooks/36238) | draft only |
| `the-queen-of-spades` | 1 | 6,774 | [Gutenberg #55219](https://www.gutenberg.org/ebooks/55219) | draft only |

### B16

Dostoevsky and Turgenev. Original language: Russian, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `white-nights` | 1 | 14,462 | [Gutenberg #36034](https://www.gutenberg.org/ebooks/36034) | draft only |
| `bezhin-meadow` | 1 | 5,800 | [Gutenberg #8597](https://www.gutenberg.org/ebooks/8597) | draft only |

### B17

Frankenstein. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `frankenstein` | 28 | 52,031 | [Gutenberg #84](https://www.gutenberg.org/ebooks/84) | partial |

### B18

Dracula. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `dracula` | 27 | 114,924 | [Gutenberg #345](https://www.gutenberg.org/ebooks/345) | line by line |

### B19

The Picture of Dorian Gray. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `dorian-gray` | 21 | 57,330 | [Gutenberg #174](https://www.gutenberg.org/ebooks/174) | line by line |

### B20

The King in Yellow. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-king-in-yellow` | 11 | 52,657 | [Gutenberg #8492](https://www.gutenberg.org/ebooks/8492) | line by line |

### B21

H. G. Wells. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-island-of-doctor-moreau` | 23 | 31,711 | [Gutenberg #159](https://www.gutenberg.org/ebooks/159) | draft only |
| `the-invisible-man` | 29 | 35,363 | [Gutenberg #5230](https://www.gutenberg.org/ebooks/5230) | draft only |

### B22

Dickens, James and Machen. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `a-christmas-carol` | 6 | 20,544 | [Gutenberg #46](https://www.gutenberg.org/ebooks/46) | no report |
| `the-turn-of-the-screw` | 25 | 30,910 | [Gutenberg #209](https://www.gutenberg.org/ebooks/209) | draft only |
| `the-great-god-pan` | 8 | 15,344 | [Gutenberg #389](https://www.gutenberg.org/ebooks/389) | draft only |

### B23

Lewis Carroll. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `alices-adventures-in-wonderland` | 12 | 19,593 | [Gutenberg #11](https://www.gutenberg.org/ebooks/11) | draft only |
| `through-the-looking-glass` | 13 | 22,419 | [Gutenberg #12](https://www.gutenberg.org/ebooks/12) | draft only |

### B24

Vikram and the Vampire. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `vikram-and-the-vampire` | 14 | 52,829 | [Gutenberg #2400](https://www.gutenberg.org/ebooks/2400) | line by line |

### B25

Myths of Greece and Rome. Original language: English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `myths-of-greece-and-rome` | 30 | 77,397 | [Gutenberg #39250](https://www.gutenberg.org/ebooks/39250) | structural |

### B26

Andersen's Fairy Tales. Original language: Danish, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `andersens-fairy-tales` | 18 | 38,754 | [Gutenberg #1597](https://www.gutenberg.org/ebooks/1597) | draft only |

### B27

The Phantom of the Opera. Original language: French, translated through English.

| Work | Files | Words | Translated from | Earlier evidence |
|---|--:|--:|---|---|
| `the-phantom-of-the-opera` | 28 | 58,926 | [Gutenberg #175](https://www.gutenberg.org/ebooks/175) | draft only |
