// Draws a cover: the sky, what stands far away, the scene, and what is in the air in front of it.
// scripts/covers.ts draws the still files with it, and live.ts the moving covers in the browser.
// Names follow the maths: W and H are the size, U the unit, r() the next random number, c the canvas.
import { seeded } from '../data/random';
import { PALETTES } from './palettes';
import { particles, snow } from './parts/air';
import { city, house } from './parts/buildings';
import { al, mix } from './parts/colour';
import { fill, fog, type Line, ridge } from './parts/land';
import { win } from './parts/light';
import { sky } from './parts/sky';
import type { CoverPlan } from './plan';
import { scenes } from './scenes';
import { landscape } from './scenes/landscape';
import type { Canvas2D, Stack } from './stack';

/** What a scene gets to draw with. */
export type Scene = Omit<Stack, 'c'> & {
  c: Canvas2D;
  r: () => number;
  W: number;
  H: number;
  U: number;
  hz: number; // the horizon
  mx: number; // where the sun or moon is, so that a subject can stand on the other side
  mr: number; // and its size
  top: string;
  mid: string;
  hor: string;
  li: string;
  far: string;
  near: string;
  night: boolean;
  ridge: (base: number, height: number, sharp: boolean) => Line;
  fill: (line: Line, colour: string) => void;
  fog: (y: number, height: number, alpha: number) => void;
  win: (x: number, y: number, width: number, height: number) => void;
  house: (x: number, y: number, size: number, colour: string) => void;
  city: (y: number, size: number, colour: string, domes: boolean) => void;
  cols: (layer: number) => string;
  ys: (layer: number) => number;
  N: number;
  tree: number; // which kind of tree
  table: number; // the depth of the table that a candle stands on
  w: CoverPlan;
};

/** The same plan and size always give the same picture. */
export function draw(w: CoverPlan, W: number, H: number, stack: Stack) {
  const r = seeded(w.slug + 'v');
  r();
  r();
  const { top, mid, horizon: hor, light: li, far, near, night } = PALETTES[w.colours];
  const U = Math.min(W, H * 1.1); // the unit that every subject is sized by
  const hz = H * 0.62;
  const N = 4;
  const s: Scene = {
    ...stack,
    ...{ r, W, H, U, hz, top, mid, hor, li, far, near, night, N, w },
    mx: 0,
    mr: 0,
    table: 1,
    tree: seeded(w.slug + 'tree')(),
    ridge: (...a) => ridge(s, ...a),
    fill: (...a) => fill(s, ...a),
    fog: (...a) => fog(s, ...a),
    win: (...a) => win(s, ...a),
    house: (...a) => house(s, ...a),
    city: (...a) => city(s, ...a),
    cols: (i) => mix(far, near, (i / N) ** 1.25),
    ys: (i) => hz + (H - hz) * (i / N) * 0.78,
  };
  sky(s);
  s.lay('far', 0.24);
  mountains(s);
  s.lay('ground', 0.3);
  (scenes[w.kind] ?? landscape)(s);
  if (w.kind === 'snow' || w.kind === 'sleigh' || (w.kind === 'birch' && w.colours === 'snow')) snow(s);
  if (s.live) particles(s);
}

/** Far mountains, white at the top. */
function mountains(s: Scene) {
  const { c, r, W, H, U, hz, li, far, hor } = s;
  const { kind } = s.w;
  const peaks = kind === 'peaks' || (kind === 'snow' && r() > 0.5);
  if (!peaks && kind !== 'castle' && kind !== 'stars') return;
  const f = s.ridge(hz - U * 0.1, U * (peaks ? 0.3 : 0.15), true);
  s.fill(f, mix(far, hor, 0.45));
  if (peaks) {
    c.save();
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 3) c.lineTo(x, f(x));
    c.lineTo(W, H);
    c.clip();
    const q = c.createLinearGradient(0, hz - U * 0.55, 0, hz);
    q.addColorStop(0, al(li, 0.85));
    q.addColorStop(0.5, al(li, 0.12));
    q.addColorStop(1, al(li, 0));
    c.fillStyle = q;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  s.fog(hz, U * 0.14, 0.6);
}

/** The dots of a fine paper grain, laid over every picture. */
export function grain(size: number, data: Uint8ClampedArray) {
  const r = seeded('grain');
  for (let i = 0; i < size * size * 4; i += 4) {
    data.fill(r() * 255, i, i + 3);
    data[i + 3] = 20;
  }
}
