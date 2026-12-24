---
name: publish-batch
description: Apply the owner's remarks to a translated batch they have read, record their approval, and publish it through a pull request. Use after the owner has read a batch.
argument-hint: "<slugs that are approved> [remarks]"
---

# Publish a batch: $ARGUMENTS

The owner has read texts on a branch `text/...`. Only the owner's own words approve a work: the works that they name, or "all" of the batch. If it is not clear which works are approved, ask once. A work that they do not approve stays as it is.

## 1. Remarks

1. Go to the branch. If several `text/` branches wait, choose the one that holds these works.
2. For each remark, find the paragraph (`qs chapter show`) and its original (`qs source show`). Rewrite the sentence from its meaning, at the level in `tools/translate/prompts.ts`, and do not only exchange a word.
3. Look for the same fault in the other texts of the batch, and correct it there.
4. If a remark is a rule for every translation, and not about one sentence, add it to `tools/translate/prompts.ts` in one short line, so that later batches have it from the start. Show the owner that line in the result.
5. For each changed chapter: `qs chapter put`, `qs align <slug> <n> --save`. A small correction does not need a second reading. Show the owner a passage that was written again as a whole, and wait for their answer.

## 2. Approve

1. `bun run qs check <slug>` for each work, this time with its links.
2. `bun run qs approve <slug> --title <its Arabic title> --reason <what the owner read and said>`. Say in the reason if the owner read only a part of the batch.
3. If a quotation in `src/data/quotes.ts` comes from one of these works, copy its new wording. At most one new line for the whole batch.

## 3. Publish

If part of the batch is not approved, it stays unpublished in the same pull request, and the queue still lists it. Tick a batch in `TASKS.md` only when its last work is approved.

`bun run qs dump`, then steps 3 and 5 to 7 of the "Unattended workflow" in `CLAUDE.md` (check, pull request, wait, merge). In the checklist of the pull request, the owner's approval stands in place of the review and the verification. Look at one page of the batch at phone width before the merge.

End with: what is published, what is not and why, the rule that was added (if any), and `/translate-batch` in a new session for the next works.
