# Revision report: الدكتور جيكل والسيد هايد (Strange Case of Dr Jekyll and Mr Hyde)

Source: Project Gutenberg #43 (Robert Louis Stevenson, *The Strange Case of Dr. Jekyll and Mr. Hyde*, 1886; the Gutenberg e-text by David Widger, release date June 27, 2008, last updated May 12, 2026). Stevenson died in 1894: public domain. 10 files, one per chapter of the English text: Story of the Door; Search for Mr. Hyde; Dr. Jekyll Was Quite at Ease; The Carew Murder Case; Incident of the Letter; Incident of Dr. Lanyon; Incident at the Window; The Last Night; Dr. Lanyon's Narrative; Henry Jekyll's Full Statement of the Case.

## Status: fresh-session revision done (see the last section)

The drafting session's own pass is described next. The fresh-session revision was done afterwards by a session that did not write the draft; its findings are in the last section of this file.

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

## Fresh-session revision (done 2026-12-08, by a session that did not draft the text)

Method: all ten chapters were read paragraph by paragraph against the Gutenberg #43 English (paragraph counts re-checked: 28, 50, 17, 18, 38, 13, 14, 99, 34, 28, all matching). About 195 edits were applied on the same branch. No chapter was found summarised, and no paragraph was omitted. `npm run build` passes (62 pages, 63 files).

**Omissions / mistranslations fixed**
- Ch. 10, para 2: "I not only recognised my natural body from the mere aura..." was garbled (it said he did *not* recognise the body). Now: he realised the body was only the aura and effulgence of certain powers, and then compounded the drug.
- Ch. 10, para 16: "projected and shared in the pleasures" had "يسقط" (falls); now "يتطلع إلى ... ويشارك فيها". Para 8: "projected" now "انبثق"; "discriminating" now "انتقائي".
- Ch. 10, para 25: "condemnation partly in a dream" was repeated nonsensically; para 26 "virtue of the medicine" is now "مفعول الدواء" (not "فضيلة"); para 27 "callousness" is "تبلّد الروح"; "ransacked" is "قلبتُ لندن رأسًا على عقب".
- Ch. 9: "derided your superiors" was "من أسياده" (his masters), now "ممن هم أرفع منك"; "dispensing chemist" and "version book" clarified; the P.S. line "last of Henry Jekyll" now says plainly he will not be seen again.
- Ch. 8: "foul play" was "مكيدة" (plot), now "جريمة"; "I wish I may die if I like it" had become a death wish, now an oath; "bible-word" no longer uses الإنجيل but الكتاب المقدس (per glossary); "cheval-glass" and "the servant" checked (see below).
- Ch. 2: "pede claudo" mangled, "Jack-in-the-Box" (was "شيطان مُعلَّب") and "Mr. Seek" (the Hyde/Seek pun) are now explained inline in the text; "devilish little" was garbled; "protégé" had been rendered "أتباعه".
- Ch. 5: "a murderer's autograph" and "autograph" in Guest's lines were "توقيع" (signature), now "خطّ" (handwriting); the sentence on why Guest is a good judge of handwriting was scrambled and is rewritten; "carbuncles" is now ياقوت أحمر.
- Ch. 4: "a connoisseur" was "خبيرًا كبيرًا", now "ذوّاقة للفنون"; "handbills" was "النشرات", now "المناشير"; "embattled vapours" was "المتحصّنة", now "المتحاربة".
- Ch. 1: "high pressure of spirits" (حرارة الأرواح) now "فرط الحيوية"; the odd "ملابسة" is now "ظرف غريب".

**Calqued idioms and word order**
- "put your heart in your ears" (ch. 8) → "أرهف سمعك بكل قلبك"; "put my shoulder to the wheel" (ch. 2) → "أشمّر عن ساعدي"; "Cain's heresy" and "Queer Street" left as in the glossary; "my gentleman" (Enfield's word for Hyde, ch. 1) was "سيّدي" four times and is now "صاحبي".
- Garbled or scrambled sentences rewritten: ch. 1 para 1 (the "silent symbols" sentence), ch. 2 paras 1, 9, 16, 37, ch. 5 paras 11 and 22, ch. 6 para 11, ch. 9 para 19, ch. 10 para 1.
- Gender and agreement slips fixed: "وأحاطت بعينيه سواد" (ch. 3), "فقد دهشه أنانية" (ch. 5), "رنّ المطرقة" (ch. 9), "العاصف" for "tempest" (ch. 10).
- Very long sentences were kept long on purpose, where Stevenson's are; the Arabic is now punctuated so they can be read aloud (ch. 10 paras 1, 22 to 26 were re-read in full).

**Names and terms against glossary.md**
- Servants: Poole is كبير الخدم everywhere, Bradshaw is الوصيف, the housekeeper is مدبّرة البيت, the cook is الطباخة, the knife-boy is غلام السكاكين, head clerk كبير الكتّاب. The bare word "الخادم" now appears only where the English says "the servant" for a servant in general (ch. 2 para 43; ch. 5 para 28; and nowhere in ch. 8, where the two places that said "الخادم" for Poole (paras 17 and 39) now say "كبير الخدم"). "attendants" at the inn (ch. 10) is now "العاملون", not "الخدم".
- Lanyon's terms (ch. 9, 10): كأس مدرّجة, صبغة, قارورة, ملح بلوري, فوسفور وإيثر طيّار kept. One clash removed: "ذو صبغة حمراء" for "a reddish hue" now "ذو مسحة حمراء", so صبغة always means the tincture.
- Names, titles and places checked against the table: no variant spellings found.

**Quotation style.** One nested «...» inside a quote (ch. 1, "Black Mail House") is now ‹...›; the italic emphasis on "who" and "why" in ch. 8 (which used « ») is now _..._ italics; the single quotes in ch. 3 ("scientific heresies") are ‹...›.

**Not changed, on purpose.** The long first and second paragraphs of ch. 10, the third-person to first-person shift in para 24 ("هو ... أنا"), and Poole's register (plain MSA) were read and left alone: they are faithful and read acceptably. No illustration issues (none in the edition).

**Remaining judgment calls for the owner.** (1) "Mr. Seek" is explained in a parenthesis inside the text; a footnote would be neater if the site gains a notes feature. (2) "Queer Street" is rendered "الشارع المريب" per the glossary; it is a loose equivalent.
