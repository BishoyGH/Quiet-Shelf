// A windmill in a field of wheat.

import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { hills } from '../parts/land';
import { poly } from '../parts/things';

export function field(x: Scene) {
  const { c, W, H, U, r, near, hor } = x;
  hills(x, 0.03);
  x.lay('mill', 0.5);
  const X = W * (x.mx > W / 2 ? 0.28 : 0.7),
    Y = x.ys(1),
    s = U * 0.17,
    d = x.cols(2.7);
  if (r() > 0.4) {
    poly(
      c,
      [
        [X - s * 0.2, Y + s * 0.4],
        [X - s * 0.13, Y - s * 0.75],
        [X + s * 0.13, Y - s * 0.75],
        [X + s * 0.2, Y + s * 0.4],
      ],
      d,
    );
    poly(
      c,
      [
        [X - s * 0.17, Y - s * 0.72],
        [X, Y - s * 1.05],
        [X + s * 0.17, Y - s * 0.72],
      ],
      d,
    );
    x.lay('blades', 0.5, 'spin', [X / W, (Y - s * 0.76) / H]);
    const a = r();
    for (let k = 0; k < 4; k++) {
      c.save();
      c.translate(X, Y - s * 0.76);
      c.rotate(a + (k * Math.PI) / 2);
      c.fillStyle = d;
      c.fillRect(-s * 0.015, 0, s * 0.03, s * 0.95);
      c.fillRect(0, s * 0.2, s * 0.17, s * 0.72);
      c.restore();
    }
    x.lay('millwin', 0.5);
    x.win(X - s * 0.04, Y - s * 0.4, s * 0.08, s * 0.12);
  } else x.house(X, Y + s * 0.2, s * 0.8, d);
  x.lay('wheat', 0.85, 'sway');
  const y0 = x.ys(2.3);
  for (let i = 0; i < (W / U) * 260; i++) {
    const t = r(),
      y = y0 + t * (H - y0) * 1.15,
      h = U * (0.03 + 0.13 * t),
      X2 = r() * W,
      b = (r() - 0.4) * h * 0.4;
    c.strokeStyle = mix(mix(hor, '#e8b04a', 0.5), near, 0.25 + 0.55 * r() * t);
    c.lineWidth = Math.max(0.7, U * 0.004 * (0.5 + t));
    c.beginPath();
    c.moveTo(X2, y);
    c.quadraticCurveTo(X2, y - h * 0.6, X2 + b, y - h);
    c.stroke();
    c.fillStyle = c.strokeStyle;
    c.beginPath();
    c.ellipse(X2 + b, y - h, h * 0.05, h * 0.15, b / h, 0, 7);
    c.fill();
  }
}
