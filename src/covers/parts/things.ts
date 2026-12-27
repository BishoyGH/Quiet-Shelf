import type { Scene } from '../draw';
import { mix } from './colour';

/** A filled shape with straight sides. */
export const poly = (c: Scene['c'], p: [number, number][], col: string | CanvasGradient) => {
  c.fillStyle = col;
  c.beginPath();
  for (const [x, y] of p) c.lineTo(x, y); // the first lineTo of a path only moves there
  c.fill();
};

/** A pile of books. Returns its top. */
export const books = (x: Scene, X: number, Y: number, s: number, n: number) => {
  const C = ['#b8433a', '#d9a441', '#2f7d6b', '#3c5c9c', '#e8dcc0'];
  let y = Y;
  for (let i = 0; i < n; i++) {
    const h = s * (0.13 + x.r() * 0.05),
      w = s * (0.8 + x.r() * 0.3),
      d = (x.r() - 0.5) * s * 0.16;
    x.c.fillStyle = mix(C[(x.r() * 5) | 0], x.near, 0.3);
    x.c.fillRect(X - w / 2 + d, y - h, w, h);
    x.c.fillStyle = '#ffffff30';
    x.c.fillRect(X - w / 2 + d + w * 0.1, y - h, w * 0.05, h);
    y -= h;
  }
  return y;
};
