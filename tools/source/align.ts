// Matches the paragraphs of a translation with those of its source. They are in the same order, a translation's
// length follows its source's (Gale and Church's idea), and names, questions and pictures are on both sides.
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

// Something that is in both texts when a paragraph and its translation are.
export type Sign = { source: RegExp; arabic: RegExp[]; weight: number };

// The author's line, not a sentence such as "By the time he came". No `i` flag: with it \p{Lu} is any letter.
const BYLINE = /^_?(?:by|By|BY)\s\p{Lu}[^\n]{0,80}(?<![,;:!?])$/u;
// \p{L}, not \W: Cyrillic letters are \W, so «наконец» in a Russian paragraph would count as «Конец».
const THE_END = /^[^\p{L}]*(?:the end|finis|fin|конец)[^\p{L}]*$/iu;

const SIGNS: Sign[] = [
  { source: /\?/, arabic: [/؟/], weight: 1 },
  { source: /!/, arabic: [/!/], weight: 0.7 },
  { source: /^\s*[“"«„—–]/, arabic: [/^\s*[«"“—–]/], weight: 0.5 },
  { source: /^\[?(?:Illustration|Frontispiece)\b/i, arabic: [/<figure/], weight: 4 },
  { source: BYLINE, arabic: [/^_?(?:بقلم|تأليف)/], weight: 4 },
  // A numbered section: «II», «2.», «CHAPTER II», «ГЛАВА ВТОРАЯ».
  { source: /^(?:[IVXLCDM]+|\d{1,2})\.?$|^(?:CHAPTER|ГЛАВА)\s/, arabic: [/^#|^\*\*[^*]{1,30}\*\*$/], weight: 4 },
];

export const SCENE_BREAK = /^[*\s·•—–-]{1,20}$/;

// Paragraphs that only one side has, because of how the page is made. They are not text that was dropped or added.
const FURNITURE: { side: 'arabic' | 'source'; text: RegExp; reason: string }[] = [
  {
    side: 'arabic',
    text: /^_?(?:بقلم|تأليف)[^\n]{0,120}$/,
    reason: "Not text: the author's line that this site adds.",
  },
  { side: 'arabic', text: /^#{1,4} [^\n]{0,120}$/, reason: 'Not text: a heading.' },
  { side: 'arabic', text: /^<figure\b[\s\S]*<\/figure>$/, reason: 'Not text: a picture.' },
  { side: 'arabic', text: /^(?:[*\\\s]{3,}|-{3,})$/, reason: 'Not text: a break between scenes.' },
  { side: 'arabic', text: /^_?(?:النهاية|تمّ?ت)\.?_?$/, reason: 'Not text: "The End".' },
  { side: 'arabic', text: /^\[\^[^\]]+\]:/, reason: 'Not text: a footnote, kept apart from the text in the source.' },
  {
    side: 'source',
    text: /^\[?(?:Illustration|Frontispiece)\b[^\]]*\]?$|^\[Picture\b[^\]]*\]$/i,
    reason: 'Not text: a picture.',
  },
  { side: 'source', text: /^\[?Transcriber['’]s Note\b/i, reason: 'Not text: a note by the transcriber.' },
  { side: 'source', text: SCENE_BREAK, reason: 'Not text: a break between scenes.' },
  {
    side: 'source',
    text: /^(?:edit|править|modifier|[←→]+)$|^← .*→$|^Опубл\.: /i,
    reason: 'Not text: a link of the web page.',
  },
  { side: 'source', text: /^↑ /, reason: 'Not text: a note by the editors of the web page.' },
  { side: 'source', text: /^\[?\d{1,4}\]?$/, reason: 'Not text: a page or note number.' },
];
export const furniture = (side: 'arabic' | 'source', text: string) =>
  FURNITURE.find((f) => f.side === side && f.text.test(text.trim()))?.reason ?? null;
export const isFurniture = (reason: string | null) => FURNITURE.some((f) => f.reason === reason);

const len = (p: string) => [...p].length;
// A picture's HTML is not its length: only its caption is.
const arabicLen = (p: string) => len(p.startsWith('<figure') ? p.replace(/<[^>]+>/g, '').trim() : p);

// The author's line, a picture and the like go with nothing in the source, or with the same thing there.
const isExtra = (p: string) => !!furniture('arabic', p) && !p.startsWith('#');
const isExtraInSource = (p: string) =>
  !!furniture('source', p) ||
  /^\[?(?:Illustration|Frontispiece)\b|^\[Picture\b/i.test(p) ||
  BYLINE.test(p) ||
  THE_END.test(p);

// A paragraph can be split into many, or many joined, but one to one is the rule.
const steps = (most: number) => {
  const out: [number, number][] = [
    [1, 1],
    [1, 0],
    [0, 1],
    [2, 2],
  ];
  for (let n = 2; n <= most; n++) out.push([n, 1], [1, n]);
  return out;
};
const joined = (a: number, s: number) => (a === 1 && s === 1 ? 0 : 5 + 0.5 * (a + s - 2));
// With these costs, 9 in 10 paragraphs deleted on purpose are found, and a false gap is reported about once in 300.
const ALONE = 5;
const EXTRA_ALONE = 1;
const EXTRA_AS_TEXT = 6;

// How unlikely the two lengths are. Short lines vary more than long ones.
function unlikely(a: number, s: number, ratio: number) {
  const expected = s * ratio;
  const spread = 7 * (expected + 5) + (0.12 * expected) ** 2;
  return (a - expected) ** 2 / (2 * spread);
}

// How far apart the lengths of a match are, as a reader would see it: 0 for the usual ratio.
function cost(a: number, s: number, ratio: number) {
  if (a === 0 || s === 0) return 3 + Math.max(a, s) / 40;
  const r = Math.log((a + 1) / (s * ratio + 1));
  return r * r * 4;
}

// Lists are 1-based paragraph numbers, as in the alignments table.
export function align(arabic: string[], source: string[], names: Sign[] = []): Bead[] {
  // Total lengths give a ratio that missing text skews. Start from the ratio of the median
  // paragraphs, then take the median of the one-to-one matches of that first pass.
  const median = (xs: number[]) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)] ?? 1;
  const total = (xs: number[]) => xs.reduce((n, p) => n + p, 0);
  const signs = [...SIGNS, ...names]
    .map(({ source: s, arabic: a, weight }) => ({
      a: arabic.map((p) => a.some((x) => x.test(p))),
      s: source.map((p) => s.test(p)),
      weight,
    }))
    .filter((x) => x.a.includes(true) && x.s.includes(true));
  let best: Bead[] = [];
  let lowest = Number.POSITIVE_INFINITY;
  // The medians mislead when one side is split much more finely than the other, and the totals when text is missing.
  for (const start of new Set([
    median(arabic.map(arabicLen)) / Math.max(1, median(source.map(len))),
    total(arabic.map(arabicLen)) / Math.max(1, total(source.map(len))),
  ])) {
    let found = pass(arabic, source, start, signs);
    const ratios = found.beads
      .filter((b) => b.arabic.length && b.source.length)
      .map((b) => {
        const a = b.arabic.reduce((n, x) => n + arabicLen(arabic[x - 1]), 0);
        return {
          r:
            a /
            Math.max(
              1,
              b.source.reduce((n, x) => n + len(source[x - 1]), 0),
            ),
          a,
        };
      })
      .sort((x, y) => x.r - y.r);
    if (ratios.length >= 3) {
      // Short lines say little about the ratio: weigh each match by its length.
      const half = ratios.reduce((n, x) => n + x.a, 0) / 2;
      let n = 0;
      const mid =
        ratios.find((x) => {
          n += x.a;
          return n >= half;
        }) ?? ratios[0];
      found = pass(arabic, source, mid.r, signs);
    }
    if (found.total < lowest) {
      lowest = found.total;
      best = found.beads;
    }
  }
  return best;
}

type Marked = { a: boolean[]; s: boolean[]; weight: number };

function pass(arabic: string[], source: string[], ratio: number, signs: Marked[]): { beads: Bead[]; total: number } {
  // Running totals, so that a match of several paragraphs costs no more to weigh than one of two.
  const running = (xs: number[]) => {
    const out = new Float64Array(xs.length + 1);
    xs.forEach((x, i) => {
      out[i + 1] = out[i] + x;
    });
    return out;
  };
  const la = running(arabic.map(arabicLen));
  const ls = running(source.map(len));
  const marks = signs.map((x) => ({ a: running(x.a.map(Number)), s: running(x.s.map(Number)), weight: x.weight }));
  // A poem is one paragraph in the Arabic, with its lines, stanzas and author.
  const verse = arabic.map((p) => /^>/.test(p));
  const extra = arabic.map(isExtra);
  const extraInSource = source.map(isExtraInSource);
  const A = arabic.length;
  // Gogol's paragraphs run over pages, and a translation cuts them up.
  const STEPS = steps(
    Math.min(60, Math.max(12, Math.ceil(5 * Math.max(arabic.length / source.length, source.length / arabic.length)))),
  );
  const S = source.length;
  const best = Array.from({ length: A + 1 }, () => new Float64Array(S + 1).fill(Number.POSITIVE_INFINITY));
  const from = Array.from({ length: A + 1 }, () => new Int8Array(S + 1).fill(-1));
  best[0][0] = 0;
  for (let i = 0; i <= A; i++)
    for (let j = 0; j <= S; j++) {
      const here = best[i][j];
      if (here === Number.POSITIVE_INFINITY) continue;
      for (let k = 0; k < STEPS.length; k++) {
        const [da, ds] = STEPS[k];
        if (i + da > A || j + ds > S) continue;
        const a = la[i + da] - la[i];
        const s = ls[j + ds] - ls[j];
        const old = best[i + da][j + ds];
        let c =
          here +
          (da && ds
            ? joined(da, ds) - (da === 1 && ds > 1 && verse[i] ? 3 : 0) + unlikely(a, s, ratio)
            : (da ? extra[i] : extraInSource[j])
              ? EXTRA_ALONE
              : ALONE + (da ? a / ratio : s) / 1000);
        if (c >= old) continue;
        if (da === 1 && ds && extra[i] && !extraInSource[j]) c += EXTRA_AS_TEXT;
        if (da && ds)
          for (const m of marks) {
            if (m.a[i + da] > m.a[i] !== m.s[j + ds] > m.s[j]) c += m.weight;
          }
        if (c < old) {
          best[i + da][j + ds] = c;
          from[i + da][j + ds] = k;
        }
      }
    }
  const beads: Bead[] = [];
  for (let i = A, j = S; i > 0 || j > 0; ) {
    const [da, ds] = STEPS[from[i][j]];
    const nums = (end: number, n: number) => Array.from({ length: n }, (_, x) => end - n + x + 1);
    const [a, s] = [la[i] - la[i - da], ls[j] - ls[j - ds]];
    beads.push({
      arabic: nums(i, da),
      source: nums(j, ds),
      // Between short lines a few letters are a large part of the length, and say nothing.
      cost: da && ds && Math.abs(a - s * ratio) < 40 ? 0 : cost(a, s, ratio),
    });
    i -= da;
    j -= ds;
  }
  return { beads: beads.reverse(), total: best[A][S] };
}

// Gaps: paragraphs with no partner, and matches whose lengths are far apart.
export function gaps(beads: Bead[], limit = 3): Bead[] {
  return beads.filter((b) => !b.arabic.length || !b.source.length || b.cost > limit);
}
