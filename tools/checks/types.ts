import type { CHECK_RESULTS } from '../../src/db/schema';

export type Result = (typeof CHECK_RESULTS)[number];
// `value` is what an exception in the allow-list has to match, for a finding that can be accepted.
export type Finding = { result: 'warn' | 'fail'; message: string; value?: string };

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
  // The text of each source by paragraph, by source ID, when it was fetched and still matches its hash.
  sourceTexts: Record<string, string[]>;
  glossary: {
    english: string;
    originalForm: string | null;
    arabic: string;
    notes: string | null;
    work?: string | null; // null: applies everywhere
  }[];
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
