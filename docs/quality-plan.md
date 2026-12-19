# Quality plan: enforced revisions, no dialect, full-catalog revision

> **Superseded by [`platform-plan.md`](platform-plan.md) (2026-12-20).** Kept for reference.

Status 2026-12-20. Today: 227 works in `src/data/site.ts`, 120 revision reports, 34 open items in `docs/launch-checklist.md` and about 49 lines saying "not yet revised" or "revision owed". Nothing stops an unrevised or dialect text from building.

## 1. Enforce revisions (make it machine-checked, not a checklist)

**1.1 Status lives in data, not prose.** Add to each `books` entry in `site.ts` (or a new `src/data/revisions.ts`):

```ts
revision: {
  status: 'draft' | 'mechanical' | 'revised' | 'second-pass',
  report: 'docs/revision-<slug>.md',
  date: '2026-12-19',
  score?: number,          // from §3
}
```

`launch-checklist.md` stops tracking per-work status; it is generated from this field (`npm run status`).

**1.2 Standard report header.** Every `docs/revision-*.md` starts with frontmatter the script can read:

```yaml
---
works: [dagon]
source: https://en.wikisource.org/...
method: line-by-line | structural | spot-check
session: fresh
date: 2026-12-19
score: { accuracy: 5, completeness: 5, msa: 5, readability: 4, glossary: 5 }
dialect_hits: 0
---
```

Batch reports (`chekhov-tales-01`, `lovecraft-collaborations-a`) list several slugs under `works`.

**1.3 `scripts/check-quality.mjs`, run inside `npm run build`.** Fails the build when:

- a work has text but no `revision` entry or no report file;
- the report's `works` doesn't include the slug, or `session` isn't `fresh`;
- `method` is `structural` or `spot-check` but status claims `revised`;
- the text file changed in git after the report `date` (re-revision needed);
- the dialect lint (§2) finds anything.

Unrevised works are allowed only behind `draft: true`, which hides them from the production build. So the site can launch with whatever is finished, and nothing unrevised slips out.

**1.4 CLAUDE.md rule.** "A translation session never marks its own work revised. Revision is a separate fresh session that writes the report frontmatter; only then is `status` set to `revised`."

## 2. No Egyptian slang or dialect

**2.1 Clean the rules first.** `glossary.md` still has 27 old per-work "Egyptian / colloquial" notes (e.g. Mrs. Herrero's "colloquial-tinged speech"). The 2026-12-19 header overrides them, but a reviser reading a row can be misled. Rewrite or delete each one so the glossary has one rule only. Keep Egyptian month names (يناير، أغسطس) as the one stated exception and say so in CLAUDE.md.

**2.1b Biblical quotations.** Any quotation from the Bible uses the Van Dyck Arabic translation (ترجمة فاندايك، 1865, public domain) word for word, not a fresh translation from the English. Look up the English reference (book, chapter, verse) and copy that verse from Van Dyck. A paraphrase or allusion (not a direct quote) stays in simple MSA. The revision report lists each verse used with its reference, and the dialect lint allow-lists those lines. Add this rule to `glossary.md` and CLAUDE.md.

**2.2 Lint: `scripts/lint-dialect.mjs`.** Word-boundary match over `src/content/**` with a word list in `scripts/dialect-words.txt`:

- Hard fail (never MSA): ده، دي (as a demonstrative), دلوقتي، إزاي، عايز، عاوز، كده، بتاع، أوي، خالص (as "at all"), علشان، عشان، مش، بقى، إيه، فين، ليه (as "why"), هـ + present verb (هيروح), بـ + present verb (بيقول), اللي.
- Warn only (MSA too, needs eyes): كمان، حاجة، يعني.
- Allow-list per line for false positives: `<!-- dialect-ok: دي بري -->` or a list of proper names from the glossary (دي بري, دي كاسترو, …).

First run today gives raw hits like ده 70, كمان 18, إيه 15, بقى 6, اللي 4, مش 1, أوي 1 (دي and حاجة at 157 each are mostly names and MSA "need", so they need the allow-list). Fix all hard hits, review warnings, then turn the lint on in the build.

**2.3 Revision prompt checks it too.** The lint catches words; it can't catch Egyptian syntax (word order, دا-style emphasis, Egyptian idioms rendered literally). The reviser's checklist (§3) has an explicit "dialect and register" item and records `dialect_hits`.

## 3. Quality assessment

**3.1 Rubric, 1–5 each, written into the report frontmatter:**

| Axis | 5 means |
|---|---|
| accuracy | meaning, tense, referents match the English |
| completeness | no omitted or added sentences (paragraph counts match) |
| msa | no dialect, correct grammar and agreement |
| readability | simple, natural Arabic; short sentences in speech |
| glossary | every name and term matches `glossary.md` |

Pass = every axis ≥ 4. Any 3 or below → status stays `mechanical`, report lists what's owed.

**3.2 Mechanical checks (script, before the human-style read):**

- paragraph count Arabic vs English source (±5%), saved as a ratio in the report;
- length ratio per chapter (Arabic chars / English words) flagged when outside the work's own median ±30% → catches skipped passages;
- glossary terms: for each English name present in the source, the fixed Arabic form must appear and variants must not;
- leftover Latin script, untranslated English sentences, doubled words, stray markdown.

Put these in `scripts/check-translation.mjs <slug>`; the reviser pastes its output into the report.

**3.3 Sampling audit.** Each week, re-revise 5 random already-`revised` works in a fresh session without looking at the old report. If scores drop, the earlier pass for that batch is reopened. This is what tells you the revisions themselves are good.

## 4. Complete revisions for the whole catalog

**4.1 Triage (one script run).** Build the table of all 227 works: slug, words, current status, report method, last text change vs report date. Expected buckets:

- A. No fresh-session revision at all (most open checklist items: Dracula-era novels are done, but Alice, Looking-Glass, Phantom, Great God Pan, Moreau, Invisible Man, Turn of the Screw, A Christmas Carol, Kadath, Witch House, Andersen, many Chekhov and Lovecraft collaborations).
- B. Only structural or spot-check (Call of Cthulhu parts 2–3, Lovecraft batch 3: Silver Key, Temple, Pickman's Model, Colour Out of Space, Shunned House).
- C. Revised before 2026-12-19, when dialect was still allowed → needs a dialect-only pass even if accuracy was fine.
- D. Revised after 2026-12-19 with the rubric → only needs the report frontmatter backfilled.

**4.2 Order:** C-dialect lint fixes (fast, scripted) → A short stories → A novels chapter by chapter → B → backfill D frontmatter.

**4.3 Session size for Claude Pro.** One fresh session per ~8–10k English words (one novel chapter group or 3–6 short stories), same as the existing Dracula split. Each session: read glossary, run `check-translation.mjs`, revise line by line, write report with frontmatter, update `revision` field, commit as `revise: <slug>`. Roughly 120–150 sessions for the backlog; at ~10 a day that's two to three weeks.

**4.4 Second pass for the flagship works** (Lovecraft complete works first, since it's the project's lead): after all of A–C pass, one more fresh line-by-line session, status `second-pass`.

## 5. Order of work

1. Add `revision` field and frontmatter format; backfill from the 120 existing reports (script + manual check).
2. Clean the glossary dialect rows; add dialect lint (warn mode).
3. Fix all hard dialect hits; switch lint to fail.
4. Add `check-quality.mjs` and `draft: true` gating to the build.
5. Add `check-translation.mjs` and the rubric to the revision prompt in CLAUDE.md.
6. Work through the catalog backlog (§4); start the weekly sampling audit.
7. Generate `launch-checklist.md` from data; launch with only `revised` works visible.
