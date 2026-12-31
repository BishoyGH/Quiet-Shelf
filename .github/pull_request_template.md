## What and why

<!-- One or two sentences. Name the task in TASKS.md, and remove it there if its "Done when" is true. -->

Keep the checklist that applies and delete the other.

## Code

- [ ] `bun run check` and `bun run build` pass
- [ ] The code was reviewed
- [ ] URLs, `qs-*` localStorage keys and the offline manifest format are unchanged, or the change is explained
- [ ] If shared page markup changed: readers with a downloaded library will be offered all of it again
- [ ] `CLAUDE.md` is still correct

## Text

- [ ] Compared with the source recorded for the work
- [ ] Every chapter passed `bun run session verify`, by a session that had no part in the text, or the owner approved exactly this text (`qs approve`), or it is a correction (below), or the work stays unpublished
- [ ] Simple Modern Standard Arabic throughout, no dialect
- [ ] Names and terms follow the glossary (`qs glossary find`); new ones are added with `qs glossary add`
- [ ] Bible quotations match Van Dyck and are recorded (`qs quote add`)
- [ ] A correction: each changed paragraph passed `qs correction`, and each reported mistake has its outcome here (check, prompt, glossary, or only this sentence and why), with the other places where it was found
