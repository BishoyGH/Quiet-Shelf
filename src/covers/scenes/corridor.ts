// Arches that lead into the dark.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { glow } from '../parts/light';
import { poly } from '../parts/things';

export function corridor(x: Scene) {
  const { c, W, H, U, near, li, hor, mid } = x;
  x.cover();
  c.fillStyle = near;
  c.fillRect(0, 0, W, H);
  const cx = W / 2,
    n = 7;
  for (let i = 0; i < n; i++) {
    x.lay('arch', 1.3 - i * 0.18);
    const t = i / (n - 1),
      k = (1 - t) ** 1.35 * 0.94 + 0.09,
      w = Math.min(W * 0.6, U * 0.62) * k,
      h = H * 0.96 * k,
      b = H * (0.62 + 0.4 * k);
    c.fillStyle = i === n - 1 ? li : mix(near, mix(mid, hor, t), 0.12 + t * 0.62);
    c.beginPath();
    c.moveTo(cx - w, b);
    c.lineTo(cx - w, b - h + w);
    c.arc(cx, b - h + w, w, Math.PI, 0);
    c.lineTo(cx + w, b);
    c.fill();
    if (i < n - 1) {
      c.fillStyle = al(near, 0.35);
      c.fillRect(cx - w, b - h * 0.02, w * 2, h * 0.02);
      if (i % 2 === 0 && i < 5)
        [-1, 1].forEach((d) => {
          const X = cx + d * w * 0.9,
            Y = b - h * 0.52;
          glow(x, X, Y, U * 0.18 * k, '#ffb648', 0.9);
          c.fillStyle = '#ffe2a0';
          c.beginPath();
          c.ellipse(X, Y, U * 0.012 * k, U * 0.028 * k, 0, 0, 7);
          c.fill();
        });
    }
  }
  glow(x, cx, H * 0.6, U * 0.5, hor, 0.8);
  x.lay('figure', 0.35);
  const s = U * 0.12;
  c.fillStyle = near;
  c.beginPath();
  c.arc(cx, H * 0.7 - s * 1.05, s * 0.13, 0, 7);
  c.fill();
  poly(
    c,
    [
      [cx - s * 0.1, H * 0.7 - s * 0.93],
      [cx + s * 0.1, H * 0.7 - s * 0.93],
      [cx + s * 0.25, H * 0.7],
      [cx - s * 0.25, H * 0.7],
    ],
    near,
  );
}
