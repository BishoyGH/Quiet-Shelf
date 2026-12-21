import type { CHECK_RESULTS } from '../../src/db/schema';

export type Result = (typeof CHECK_RESULTS)[number];
export type Finding = { result: 'warn' | 'fail'; message: string };

// Everything a check may look at for one chapter. Checks never write.
export type Context = {
  work: {
    slug: string;
    kind: string;
    title: string;
    original: string;
    byline: string;
    bylineOriginal: string;
    year: string;
    blurb: string;
  };
  chapter: { number: number; title: string; body: string; bodyHash: string };
  chapters: { number: number; body: string; bodyHash: string }[]; // the whole work
  sources: {
    id: string;
    role: string;
    url: string;
    textHash: string | null;
    edition: string | null;
    rights: string | null;
  }[];
  alignments: {
    chapter: number;
    sourceId: string;
    chapterHash: string;
    sourceHash: string;
    arabicParagraphs: number[];
    sourceParagraphs: number[];
    reason: string | null;
  }[];
  // The text of the original source (or of the relay) by paragraph, when it was fetched and still matches its hash.
  sourceText: string[] | null;
  glossary: { english: string; originalForm: string | null; arabic: string; notes: string | null }[];
  bibleQuotes: { reference: string; text: string }[];
  allow: (check: string, value: string) => boolean; // accepted exceptions, with their reasons in the table
  images: { file: string; alt: string }[]; // the work's image rows
  linkStatus: Map<string, 'ok' | 'dead' | 'unknown'>; // filled in before the checks run
};

export type Check = {
  name: string;
  version: number; // raise it when the rule changes, so that old results are not mistaken for new ones
  run: (ctx: Context) => Finding[];
};
