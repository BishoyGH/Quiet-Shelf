# Quiet Shelf tasks

What is still to do: owner decisions, translations, launch and Android. It is the only task list. Finished tasks are in git (this file before 2026-12-31 has their results). The rules for a text are in [docs/revision.md](docs/revision.md), and the commands in [docs/qs.md](docs/qs.md).

**Contents:** [How to use this file](#how-to-use-this-file) · [Start here](#start-here) · [Decisions](#decisions) · [Quality gates](#quality-gates) · [P0 Owner decisions](#p0-owner-decisions) · [P6 Translations](#p6-translations) · [P7 Launch](#p7-launch) · [P8 Later](#p8-later) · [Known bugs](#known-bugs)

## How to use this file

- Take a task whose **Needs** are all done: a task that is not in this file any more is finished. One task is one pull request, unless the task says otherwise.
- Work on a task only as it is described. One that turns out wrong or too big is edited here first.
- The pull request that finishes a task removes it from this file, and only when everything under **Done when** is true. A lesson that lasts goes to the document where it is needed, and a decision to the table below.
- New work goes into the right part with the next free number. Numbers are never reused: the next ones are P0.10, P1.7, P2.12, P3.4, P4.9, P5.13, P6.42, P7.19, P8.6 and BUG.13.

## Start here

1. **P6** Translate the works in the order of the queue, 10 at a time (`/translate`). A work is published after one independent check; the owner's later remarks go in with `/correct`.
2. **P7** The first deployment, once its owner decisions are made.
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
| Scope | Every work is translated again from its original with `qs draft`. The old texts of the 195 works outside the launch set were removed on 2026-12-24, so that they cannot influence the new ones (owner decision); they are in git, commit `afbcc89`. |
| Illustrations | None inside the works; the drawn covers stay (owner decision, 2026-12-24). The scene of a theme may appear around a work, such as at its end, never beside or between its text (owner decision, 2026-12-27). |
| Review depth | One check of every paragraph against the original by a session that had no part in the text. It judges the meaning in context, not the words. A line-by-line review before it only when the owner asks (owner decision, 2026-12-31; replaces the two stages of 2026-12-23 and the standing approval of 2026-12-29 for new texts). |
| Size of a run | `/translate` takes 10 works, up to about $40 at list price with one check of each chapter, or the number or works that the owner types. They are merged in groups of up to 5, each with its own pull request (owner decision, 2026-12-31). |
| Publishing | Only approved chapters. A work appears when all its chapters are translated and approved. |
| Growth | A target of 1,000 works, 700 stories, 150 novels and 150 non-fiction books, split by first genre (`qs candidate targets`). It is reached in stages of 50, 100, 250, 500 and 1,000 works, each with all three forms; after each one, the cost and what the owner liked decide the next. Non-fiction whose science or history is outdated gets a short note for the reader. New works wait in a separate list of candidates and enter the library only when their group is to be translated (owner decision, 2026-12-24). |
| Licence | Translations CC0, code MIT. |
| Look of the site | Titles and the interface in IBM Plex Sans Arabic, reading in Amiri (owner decision, 2026-12-24). Motion is slow, uses only `transform` and `opacity`, and stops with the motion setting; nothing moves beside the text while reading (owner decision, 2026-12-27). |

## Quality gates

| When | What must pass |
|---|---|
| Pre-commit | Formatting, lint, and valid files in `data/` |
| CI on every pull request | Valid files in `data/` with nothing unrecorded, types, tests, site build and internal links (published works, and the whole catalogue), file limits, and no published work lost by mistake |
| Merge to `main` | Every check is green, and the checklist of the pull request is complete. Claude then merges without asking. Code needs a code review. A new text needs a passed verification, or the owner's own word, unless the work stays unpublished. |
| Production build | Works whose chapters are all approved, and no others |
| Weekly | The audit (`docs/revision.md`) |

## P0 Owner decisions

These need the project owner. They block only the tasks that name them. Claude researches a decision while planning and recommends an answer, the owner and Claude decide together, and then it is recorded and merged like any other task ("Unattended workflow" in `CLAUDE.md`).

- [ ] **P0.1 Egypt, Article 183.** Confirm whether the licence applies to this project.
  - Needs: nothing
  - Done when: the answer is recorded under Decisions.
- [ ] **P0.2 Site address.** Choose the custom domain. Installed apps are tied to the address, so this must be settled before launch.
  - Needs: nothing
  - Done when: the domain is recorded under Decisions.
- [ ] **P0.4 Genres.** Check the genre of each work in `src/data/site.ts`; they were first guesses.
  - Needs: nothing
  - Done when: corrections are made, or the list is approved as it is.
- [ ] **P0.7 Rights of "The Challenge from Beyond".** The claim that its 1935 copyright was not renewed comes from Wikisource and was not checked against the Copyright Office records.
  - Needs: nothing
  - Done when: the result is in a report note, or the work is withdrawn.

## P6 Translations

Every work belongs to one batch (`qs status B02` lists its works and their state). The order of work is the queue (`qs queue`), not the number of the batch. The word counts are those of the old texts, which are gone.

For every batch:

- One work per pull request for long works, several short stories together otherwise.
- Needs: nothing.
- Done when: every chapter is approved against the original language. Then remove its row.

| Task | Batch | Works | Size | Notes |
|---|---|---|---|---|
| [ ] P6.5 | B02 | Lovecraft: tales checked only by structure | 12 works, about 69,000 words |  |
| [ ] P6.6 | B03 | Lovecraft: novellas | 4 works, about 67,000 words |  |
| [ ] P6.7 | B04 | Lovecraft: At the Mountains of Madness and Charles Dexter Ward | 2 works, about 66,000 words |  |
| [ ] P6.8 | B05 | Lovecraft: Dreamlands | 15 works, about 62,000 words |  |
| [ ] P6.9 | B06 | Lovecraft: other stories | 27 works, about 81,000 words |  |
| [ ] P6.10 | B07 | Lovecraft: long collaborations | 13 works, about 99,000 words |  |
| [ ] P6.11 | B08 | Lovecraft: short collaborations | 17 works, about 40,000 words |  |
| [ ] P6.12 | B09 | Mark Twain | 8 works, about 12,000 words |  |
| [ ] P6.15 | B12 | Chekhov: other short stories | 18 works, about 33,000 words |  |
| [ ] P6.16 | B13 | Chekhov: longer and late stories | 9 works, about 41,000 words | `ward-no-6` is long enough for its own sessions. |
| [ ] P6.17 | B14 | Tolstoy | 6 works, about 43,000 words | Read the dialogue with special care: it was changed to dialect and back on 2026-12-19. |
| [ ] P6.18 | B15 | Gogol and Pushkin | 4 works, about 26,000 words | The English version shortens sentences in The Nose, The Overcoat and Diary of a Madman (for example the advertisements in the newspaper office, and the evening walk in The Overcoat). Compare every sentence with the Russian. |
| [ ] P6.19 | B16 | Dostoevsky and Turgenev | 2 works, about 20,000 words |  |
| [ ] P6.20 | B17 | Frankenstein | 1 work, about 52,000 words | "The fiend" and "the daemon" were both «الشيطان» in the old text: give them two names. |
| [ ] P6.22 | B19 | The Picture of Dorian Gray | 1 work, about 57,000 words |  |
| [ ] P6.23 | B20 | The King in Yellow | 1 work, about 53,000 words |  |
| [ ] P6.24 | B21 | H. G. Wells | 2 works, about 67,000 words |  |
| [ ] P6.25 | B22 | Dickens, James and Machen | 3 works, about 67,000 words |  |
| [ ] P6.26 | B23 | Lewis Carroll | 2 works, about 42,000 words |  |
| [ ] P6.27 | B24 | Vikram and the Vampire | 1 work, about 53,000 words |  |
| [ ] P6.29 | B26 | Andersen's Fairy Tales | 1 work, about 39,000 words | The English is Mrs. Paull's 1872 version; check each tale against the Danish for changes she made. |
| [ ] P6.30 | B27 | The Phantom of the Opera | 1 work, about 59,000 words | Translate from the French: the English cuts passages, and joins chapters IV and V of part one. The Arabic has 29 files. |

Other tasks:

- [ ] **P6.34 "Stygian".** «ستيجي» stands for "Stygian" (pitch dark) in `at-the-mountains-of-madness`, `imprisoned-with-the-pharaohs`, `the-case-of-charles-dexter-ward`, `the-festival` and `the-rats-in-the-walls`. An Arabic reader does not know the word. Settle it when each work is translated.
  - Needs: nothing
  - Done when: none of the five uses it as a figure of speech.
- [ ] **P6.40 Broken speech in published works.** Find every character in a published work whose speech has deliberate mistakes (`cool-air` is known) and write it in correct, simple Arabic, with a short phrase of the narrator once per chapter that says the language is broken (owner decision, 2026-12-28, under "Language").
  - Needs: nothing
  - Done when: no published work has deliberate mistakes in speech, and the changed passages are published. The owner does not read them first (owner decision, 2026-12-29): each changed paragraph passes `qs correction`, then `qs approve --correction`.
- [ ] **P6.31 Weekly audit.** Run `qs audit` each week once works are published.
  - Needs: P7.2
  - Done when: it has run four weeks in a row. After that it continues as routine.

## P7 Launch

- [ ] **P7.1 Site address.** Set `site` in `astro.config.mjs` to the final address and connect the domain.
  - Needs: P0.2
  - Done when: canonical URLs use it.
- [ ] **P7.2 First deployment.** Build with Bun and run `wrangler deploy`.
  - Needs: P7.1, P0.1, P0.4
  - Done when: the live site shows only approved works, and shelves left empty or thin have been checked.
- [ ] **P7.3 Test on real devices.** Android Chrome: install, airplane mode, update bar. iPhone Safari: add to home screen, offline, storage after several days. Desktop Chrome and one small phone. Also check the bottom tab bar.
  - Needs: P7.2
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
  - Needs: nothing
  - Done when: the packs are served as static files within Cloudflare's limits.
- [ ] **P8.2 Native Android app.** Kotlin and Jetpack Compose, RTL, with Amiri and IBM Plex Sans Arabic. Room reads the packs; a separate local database holds progress, bookmarks and settings. Packs download when a book is opened or saved, and update when their hash changes.
  - Needs: P8.1, P7.6
  - Done when: it replaces the TWA as an update with the same package name and signing key.
- [ ] **P8.3 Second Lovecraft pass.** One more fresh line-by-line session for each Lovecraft work, since this is the project's leading collection.
  - Needs: P6.5, P6.6, P6.7, P6.8, P6.9, P6.10, P6.11
  - Done when: each has a second review and verification.
- [ ] **P8.5 Search inside texts.** Test whether Pagefind, or an alternative, handles Arabic (diacritics, alef, ya and ta marbuta) and works offline.
  - Needs: nothing
  - Done when: a decision is recorded here.

## Known bugs

Faults found outside a review session. Anyone can add one, with "Needs" and "Done when". None is open.
