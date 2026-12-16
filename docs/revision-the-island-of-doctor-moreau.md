# Revision report: جزيرة الدكتور مورو (The Island of Doctor Moreau)

Source: Project Gutenberg #159 (H. G. Wells, *The Island of Doctor Moreau*, 1896; e-text by Judith Boss and Andrew Sly, release date October 14, 2004, last updated June 28, 2025). Wells died in 1946: public domain. 23 files: chapter-01 is the Introduction (by "Charles Edward Prendick"), file N is chapter N-1 of the English text (I to XXII). The closing "Note" about the Saturday Review is kept at the end of chapter-23.

## Status: drafted, fresh-session revision NOT done yet

## What the drafting session checked (mechanical only)

- **Paragraph counts.** Every Arabic file has exactly as many paragraphs as the English chapter (footnotes [1] in ch. I and [2] in ch. XV sit as their own paragraphs, as in the Gutenberg text).
- **Length.** Arabic word count is 0.67 to 0.78 of the English count in every chapter, so nothing looks summarised or dropped.
- **Build.** `npm run build` passes (218 pages, 332 files).

## Known weak spots for the fresh session to check

1. **Chapter XIV (Doctor Moreau explains).** The technical vocabulary (grafting, transfusion, Hunter's cock-spur, the Algerian zouaves' rhinoceros rats, the Siamese Twins, "mind" versus "pain" argument) was translated quickly; check against the English line by line. The Latin tag is kept in Latin with a bracketed gloss.
2. **Speech registers.** Hyena-swine, Ape-man and the Sayer of the Law speak in broken formulae in English; the Arabic keeps them short and formulaic. M'ling's "sair" is «يا سيّد». Check the chant of the Law keeps one fixed wording everywhere (see glossary).
3. **Ollendorffian beggar** (ch. XV) is rendered «المتسوّل صاحب الجمل المحفوظة»; **Slöjd** (ch. XX) is «السلويد».
4. **Gender and number agreement** in the long chase scenes (ch. IX, XII, XVI) and the unmarked "the Thing" (الشيء/المخلوق).
5. **Calqued idioms** and drafting slips: a few awkward spots were fixed by `sed` in ch. XII and XVI after drafting; reread those paragraphs.
6. **Period attitude.** The text uses "negroid" and "Kanaka" in Wells's period sense; kept as in the English (see Moreau's remarks on the first gorilla-made man in ch. XIV).
