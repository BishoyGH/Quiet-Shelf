// A lighthouse over the sea.

import type { Scene } from '../draw';
import { al } from '../parts/colour';
import { glow } from '../parts/light';
import { poly } from '../parts/things';
import { water } from '../parts/water';

export function lighthouse(x: Scene) {
  const { c, W, H, U, near } = x;
  water(x, x.hz);
  const L = x.mx < W / 2,
    X = W * (L ? 0.72 : 0.28),
    Y = x.hz + U * 0.02,
    s = U * 0.44;
  x.lay('beam', 0.5, 'beam', [X / W, (Y - s * 1.02) / H]);
  const f = x.ridge(0, U * 0.03, true);
  c.save();
  c.globalCompositeOperation = 'screen';
  [
    [1, -0.1],
    [-1, 0.12],
  ].forEach(([d, t]) => {
    const q = c.createLinearGradient(X, 0, X + d * W * 0.8, 0);
    q.addColorStop(0, al('#fff1b8', 0.75));
    q.addColorStop(1, al('#fff1b8', 0));
    poly(
      c,
      [
        [X, Y - s * 1.02],
        [X + d * W, Y - s * (1.3 + t)],
        [X + d * W, Y - s * (0.72 + t)],
      ],
      q,
    );
  });
  c.restore();
  x.lay('tower', 0.5);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, x.hz + U * 0.09);
  c.clip();
  x.fill((q) => x.hz + U * 0.12 - Math.exp(-(((q - X) / (U * 0.3)) ** 2)) * U * 0.19 + f(q) * 0.5, x.cols(3));
  c.restore();
  const y = Y - U * 0.03;
  poly(
    c,
    [
      [X - s * 0.15, y],
      [X - s * 0.09, y - s * 0.88],
      [X + s * 0.09, y - s * 0.88],
      [X + s * 0.15, y],
    ],
    '#f5efe2',
  );
  [0, 2, 4].forEach((k) => {
    const a = y - s * (0.02 + k * 0.18),
      b = a - s * 0.17,
      w = (t: number) => s * (0.15 - 0.06 * ((y - t) / (s * 0.88)));
    poly(
      c,
      [
        [X - w(a), a],
        [X - w(b), b],
        [X + w(b), b],
        [X + w(a), a],
      ],
      '#c23f33',
    );
  });
  c.fillStyle = al(near, 0.25);
  poly(
    c,
    [
      [X + s * 0.02, y],
      [X + s * 0.02, y - s * 0.88],
      [X + s * 0.09, y - s * 0.88],
      [X + s * 0.15, y],
    ],
    al(near, 0.25),
  );
  c.fillStyle = near;
  c.fillRect(X - s * 0.12, y - s * 0.91, s * 0.24, s * 0.035);
  x.win(X - s * 0.06, y - s * 1.04, s * 0.12, s * 0.13);
  poly(
    c,
    [
      [X - s * 0.1, y - s * 1.03],
      [X, y - s * 1.17],
      [X + s * 0.1, y - s * 1.03],
    ],
    near,
  );
  glow(x, X, y - s * 0.98, s * 0.6, '#fff1b8', 0.9);
  x.lay('near', 1.1);
  x.fill(x.ridge(H * 0.96, U * 0.04, true), near);
}
