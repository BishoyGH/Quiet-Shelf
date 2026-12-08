# Revision report: كارميلا (Carmilla)

Source: Project Gutenberg #10007 (J. Sheridan Le Fanu, *Carmilla*, 1872; the Gutenberg text is the "Dark Blue" / "In a Glass Darkly" text, release date 2003, last updated 2024). Le Fanu died in 1873: public domain. 17 files: prologue plus chapters I to XVI.

**Status of this revision: partial.** The task asks for a revision in a fresh session against the English. This report covers only a second pass made in the drafting session (mechanical checks plus fixes). A fresh-session read of all 17 files against the English is still to be done and its findings should be added below before the pull request is merged.

**Completeness (mechanical):** each Arabic file was compared with its English chapter by paragraph count and word count. Paragraph counts match in every chapter (the prologue and chapter VI differ by one only because of how the English heading lines were counted; a paragraph-by-paragraph look at chapter VI shows every English paragraph has its Arabic counterpart in order; chapter XVI has two fewer because the English file ends with the publisher's list of other books, which is not part of the novella and was not translated). Arabic runs at 0.65 to 0.73 of the English word count in every chapter, as in Frankenstein, so nothing looks summarised.

**Fixes made in the second pass:** a few slips and typos (missing definite article before "black velvet", a doubled word in chapter VII, "ينامواً" in chapter X, a verb with the wrong subject in chapter III), the nested-quotation marks in chapters XI to XIV made consistent (outer « », the Countess's and other inner speech in ‹ ›), and one awkward phrase in chapter XV.

**Doubtful passages (for a human reader)**
1. "oupire" (the mountebank and the peasants) is rendered الأوبير, while the learned characters' "vampire" is مصّاص الدماء. The first mention is not glossed in the text, so a reader may need chapter XIV to connect the two.
2. Laura's mother is "a Styrian lady" in chapter I and "of an old Hungarian family" in chapter V in the English; both are kept as written.
3. The Arabic keeps the old narrator's address to a correspondent ("you", plural in places, as in the English "you who live in towns"); the plural is used where the English speaks to a general reader.
4. Carmilla's declarations (chapters IV to VI) are deliberately kept ambiguous and intense; the wording follows the English closely rather than softening it.
5. The description of the maid in Mademoiselle De Lafontaine's account (chapter III) reproduces the English's racialised description of a woman in the carriage; it is translated as written and could be flagged with a reader note if the project wants one.
6. Shakespeare's lines (chapter II) are a prose-like block quote, not metre.

**Illustration:** none. #10007 has no illustrations, so `docs/images.md` does not apply.

---

## Fresh-session revision (separate session, against the English)

A second session that did not write the draft read all 17 files (prologue plus chapters I to XVI) paragraph by paragraph against the Gutenberg #10007 English, looking for omissions, mistranslations, name and glossary slips, and style and quotation problems. Findings and fixes below. All fixes are on the same pull request branch.

**Omissions:** none found. Every English paragraph, letter, quoted speech and the Doctor's and General's long narratives have an Arabic counterpart in order; the only untranslated text is the publisher's list of other books after chapter XVI, which is deliberate and agrees with the glossary decision.

**Mistranslations and garbled sentences fixed**
- Prologue: the last sentence had a masculine verb with a feminine noun and an odd clause; reworded to follow "with, so far as I can pronounce, such conscientious particularity".
- Ch. II (letter of General Spielsdorf): "غريبة إلى حدّ، حادّة…" was an incomplete sentence; now "so extraordinary, so vehement… that I read it twice over". "إطفائه" (extinguishing a monster) became "القضاء عليه"; "agent of this misery" no longer reads "عاملًا". Also "وإن ائتمنتمونا" (plural) corrected to "ائتمنتِنا" and "لم يبدُ يلحظ" to "لم يبدُ أنه يلحظ".
- Ch. III: "hang-dog looking fellows" was rendered with a literal "hanged hunting-dogs" image (now "بوجوه تليق بالمشنقة"); "clever rogues" had become "لصوص"; "one at a time is as much as she can converse with" was garbled; the sentence about Cleopatra and the asps (grammar); "I could no more have gone to bed… than overtaken the carriage" (tense); "it was to report" (now "جاء يقدّم"); "you may be sure" (was "قد تعلمون").
- Ch. IV: "ولماذا؟ فلا بدّ أن تموتي" mistook the interjection "Why" for a question; "نظرية مرضية" (could read as "morbid") became "نظرية شافية"; the sentence about the long intervals when "I might have been as nothing to her" had scrambled word order; "as I draw near to you, you will draw near to others" had lost its meaning ("وكما أقترب…"); "overpowering" rendered "غالبًا", now "قاهرًا"; the dentist's "if it happens to hurt" had no subject.
- Ch. V: "a little faint" was rendered "مغشيًّا عليك" (fainted); "أعود نفسي" corrected to "أعود إلى نفسي".
- Ch. VII: the key sentence on the "unaccountable fascination… that more than reconciled me to the incapacitating effect" was garbled; "possessed with the one idea" was "ممتلكة".
- Ch. X: "I have been made the dupe of" and "I have learned better" were literally but wrongly rendered.
- Ch. XI: "chaperon" rendered "وصيفة" (lady-in-waiting), now "مرافِقة"; "carried back into the romance and poetry of my youth" had a verb that did not fit; "سأعود حين أقول" for "when I have said"; "ببطء" missing its preposition.
- Ch. XII: a clumsy "لم يكن حتى قرابة الثانية… أن سمعنا".
- Ch. XIII: "flow of an icy stream" was "نهر جليدي" (a glacier in Arabic), now a cold stream; "extinguished by decapitation" now "أُفنوا"; "according to law" was "وفق الشرع" (religious law); an agreement slip ("كما هو كثيرون").
- Ch. XIV: the doctor's "with a shrug, significantly touched his forehead" and "Speculating I know not what, I struck" were garbled.
- Ch. XV: "if human testimony… is worth anything" had a verb that did not agree.
- Ch. XVI: "anagrammatically" was rendered "بالتصحيف" (misspelling), now "قلبًا للحروف (أناغرام)"; the list of symptoms that "proved the vampire-life" was garbled; the Baron's "ancestor" was "جدّي" (grandfather), now "سلفي".

**Calques and register:** "I dare say" was carried over as "أجرؤ على القول" in chapters I, III, IV, VII, IX (Laura, the doctor, the father, Madame); replaced with natural equivalents ("أظن"، "لا بد أنك"، "أقرّ بأنني"). "لا أجرؤ" (I dare not) was left alone.

**Name and term consistency (glossary.md updated):**
- The nurse, the nursery maid and the housekeeper of Laura's infancy were مربّية، خادمة and خادمة البيت, which collided with the governesses (مربّية) and with each other. Now الحاضنة، الخادمة، مدبّرة البيت, kept in chapters I and VIII. "My nursery" is الحضانة in both Laura's and Carmilla's accounts.
- "ممشى الزيزفون" used once (it was "ممر" in chapter VII).
- Names (Carmilla/Millarca/Mircalla, Matska, Spielsdorf, Spielsberg, Vordenburg, Karnstein, Gratz, Dranfield, Drunstall) are consistent with the glossary in all 17 files. Added to the glossary: Herenberg, the nurse/housekeeper terms, الحضانة, ممشى الزيزفون, سلفي, anagram.

**Quotation and style:** the nested quoting in chapters XI to XIV (outer « » on each paragraph, inner ‹ ›) is consistent. The Shakespeare lines remain a block quote.

**Left as is, for the human reader (additions to the list above)**
- "Laura says eight years have passed" (chapter I) and "more than ten years" (chapter IV) are both in the English; kept.
- The racialised description of the woman in the carriage (chapter III) is unchanged, as above.
- "الطبيب ... الناردين" (valerian) and "ملح النشادر العطري" (sal volatile) are period remedies, translated by what they are.

**Build:** `npm ci && npm run build` passes after the fixes: 51 pages built, 52 static files.
