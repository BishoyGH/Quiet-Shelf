// A ruined temple.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { hills } from '../parts/land';
import { poly } from '../parts/things';

export function ruins(x: Scene) {
  const { c, W, H, U, r, near } = x;
  hills(x, 0.045);
  x.lay('temple', 0.6);
  const y = x.ys(1.7),
    s = U * 0.42,
    X = W * (x.mx > W / 2 ? 0.36 : 0.64),
    A = mix('#f5e9d0', x.far, 0.32),
    B = mix(A, near, 0.4);
  poly(
    c,
    [
      [X - s * 0.85, y + U * 0.13],
      [X - s * 0.72, y],
      [X + s * 0.72, y],
      [X + s * 0.85, y + U * 0.13],
    ],
    mix(A, near, 0.55),
  );
  [0.0, 0.035].forEach((k, i) => {
    c.fillStyle = i ? A : B;
    c.fillRect(X - s * (0.74 - k), y - s * (0.05 + k), s * (1.48 - k * 2), s * 0.05);
  });
  const n = 6,
    t = y - s * 0.09;
  for (let i = 0; i < n; i++) {
    const q = X - s * 0.62 + i * s * 0.248,
      h = i === n - 1 ? s * 0.4 : i === n - 2 ? s * 0.66 : s * 0.78,
      g = c.createLinearGradient(q - s * 0.05, 0, q + s * 0.05, 0);
    g.addColorStop(0, A);
    g.addColorStop(1, B);
    c.fillStyle = g;
    c.fillRect(q - s * 0.045, t - h, s * 0.09, h);
    if (i < n - 2) {
      c.fillStyle = A;
      c.fillRect(q - s * 0.07, t - h - s * 0.03, s * 0.14, s * 0.04);
    }
    c.fillStyle = al(near, 0.16);
    c.fillRect(q - s * 0.01, t - h, s * 0.012, h);
  }
  const b = t - s * 0.81;
  c.fillStyle = B;
  c.fillRect(X - s * 0.72, b - s * 0.09, s * 0.93, s * 0.09);
  poly(
    c,
    [
      [X - s * 0.74, b - s * 0.09],
      [X - s * 0.12, b - s * 0.33],
      [X + s * 0.06, b - s * 0.26],
      [X + s * 0.13, b - s * 0.09],
    ],
    A,
  );
  x.lay('ground', 0.85);
  x.fill(x.ridge(x.ys(2.5), U * 0.04, false), x.cols(3.2));
  x.lay('cypress', 0.9, 'sway');
  for (let i = 0; i < (W / U) * 5; i++) {
    const q = r() * W,
      h = U * (0.16 + r() * 0.26);
    if (Math.abs(q - X) < s * 0.55) continue;
    c.fillStyle = x.cols(3.3);
    c.beginPath();
    c.ellipse(q, x.ys(2.6) - h * 0.45, h * 0.1, h * 0.55, 0, 0, 7);
    c.fill();
  }
  x.lay('near', 1.15);
  x.fill(x.ridge(H * 0.92, U * 0.03, false), near);
}
