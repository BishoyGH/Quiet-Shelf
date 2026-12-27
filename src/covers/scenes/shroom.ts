// Giant mushrooms.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { hills } from '../parts/land';
import { glow } from '../parts/light';
import { poly } from '../parts/things';

export function shroom(x: Scene) {
  const { c, W, H, U, r, near, li } = x;
  hills(x, 0.04);
  for (let l = 0; l < 3; l++) {
    x.lay('shrooms', 0.55 + l * 0.22, 'breathe');
    for (let i = 0; i < (W / U) * (4 - l) + 1; i++) {
      const s = U * (0.09 + l * 0.12) * (0.7 + r() * 0.6),
        X = W * (0.12 + r() * 0.76),
        y = x.ys(1.4 + l * 0.95) + U * 0.06,
        h = s * (1.1 + r() * 0.7),
        C = mix(['#e0463c', '#f08a3c', '#e85d8f', '#5fb8a8'][(r() * 4) | 0], mix(near, x.far, 0.4), 0.55 - l * 0.24);
      poly(
        c,
        [
          [X - s * 0.12, y],
          [X - s * 0.08, y - h],
          [X + s * 0.08, y - h],
          [X + s * 0.16, y],
        ],
        mix('#f8ead2', near, 0.42 - l * 0.16),
      );
      c.fillStyle = C;
      c.beginPath();
      c.ellipse(X, y - h, s * 0.62, s * 0.46, 0, Math.PI, 0);
      c.ellipse(X, y - h, s * 0.62, s * 0.1, 0, 0, Math.PI);
      c.fill();
      c.fillStyle = al('#fff6e0', 0.75);
      [
        [-0.3, -0.2, 0.07],
        [0, -0.32, 0.09],
        [0.3, -0.16, 0.06],
        [0.13, -0.1, 0.045],
        [-0.12, -0.09, 0.05],
      ].forEach((q) => {
        c.beginPath();
        c.ellipse(X + q[0] * s, y - h + q[1] * s, q[2] * s, q[2] * s * 0.75, 0, 0, 7);
        c.fill();
      });
    }
  }
  x.lay('spores', 1, 'float');
  for (let i = 0; i < 30; i++) glow(x, r() * W, x.hz + r() * (H - x.hz) * 0.8, U * 0.03, li, 0.8);
  x.lay('near', 1.2);
  x.fill(x.ridge(H * 0.96, U * 0.03, false), near);
  const X = W * 0.5,
    s = U * 0.12,
    Y = H * 0.96;
  c.fillStyle = near;
  [-1, 1].forEach((d) => {
    c.beginPath();
    c.ellipse(X + d * s * 0.13, Y - s * 1.45, s * 0.075, s * 0.36, d * 0.14, 0, 7);
    c.fill();
  });
  c.beginPath();
  c.arc(X, Y - s * 1.0, s * 0.24, 0, 7);
  c.fill();
  c.beginPath();
  c.ellipse(X, Y - s * 0.38, s * 0.33, s * 0.46, 0, 0, 7);
  c.fill();
}
