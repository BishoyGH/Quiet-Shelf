# Revision: Myths of Greece and Rome (Guerber, 1893)

Source: Project Gutenberg #39250 (public domain in the US). Images come from the same Gutenberg edition (scans of period engravings and photographs of ancient sculpture, the artists being 19th-century or earlier).

## What was checked

- **Completeness.** English and Arabic were compared chapter by chapter, and section by section (each sidenote is a `###` heading). All 30 chapters have the same number of sidenote sections as the English. Arabic/English word ratios are 0.72–0.76 in every chapter (a steady ratio, so no omitted paragraphs). Chapter 30 has a lower ratio (0.68) because its word lists and genealogical table are laid out differently.
- **Images.** 70 chapter illustrations are placed (the three front-matter items, publisher logo, Homer frontispiece and Maps, are skipped). Chapters 1 to 17 take them in the order of the source text. In chapters 19 to 29 they were placed by aligning sidenote sections, so an image can be off by a paragraph.
- **Spot reading.** About 20 paragraphs from chapters 5, 7, 12, 14, 21 and 27 were read against the English.
- **Mechanical checks.** No stray Latin text, no Persian letters, verse line breaks intact, build passes (178 pages).

## Fixes made in this pass

| Category | Count | Example |
|---|---|---|
| Wrong term (oracle rendered as "seer") | 9 | `العرّاف` for Delphic oracle changed to `الوحي` (Sibyl and seer stay `العرّافة` / `العرّاف`) |
| Typos / stray letters | about 8 | Persian پ, a chapter 21 title typo |
| Line-break bug in verse | 2 chapters | chapters 27 and 28 |

## Not done

This was **not** a full line-by-line read of about 80,000 Arabic words. Earlier books in this repo needed hundreds of fixes in such a pass (wrong terms, gender slips, calqued idioms), so expect similar residue here. A reviewer should read the verse, the epigrams and chapter 30 (theory of myths) first.

## Judgment calls

- New genre `أساطير` added to `GENRES`; cover colour and blurb are guesses.
- Roman names are the main names, with Greek forms in brackets, as the book does.
- Verse is translated as plain Arabic lines, not metre.
- The genealogical table in chapter 30 is a nested list taken from the book's text transcription, which has quirks (for example it says Vulcan married Medusa); the ASCII tree is not reproduced.
- Page cross-references (ص N) point to the English pagination.
- Year given as 1893 (renewed 1921).
