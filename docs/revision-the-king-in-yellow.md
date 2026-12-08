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

## Fresh-session revision (2026-12-08)

Every Arabic paragraph of files 2 to 11 was read against the English (Gutenberg #8492), and the dedication and Cassilda's song (file 1) were checked against the text. About 300 edits were made, mostly in files 9 and 10 (the long war and drunk-walk passages) and the shorter ones in 2 to 6. **No omissions** were found, which matches the earlier books. The paragraph counts still match.

What kind of errors were found:

- **Wrong terms.** "الشيخان" for the Senators (now عضوا مجلس الشيوخ), a "destroyer" for the ship, "مصحّة المجانين" for the criminal asylum, elms rendered as sycamores, hyacinths as lavender (now ياقوتيات), pansies, the plover (الزقزاق), the skylight, hussars as "light cavalry" (now الهوسار), ambulances as "cars" (now عربات الإسعاف, since the siege is 1870), the Legation (المفوضية, not السفارة), cabbage-rose, brindle, hat-pin, milliners' boxes, silk socks (not shoes), basement, mulleins and milkweed.
- **Cat sounds.** In "The Street of the Four Winds" the purring was written with a word for a stream's murmur (خرير); now خرخرة/تخرخر and ماءت.
- **Garbled or reversed sentences.** The man who "slandered his wife", the "whither my weakness had sent him" clause, "pointing up" (finishing touches), the mask of self-deception that was no longer a mask, an inverted "neither … nor" in file 11, a scrambled "enabled Clifford to hold his head" sentence in the drunk walk, and a bell that "answered" the wrong way round.
- **Calqued idioms.** "old tabby" (a meddling old gossip, now العجوزة النمّامة), "assist him with your shoe" (a kick), "all to yourself", "clean as a whistle", "Rue Barrée sat on your aspirations" (squashed them).
- **Agreement slips.** Feminine verbs after Valentine and Rue Barrée, a dual predicate (قفازاها ممزقان), and "a hand warned him" (أنذرته يد).
- **Style consistency.** One quotation style (comma inside « »), spaced "ـ" dashes replaced with "—", and `_x_` italics replaced with `*x*` in files 10 and 11. A mistaken global quote-comma swap in files 2 to 5 was reverted because it also hit titles in quotes.
- **Period vocabulary.** Franco-Prussian war and Paris studio terms: the hussars, Uhlans, Mobiles (الحرس المتنقل), the Garde, tassets, rapins, massier, the Ciceri bread seller; a gloss was added for Uhlans.

Names were checked against `glossary.md`. Restaurant name "Mignon's" is now one spelling (مينيون) in both files. New glossary rows were added for the Lethal Chamber, the Legation and the war terms.

## Still open

- The play fragments are in the author's own pseudo-archaic style; they read well, but a native reader's ear on Cassilda's song and "Yhtill" is still worth having.
- The unreliable narration of "The Repairer of Reputations" was kept ambiguous on purpose; Hildred's dates are as in the English.
- A third, different reader could still catch small agreement slips in the long file 10; the first fresh pass was thorough but not exhaustive on every dialogue tag.
