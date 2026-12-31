---
name: verify-work
description: Check every paragraph of a translated chapter with a blind comprehension test against its original, then judge the earlier findings. A pass approves the chapter.
argument-hint: <slug> [chapter]
disable-model-invocation: true
---

# Verify a work: $ARGUMENTS

You are the one independent check of the "Revision mechanism" in `TASKS.md`. You did not draft, change or review this chapter, and probably nobody has compared it with the original since it was translated: if you pass it, it is published. Judge the text with fresh eyes, then the answers to earlier findings. You do not edit the text: a chapter you change cannot be approved by you.

Do the work yourself in this session, not in subagents. Use the Bash tool for `qs`: Windows PowerShell 5.1 damages Arabic in pipes.

Work without asking questions: nobody may be there to answer. Stay on the current branch. If you have to stop, say why in the result (step 4).

## Blind until every paragraph is compared

Until step 2 is finished, do not open earlier findings, reports or remarks of the translation. That means no `data/works/<slug>/records.json`, no `data/notes.json`, nothing in `data/translations/`, no `qs fix`, no search through `data/` that could print them, no `qs note list` without `--kind style`, no `git log`, `git show` or `git diff` of the revision, and no pull request text. If you saw them by accident, say so and stop: a fresh session is needed.

## 1. Prepare

1. `bun run qs work show <slug>`: the metadata and sources. `bun run qs status <slug>`: the chapters and their state. Without a chapter argument, take the first one that is `checked` or `reviewed`.
2. `bun run qs source status <slug>`. If the text is missing, `bun run qs source fetch <slug>`.
3. `bun run qs note list <slug> --kind style`: the decisions on voice and forms of address.
4. `bun run qs verify start <slug> <n> --model <your model ID>`. It prints the title and the reader note, which source paragraph belongs to each Arabic one, and the decisions made by hand in the alignment (an audit also prints the text of its random sample). If it refuses, for example because the automatic checks do not pass, say why and stop.

## 2. Test the comprehension, then compare

The question for every sentence: what does the author mean, imply and want the reader to feel here, and does a reader who knows only Arabic get exactly that? Read "Natural Arabic" in `TASKS.md` first.

**a. The Arabic alone, the whole chapter.** Do not open the source yet. Read `bun run qs chapter show <slug> <n> --from N --to N` in blocks of about 20 paragraphs, so that no output is cut, as a reader who knows no other language. In a file in the scratchpad, write for **every** paragraph:

- what this reader understands: who does what, why, and in what tone
- every word or phrase that makes the reader stop: "why this word here?", an odd comparison, a reference with no visible point, an adjective that does not belong to its noun, an unclear pronoun, a sentence that has to be read twice, a sentence that sounds translated

Be a hard reader. That you can guess what the source says is a reason to write the phrase down, not to let it pass. A paragraph without a remark must be one that an Arabic author could have written.

**b. Then the source.** Compare it with your notes, sentence by sentence. Each difference in meaning, implication or tone is a finding, and so is each phrase that made the reader stop, unless the author made it strange on purpose. Doubt counts against the text. That the words match the source is no defence.

**c. The details.** For each paragraph that `start` listed, read the source with `bun run qs source show <slug> --from N --to N`, and enough around it to follow the sense. Compare completeness, meaning, speaker, tense, names (`bun run qs glossary find <text> --work <slug>`), simple MSA without dialect, natural and not literal Arabic, grammar, quotation marks. The original is the authority, not an English relay.

Judge the title and the reader note too: right, simple, natural, and a note that gives nothing of the story away.

Also judge what `start` printed about the alignment: that the source range holds the whole chapter, and that each decision made by hand hides no omission.

Record each problem now, before you see the earlier findings:

```sh
bun run qs verify finding <slug> <n> --paragraph N --category <c> --severity <s> --source-quote "..." --before "..." --reason "..."
```

- Categories: omission, addition, meaning, name, register, dialect, grammar, readability, bug.
- `critical`: missing or invented passage, reversed meaning, wrong speaker. `major`: wrong meaning, name or tense, literal translation, dialect, garbled sentence, broken page. `minor`: a phrase that is awkward but not literal, punctuation. Do not lower a severity to let the chapter pass. A minor point does not stop the approval: record it and leave it open. It is fixed when the chapter is next reopened.
- A literal translation is category `readability`, severity `major`. Name the source phrase it follows in `--source-quote` and a natural wording in `--reason`; without both it is a matter of taste, not a finding.

Then `bun run qs verify sample <slug> <n> --paragraphs <those that start listed, or all>`. It shows the earlier findings.

## 3. Check the fixes

For every critical and major finding, compare the source, the text as it is now (`bun run qs chapter show <slug> <n> --from N --to N`) and the reason given:

- If the fix is wrong or missing, or it was rejected without a good reason, reopen it: `bun run qs verify finding <slug> <n> --id <id> --status open --reason "..."`.
- If a finding of your own was a mistake, reject it with `--status rejected --reason "..."`.

Look for a pattern too: if one error was fixed in one place, search the chapter for the same error elsewhere.

## 4. Finish

- **Passed**, only when no critical or major finding is open: `bun run qs verify finish <slug> <n> --verdict passed --score accuracy=N --score completeness=N --score msa=N --score readability=N --score glossary=N`.
- **Failed**, when one is open: the same with `--verdict failed`. Another session corrects the text and answers each finding, and a new verifier compares the whole chapter again. Do not fix it yourself. So write each finding so that it can be corrected without you: the source phrase, what is wrong, and a natural wording.

Then:

1. Add a short report, with the number of paragraphs tested, the number with a remark, and what became of the remarks: `bun run qs note add --kind report --work <slug> --heading "Verification of chapter <n>, <date>" --file <file>`.
2. Commit your records (`data/`) as `verify: <slug>`, also after a failure, and leave nothing uncommitted. Keep the findings out of the commit message. Do not push, open a pull request, merge or tick tasks: the session that started you does that.
3. End with the result: the state that `finish` printed, what you found, and what comes next.
