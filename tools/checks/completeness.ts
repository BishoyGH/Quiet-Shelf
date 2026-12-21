import { AUTO_REASON } from '../source/align';
import { paragraphs } from './text';
import type { Check, Context, Finding } from './types';

// The saved alignment of one chapter, if it still matches the chapter and the source text.
export function currentAlignment(ctx: Context, number: number) {
  const body = ctx.chapters.find((c) => c.number === number);
  const rows = ctx.alignments.filter((a) => a.chapter === number);
  if (!body || !rows.length) return { rows: [], stale: false };
  const source = ctx.sources.find((s) => s.id === rows[0].sourceId);
  const stale = rows.some((a) => a.chapterHash !== body.bodyHash || a.sourceHash !== source?.textHash);
  return { rows, stale };
}

export const completeness: Check = {
  name: 'completeness',
  version: 1,
  run(ctx) {
    const { rows, stale } = currentAlignment(ctx, ctx.chapter.number);
    if (!rows.length)
      return [{ result: 'warn', message: 'Not aligned with the source: run `qs align <slug> <n> --save`.' }];
    if (stale)
      return [
        {
          result: 'warn',
          message: 'The saved alignment is out of date (the text or the source changed): align again.',
        },
      ];
    const out: Finding[] = [];
    const bare = rows.filter(
      (a) =>
        (!a.arabicParagraphs.length || !a.sourceParagraphs.length) && (!a.reason?.trim() || a.reason === AUTO_REASON),
    );
    for (const a of bare)
      out.push({
        result: 'fail',
        message: a.sourceParagraphs.length
          ? `Source paragraph ${a.sourceParagraphs.join('+')} has no Arabic and no reason.`
          : `Arabic paragraph ${a.arabicParagraphs.join('+')} has no source and no reason.`,
      });
    const source = new Set(rows.flatMap((a) => a.sourceParagraphs)).size;
    const arabic = paragraphs(ctx.chapter.body).length;
    if (source && Math.abs(arabic - source) / source > 0.05)
      out.push({
        result: 'fail',
        message: `${arabic} Arabic paragraphs against ${source} in the source (more than 5% apart).`,
      });
    return out;
  },
};
