# Revision report: صورة دوريان غراي (The Picture of Dorian Gray)

Source: Project Gutenberg #174 (Oscar Wilde, *The Picture of Dorian Gray*). Wilde died in 1900: public domain. 21 files: `chapter-01.md` is the Preface (المقدمة, with the aphorisms); `chapter-02.md` to `chapter-21.md` are the English chapters I to XX (file number = chapter number + 1).

## Status: drafting session's own pass only. The fresh-session revision is still owed.

Only the session that wrote the translation has checked it, and only as described below. The repo rule (a fresh session reads the Arabic against the English) has **not** been met for this book. The coordinator will start that revision separately; until it is done, `docs/launch-checklist.md` keeps this book as "drafted only".

## Edition

Gutenberg #174 is the **1891 book edition**: 20 chapters plus Wilde's Preface. The 1890 *Lippincott's Monthly Magazine* text is shorter (13 chapters, no Preface, and some passages Wilde later softened or cut). The Arabic follows #174, so it has the Preface and the 1891 chapter division. Nothing was added from the 1890 text.

## What the drafting session checked (mechanical only)

- **Paragraph counts.** Each Arabic file has exactly as many paragraphs as the English chapter (Preface 8; I 81; II 136; III 99; IV 107; V 99; VI 58; VII 59; VIII 78; IX 65; X 49; XI 36; XII 38; XIII 56; XIV 94; XV 82; XVI 72; XVII 115; XVIII 94; XIX 54; XX 20), blank-line paragraphs counted on both sides. Verse (the French stanzas in ch. XIV, the Hamlet-style lines in ch. XIX, the Shakespeare lines) is `>` blockquote lines and counts as one paragraph per stanza, as in the English text.
- **Length.** Arabic word count is 0.69 to 0.77 of the English word count in every file (the range of the earlier books), so nothing looks summarised.
- **Build.** `npm run build` passes (84 pages, 85 files).
- **Self-found errors fixed while drafting:** typos, a few gender slips, the aunt (عمّته, never خالته), the butler at Lady Narborough's dinner (كبير الخدم, not "الساقي"), the footman and coachman words (الوصيف, الحوذي).

## Illustration

None. Gutenberg #174 has no illustrations, so `docs/images.md` does not apply and `public/images/` is untouched.

## Notes added to the text

Chapter `note` fields (shown above the chapter) were added for: the portrayal of the theatre manager Mr. Isaacs (ch. IV to VII, he is called "the Jew" in the English; the note says plainly that it is a prejudiced characterisation by Wilde and the translation keeps the wording so as not to hide it); the free Arabic renderings of the *Romeo and Juliet* lines (ch. VII); the French verse kept in French (ch. XIV); the idioms and French wordplay in the dinner chapter (XV); the references in the dialogue chapters (XVII, XVIII); and the borrowed Shakespeare and Bible lines (XIX).

## Known weak spots for the fresh session to check

1. **Epigrams and wit.** Lord Henry's sayings, the Preface aphorisms and the duchess's repartee (ch. XVII) were written as natural Arabic rather than word for word. Check each against the English for lost sense and for rhythm. Examples: "Ugliness is one of the seven deadly virtues"; "the survival of the pushing"; "Women try their luck; men risk theirs"; "Sphinxes without secrets"; the wordplay on "pace" and "the burnt child".
2. **Calqued idioms.** Things to read twice: "throw her bonnet over the mills" (ch. XV), "Greek meets Greek" and "in the Parthian manner" (ch. XVII), "the button from your foil", "a burnt child loves the fire", "Prince Charming" in the mouth of the street woman (ch. XVI).
3. **Very long sentences** were kept long on purpose, where Wilde's are: ch. XI (the catalogues of jewels, embroideries, instruments and perfumes) and ch. XIV, para 21 (the "suspense" paragraph). Check that none are garbled and that the lists keep every item.
4. **Garbled word order.** The failure found in the earlier drafts. Pay special attention to the paragraphs in which Dorian's thoughts run on for half a page (ch. XI, XIV, XVI, XX).
5. **Role terms.** Fixed in `glossary.md`: aunt عمّته; butler كبير الخدم; footman الوصيف; coachman الحوذي; housekeeper مدبّرة البيت (Mrs. Leaf); head-keeper كبير الحرّاس; the two valets (Victor to ch. XI, Francis from ch. XII) must not be mixed.
6. **Shakespeare** (*Romeo and Juliet* in ch. VII; *Hamlet* and *The Winter's Tale* allusions) is rendered freely in Arabic prose or verse, not taken from an Arabic edition. Check it is faithful and not too grand.
7. **The Isaacs passages** (ch. IV to VII): faithful to the English, with chapter notes. A reviewer may want to decide whether the note is strong enough.
8. **Names.** Spellings of the many minor characters are in `glossary.md`; check ch. XVI for "Darlington" and "George", and ch. XV and XVII for the guest lists.
9. **Title.** The site title is «صورة دوريان غراي» (as in `site.ts`).
