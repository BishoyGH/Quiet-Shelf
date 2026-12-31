---
name: translate
description: Translate the next works of the queue with `qs draft`, or the works named, and publish them, from the queue to the merge.
argument-hint: "[slug ...]"
model: opus
effort: medium
disable-model-invocation: true
---

# Translate and publish: $ARGUMENTS

One command, without a question in between. `qs draft` translates, in calls of its own: do not translate a chapter yourself. The owner does not read the texts before they are published. A separate session checks each one, and what you change yourself needs the same care.

**Do not end your turn before the merge.** The model set above lasts for one turn: after it, the session's own model goes on. Wait for a long command inside the turn, as step 3 shows, also for `gh pr checks --watch`.

## 1. Choose

With slugs above, the owner has chosen: take them all, whatever they cost.

Without slugs: run `bun run --silent qs queue`, take the first 5 that are `waiting`, and run `bun run --silent qs draft <slugs> --plan`. The total, which includes one check of each chapter, may be about $10 at list price (a failed check has to be repeated and comes on top): leave out works from the end until it fits. If the first work alone costs more, leave it out, take the next ones that fit, and name it in the result, with its cost and `/translate <slug>`. Start without asking.

## 2. Prepare

1. `git status` must be clean. Update `main` and make the branch `text/<first slug>` (if an unmerged one from an earlier run holds these works, go on there), in a worktree of your own if another session works in this folder. Claim the works: `bun run --silent qs queue start <slugs>`. If it says that one is already started, another session may have it: take the next one instead. When this batch is one that you go on with, leave out this command. `qs queue stop <slug>` for a work that you give up before its text is saved.
2. `bun run --silent qs draft <slugs> --plan`. The translator uses these names exactly as they are, and they come from the old translations. Correct a name only if it is wrong, hard to read, or spelled in two ways, with `bun run qs glossary set <id> --arabic <name>`; use the usual Arabic form of a well-known name. A work with several chapters: translate chapter 1 first (`--chapter 1`), and add its new names with `qs glossary add` before the rest.
3. Commit a change to the glossary.

## 3. Translate

About 2 minutes for a short story, much longer for a book. Start it in the background, with a log in the scratchpad:

`bun run --silent qs draft <slugs> > <log> 2>&1; echo "draft ended: $?" >> <log>`

Then wait in the foreground (`timeout` of the Bash tool: 600000), and repeat this until it exits 0:

`timeout 580 sh -c 'until grep -q "^draft ended" <log>; do sleep 5; done'`

Do not look at the log before that. If the draft stopped (a busy website), run it again: nothing that was paid for is lost. At a plan limit, commit what is saved, tell the owner to type `/translate <slugs>` with all the slugs of this batch when the limit is over (without slugs it would start other works), and stop. A run for works that are translated already answers "nothing to translate" and shows the report.

## 4. Settle the report

Only what the report names. Look at the paragraphs concerned (`qs chapter show <slug> <n> --from N --to N`, and `qs source show <slug>` with the same options), not at the whole text.

- **A glossary term that is not in the text:** if the word in the text is right, change the glossary to it.
- **A name in two spellings:** one form, in the text and in the glossary.
- **A heading with its old wording:** write it again simply, from the original.
- **A footnote:** the outline (`qs chapter outline <slug> <n>`) keeps only its place. Translate it from the original with the work, in the same simple Arabic.
- **A reader note:** the report says in English what it could be about. Write one or two short sentences from the new text, only when the reader needs them (`qs chapter put ... --note <text>`).
- **A title:** simple and natural, the same on the work and on a story's only chapter (`qs work set <slug> --title`, `--title` of `chapter put`).
- **A quotation from the Bible:** look for one in the original (a verse, a reference, a character who prays or preaches). The text has it word for word from Van Dyck (1865), with the diacritics left off. Record it: `bun run qs quote add <slug> <n> --reference "Luke 22:62" --text "<the words>"`. From then on, a check fails if a word of it changes. An allusion or a paraphrase stays in simple Arabic and is not recorded.
- **Not part of the work:** a magazine's teaser line or the author's line at the top. Remove it.
- **An exception** (`qs allow add`), only when the text is right as it is.

To change a text: `qs chapter get <slug> <n>` into a file in the scratchpad, edit it there, `qs chapter put <slug> <n> --file <file>`, then `qs align <slug> <n> --save` and `qs check <slug> --no-links`. A sentence that needs more than a word: write it again from the meaning of the original, at the level in `tools/translate/prompts.ts`.

**A critical or major remark that is still open:** read the paragraph and its original. Correct it when the original makes the right meaning clear. If the remark is wrong, leave the text and give the reason in the result. If you cannot tell, or a whole passage must be written again, do not publish the work.

## 5. The independent check

Every chapter is compared with its original, paragraph by paragraph, by a session that had no part in it (owner decision, 2026-12-31). Only its pass approves the text. There is no standing approval for new texts any more: do not use `qs approve`, unless the owner says so about this very text.

1. `bun run qs check <slug>`, this time with its links, passes; `bun run qs status <slug>` says `checked` for every chapter; every point of the report is settled.
2. Commit everything as `translate: <slugs>`. Do not name remarks or doubts in the message: the checking session must judge the text without them.
3. For each chapter, one after the other, in the background with a log and the same waiting as in step 3: `bun run session verify <slug> <n>`. It takes 1 to 5 minutes for a short story. Until it ends, change nothing in this folder. It commits its own records, and prints its cost.
4. **Passed** (exit 0): the chapter is approved. Leave its text alone: a change of one word cancels the approval. Minor remarks stay open.
5. **Failed:** `bun run qs fix <slug> <n>` lists the findings. For each one, read the paragraph and its original. Correct the text from its meaning, or keep it if the finding is wrong. Look for the same fault in the rest of the work. Save, align and check as in step 4 of this skill, then answer each critical and major finding, and the minor ones that you corrected:
   - corrected: `bun run qs fix <slug> <n> --id <id> --after "<the words now in the text>"`
   - the finding is wrong: `bun run qs fix <slug> <n> --id <id> --status rejected --reason "<why, from the original>"`

   Commit, and start the check again. A new session compares the whole chapter and judges your answers.
6. After 3 failed checks of a chapter, the work stays unpublished in the same pull request and is reported. If a session ended without a verdict (a limit of the plan, for example), that is not a failure: start it again.

Never add an exception (`qs allow add`) or reject a finding only to get a work through.

## 6. Publish

1. If a quotation in `src/data/quotes.ts` comes from one of these works, copy its new wording. At most one new line for the whole batch.
2. When the last work of a batch is approved, remove its row from `TASKS.md`.
3. Commit as `publish: <slugs>`, then steps 3 and 5 to 7 of the "Unattended workflow" in `CLAUDE.md` (check, pull request, wait, merge). Look at one page of the batch at phone width before the merge.

If no work was approved, leave the pull request open and say why.

## 7. Result

In the owner's language and in a few lines: the titles that are published, the cost of the translation and of the checks, what the checks found and what was corrected for it, and each work that is not, with the reason and the passage concerned. Then: `/correct <remarks>` for anything that they notice later, and a new session with `/translate` for the next works.
