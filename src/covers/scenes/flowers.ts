// A meadow in flower.

import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { hills } from '../parts/land';

export function flowers(x: Scene) {
  const { c, W, H, U, r, near } = x;
  hills(x, 0.045);
  const y0 = x.ys(1.6),
    C = [
      ['#e8412f', '#7c1220'],
      ['#f4f0ff', '#f3b23c'],
      ['#7a5bd0', '#f7d34a'],
      ['#ff8fb0', '#7c1240'],
    ][(r() * 4) | 0];
  for (let i = 0; i < (W / U) * 130; i++) {
    if (i % Math.ceil(((W / U) * 130) / 4) === 0) x.lay('flowers', 0.6 + 0.6 * (i / ((W / U) * 130)), 'sway');
    const t = i / ((W / U) * 130),
      y = y0 + t * t * (H * 1.06 - y0),
      s = U * (0.008 + 0.034 * t * t),
      X = r() * W;
    c.strokeStyle = mix(near, '#3f7a48', 0.4 * (1 - t) + 0.15);
    c.lineWidth = Math.max(0.6, s * 0.16);
    c.beginPath();
    c.moveTo(X, y + s * 4);
    c.quadraticCurveTo(X + s * 0.4, y + s * 2, X, y);
    c.stroke();
    c.fillStyle = mix(C[0], near, 0.3 * (1 - t) * r());
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + i;
      c.beginPath();
      c.ellipse(X + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.42, s * 0.55, s * 0.42, a, 0, 7);
      c.fill();
    }
    c.fillStyle = C[1];
    c.beginPath();
    c.arc(X, y, s * 0.28, 0, 7);
    c.fill();
  }
}
