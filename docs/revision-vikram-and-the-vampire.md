# Revision report: Vikram and the Vampire (Burton, 1870)

Source: Project Gutenberg #2400, Richard F. Burton, *Vikram and the Vampire, or Tales of Hindu Devilry* (Isabel Burton's 1893 edition, with the 1870 introduction and Burton's own notes). Translated in full: prefaces, introduction, the frame story, all eleven tales, the conclusion and all 197 footnotes.

## Status

**The fresh-session revision is complete.** The first pass (PR 36) read about 40% of the text; this follow-up pass read the rest against the English.

### Mechanical checks (whole book)

- Paragraph count per chapter equals the English (chapters 1 and 2 differ by headings; chapter 12 has one added title line to carry footnote 168).
- Arabic/English length ratio 0.64 to 0.70 everywhere: no clipped chapter, no omission found in either pass.
- All 197 footnotes have a marker and a definition in the same chapter; the build renders them.
- No ڤ/پ; unified names («الجوغي», «دارما دهواج», «شجرة السيريس», «جواهر العلم التسع»).

### First pass (PR 36): chapters 5 to 8 and parts of 3 and 4

About 70 fixes: garbled word order, wrong verbs, gender and number slips, the sires-tree, one failed idiom.

### Second pass (this PR): chapters 1, 2, 3 (rest), 4 (rest), 9 to 14

About 290 further fixes, roughly one per two to three paragraphs, higher than first estimated. Main kinds:

- Wrong terms (for example «rhetorical lines» in several places, "ring-tailed", "meat of colocynth" as «لبّ الحنظل», the minister/pradhan term unified as «الوزير», «الجوسق الصيفي» for summer-house, «السيدة» instead of «الليدي»).
- Sentences with scrambled word order, and calqued idioms.
- Gender, number and dual agreement slips.
- Speech nested inside « » changed to ‹ ›.
- A few mistranslated numerals and phrases in the Muldev and Shashi lines of chapter 11.

No omissions were found. Chapters 2, 4, 7 and 13 now carry a short chapter note saying the period attitudes are Burton's and his time's, not the translator's.

## Judgment calls

- **Edition.** Gutenberg #2400 is the 1893 edition (11 tales) with Burton's footnotes and Isabel Burton's preface. All of it is translated, footnotes included, as end-of-chapter notes.
- **Structure.** 14 files: 1 prefaces, 2 introduction and frame story, 3 to 13 the eleven tales, 14 conclusion.
- **Footnote 79 (garbled Sanskrit in Gutenberg).** Translated what is legible and said in the note that the Sanskrit words are unreadable in the English text. Footnote 171's marker is garbled in the Gutenberg text ("[17l]"); the note was restored from the footnote block.
- **Burton's attitudes.** Story 11 (the "white Pariahs") is Burton's satire of the British, but it also contains his period views on women. The Tantric rite in story 2, the descriptions of sati, crucifixion and human sacrifice, and the thieves' cant in story 5 (English flash slang, rendered as Arabic cant with the phrases glossed in notes) are translated as written. Chapter notes were added to chapters 2, 4, 7 and 13.
- **Names.** Added to glossary.md in a new Vikram section.
- **Images.** The Gutenberg text has no illustrations, so there is nothing to add under docs/images.md.
