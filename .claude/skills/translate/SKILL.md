---
name: translate
description: Translate the next works of the queue with `qs draft`, or the works named, and publish them, from the queue to the merge.
argument-hint: "[number | slug ...]"
model: opus
effort: medium
disable-model-invocation: true
---

# Translate and publish: $ARGUMENTS

One command, without a question in between. `qs draft` translates, in calls of its own: do not translate a chapter yourself. The owner does not read the texts before they are published. A separate session checks each one, and what you change yourself needs the same care.

**Do not end your turn before the last group is merged.** The model set above lasts for one turn: after it, the session's own model goes on. Wait for a long command inside the turn, as step 3 shows, also for `gh pr checks --watch`.

## 1. Choose

- **Slugs above:** the owner has chosen. Take them all, whatever they cost.
- **A number above:** run `bun run --silent qs queue` and take that many of the first works that are `waiting`, whatever they cost.
- **Nothing above:** take the first 10 that are `waiting`, and run `bun run --silent qs draft <slugs> --plan`. Its last line is the total, with one check of each chapter (if it says `NOT COUNTED`, run it again first, and leave out a work that stops again); it may be about $40 at list price (a failed check has to be repeated and comes on top). Leave out works from the end until it fits. If one work alone costs more, leave it out, take the next ones that fit, and name it in the result, with its cost and `/translate <slug>`.

This list is fixed for the whole run. Divide it, in its order, into groups of up to 5 works; a work with more than 5 chapters is a group of its own. Do steps 2 to 6 for one group, up to its merge, and then for the next one, so that a stop in the middle leaves only one group unfinished (owner decision, 2026-12-31). Start without asking, and do not ask between groups.

Keep the list with its groups in a file in the scratchpad, and write there, for each work, its state, what the translation and each check cost, and what was corrected: the result needs it, and a long run may lose it from the conversation.

## 2. Prepare the group

`<slugs>` is from here on the works of this group.

1. `git status` must be clean. Update `main` and make the branch `text/<first slug of the group>` (if an unmerged one from an earlier run holds these works, go on there), in a worktree of your own if another session works in this folder. Claim the works: `bun run --silent qs queue start <slugs>`. If it says that one is already started, another session may have it: leave it out and name it in the result. When you go on with an earlier run, claim only the works that are still `waiting`: the others are its own. `qs queue stop <slug>` for a work that you give up before its text is saved.
2. `bun run --silent qs draft <slugs> --plan`. The translator uses these names exactly as they are, and they come from the old translations. Correct a name only if it is wrong, hard to read, or spelled in two ways, with `bun run qs glossary set <id> --arabic <name>`; use the usual Arabic form of a well-known name. A work with several chapters: translate chapter 1 first (`--chapter 1`), and add its new names with `qs glossary add` before the rest.
3. Commit a change to the glossary.

## 3. Translate

About 2 minutes for a short story, much longer for a book. Start it in the background, with a log in the scratchpad:

`bun run --silent qs draft <slugs> > <log> 2>&1; echo "draft ended: $?" >> <log>`

Then wait in the foreground (`timeout` of the Bash tool: 600000), and repeat this until it exits 0:

`timeout 580 sh -c 'until grep -q "^draft ended" <log>; do sleep 5; done'`

Do not look at the log before that. If the draft stopped (a busy website), run it again: nothing that was paid for is lost. At a plan limit, commit what is saved, tell the owner to type `/translate <slugs>` when the limit is over, with the slugs of every work of the run that is not merged yet, this group first, but without those that you gave up as unpublished (without slugs it would start other works), and stop. A run for works that are translated already answers "nothing to translate" and shows the report.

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
3. One command for the whole group, in the background with a log and the same waiting as in step 3: `bun run session verify <slugs>`. It checks every chapter that is not approved yet, each in a new session, one after the other, about 5 minutes for a short story. A failed chapter does not stop the others. Until it ends, change nothing in this folder. The sessions commit their own records. Read only the end of the log: a line for each chapter, and the cost.
4. **Passed:** the chapter is approved. Leave its text alone: a change of one word cancels the approval. Minor remarks stay open.
5. **Failed:** answer the findings of all failed chapters before you start again. `bun run qs fix <slug> <n>` lists them. For each one, read the paragraph and its original. Correct the text from its meaning, or keep it if the finding is wrong. Look for the same fault in the rest of the work. Save, align and check as in step 4 of this skill, then answer each critical and major finding, and the minor ones that you corrected:
   - corrected: `bun run qs fix <slug> <n> --id <id> --after "<the words now in the text>"`
   - the finding is wrong: `bun run qs fix <slug> <n> --id <id> --status rejected --reason "<why, from the original>"`

   Commit, and run the same command again: it passes by the approved chapters. A new session compares each of the others whole and judges your answers.
6. After 3 failed checks of a chapter, the work stays unpublished in the same pull request and is reported; the other works of the group are published. `STOPPED` means that a session ended without a verdict or left the folder in disorder. That is not a failure: look at the log, put the folder in order, and start the command again. At a plan limit, do as in step 3.

Never add an exception (`qs allow add`) or reject a finding only to get a work through.

## 6. Publish the group

1. If a quotation in `src/data/quotes.ts` comes from one of these works, copy its new wording. At most one new line for the whole run.
2. When the last work of a batch in `TASKS.md` (`qs status <batch>`) is approved, remove its row from `TASKS.md`.
3. Commit as `publish: <slugs>`, then steps 3 and 5 to 7 of the "Unattended workflow" in `CLAUDE.md` (check, pull request, wait, merge). Look at one page of the group at phone width before the merge.

If no work of the group was approved, leave its pull request open with the reason. In both cases go on with the next group, from step 2.

## 7. Result

Once, after the last group, in the owner's language: a table with a row for each work (title, published or not, cost of the translation, number and cost of the checks) and the total. Below it, in a few lines, what the checks found and what was corrected for it, and each work that is not published, with the reason and the passage concerned. Then: `/correct <remarks>` for anything that they notice later, and a new session with `/translate` for the next works.
