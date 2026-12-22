// Matches the paragraphs of a translation with those of its source by length (Gale and Church's
// idea): paragraphs are in the same order, and a translation's length follows its source's.
// The reason `qs align --save` writes for a gap: it counts as no reason.
export const AUTO_REASON = 'No match found by length; a reviewer decides.';
type Match = { arabicParagraphs: number[]; sourceParagraphs: number[]; reason: string | null };
// A paragraph with no partner on the other side.
export const isGap = (a: Omit<Match, 'reason'>) => !a.arabicParagraphs.length || !a.sourceParagraphs.length;
// A row that a session decided by hand: a gap with a reason, or a join.
export const isJudged = (a: Pick<Match, 'reason'>) => !!a.reason?.trim() && a.reason !== AUTO_REASON;
export const isExplained = (a: Match) => isGap(a) && isJudged(a);

// The source that a chapter is judged by: the original, unless only the relay is aligned.
export function alignedSource<S extends { id: string; role: string }>(sources: S[], rows: { sourceId: string }[]) {
  const original = sources.find((s) => s.role === 'original');
  return rows.some((a) => a.sourceId === original?.id) ? original : sources.find((s) => s.id === rows[0]?.sourceId);
}

export type Bead = { arabic: number[]; source: number[]; cost: number };

const len = (p: string) => [...p].length;
const STEPS: [number, number][] = [
  [1, 1],
  [1, 0],
  [0, 1],
  [2, 1],
  [1, 2],
  [2, 2],
  [3, 1],
  [1, 3],
];

// Cost of a bead: the difference in length after allowing for the usual ratio between the two texts.
function cost(a: number, s: number, ratio: number) {
  if (a === 0 || s === 0) return 3 + Math.max(a, s) / 40;
  const r = Math.log((a + 1) / (s * ratio + 1));
  return r * r * 4;
}

// Lists are 1-based paragraph numbers, as in the alignments table.
export function align(arabic: string[], source: string[]): Bead[] {
  // Total lengths give a ratio that missing text skews. Start from the ratio of the median
  // paragraphs, then take the median of the one-to-one matches of that first pass.
  const median = (xs: number[]) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)] ?? 1;
  const start = median(arabic.map(len)) / Math.max(1, median(source.map(len)));
  const first = pass(arabic, source, start);
  const ratios = first
    .filter((b) => b.arabic.length === 1 && b.source.length === 1)
    .map((b) => len(arabic[b.arabic[0] - 1]) / Math.max(1, len(source[b.source[0] - 1])))
    .sort((x, y) => x - y);
  return ratios.length >= 3 ? pass(arabic, source, median(ratios)) : first;
}

function pass(arabic: string[], source: string[], fixed?: number): Bead[] {
  const la = arabic.map(len);
  const ls = source.map(len);
  const sum = (xs: number[], from: number, n: number) => xs.slice(from, from + n).reduce((x, y) => x + y, 0);
  const ratio =
    fixed ??
    Math.max(
      1e-6,
      la.reduce((x, y) => x + y, 0) /
        Math.max(
          1,
          ls.reduce((x, y) => x + y, 0),
        ),
    );
  const A = arabic.length;
  const S = source.length;
  const best = Array.from({ length: A + 1 }, () => new Float64Array(S + 1).fill(Number.POSITIVE_INFINITY));
  const from = Array.from({ length: A + 1 }, () => new Int8Array(S + 1).fill(-1));
  best[0][0] = 0;
  for (let i = 0; i <= A; i++)
    for (let j = 0; j <= S; j++) {
      const here = best[i][j];
      if (here === Number.POSITIVE_INFINITY) continue;
      STEPS.forEach(([da, ds], k) => {
        if (i + da > A || j + ds > S) return;
        const c = here + cost(sum(la, i, da), sum(ls, j, ds), ratio);
        if (c < best[i + da][j + ds]) {
          best[i + da][j + ds] = c;
          from[i + da][j + ds] = k;
        }
      });
    }
  const beads: Bead[] = [];
  for (let i = A, j = S; i > 0 || j > 0; ) {
    const [da, ds] = STEPS[from[i][j]];
    const nums = (end: number, n: number) => Array.from({ length: n }, (_, x) => end - n + x + 1);
    beads.push({
      arabic: nums(i, da),
      source: nums(j, ds),
      cost: cost(sum(la, i - da, da), sum(ls, j - ds, ds), ratio),
    });
    i -= da;
    j -= ds;
  }
  return beads.reverse();
}

// Gaps: paragraphs with no partner, and matches whose lengths are far apart.
export function gaps(beads: Bead[], limit = 3): Bead[] {
  return beads.filter((b) => !b.arabic.length || !b.source.length || b.cost > limit);
}
