# Revision report: الدكتور جيكل والسيد هايد (Strange Case of Dr Jekyll and Mr Hyde)

Source: Project Gutenberg #43 (Robert Louis Stevenson, *The Strange Case of Dr. Jekyll and Mr. Hyde*, 1886; the Gutenberg e-text by David Widger, release date June 27, 2008, last updated May 12, 2026). Stevenson died in 1894: public domain. 10 files, one per chapter of the English text: Story of the Door; Search for Mr. Hyde; Dr. Jekyll Was Quite at Ease; The Carew Murder Case; Incident of the Letter; Incident of Dr. Lanyon; Incident at the Window; The Last Night; Dr. Lanyon's Narrative; Henry Jekyll's Full Statement of the Case.

## Status: draft only, fresh-session revision NOT done

**Only the drafting session's own pass is done.** The repo rule is that every work is revised by a fresh session that did not write the draft, reading the Arabic against the English. That has not happened for this work. Do not merge this pull request (and do not mark it ready) until a fresh-session revision has been done and its findings added at the bottom of this file. The coordinator will start that revision separately.

## What the drafting session checked (mechanical only)

- **Paragraph counts.** Each Arabic chapter has exactly as many paragraphs as the English chapter (28, 50, 17, 18, 38, 13, 14, 99, 34, 28), counting the English text with its blank-line paragraph breaks. The letter in chapter 8 and Jekyll's letter in chapter 9 keep the English paragraph breaks (salutation, body, signature as separate paragraphs).
- **Length.** Arabic word count is 0.68 to 0.73 of the English word count in every chapter (the same range as Frankenstein and Carmilla), so nothing looks summarised or dropped.
- **Build.** `npm run build` passes (62 pages, 63 files).
- **Fixes in the self-pass:** harpies, a few gender slips (القفل), "المفتشون" for "the searchers", the God-grant formula, the footman's word (الوصيف, so it does not clash with Poole's "الخادم"), the housekeeper's word (مدبّرة البيت, as in Carmilla), one typo (قرينى).

## Known weak spots for the fresh session to check

These are the failure types found in Carmilla's draft. They have been looked for here only lightly:

1. **Calqued idioms.** Spots to read twice: "I incline to Cain's heresy" (ch. 1), "Queer Street" (ch. 1), "Black Mail House", "pede claudo" (ch. 2), "put your heart in your ears" (ch. 8), "Jack-in-the-Box of an old iniquity" (ch. 2), and the many "Not a bit of it" style speech tags.
2. **Word order and long sentences.** The longest sentences (ch. 2 paragraph 13 and 37; ch. 10 paragraphs 1, 2, 22 to 26) were written long on purpose to follow Stevenson; check that none are garbled.
3. **Servant and role terms.** Fixed in `glossary.md` (butler كبير الخدم, footman الوصيف, maid الخادمة, cook الطباخة, housekeeper مدبّرة البيت, head clerk كبير الكتّاب, knife-boy غلام السكاكين). Please check chapter 8 for any place where "الخادم" can be read as Poole when the English means Bradshaw or a different servant.
4. **Technical and medical words** in Lanyon's narrative (ch. 9) and Jekyll's statement (ch. 10): "graduated glass" = كأس مدرّجة, "minims", "phosphorus and some volatile ether", "tincture" = صبغة.
5. **Hyde "هو" and "أنا"** in ch. 10 paragraph 24 ("He, I say—I cannot say, I"): the Arabic keeps the English shift of person.
6. **Register of Poole's and Enfield's speech.** Rendered in plain literary MSA without dialect (the glossary's dialect decision for "Cool Air" does not apply here). Check it is not too stiff for Poole.
7. **Slurs and racialised passages:** none noticed in the English.
8. **Title in the Arabic text.** The site title is «الدكتور جيكل والسيد هايد» (short form); the full Arabic title is in `glossary.md`.

## Illustration

None. Gutenberg #43 has no illustrations, so `docs/images.md` does not apply and `public/images/` is untouched.

## Edition notes

The Gutenberg text has no author's introduction, dedication or Stevenson's verse epigraph; nothing was added.

---

## Fresh-session revision (to be added)

_Not done yet. A separate session that did not draft this work must read all 10 files against the English and record its findings here._
