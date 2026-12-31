# CLAUDE.md

Quiet Shelf (الرف الهادئ): free Arabic translations of public-domain works, made with Claude. An Astro static site (RTL, installable PWA) for Cloudflare Workers static assets. Not deployed yet.

This file is in every session, so it holds only what every session needs. Read the rest when the work needs it:

| Work | Where |
|---|---|
| Translate the next works and publish them | `/translate`, typed by the owner |
| Correct what the owner noticed in a text | `/correct <remarks>`, typed by the owner |
| The files in `data/`, `qs`, sources, alignment, checks, reviews | `docs/qs.md`; `bun run qs` lists the options |
| Pages, styles, scripts, service worker | `.claude/rules/site.md` (loads by itself with files in `src/`) |
| Tasks and owner decisions | `TASKS.md` |
| How a text is checked and corrected, natural Arabic | `docs/revision.md` |

All planned work is in `TASKS.md`, which holds only what is still to do: the pull request that finishes a task removes it there. Do not start a second plan or checklist elsewhere.

## Spending few tokens

- One kind of work per session. After a batch or a task, tell the owner to start a new session.
- Translate only with `qs draft`. Never translate a chapter in the session itself, and do not read a whole chapter or source when a few paragraphs answer the question (`--from`, `--to`).
- Do not read whole files of `data/`: ask `qs` for the one thing you need.
- Run long commands in the background and wait for the end, without looking at them in between.
- No subagents for translation work.

## Unattended workflow

The user gives a task, and approving its plan is the only checkpoint. After that, work through to the merge without asking to continue, commit, open the pull request or merge. A small task given without a plan goes the same way. Do the tasks the user named, then stop and report.

1. **Plan.** Research first, and ask every question here. An owner decision (P0 in `TASKS.md`) works the same way: find the facts, show the sources, what is uncertain and a recommendation, and decide with the user. The verdict goes in the plan; after approval, record it where the task says. If a task depends on an open P0 decision, settle that in the same plan.
2. **Work** on a new branch from an up-to-date `main`, one pull request per task. If another Claude session is working in this folder (`ListAgents`), use a git worktree of your own: a branch switch would reach that session too. Every worktree has its own copy of the texts, so never work on a work that another session has: `qs queue` shows the works that are being translated on this computer. For a small open choice, take the sensible option and note it in the pull request.
3. **Check:** `bun run check`, `bun run build`, `bun run check:links`. Fix and repeat until they pass.
4. **Review.** Code: the `code-review` skill, then fix the real problems. New text: `bun run session verify <slug>...`, which checks every chapter of these works in a session of its own, the one independent check ("Translation work" below). Only when the owner asks for a full review of a text, `bun run session review <slug> <n>` comes before it. Each runs one stage in a new Claude session, takes long (run it in the background), and exits 0 only if every chapter reached `approved` or `reviewed`. Until it ends, change nothing in this folder or in that work, and do not switch branches: the session shares them. Never do a stage in a subagent, and do not edit a chapter between its stages. The stage commits its own records, also when it failed. After a failed verification, correct the text, answer each finding with `qs fix`, and start a new one. If a review says that the page was not seen, look at it yourself.
5. **Commit, push and open the pull request.** Commit the changes in `data/` with the rest. If `main` changed the same list (such as `data/glossary.json`), merge it, keep the entries of both sides, and run `bun run check:texts`. Remove the finished task from `TASKS.md` in the same pull request, only if its "Done when" is true, and tick a checklist item only if it was done. Keep review findings out of commit messages and the pull request text until the chapter is verified.
6. **Wait for every check** (`gh pr checks <n> --watch`), including the Cloudflare build. If one fails, fix it and push again.
7. **Merge** with `gh pr merge <n> --merge --match-head-commit <sha>` when all checks are green and the checklist is complete. Then update local `main`.

Leave the pull request open, with the reason in it, only if:

- something only the user can do is needed: a payment, a password or key, an account step
- a major decision appears that the plan did not settle, and a wrong guess would be hard to undo
- the work needs a deployment that the plan did not include
- the same check still fails after 3 real attempts
- a chapter failed verification 3 times, or its source has changed

Then commit everything, switch back to `main`, go on with the other named tasks, and report it at the end. Never use `--admin`, skip hooks, weaken a check, force-push `main`, or tick something that was not done.

A `Stop` hook (`scripts/stop-hook.ts`) sends Claude back once when a branch holds unfinished work. A session started by `bun run session` does only its stage: it commits only its records and the files it changed, and does not push, open a pull request or merge.

## Commands

Bun is the runtime and package manager (version in `packageManager`). Install with `bun install`.

- `bun run dev`: local dev server, with all works; those not published have a "draft" banner
- `bun run build`: Astro build of the published works only, then removes the pictures of the others from `dist/`, generates `dist/sw.js`, and checks Cloudflare's file-count and file-size limits. `QS_DRAFTS=1 bun run build` (Git Bash) builds the whole catalogue, for testing only: never deploy it
- `bun run preview`: serve the built `dist/` (needed to test the service worker)
- `bun run icons`: regenerate `public/icons/`
- `bun run covers [slug ...] [--force]`: draw the missing covers into `public/images/covers/` (tall and wide, committed)
- `bun run check:published <commit>`: fails if a work published in that commit no longer is (CI runs it on pull requests)
- `bun run check`: `check:texts`, `astro check`, Biome (TS, JS, JSON, CSS; `bun run lint`) and `bun test` (`tests/`)
- `bun run check:texts`: fails if a file in `data/` is invalid, or a chapter was edited by hand and not recorded (`bun run qs save <slug>`)

Verify changes with `bun run check` and `bun run build`. A lefthook pre-commit hook (`lefthook.yml`, installed by `bun install`) runs Biome on staged files, and `check:texts` after a change in `data/`.

The files in `data/` are the source of truth, and the site is built from them: `data/works/<slug>/` has the chapters as Markdown, `work.json` and `records.json`. A chapter may be edited in its file, then `bun run qs save <slug>` records it. Change everything else with `qs`, and never write in `records.json` by hand. Pass Arabic text with `--file <utf-8 file>` from Git Bash: Windows PowerShell 5.1 damages it.

## Translation work

A batch is one run of `/translate`: 10 works of the queue (`bun run qs queue`) up to about $40, a number of works, or the works named. It goes from the queue to the merge in one turn, in groups of up to 5 works, each on its own branch `text/<name>` with its own pull request, and `/correct` applies what the owner notices later. Both set their own model, which works only when the owner types them: if they ask in other words, give them the command to type.

- **Simple phrasing comes first** (owner decision): common words and short, connected sentences, clear at the first reading, even where the author writes heavily. Simplify the language, not the story: every event, image and joke stays, and nothing is added or explained. The level and its example are in `tools/translate/prompts.ts`.
- Modern Standard Arabic everywhere, also in speech. No dialect. A character who speaks the language badly speaks correct, simple Arabic, and a short phrase of the narrator says once per chapter that the language is broken (owner decision, 2026-12-28).
- Natural, never literal: write what the author means in this scene, as an Arabic author would. The full rule is "Natural Arabic" in `docs/revision.md`.
- The original language is the authority. An English version of a Russian, Danish or French work is only a helper.
- The glossary fixes names and terms (`qs glossary find <text> --work <slug>`). Its forms for works not yet translated again come from the old translations: check them before use.
- The old translations were removed on purpose. Do not look for them in git history.
- One independent check (owner decision, 2026-12-31): a new translation is published without the owner's reading only after a session that had no part in it has compared every paragraph with the original and passed it, for exactly this text and source, with the automatic checks passing and no critical or major finding open. The owner's own word about a text (`qs approve`) can take its place. The standing approval of 2026-12-29 no longer covers new texts; what was approved under it stays approved, and it still covers the corrections of P6.40, with `qs approve --correction`. What does not meet the conditions stays unpublished and is reported.
- A correction of a published text: `/correct`. Only its changed paragraphs are compared again (`qs correction`), and every reported mistake gets one outcome, so that it does not come back: an automatic check, a line in the prompt, a glossary entry, or "only this sentence" with the reason (owner decision, 2026-12-31).
- Bible quotations are copied word for word from Van Dyck (1865) and recorded with `qs quote add`.
- Source texts are Project Gutenberg where available, otherwise a period printing, never a modern edited edition. An original in another language may come from a later academic edition, using the author's text only.
- No illustrations inside the works, only the drawn covers.
- Translations are CC0, code is MIT.
