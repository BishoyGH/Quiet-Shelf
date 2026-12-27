import type { Scene } from '../draw';
import { al } from './colour';

export type Line = (x: number) => number;

/** The outline of hills, or of mountains if it is sharp. */
export const ridge = (s: Scene, b: number, a: number, sharp: boolean) => {
  const { r, U } = s;
  const p = Array.from({ length: 7 }, () => r() * 6.28),
    q = r() * 3;
  return (at: number) => {
    const x = (at / U) * 2 + q;
    let v = 0;
    for (let i = 0; i < 7; i++)
      v +=
        (sharp ? Math.abs(Math.sin(x * (1.1 * 1.85 ** i) + p[i])) * 1.4 - 0.8 : Math.sin(x * (1 * 1.8 ** i) + p[i])) *
        (sharp ? 0.56 : 0.36) ** i;
    return b - a * v;
  };
};

/** Everything under a line, in one colour. */
export const fill = (s: Scene, f: Line, col: string) => {
  const { c, W, H } = s;
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W + 4; x += Math.max(2, W / 260)) c.lineTo(x, f(x));
  c.lineTo(W, H);
  c.fill();
};

export const fog = (s: Scene, y: number, h: number, a: number) => {
  const { c, W, hor } = s;
  const depth = s.depth();
  s.lay('fog', depth, 'haze');
  const q = c.createLinearGradient(0, y - h, 0, y + h);
  q.addColorStop(0, al(hor, 0));
  q.addColorStop(0.6, al(hor, a));
  q.addColorStop(1, al(hor, 0));
  c.fillStyle = q;
  c.fillRect(0, y - h, W, h * 2);
  s.lay('after fog', depth);
};

/** Rows of hills down to the lower edge, with fog between them. */
export const hills = (x: Scene, a = 0.05) => {
  for (let i = 1; i <= x.N; i++) {
    x.lay('hill', 0.22 + i * 0.17);
    const f = x.ridge(x.ys(i - 1), x.U * a, false);
    x.fill(f, x.cols(i));
    if (i < x.N) x.fog(x.ys(i), x.U * 0.08, 0.35 - 0.08 * i);
  }
};
