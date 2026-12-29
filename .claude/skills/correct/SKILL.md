---
name: correct
description: Apply the owner's remarks to translated texts, published or not, and publish the correction through a pull request.
argument-hint: "<remarks, with the work if known>"
model: opus
effort: medium
disable-model-invocation: true
---

# Correct: $ARGUMENTS

The owner noticed something in a text. The remark is also the approval of its correction: apply it and publish it without asking. Ask only if you cannot find the passage, or cannot tell what is wrong with it.

**Do not end your turn before the merge.** The model set above lasts for one turn: after it, the session's own model goes on. Wait for `gh pr checks --watch` in the foreground.

## 1. Remarks

1. Work on a new branch `text/correct-<slug>` from an up-to-date `main`. If the work waits unpublished on an open `text/` branch, go on there. `git status` must be clean. The database does not follow a branch: once on the right one, and before any change, run `bun run db:reset` if `bun run qs dump --check` finds a difference.
2. For each remark, find the paragraph (`qs chapter show`) and its original (`qs source show`; `qs source fetch <slug>` if it is not there). Rewrite the sentence from its meaning, at the level in `tools/translate/prompts.ts`, and do not only exchange a word.
3. Look for the same fault in the rest of the work, and in the works published with it, and correct it there.
4. If a remark is a rule for every translation, and not about one sentence, add it to `tools/translate/prompts.ts` in one short line, so that later batches have it from the start.
5. For each changed chapter: `qs chapter get <slug> <n>` into a file in the scratchpad, edit it there, `qs chapter put <slug> <n> --file <file>`, `qs align <slug> <n> --save`.

## 2. Approve

1. `bun run qs check <slug>` for each work, with its links.
2. `bun run qs approve <slug> --title <its Arabic title> --reason <the owner's remark, its date, and what was changed for it>`. A changed text needs this again, also when it was published before.
3. A work that was unpublished: approve it only if the remark settles the reason, or the owner says to publish it.
4. If a quotation in `src/data/quotes.ts` comes from one of these works, copy its new wording.

## 3. Publish

`bun run qs dump`, commit as `correct: <slugs>`, then steps 3 and 5 to 7 of the "Unattended workflow" in `CLAUDE.md` (check, pull request, wait, merge). In the checklist of the pull request, the owner's remark stands in place of the review and the verification. Tick a batch in `TASKS.md` only when its last work is approved.

End with each changed sentence, before and after, the other places that were corrected, and the rule that was added (if any).
