# Frankenstein: translation plan

Source: Project Gutenberg #84, the **1831 revised edition** (Gutenberg's #84 is the 1831 text, not the 1818 first edition; the book was first published in 1818). Mary Shelley died 1851, public domain. This text has no Milton motto and no author's introduction. Egypt Article 183 check is still pending project-wide.

Format: `kind: 'book'`, files `src/content/chapters/frankenstein/chapter-NN.md` (front matter `title`, `order`, optional `note`), served at `/books/frankenstein/chapter-NN/`. The four opening letters get their own files so the numbering stays simple.

**One pull request for the whole novel** (Bishoy's rule for novels): all 28 files, the glossary section and the revision report go on one branch and one PR.

Images: none. The Gutenberg #84 text has no illustrations, so `docs/images.md` has nothing to apply.

| File | Title |
|---|---|
| 01 | الرسالة الأولى (Letter 1) |
| 02 | الرسالة الثانية |
| 03 | الرسالة الثالثة |
| 04 | الرسالة الرابعة |
| 05–28 | الفصل الأول … الفصل الرابع والعشرون (Chapters 1–24) |

Style decisions:
- Plain, literary MSA for all three narrators (Walton, Victor, the creature); the creature's voice is as eloquent as Victor's, as in the original.
- Walton's letters keep date line, place, salutation and signature; letters inside the story are block quotes.
- Verse quotations (Coleridge, Wordsworth, Shelley) are block-quote lines with the bracketed attribution kept.
- Measurements and dates as in the source, Western digits, month names مايو، يونيو…
- Names and terms: `glossary.md`, Frankenstein section.

Workflow: draft all files, then a fresh-session revision against the English (completeness, accuracy, glossary, readability), with the report in `docs/revision-frankenstein.md`, then merge.
