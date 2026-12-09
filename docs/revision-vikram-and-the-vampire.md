# Revision report: Vikram and the Vampire (Burton, 1870)

Source: Project Gutenberg #2400, Richard F. Burton, *Vikram and the Vampire, or Tales of Hindu Devilry* (Isabel Burton's 1893 edition, with the 1870 introduction and Burton's own notes). Translated in full: prefaces, introduction, the frame story, all eleven tales, the conclusion and all 197 footnotes.

## Status

**The fresh-session revision is only partly done. This PR is a draft for that reason.**

### What was checked mechanically (whole book)

- Paragraph count per chapter equals the English (chapters 1 and 2 differ by their headings; chapter 12 has one added title line to carry footnote 168).
- Arabic/English word-length ratio per chapter is 0.64 to 0.70 everywhere, so no chapter is clipped and no passage was skipped.
- Every one of the 197 footnotes has a marker and a definition in the same chapter; the build renders them (193 pages, file-count check passes).
- No Latin text left, no doubled words that are errors, « » balance checked (open quotes that continue over several paragraphs are intentional).
- Spelling unified: no ڤ/پ (the repo does not use them), «الجوغي», «دارما دهواج», «شجرة السيريس» (Burton's "sires-tree" is the sirisa tree, not "ancestors"), «رافانا».

### What was read against the English (about 40% of the text)

- Chapters 5, 6 and 8 (third, fourth and sixth tales): read in full.
- Chapter 7 (fifth tale, with the thieves' slang): read in full.
- Chapter 3 (first tale): paragraphs 0 to 79 of 154.
- Chapter 4 (second tale): paragraphs 0 to 24, 52 to 55 and 140 to 149 of 150. This includes the Tantric passage and the «بنغالا راني» line.

About 70 fixes were made in that part: garbled sentences from word-by-word order (for example "بلغ به سريعًا من الإتقان بحيث"), wrong or unclear verbs (فأجثى for "made kneel"), gender and number slips (اطمأنّ for plural women, «بكلمات حنون»), a few mistranslated terms (the sires-tree, "grunt" as sigh), and one failed idiom ("until he gave them pensions" read as "حتى منحهم").

### Not yet read against the English

Chapters 1 and 2 (prefaces and introduction with the frame story), the rest of chapters 3 and 4, and all of chapters 9, 10, 11, 12, 13 and 14. The fix rate in the parts that were read is roughly one error per five paragraphs, so a fresh read of the rest should be expected to find about as many. Chapters 10 to 14 were written last and were only checked while writing.

## Judgment calls

- **Edition.** Gutenberg #2400 is the 1893 edition (11 tales) with Burton's footnotes and Isabel Burton's preface. All of it is translated, footnotes included, as end-of-chapter notes.
- **Structure.** 14 files: 1 prefaces, 2 introduction and frame story, 3 to 13 the eleven tales, 14 conclusion.
- **Footnote 79 (garbled Sanskrit in Gutenberg).** Translated what is legible and said in the note that the Sanskrit words are unreadable in the English text. Footnote 171's marker is garbled in the Gutenberg text ("[17l]"); the note was restored from the footnote block.
- **Burton's attitudes.** Story 11 (the "white Pariahs") is Burton's satire of the British, but it also contains his period views on women. The Tantric rite in story 2, the descriptions of sati, crucifixion and human sacrifice, and the thieves' cant in story 5 (English flash slang, rendered as Arabic cant with the phrases glossed in notes) are translated as written. Chapter notes for period attitudes are still to be added after the full read.
- **Names.** Added to glossary.md in a new Vikram section.
- **Images.** The Gutenberg text has no illustrations, so there is nothing to add under docs/images.md.
