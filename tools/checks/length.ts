import { currentAlignment } from './completeness';
import { letters, paragraphs } from './text';
import type { Check, Context } from './types';

const ratioOf = (ctx: Context, number: number): number | null => {
  const { rows, stale } = currentAlignment(ctx, number);
  const body = ctx.chapters.find((c) => c.number === number);
  if (!rows.length || stale || !ctx.sourceText || !body) return null;
  const used = [...new Set(rows.flatMap((a) => a.sourceParagraphs))];
  const source = used.reduce((n, p) => n + letters(ctx.sourceText?.[p - 1] ?? ''), 0);
  const arabic = paragraphs(body.body).reduce((n, p) => n + letters(p), 0);
  return source ? arabic / source : null;
};

export const length: Check = {
  name: 'length',
  version: 1,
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
