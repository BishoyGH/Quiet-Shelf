import { plain } from './text';
import type { Check } from './types';

const squash = (s: string) => plain(s).replace(/\s+/g, ' ').trim();

export const bible: Check = {
  name: 'bible',
  version: 1,
  run({ chapter, bibleQuotes }) {
    const body = squash(chapter.body);
    return bibleQuotes
      .filter((q) => !body.includes(squash(q.text)))
      .map((q) => ({ result: 'fail' as const, message: `${q.reference} is not in the chapter word for word.` }));
  },
};
