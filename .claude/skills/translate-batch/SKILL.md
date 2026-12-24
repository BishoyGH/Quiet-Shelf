---
name: translate-batch
description: Translate the next works of the queue with `qs draft` and get them ready for the owner to read. Use when the owner asks to translate a batch or named works.
argument-hint: "[slug ...]"
model: sonnet
---

# Translate a batch: $ARGUMENTS

`qs draft` does the translation with Opus, in calls of its own. This session only prepares and tidies up, so a smaller model is enough for it. Do not translate or polish the text yourself.

## 1. Choose

Without slugs above: run `bun run --silent qs queue`, take the first 5 that are waiting, and run `bun run --silent qs draft <slugs> --plan`. Show the owner a short list (Arabic title, author, words, estimated cost, and the total), give the exact command `/translate-batch <slugs>`, and stop. With slugs, the owner has chosen: go on without asking.

## 2. Prepare

1. `git status` must be clean. Update `main`, run `bun run db:reset` if `bun run qs dump --check` finds a difference, and make the branch `text/<first slug>`. If it exists already, go on there.
2. `bun run --silent qs draft <slugs> --plan`. The translator uses these names exactly as they are, and they come from the old translations. Correct a name only if it is wrong, hard to read, or spelled in two ways, with `bun run qs glossary set <id> --arabic <name>`; use the usual Arabic form of a well-known name. A work with several chapters: translate chapter 1 first (`--chapter 1`), and add its new names with `qs glossary add` before the rest.
3. Commit a change to the glossary (`bun run qs dump` first).

## 3. Translate

`bun run --silent qs draft <slugs>`, in the background, and wait for it to end without looking in between. About 2 minutes for a short story, much longer for a book. If it stopped (a plan limit, a busy website), run the same command again later: nothing that was paid for is lost. If the owner ran it in a terminal, it answers "nothing to translate" and shows the report.

## 4. Settle the report

Only what the report names. Look at the paragraphs concerned (`qs chapter show <slug> <n> --from N --to N`, and `qs source show <slug>` with the same options), not at the whole text.

- **A glossary term that is not in the text:** if the word in the text is right, change the glossary to it.
- **A name in two spellings:** one form, in the text and in the glossary.
- **A heading with its old wording:** write it again simply, from the original.
- **A footnote:** the outline (`qs chapter outline <slug> <n>`) keeps only its place. Translate it from the original with the work, in the same simple Arabic.
- **A reader note:** one or two short sentences, only when the reader needs it, written from the new text (`qs chapter put ... --note <text>`). What the report says about it is a hint, never the wording. A note of the old translation must not stay (`--note ""`).
- **A title:** simple and natural, the same on the work and on a story's only chapter (`qs work set <slug> --title`, `--title` of `chapter put`).
- **Not part of the work:** a magazine's teaser line or the author's line at the top. Remove it.
- **An exception** (`qs allow add`), only when the text is right as it is.

To change a text: `qs chapter get <slug> <n>` into a file in the scratchpad, edit it there, `qs chapter put <slug> <n> --file <file>`, then `qs align <slug> <n> --save` and `qs check <slug> --no-links`. If a sentence needs more than a word, leave it and list it for the owner: `/publish-batch` rewrites it.

## 5. Hand over

1. `bun run qs status <slug>` must say `checked` for every chapter. If it does not, say which and why.
2. `bun run qs dump`, then commit as `translate: <slugs>`. Push the branch as a backup. No pull request and no merge: the owner has not read the texts.
3. Tell the owner, in their language and in a few lines: the titles, the cost, what is still open, and how to read: `bun run dev`, then `http://localhost:4321/stories/<slug>/` (a book: `/books/<slug>/`). Ask for the sentences that were not clear at the first reading. Then: a new session with `/publish-batch` and their remarks.
