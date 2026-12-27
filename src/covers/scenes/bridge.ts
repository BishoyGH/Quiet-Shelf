// A bridge over the river of a city.

import type { Scene } from '../draw';
import { al, LIT } from '../parts/colour';
import { poly } from '../parts/things';
import { water } from '../parts/water';

export function bridge(x: Scene) {
  const { c, W, H, U, r, near } = x;
  const y = x.hz + U * 0.02;
  x.lay('city', 0.25);
  x.city(y, U * 0.4, x.cols(1.3), true);
  x.fog(y, U * 0.12, 0.5);
  x.lay('water', 0.35);
  water(x, y);
  x.lay('reflections', 0.36, 'shimmer');
  for (let i = 0; i < (W / U) * 26; i++) {
    const X = r() * W,
      l = U * (0.05 + r() * 0.22);
    const q = c.createLinearGradient(0, y, 0, y + l);
    q.addColorStop(0, al(LIT, 0.5));
    q.addColorStop(1, al(LIT, 0));
    c.fillStyle = q;
    c.fillRect(X, y, U * 0.008, l);
  }
  x.lay('bridge', 0.9);
  const b = H * 0.8,
    n = Math.max(2, Math.round((W / U) * 1.6)),
    d = x.cols(3.5),
    R = W / n;
  c.fillStyle = d;
  c.beginPath();
  c.rect(0, b - U * 0.15, W, U * 0.07 + U * 0.17);
  for (let i = 0; i < n; i++) {
    const X = (i + 0.5) * R;
    c.moveTo(X + R * 0.38, b + U * 0.1);
    c.arc(X, b + U * 0.1, Math.min(R * 0.38, U * 0.15), 0, Math.PI, true);
  }
  c.fill('evenodd');
  c.fillRect(0, b - U * 0.2, W, U * 0.018);
  for (let X = 0; X < W; X += U * 0.04) c.fillRect(X, b - U * 0.2, U * 0.007, U * 0.06);
  for (let i = 0; i <= n; i++) {
    const X = i * R;
    c.fillStyle = d;
    c.fillRect(X - U * 0.006, b - U * 0.42, U * 0.012, U * 0.25);
    x.win(X - U * 0.014, b - U * 0.46, U * 0.028, U * 0.045);
  }
  x.lay('people', 0.95);
  const p = W * (0.4 + r() * 0.2);
  c.fillStyle = near;
  [0, U * 0.055].forEach((o, k) => {
    c.beginPath();
    c.arc(p + o, b - U * (0.3 + k * 0.012), U * 0.018, 0, 7);
    c.fill();
    poly(
      c,
      [
        [p + o - U * 0.014, b - U * 0.285],
        [p + o + U * 0.014, b - U * 0.285],
        [p + o + U * (k ? 0.04 : 0.024), b - U * 0.14],
        [p + o - U * (k ? 0.03 : 0.024), b - U * 0.14],
      ],
      near,
    );
  });
}
