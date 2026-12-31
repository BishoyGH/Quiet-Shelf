import { plain } from './text';
import type { Check } from './types';

// Only the words: a verse set as a poem, or a slanted word, has marks between them.
const squash = (s: string) =>
  plain(s)
    .replace(/^[ \t]*(?:>[ \t]*)+|\\$|[_*]/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

export const bible: Check = {
  name: 'bible',
  version: 2,
  run({ chapter, bibleQuotes }) {
    const body = squash(chapter.body);
    return bibleQuotes
      .filter((q) => !body.includes(squash(q.text)))
      .map((q) => ({ result: 'fail' as const, message: `${q.reference} is not in the chapter word for word.` }));
  },
};
