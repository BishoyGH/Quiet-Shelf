# Dracula: translation plan

Source: Project Gutenberg #345 (Chuck Greif and the Online Distributed Proofreading Team, updated 2025), the 1897 text. No modern edited edition. Author Bram Stoker died 1912, so the work is public domain under life + 50. Egypt Article 183 check is still pending project-wide.

Format: `kind: 'book'`, files `src/content/chapters/dracula/chapter-NN.md` (front matter `title`, `order`, optional `note`), served at `/books/dracula/chapter-NN/`.

Images: the Gutenberg edition contains only a decorative publisher's colophon on the title page; no illustrations, so none are included.

Front matter: the author's prefatory note ("How these papers have been placed in sequence...") is kept at the top of chapter 1 as a block quote.

| # | Source label |
|---|---|
| 1 | يوميات جوناثان هاركر (Jonathan Harker's Journal) |
| 2 | يوميات جوناثان هاركر |
| 3 | يوميات جوناثان هاركر |
| 4 | يوميات جوناثان هاركر |
| 5 | رسائل: لوسي ومينا (Letters—Lucy and Mina) |
| 6 | يوميات مينا موراي (Mina Murray's Journal) |
| 7 | قصاصة من «الدايلي غراف»، 8 أغسطس (Cutting from "The Dailygraph") |
| 8 | يوميات مينا موراي |
| 9 | يوميات مينا موراي |
| 10 | يوميات مينا موراي |
| 11 | يوميات لوسي وستنرا (Lucy Westenra's Diary) |
| 12 | يوميات الدكتور سيوارد (Dr. Seward's Diary) |
| 13 | يوميات الدكتور سيوارد |
| 14 | يوميات مينا هاركر |
| 15 | يوميات الدكتور سيوارد |
| 16 | يوميات الدكتور سيوارد |
| 17 | يوميات الدكتور سيوارد |
| 18 | يوميات الدكتور سيوارد |
| 19 | يوميات جوناثان هاركر |
| 20 | يوميات جوناثان هاركر |
| 21 | يوميات الدكتور سيوارد |
| 22 | يوميات جوناثان هاركر |
| 23 | يوميات الدكتور سيوارد |
| 24 | يوميات الدكتور سيوارد الصوتية، يرويها فان هيلسينغ (Phonograph Diary, spoken by Van Helsing) |
| 25 | يوميات الدكتور سيوارد |
| 26 | يوميات الدكتور سيوارد |
| 27 | يوميات مينا هاركر |

Workflow per chapter: translate from the Gutenberg text, then a fresh-session revision against the English (completeness, accuracy, glossary, readability), then a revision report in `docs/revision-dracula-NN.md`, then merge. Chapters are about 5,000–9,000 English words each; translate one chapter per PR (or a few shorter ones).
