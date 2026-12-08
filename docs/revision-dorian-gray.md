# Revision report: صورة دوريان غراي (The Picture of Dorian Gray)

Source: Project Gutenberg #174 (Oscar Wilde, *The Picture of Dorian Gray*). Wilde died in 1900: public domain. 21 files: `chapter-01.md` is the Preface (المقدمة, with the aphorisms); `chapter-02.md` to `chapter-21.md` are the English chapters I to XX (file number = chapter number + 1).

## Status: drafted, fresh-session revision done (2026-12-08)

The drafting session's own pass is described below. A **fresh-session revision** (a different session reading every Arabic paragraph against the English) was then done; its findings are in the section "Fresh-session revision" at the end of this file. Not merged: the PR is marked ready for review.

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

---

## Fresh-session revision (2026-12-08)

**Who and how.** A separate session that had not written the draft. All 21 files were read paragraph by paragraph against Gutenberg #174: the English paragraphs were split out and printed next to the Arabic ones (paragraph counts match in every file, so each pair is one-to-one), and every fix was applied as an exact-match replacement checked to occur once. About 400 edits in all, spread over every file.

**Omissions.** None found. Every catalogue in ch. XI (jewels, embroideries, vestments, the ancestors and the Renaissance tyrants) keeps all its items, and no sentence is summarised. The draft's word-count ratios were not hiding gaps.

**What was fixed, by kind**

- **Wrong or misleading words.** For example: the mistaken titles and names of things (Gautier's *Émaux et Camées* had been given as «مينا وميناكاري», now «المينا والكاميو»; "laburnum" is المطر الذهبي; the "pall" over a coffin is غطاء النعش); "manners" had been rendered الأدب (literature) in Lady Narborough's remark and is now حسن السلوك الاجتماعي; "a bill" is كمبيالة (not فاتورة or سند); "marigold" is قطيفة; "spade" is مجرفة; the "trap" of a hansom is the roof hatch (كوّة), not a window; "conservatory" is البيت الزجاجي throughout; "the Prince Regent" is الأمير الوصي; "Bacchante" is الباخوسيات; "the Garter" is وسام الرباط.
- **Garbled or ungrammatical sentences.** About thirty, mostly in the long passages (ch. XI paragraphs on the book and on the ancestors, ch. XIX, XX): broken agreement (dual verbs after a dual subject, feminine nouns taken as masculine), accusative where nominative was needed in lists (ch. XIX, XX), and reversed clauses ("وبدت تتبعانه" → "وبدتا تتبعانه"; "كان حياة" → "كانت حياة").
- **Calqued idioms.** "Throw one's bonnet over the mills" now explains itself («… أي بكل حشمة …») and the chapter note says so; "tilt against beauty" (أطاعن), "people's people" (أقارب الناس), and other word-for-word English constructions were recast. "Greek meets Greek" is kept with its chapter note.
- **Technical and period terms.** Servants' terms follow the glossary (كبير الخدم, الوصيف, الحوذي, مدبّرة البيت, فرنسيس). "Tapestry" is طنفسة (ch. XI, XIX); the "vinaigrette" box is علبة ملح شمّ; "Cupids" are الكيوبيدات; "the Home Farm" and the shooting vocabulary were checked.
- **Epigrams and wit.** Rechecked against the English in ch. IV, XV, XVII and the Preface. Kept because they were right: "Ugliness is one of the seven deadly virtues", "women try their luck; men risk theirs", "to define is to limit", "Sphinxes without secrets". Reworded: "the survival of the pushing" (now بقاء الأكثر مزاحمة بالمناكب), "the fatality of faith" (نكبة الإيمان), "You have set yourself to music" (لقد لحّنتَ نفسك), "your days are your sonnets". The pun on "pace gives life" in ch. XVII is kept as the draft had it; it loses some of the English play.
- **Names and consistency.** Month names (مايو, نوفمبر) are consistent; "Rugby" is روغبي; Victor/Francis follow the glossary; the new Hedonism is مذهب جديد في المتعة; quotation style (« » and ‹ ›) and verse blocks were checked file by file and were already consistent.

**Chapter notes checked.** Eight notes were rechecked against the English.

- Ch. IV (dry goods), ch. XV (Gautier; the title is now «المينا والكاميو»), ch. XVI (the mills idiom; the note now matches the text, which explains it), ch. XVIII, ch. XIX (strawberry leaves, the foil button) and ch. XX (Perdita, Florizel, Ophelia, Matthew 16:26) are accurate. In ch. XX the verb was changed from "mixes up sources" to "cites sources", which is what Lord Henry and Dorian do.
- The three notes on Mr. Isaacs (ch. V, VI, VIII) said the antisemitic wording was "the characters' bias". In the English it is the narrator's own wording, so the notes now say it is the language and prejudice of Wilde's period, that it does not represent the translation's view, and that it is kept as written. The tone is plain and unapologetic. A reviewer may still want to decide whether it is strong enough; that is left open.

**What was not changed.** The Preface aphorisms and Lord Henry's sayings were already good natural Arabic and were only touched where the sense slipped. The free Shakespeare renderings in ch. VII and XX were read against the English and are faithful; they remain the translator's own, not taken from an Arabic edition. Long Wilde sentences were kept long.

**Build.** `npm run build` passes after the revision (84 pages, 85 static files, as before).

**Left open for a human.** (1) The Isaacs notes (above). (2) The pun on "pace gives life" in ch. XVII. (3) Whether Hamlet's two lines in ch. XIX should carry a note saying they are Wilde's, not Shakespeare's (the ch. XX note already says this).
