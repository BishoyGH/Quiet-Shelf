# Revision report: الملك في الأصفر (The King in Yellow)

Source: Project Gutenberg #8492, Robert W. Chambers, *The King in Yellow* (1895). Chambers died in 1933: public domain. No illustrations in this edition, so `docs/images.md` does not apply.

## Structure

One book, 11 files in `src/content/chapters/the-king-in-yellow/`. `chapter-01` is the dedication and Cassilda's song from the play (الإهداء وأغنية كاسيلدا). Then one file per story in the English order: 2 The Repairer of Reputations (مصلح السمعات), 3 The Mask (القناع), 4 In the Court of the Dragon (في ساحة التنين), 5 The Yellow Sign (العلامة الصفراء), 6 The Demoiselle d'Ys (الآنسة إيس), 7 The Prophets' Paradise (فردوس الأنبياء), 8 The Street of the Four Winds, 9 The Street of the First Shell, 10 The Street of Our Lady of the Fields, 11 Rue Barrée. Only the first four stories touch the King in Yellow; the six that follow are Chambers's Paris studio stories, kept because they are part of the collection.

## Conventions

Speech in « », nested speech in ‹ ›. Verse and the play's quotations keep their line breaks (two trailing spaces). Epigraphs and songs in French or Latin stay in the original with an Arabic gloss underneath. Thomas in "The Yellow Sign" speaks light Levantine colloquial; Madame Marotte's broken English is rendered as marked Arabic with French words. Names are in `glossary.md`. Chapter `note` fields were added for the period racism in "The Repairer of Reputations" and for the siege context in "The Street of the First Shell".

## What was checked

- **Paragraph counts.** Every Arabic file has the same number of paragraphs as the English story (261, 115, 54, 170, 132, 52, 43, 379, 506, 195 for files 2 to 11; "Rue Barrée" 195 once the Gutenberg licence tail is excluded). Verse stanzas count as one paragraph, as in the English.
- **Length.** No paragraph of 25 English words or more falls under 0.45 or over 1.1 of its English length except verse and the French epigraphs (checked by hand: they are fine). So nothing looks summarised or dropped.
- **Names.** One spelling per name across all files (checked by grep). One slip found and fixed: "هستنغز" and "هاستنغز" both appeared in file 10; now «هاستنغز» everywhere.
- **Leftovers.** No stray Latin words other than the intended French; no doubled words except real repetitions.
- **Errors fixed while drafting.** Merged paragraphs (join with a blank line), a split epigraph, typos, wrong terms (tassets/cuissard, a nested-quote slip, "female fury"), a garbled "can never be made to see" sentence, and in file 10 the jay (القيق, not الغربان), "drunk as a lord", and a garbled door-number phrase.

## Not done

The comparison was made paragraph by paragraph as each part was written, and then with the automated checks above. A **fresh-session read** of every Arabic paragraph against the English, as done for Jekyll and Hyde and Dorian Gray (which found 195 and 400 fixes), has not been done for this book. Given the earlier books, expect a few hundred small fixes (wrong terms, agreement slips, calqued idioms) when it is.

## Weak spots for that fresh session

1. The drunk-walk and fever passages ("The Street of Our Lady of the Fields", ch. V and VI; "Rue Barrée", ch. V): long sentences, easy to scramble.
2. "The Repairer of Reputations": Hildred's unreliable narration, the dates and the legal wording of the Imperial Dynasty of America.
3. The play fragments (Cassilda's song, the Mask epigraph, "Yhtill") and the names from them.
4. Calqued idioms in the studio stories: nicknames (Kid Selby, Kidby, Kidney, Tidbits), student slang, "old tabby".
5. Genders in the Wraith/Sylvia and Jeanne d'Ys passages, and the dual agreement.
