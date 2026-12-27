// Birches and falling leaves.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { hills } from '../parts/land';

export function birch(x: Scene) {
  const { c, W, H, U, r, near, hor } = x;
  hills(x, 0.03);
  const n = Math.round((W / U) * 6) + 2;
  for (let l = 0; l < 2; l++) {
    x.lay('birch', l ? 1 : 0.6);
    for (let i = 0; i < n; i++) {
      const X = ((i + 0.2 + r() * 0.6) * W) / n,
        s = U * (l ? 0.05 : 0.024) * (0.7 + r() * 0.5),
        col = l ? mix('#f6f1e6', near, 0.06) : mix('#f0ebe2', x.far, 0.5),
        y = l ? H : x.ys(2.6);
      c.save();
      c.translate(X, y);
      c.rotate((r() - 0.5) * 0.09);
      c.fillStyle = col;
      c.fillRect(-s / 2, -H * 1.2, s, H * 1.2);
      c.fillStyle = al(near, l ? 0.3 : 0.12);
      c.fillRect(s * 0.2, -H * 1.2, s * 0.3, H * 1.2);
      c.fillStyle = l ? near : mix(near, x.far, 0.5);
      for (let k = 0; k < 13; k++) {
        const Y = -r() * H;
        c.beginPath();
        c.ellipse((r() - 0.5) * s * 0.7, Y, s * (0.18 + r() * 0.25), s * 0.07, 0, 0, 7);
        c.fill();
      }
      c.restore();
    }
  }
  x.lay('leaves', 1.05, 'sway-top');
  const L = ['#e8792c', '#f3b23c', '#c94a2b', hor];
  for (let i = 0; i < (W * H) / 420; i++) {
    const Y = r() ** 1.7 * H * 0.75;
    c.fillStyle = al(L[(r() * 4) | 0].startsWith('#') ? L[(r() * 4) | 0] : hor, 0.8);
    c.beginPath();
    c.ellipse(r() * W, Y, U * 0.011, U * 0.006, r() * 3, 0, 7);
    c.fill();
  }
  x.lay('near', 1.2);
  x.fill(x.ridge(H * 0.95, U * 0.03, false), near);
}
