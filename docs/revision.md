# How a text is made right

The rules for every translation, its check, its corrections and its audit. The commands are in `docs/qs.md`, and the skills (`/translate`, `/correct`, `/verify-work`, `/review-work`, `/audit-work`) guide a session through them.

Each chapter moves through these states. The state is always calculated from stored records, never typed by hand.

| State | Meaning |
|---|---|
| draft | Translated; automatic checks not yet passing |
| checked | Automatic checks pass for the current text |
| reviewed | Only when the owner asked for a full review: a session compared and corrected every paragraph, and no critical or major finding is open |
| approved | A session that had no part in the text verified every paragraph of exactly this text against exactly this source, or the owner approved it |

## Natural Arabic

Translate the meaning in its context: who speaks, to whom, in what mood, and what came before. Then write the sentence as an Arabic author would. Keep every idea, every image and the author's tone; add, cut and explain nothing.

**The question for every sentence:** what does the author mean, imply and want the reader to feel here, and does a reader who knows only Arabic get exactly that?

- **Doubt counts against the text.** A sentence passes only if the answer is a clear yes. That each word matches the source is no defence, and neither is correct grammar.
- **Rewrite the sentence, do not patch a word.** Start from its meaning in the scene, not from the old Arabic. A word exchanged for a closer dictionary word can leave the sentence as foreign as it was.
- **Every odd word needs a reason that the Arabic reader can see.** If the reader would ask "why this word here?" and only the source language answers, the sentence fails.

A translation is **literal** when its wording or structure follows the source language and an Arabic author would not write it. Typical cases:

- an idiom translated word for word («أخذ إجازته» for "he took his leave"; Arabic says «استأذن وانصرف»)
- a dictionary sense that is wrong in this context
- the word order of the source, or strings of «كان هناك» and «بشكل…»
- a noun phrase where Arabic uses a verb («كان لديه شعور بالخوف» for "he had a feeling of fear"; Arabic says «أحسّ بالخوف»)
- pronouns and passives that Arabic does not need
- a cultural, religious or historical reference used as a figure of speech, whose association an Arabic reader does not have («شجاعة هولندية» for "Dutch courage", which is the courage of a drunk man). Say what the author means by it
- irony or humour that is lost, or a tone that does not fit the speaker
- a connector or pronoun whose reference is unclear, and a word that first reads as another word

Not literal: repetition or strangeness that the author intended, an image of the author's that works in Arabic, the phrase that says a character speaks brokenly ("Language" under Decisions in `TASKS.md`), Van Dyck quotations, glossary forms, and real things under their own names (a person, a place, a religious order, a myth that the story tells). A wording that a `style` note records as the owner's choice stays.

A finding of literal translation names the source phrase that was followed and gives a natural wording. Without both it is a matter of taste, not a finding.

## 1. Sources

Every work has one `original` source. A work translated through another language also has a `relay` source (for example, Garnett's English for Chekhov). Each records URL, edition, language, rights note and text hash.

- Use public-domain text. It may come from a modern scholarly edition that reprints it, but do not copy that edition's notes, variants, introductions or commentary.
- Where it is known, use the edition the translator worked from, because authors often revised their stories. Record the choice.
- If the relay is abridged or rearranged, the missing original text has to be translated. That is a translation task, not a revision.

## 2. Alignment

Arabic paragraphs are matched to the original, and to the relay if there is one. Splits and merges are allowed. A paragraph with no match needs a written reason.

## 3. Review, only when the owner asks for it (session A)

A fresh session that did not draft the text:

1. Reads the glossary entries for the work and the open points in its notes (`qs note list <slug>`).
2. Compares **every** paragraph with the **original**, sentence by sentence, using the relay only to help with difficult places: first what the sentence means in the scene, then whether the Arabic gives an Arabic reader the same ("Natural Arabic" above).
3. Reads the whole chapter again in Arabic only, as a reader would, and marks each sentence that sounds translated or whose point is unclear. Then goes back to the original and rewrites it without losing meaning.
4. Does the bug-fix pass below.
5. Records each problem as a finding, then fixes it.

A finding holds: paragraph, source quote, Arabic before and after, category, severity and status (open, fixed, or rejected with a reason).

| Severity | Examples | Blocks approval |
|---|---|---|
| critical | Missing or invented passage; meaning reversed; wrong speaker | Yes |
| major | Wrong meaning, name or tense; literal translation; dialect; garbled sentence; broken page | Yes |
| minor | A phrase that is awkward but not literal; punctuation | No, but fix it or give a reason |

Categories: omission, addition, meaning, name, register, dialect, grammar, readability, bug.

## 4. Bug-fix pass

Part of every review, for every work:

- **Text:** typos, doubled or scrambled words, agreement, punctuation and nested quotes, names spelled differently between chapters or related works.
- **Structure:** section breaks, Markdown, footnotes, verse layout, chapter titles and order.
- **Page:** how the chapter looks in the reader on phone and desktop, reader notes.
- **Metadata:** title, author, year, genres, blurb, and a source link that opens the exact text used.

A fault in the site code goes to "Known bugs" in `TASKS.md`. What becomes of a mistake is under "Corrections" below.

## 5. The independent check: verification (session B)

Every new text gets it, also without a review (owner decision, 2026-12-31). A fresh session that did not draft, change, align or review the text, nor answer a finding about it:

1. **First**, without opening any earlier finding, report or remark, does a blind comprehension test of the whole chapter: reads only the Arabic and writes down for each paragraph what an Arabic reader understands, and every word whose purpose is unclear. Only then reads the original and compares **every** paragraph with those notes, sentence by sentence. Each difference and each unclear place is a finding.
2. Then checks every critical and major finding and its fix.
3. Approves, or records new findings.

If session B finds a critical or major problem, the check has failed. The session that translated the work corrects the text, or keeps it with a reason, and answers each finding (`qs fix`). Then a **new** session compares the whole chapter again and judges the answers. After 3 failures the work stays unpublished and the owner is told. B never edits the text. Minor points that B finds stay open and do not cancel the approval: they are fixed when the chapter is next reopened for another reason (owner decision, 2026-12-23).

## 6. Approval

A chapter is approved only if all of these are true for the **current** Arabic hash and original-source hash:

- The automatic checks pass.
- No critical or major finding is open.
- A verification of 100% of the paragraphs passed, by a session that had no part in the text or in the answers to its findings, and that started after the last failure.

The owner's own approval of a text can take the place of the verification: `qs approve <slug> --title <its Arabic title> --reason <text>`, only on the owner's word about this text. The checks must still pass, no critical or major finding may be open, and a failed audit takes it back like any other approval. What was approved under the standing approval of 2026-12-29 stays approved for exactly its text.

Changing one word of the Arabic, or the source, cancels the approval. Scores from 1 to 5 (accuracy, completeness, MSA, readability, glossary) are kept to show trends. They do not decide anything.

## 7. Audit

Every week, 5 random published works (`qs audit` picks them) are re-read blind, each chapter in a fresh session that had no part in it, with the comprehension test of a verification on the whole chapter and a random sample of the paragraphs for word-level accuracy: at least 20%, never fewer than 10 (`qs audit start`). A critical or major finding reopens that work and every work in the same batch.

## 8. Corrections

A reported mistake in a published text is corrected with `/correct` (owner decision, 2026-12-31):

- Only the changed paragraphs are compared with the original again, by calls that did not make the change (`qs correction`). A critical or major remark blocks publishing.
- Every reported mistake gets one outcome, so that it does not come back: an automatic check with a test, a line in the translation prompt, a glossary entry, or "only this sentence" with the reason. The pull request says which.
- The same fault is looked for in all published works.

## What was learned

- **Sessions.** A process that Claude Code runs reads the ID of its session from `CLAUDE_CODE_SESSION_ID`. A subagent has the same ID as the session that started it, so the records cannot tell them apart: a check runs in a session of its own (`bun run session`), never in a subagent. This prevents mistakes, not deliberate cheating.
- **Level of the language.** In three blind comparisons of 10 passages each (2026-12-24), new translations in a richer style were preferred only 6 or 7 times of 10. Simple phrasing is what the owner found easy to read, and it is the rule since.
- **Model.** Of 24 errors planted in 5 chapters, Opus found 22, Haiku 20 (with 11 wrong remarks) and Sonnet 17. A cheaper model for a check is not worth it.
- **Checking words is not enough.** «أشدّ الخبث اليسوعي» for "the most Jesuitical malice", said of a dog, passed two reviews, a verification and an audit that asked whether the words match. Since then every check asks what a reader understands in the scene, for every paragraph and not a sample.
- **Omissions.** The aligner finds about 95% of the long paragraphs that are missing and 80% of the short ones, and never a sentence missing inside a paragraph. That is for the check to find.
- **Translations through another language.** The English versions of Gogol, Andersen and The Phantom of the Opera cut or change the original. Compare with the original only.
- **The check finds what the translation misses.** The first work under the one-check rule was `agafya` (Russian, 3,107 words, 2026-12-31). Its translation took 8.3 minutes and $1.70 at list price, with nothing open in its own report. Two checks then failed, each with one major fault: a dialect idiom («على الحديدة») and a Russian exclamation translated word for word («قل لي بالله» for «скажи на милость»). The second was there during the first check, which did not see it, so one check does not find everything. The third passed. Each check took under 6 minutes and cost $1.40 to $1.86.
