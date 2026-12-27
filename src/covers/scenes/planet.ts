// A planet over strange rocks.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { glow } from '../parts/light';
import { poly } from '../parts/things';

export function planet(x: Scene) {
  const { c, W, U, r, near, li, hor, mid, far } = x;
  const X = W * (0.35 + r() * 0.3),
    Y = x.hz * 0.5,
    R = U * (0.17 + r() * 0.09),
    a = -0.35 + r() * 0.3;
  x.lay('planet', 0.15, 'float');
  c.save();
  c.translate(X, Y);
  c.rotate(a);
  const ring = (s: number, e: number) => {
    for (let k = 0; k < 4; k++) {
      c.strokeStyle = al(mix(hor, li, k / 4), 0.75 - k * 0.12);
      c.lineWidth = R * 0.07;
      c.beginPath();
      c.ellipse(0, 0, R * (1.42 + k * 0.13), R * (0.34 + k * 0.032), 0, s, e);
      c.stroke();
    }
  };
  ring(Math.PI, 2 * Math.PI);
  const g = c.createLinearGradient(-R, -R, R, R);
  g.addColorStop(0, li);
  g.addColorStop(0.45, hor);
  g.addColorStop(1, mix(mid, near, 0.5));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, R, 0, 7);
  c.fill();
  c.save();
  c.clip();
  for (let k = 0; k < 5; k++) {
    c.fillStyle = al(mid, 0.2);
    c.fillRect(-R, -R + R * (0.25 + k * 0.37), R * 2, R * (0.06 + r() * 0.13));
  }
  c.restore();
  ring(0, Math.PI);
  c.restore();
  c.fillStyle = mix(li, far, 0.3);
  c.beginPath();
  c.arc(W * (X > W / 2 ? 0.16 : 0.84), x.hz * 0.75, U * 0.035, 0, 7);
  c.fill();
  for (let i = 1; i <= x.N; i++) {
    x.lay('rocks', 0.22 + i * 0.2);
    const f = x.ridge(x.ys(i - 1), U * 0.11, true);
    x.fill(f, x.cols(i));
    if (i === 2)
      for (let k = 0; k < 4; k++) {
        const q = W * (0.1 + r() * 0.8),
          h = U * (0.1 + r() * 0.16);
        poly(
          c,
          [
            [q - h * 0.13, f(q) + U * 0.04],
            [q - h * 0.03, f(q) - h],
            [q + h * 0.06, f(q) - h * 0.8],
            [q + h * 0.16, f(q) + U * 0.04],
          ],
          x.cols(2.4),
        );
        glow(x, q, f(q) - h * 0.85, h * 0.5, li, 0.5);
      }
    if (i < x.N) x.fog(x.ys(i), U * 0.08, 0.3);
  }
}
