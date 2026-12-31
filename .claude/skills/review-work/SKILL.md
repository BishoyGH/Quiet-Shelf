---
name: review-work
description: Review a translated work line by line against its original and correct it, when the owner asks for a full review (the check that approves it comes after).
argument-hint: <slug> [chapter]
disable-model-invocation: true
---

# Review a work: $ARGUMENTS

The owner asked for a full review ("Revision mechanism" in `TASKS.md`). Compare every paragraph of the chapter with the original, record each problem, fix it, and finish the review. A later session verifies it; you never do.

Do the work yourself in this session. A subagent has the same session ID as its parent, so the records cannot tell them apart.

Use the Bash tool for `qs`: Windows PowerShell 5.1 damages Arabic in pipes and redirects. Keep temporary files in the scratchpad.

Work without asking questions: nobody may be there to answer. If you have to stop, commit what is done and say why in the result (step 5).

## 1. Prepare

1. `git status` must be clean. Stay on the current branch if it is a `revise/` branch; otherwise work on `revise/<slug>`.
2. `bun run qs work show <slug>`: the metadata and sources. `bun run qs status <slug>`: the chapters and their state. Without a chapter argument, take the first one that is `draft` or `checked`. A session covers about 6,500 Arabic words; for a long work, do whole chapters and stop there.
3. `bun run qs source status <slug>`. If the text is missing, `bun run qs source fetch <slug>` (and `--role relay` if there is a relay). If the source changed, stop and say so.
4. `bun run qs note list <slug>`: style decisions, open points and old reports. An old report is a list of weak points, never an approval.
5. `bun run qs check <slug>`. A failure must be settled before the review can pass.
6. `bun run qs review start <slug> <n> --model <your model ID>`. If it refuses because this session drafted or changed the chapter, stop: a fresh session is needed. Note the source range it prints, and judge each decision made by hand in the alignment.

## 2. Compare every paragraph

Read both sides in matching blocks of about 20 paragraphs, one block at a time, until the end:

- `bun run qs source show <slug> --from N --to N` (add `--role relay` only for a difficult place)
- `bun run qs chapter show <slug> <n> --from N --to N`

Work through each block in this order:

1. **Source first.** For each sentence, settle what it means in the scene: what the author says, implies and wants the reader to feel, and in what tone.
2. **Then the Arabic.** Does a reader who knows only Arabic get exactly that? Doubt counts against the text: a sentence passes only if the answer is a clear yes. That the words match the source is no defence. Stop at every idiom, comparison, cultural or religious reference and unusual adjective, and ask why an Arabic reader would find it there.
3. **Rewrite** each sentence that fails, from its meaning and not from the old Arabic. Do not exchange one word for a closer dictionary word and leave the rest. Then read the paragraph again in Arabic only: the new sentence must pass the same question.

The original is the authority. If the work was translated through English, expect errors that the English made; the relay is only a helper. For each paragraph ask:

- **Complete:** is every sentence there, and nothing added? The aligner compares whole paragraphs, so a sentence missing inside one is yours to find.
- **Meaning:** who speaks, negation, tense, numbers, pronouns, idioms and irony. Judge each sentence in its context: who speaks, to whom, in what mood, and what came before.
- **Names and terms:** the glossary form (`bun run qs glossary find <text> --work <slug>`). Add new ones with `qs glossary add`.
- **Language:** simple Modern Standard Arabic, also in speech. No dialect or garbled sentences, and no literal translation ("Natural Arabic" in `TASKS.md`).
- **Bible quotations:** word for word from Van Dyck. A paraphrase stays in simple MSA.
- **Text:** typos, doubled words, agreement, punctuation, nested quotation marks.

Do not skim, sample or trust the checks in place of reading. If you cannot finish the chapter, use `--verdict failed` and say where you stopped.

### Then read the Arabic alone

After the comparison and its fixes (step 3), read the whole chapter once more with `qs chapter show` only, without the source, as an Arabic reader would. Mark every sentence that sounds translated or whose point is unclear: you can guess the words of the original behind it, an Arabic author would not write it so, or a reader would ask "why this word here?". Then go back to the source, record it and rewrite it from its meaning in context. Keep every idea, every image and the author's tone, and add nothing. Leave what the author made strange or repeated on purpose.

## 3. Record and fix

Record each problem when you find it, before you fix it:

```sh
bun run qs review finding <slug> <n> --paragraph N --category <c> --severity <s> --source-quote "..." --before "..."
```

- Categories: omission, addition, meaning, name, register, dialect, grammar, readability, bug.
- `critical`: missing or invented passage, reversed meaning, wrong speaker. `major`: wrong meaning, name or tense, literal translation, dialect, garbled sentence, broken page. `minor`: a phrase that is awkward but not literal, punctuation.
- A literal translation is category `readability`, severity `major`. Name the source phrase it follows in `--source-quote` and a natural wording in `--reason`; without both it is a matter of taste, not a finding.
- A missing passage of several paragraphs is a translation task: add it to `TASKS.md` and finish with `failed`.

Fix the text in one file, then save it:

```sh
bun run --silent qs chapter get <slug> <n> > <scratchpad>/chapter.md
bun run qs chapter put <slug> <n> --file <scratchpad>/chapter.md
```

Then close each finding with the words now in the text, or reject it if it was a mistake:

```sh
bun run qs review finding <slug> <n> --id <id> --status fixed --after "..."
bun run qs review finding <slug> <n> --id <id> --status rejected --reason "..."
```

Paragraph numbers move if you split or join paragraphs. Read each changed paragraph again in its place.

Minor points that an earlier verifier left open are listed as open findings (`review start`, or the last verification report): settle them too.

## 4. Structure, page and metadata

Do all of this before step 5: any edit after `finish`, even of one space, cancels the review, and a session can review a chapter only once.

- Section breaks, footnotes, verse, chapter title and order.
- The whole page in `bun run dev`, from the title to the last line, at phone (about 390 px) and desktop width: layout, pictures, alt text, captions and the reader note. Look for text shown as something else, such as a line in a grey code block because it starts with spaces. If you have no browser, say in the report that the page was not seen.
- Title, author, year, genres, blurb, and a source link that opens the exact text used.
- A fault in the site code goes to "Known bugs" in `TASKS.md`. A mistake that is likely to repeat should become an automatic check: search the catalogue for it and put it in the result.

## 5. Finish

1. After an edit, align again with the source range from step 1: `bun run qs align <slug> <n> --from N --to N --save` (a story with one chapter has the same range). Settle each gap it lists.
2. `bun run qs check <slug>`. Accept an exception with `qs allow add` only when the text is right as it is.
3. `bun run qs review finish <slug> <n> --verdict passed --paragraphs all --score accuracy=N --score completeness=N --score msa=N --score readability=N --score glossary=N`. `--paragraphs` is what you really compared.
4. Write a short report (what was compared, how many sentences were rewritten for their meaning in context, the main problems, doubts for the verifier) and add it: `bun run qs note add --kind report --work <slug> --heading "Review of chapter <n>, <date>" --file <file>`.
5. Commit the text, your records (`data/`) and any other file you changed, such as `TASKS.md`, as `revise: <slug>`, and leave nothing uncommitted. Keep the findings out of the commit message: the verifier must not see them before the sample. Do not push, open a pull request or merge: the session that started you does that.
6. End with the result: the state that `finish` printed, the number of findings by severity, whether the page was seen, and anything left open. `/verify-work <slug>` must run in a new session.
