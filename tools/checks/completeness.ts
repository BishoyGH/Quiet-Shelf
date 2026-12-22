import { isExplained, isGap } from '../source/align';
import type { Check, Context, Finding } from './types';

// The saved alignment of one chapter, and whether the chapter or the source text changed since.
// A chapter aligned with both the original and the relay is judged by the original.
export function currentAlignment(ctx: Context, number: number) {
  const body = ctx.chapters.find((c) => c.number === number);
  const all = ctx.alignments.filter((a) => a.chapter === number);
  if (!body || !all.length) return { rows: [], stale: false };
  const original = ctx.sources.find((s) => s.role === 'original');
  const source = all.some((a) => a.sourceId === original?.id)
    ? original
    : ctx.sources.find((s) => s.id === all[0].sourceId);
  const rows = all.filter((a) => a.sourceId === source?.id);
  const stale = rows.some((a) => a.chapterHash !== body.bodyHash || a.sourceHash !== source?.textHash);
  return { rows, stale };
}

export const completeness: Check = {
  name: 'completeness',
  version: 2,
  run(ctx) {
    const { rows, stale } = currentAlignment(ctx, ctx.chapter.number);
    if (!rows.length)
      return [{ result: 'warn', message: 'Not aligned with the source: run `qs align <slug> <n> --save`.' }];
    if (stale)
      return [
        {
          // Not a warning: an edit must not hide a gap that the alignment found.
          result: 'fail',
          message:
            'The saved alignment is out of date (the text or the source changed): run `qs align <slug> <n> --save` again, with the same --from and --to.',
        },
      ];
    const out: Finding[] = [];
    for (const a of rows.filter((a) => isGap(a) && !isExplained(a)))
      out.push({
        result: 'fail',
        message: a.sourceParagraphs.length
          ? `Source paragraph ${a.sourceParagraphs.join('+')} has no Arabic and no reason.`
          : `Arabic paragraph ${a.arabicParagraphs.join('+')} has no source and no reason.`,
      });
    // Splits and merges are allowed, but a merge can hide a short paragraph that was dropped.
    const matched = rows.filter((a) => !isGap(a));
    const source = matched.reduce((n, a) => n + a.sourceParagraphs.length, 0);
    const arabic = matched.reduce((n, a) => n + a.arabicParagraphs.length, 0);
    if (source && Math.abs(arabic - source) / source > 0.05)
      out.push({
        result: 'warn',
        message: `${arabic} matched Arabic paragraphs against ${source} in the source (more than 5% apart): paragraphs were split or merged. Make sure that none was dropped.`,
      });
    return out;
  },
};
