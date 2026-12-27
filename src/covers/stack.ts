// What a cover is drawn on. The drawing code names its layers with lay(); a flat stack paints them all on one canvas
// (the still files), a layered one gives each a transparent canvas of its own (the moving version, live.ts).
export type Canvas2D = CanvasRenderingContext2D;
/** Where a turning part turns, from 0 to 1 across the picture. */
type Point = [x: number, y: number];
/** What is cut off each side: top, right, bottom, left, from 0 to 1. */
type Clip = [number, number, number, number];
export type Motion =
  | ''
  | 'beam'
  | 'birds'
  | 'blink'
  | 'bats'
  | 'bob'
  | 'breathe'
  | 'curtain'
  | 'curtain2'
  | 'drift'
  | 'dust'
  | 'fall'
  | 'flame'
  | 'float'
  | 'glow'
  | 'haze'
  | 'meteor'
  | 'petals'
  | 'rain'
  | 'rays'
  | 'ride'
  | 'ring'
  | 'ripple'
  | 'rise'
  | 'rumble'
  | 'shimmer'
  | 'smoke'
  | 'spin'
  | 'sway'
  | 'sway-top'
  | 'swim'
  | 'swing'
  | 'tail'
  | 'twinkle'
  | 'water';

export type Stack = {
  c: Canvas2D;
  /** Starts a layer: all that follows is drawn on it. Depth 0 is the sky, 1 the front; nearer layers move more. */
  lay: (name: string, depth: number, motion?: Motion, pivot?: Point, clip?: Clip) => void;
  /** What follows covers the whole picture: the layers so far are not needed. */
  cover: () => void;
  /** Light that lies on the present layer and flickers. */
  light: () => Canvas2D;
  /** The depth of the present layer. */
  depth: () => number;
  live: boolean;
};

export const flat = (c: Canvas2D): Stack => ({
  c,
  lay: () => {},
  cover: () => {},
  light: () => c,
  depth: () => 0,
  live: false,
});

export type Layer = {
  name: string;
  depth: number;
  motion: Motion;
  pivot?: Point;
  clip?: Clip;
  c?: Canvas2D;
  light?: Canvas2D;
};

const PAINTS = new Set(['fill', 'stroke', 'fillRect', 'drawImage']);
const STYLES = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap'] as const;

/** `canvas` makes an empty canvas of the size of the picture. */
export function layered(canvas: () => Canvas2D): Stack & { layers: () => Layer[] } {
  const all: Layer[] = [];
  const painted = new Set<Canvas2D>();
  let now: Layer = { name: 'sky', depth: 0, motion: '' };
  let before: Canvas2D | undefined;
  all.push(now);

  // A layer gets its canvas when something is drawn, and takes over the brush of the layer before it.
  const own = () => {
    if (now.c) return now.c;
    now.c = canvas();
    if (before) for (const style of STYLES) (now.c as unknown as Record<string, unknown>)[style] = before[style];
    before = now.c;
    return now.c;
  };
  const c = new Proxy({} as Canvas2D, {
    get(_, name: string) {
      const ctx = own();
      const value = ctx[name as keyof Canvas2D] as unknown;
      if (typeof value !== 'function') return value;
      if (PAINTS.has(name)) painted.add(ctx);
      return value.bind(ctx);
    },
    set(_, name: string, value) {
      (own() as unknown as Record<string, unknown>)[name] = value;
      return true;
    },
  });
  return {
    c,
    live: true,
    lay(name, depth, motion = '', pivot, clip) {
      now = { name, depth, motion, pivot, clip };
      all.push(now);
    },
    cover: () => void all.splice(0, all.length, now),
    light() {
      now.light ??= canvas();
      painted.add(now.light);
      return now.light;
    },
    depth: () => now.depth,
    layers: () => {
      for (const layer of all) if (layer.c && !painted.has(layer.c)) layer.c = undefined;
      return all.filter((layer) => layer.c || layer.light);
    },
  };
}

const planes = (layers: Layer[]) => layers.reduce((sum, l) => sum + Number(!!l.c) + Number(!!l.light), 0);

/** What a scene loses when a motion stops: most for the parts that it is about, little for the air around them. */
const WORTH: Record<Motion, number> = {
  ...{ beam: 3, blink: 3, flame: 3, spin: 3, swing: 3, tail: 3, water: 3 },
  ...{
    fall: 1.5,
    petals: 1.5,
    rain: 1.5,
    rise: 1.5,
    bob: 1.2,
    curtain: 1.2,
    curtain2: 1.2,
    smoke: 1.2,
    swim: 1.2,
    ride: 1.2,
  },
  ...{
    twinkle: 0.9,
    breathe: 0.6,
    bats: 0.9,
    ring: 0.8,
    float: 0.6,
    rays: 0.5,
    shimmer: 0.5,
    sway: 0.5,
    'sway-top': 0.5,
    dust: 0.5,
  },
  ...{ meteor: 0.4, birds: 0.3, ripple: 0.3, rumble: 0.3, drift: 0.2, glow: 0.2, haze: 0.1, '': 0 },
};

/** Joins neighbours until the cover has at most `most` canvases: first those that lose least by it. */
export function join(layers: Layer[], most: number): Layer[] {
  const list = [...layers];
  const cost = (a: Layer, b: Layer) => {
    if (a.clip || b.clip) return Number.POSITIVE_INFINITY;
    const motions = a.motion === b.motion && !a.pivot && !b.pivot ? 0 : WORTH[a.motion] + WORTH[b.motion];
    return Math.abs(a.depth - b.depth) + motions + (a.light && b.c ? 0.25 : 0);
  };
  const costs = () => list.slice(1).map((b, i) => cost(list[i]!, b));
  for (let all = costs(); all.length; all = costs()) {
    const least = Math.min(...all);
    if (least > 0.12 && (planes(list) <= most || least === Number.POSITIVE_INFINITY)) break;
    const i = all.indexOf(least);
    list.splice(i, 2, merge(list[i]!, list[i + 1]!));
  }
  return list;
}

function merge(a: Layer, b: Layer): Layer {
  // A shooting star that does not fall is only a scratch
  if (a.motion === 'meteor') return b;
  if (b.motion === 'meteor') return a;
  const onto = (to: Canvas2D | undefined, from: Canvas2D | undefined) => {
    if (!to || !from) return to ?? from;
    to.save();
    to.setTransform(1, 0, 0, 1, 0, 0);
    to.globalAlpha = 1;
    to.globalCompositeOperation = 'source-over';
    to.drawImage(from.canvas, 0, 0);
    to.restore();
    return to;
  };
  // The light of the lower layer stays under what the upper one adds
  const lower = b.c ? onto(a.c, a.light) : a.c;
  return {
    ...(a.depth > b.depth ? a : b),
    name: `${a.name}+${b.name}`,
    motion: a.motion === b.motion ? a.motion : '',
    c: onto(lower, b.c),
    light: b.c ? b.light : onto(a.light, b.light),
  };
}
