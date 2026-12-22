import { isExplained } from '../source/align';
import { toParagraphs } from '../source/fetch';
import { currentAlignment } from './completeness';
import { letters } from './text';
import type { Check, Context } from './types';

const ratioOf = (ctx: Context, number: number): number | null => {
  const { rows, stale, text } = currentAlignment(ctx, number);
  const body = ctx.chapters.find((c) => c.number === number);
  if (!rows.length || stale || !text || !body) return null;
  // A paragraph whose lack of a partner was explained says nothing about the translation's length.
  const used = [...new Set(rows.filter((a) => !isExplained(a)).flatMap((a) => a.sourceParagraphs))];
  const skipped = new Set(rows.filter(isExplained).flatMap((a) => a.arabicParagraphs));
  const source = used.reduce((n, p) => n + letters(text[p - 1] ?? ''), 0);
  const arabic = toParagraphs(body.body)
    .filter((_, i) => !skipped.has(i + 1))
    .reduce((n, p) => n + letters(p), 0);
  return source ? arabic / source : null;
};

export const length: Check = {
  name: 'length',
  version: 2,
  run(ctx) {
    const mine = ratioOf(ctx, ctx.chapter.number);
    if (mine === null)
      return [{ result: 'warn', message: 'No usable alignment or source text: the length ratio was not measured.' }];
    const all = ctx.chapters.map((c) => ratioOf(ctx, c.number)).filter((r): r is number => r !== null);
    const sorted = [...all].sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    const off = Math.abs(mine / median - 1);
    // A single chapter is its own median and cannot be compared.
    return off > 0.3
      ? [
          {
            result: 'fail',
            message: `Arabic/source length ratio ${mine.toFixed(2)} is ${(off * 100).toFixed(0)}% from the work's median ${median.toFixed(2)}.`,
          },
        ]
      : [];
  },
};
