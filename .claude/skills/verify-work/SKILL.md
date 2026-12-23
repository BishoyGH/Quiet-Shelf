---
name: verify-work
description: Verify a reviewed work against its original with a random sample, then check the findings (session B of the revision mechanism).
argument-hint: <slug> [chapter]
disable-model-invocation: true
---

# Verify a work: $ARGUMENTS

You are session B of the "Revision mechanism" in `TASKS.md`. You did not draft, change or review this chapter. Judge the text with fresh eyes, then check the reviewer's fixes. You do not edit the text: a chapter you change cannot be approved by you.

Do the work yourself in this session, not in subagents. Use the Bash tool for `qs`: Windows PowerShell 5.1 damages Arabic in pipes.

## Blind until the sample is done

Until step 2 is finished, do not open the findings or the review's report. That means no `data/dump/works/<slug>/work.json`, no `qs note list` without `--kind style`, no database queries on `findings`, no `git log`, `git show` or `git diff` of the revision, and no pull request text. If you saw them by accident, tell the user and stop: a fresh session is needed.

## 1. Prepare

1. `bun run qs work show <slug>`: the metadata and sources. The chapters are the files `data/dump/works/<slug>/chapter-NN.md` (list the names only). Without a chapter argument, take the first chapter that `verify start` accepts.
2. `bun run qs source status <slug>`. If the text is missing, `bun run qs source fetch <slug>`.
3. `bun run qs note list <slug> --kind style`: the decisions on voice and forms of address.
4. `bun run qs check <slug>`.
5. `bun run qs verify start <slug> <n> --model <your model ID>`. It picks the sample and prints the Arabic with the numbers of the matching source paragraphs. If it refuses, tell the user why and stop.

## 2. Compare the sample

For each paragraph of the sample, read the source with `bun run qs source show <slug> --from N --to N`, and enough around it to follow the sense. Compare word by word: completeness, meaning, speaker, tense, names (`bun run qs glossary find <text> --work <slug>`), simple MSA without dialect, grammar, quotation marks. The original is the authority, not an English relay.

Also judge what `start` printed about the alignment: that the source range holds the whole chapter, and that each decision made by hand hides no omission.

Record each problem now, before you see the earlier findings:

```sh
bun run qs verify finding <slug> <n> --paragraph N --category <c> --severity <s> --source-quote "..." --before "..." --reason "..."
```

- Categories: omission, addition, meaning, name, register, dialect, grammar, readability, bug.
- `critical`: missing or invented passage, reversed meaning, wrong speaker. `major`: wrong meaning, name or tense, dialect, garbled sentence, broken page. `minor`: awkward phrase, calque, punctuation. Do not lower a severity to let the chapter pass.

Then `bun run qs verify sample <slug> <n> --paragraphs <the sample>`. It shows the earlier findings.

## 3. Check the fixes

For every critical and major finding, compare the source, the text as it is now (`bun run qs chapter show <slug> <n> --from N --to N`) and the reason given:

- If the fix is wrong or missing, or it was rejected without a good reason, reopen it: `bun run qs verify finding <slug> <n> --id <id> --status open --reason "..."`.
- If a finding of your own was a mistake, reject it with `--status rejected --reason "..."`.

Look for a pattern too: if one error was fixed in one place, search the chapter for the same error elsewhere.

## 4. Finish

- **Passed**, only when no critical or major finding is open: `bun run qs verify finish <slug> <n> --verdict passed --score accuracy=N --score completeness=N --score msa=N --score readability=N --score glossary=N`.
- **Failed**, when one is open: the same with `--verdict failed`. The chapter goes back to a new reviewer and a new verifier. Do not fix it yourself.

Then:

1. Add a short report: `bun run qs note add --kind report --work <slug> --heading "Verification of chapter <n>, <date>" --file <file>`.
2. `bun run qs dump` and commit `data/dump/` on the branch of the revision as `revise: <slug>`. Tick a batch in `TASKS.md` only if its "Done when" is true.
3. Tell the user the state that `finish` printed, what you found, and what comes next.
