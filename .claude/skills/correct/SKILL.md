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

1. Work on a new branch `text/correct-<slug>` from an up-to-date `main`. If the work waits unpublished on an open `text/` branch, go on there. Use a worktree of your own if another session works in this folder. `git status` must be clean.
2. For each remark, find the paragraph (`qs chapter show`) and its original (`qs source show`; `qs source fetch <slug>` if it is not there). Rewrite the sentence from its meaning, at the level in `tools/translate/prompts.ts`, and do not only exchange a word.
3. Look for the same fault in the rest of the work, and in the works published with it, and correct it there.
4. For each changed chapter: `qs chapter get <slug> <n>` into a file in the scratchpad, edit it there, `qs chapter put <slug> <n> --file <file>`, `qs align <slug> <n> --save`.

## 2. Make sure that it does not come back

Every reported mistake gets exactly one outcome. Take the first that fits:

1. **An automatic check**, when a program can find the fault without judging the meaning: add it to `tools/checks/` with a test, raise the version of that check, and run it on all works (`bun run qs check --all --only <name> --no-links`), or the published ones leave the site.
2. **A line in the translation prompt** (`tools/translate/prompts.ts`), when it is a rule for every translation: one short line, so that later batches have it from the start.
3. **A glossary entry** (`qs glossary add` or `set`), when it is a name or a term.
4. **Only this sentence**, with the reason why nothing else would have prevented it.

Then look for the same fault in all published works (search in `data/works/*/chapter-*.md`, or run the new check), and correct it there too. More than about ten places, or a fault that needs judgement in each: correct the reported work now and add a task for the rest to `TASKS.md`.

## 3. Compare and approve

1. `bun run qs check <slug>` for each work, with its links.
2. For each changed chapter: `bun run qs correction <slug> <n>`. It shows every changed paragraph before and after, and separate calls without tools compare only those with the original. Read what it shows: nothing else may have changed.
3. A critical or major remark: correct the paragraph from its original, save, align, check, and compare again. A remark of the kind "reader" does not block, but simplify the sentence if it is right. If a serious remark is wrong, or still there after 3 tries, do not publish that work, and report it. If the remark is against the very words that the owner asked for, the owner's word counts: approve without `--correction`, and say so in the reason.
4. `bun run qs approve <slug> --correction --title <its Arabic title> --reason <the owner's remark, its date, and what was changed for it>`. A changed text needs this again, also when it was published before.
5. A work that was never approved, or whose approval was taken back, needs the check of the whole chapter instead: step 5 of `.claude/skills/translate/SKILL.md`.
6. If a quotation in `src/data/quotes.ts` comes from one of these works, copy its new wording.

## 4. Publish

Commit as `correct: <slugs>`, then steps 3 and 5 to 7 of the "Unattended workflow" in `CLAUDE.md` (check, pull request, wait, merge). The pull request lists each reported mistake with its outcome from step 2, and the other places where the same fault was found. When the last work of a batch is approved, remove its row from `TASKS.md`.

End with each changed sentence, before and after, the other places that were corrected, and the outcome of each mistake from step 2.
