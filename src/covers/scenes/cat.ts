// A cat on a roof before the moon.

import type { Scene } from '../draw';
import { glow } from '../parts/light';
import { poly } from '../parts/things';

export function cat(x: Scene) {
  const { c, W, H, U, near, li } = x;
  const R = Math.min(W * 0.42, U * 0.4),
    cy = H * 0.4;
  x.lay('moon', 0.1);
  glow(x, W / 2, cy, R * 2.1, li, 0.35);
  x.lay('moon', 0.1);
  c.fillStyle = li;
  c.beginPath();
  c.arc(W / 2, cy, R, 0, 7);
  c.fill();
  x.lay('city', 0.4);
  x.city(H * 0.8, U * 0.24, x.cols(2), false);
  const y = H * 0.8,
    s = U * 0.32,
    X = W / 2;
  x.lay('roof', 0.9);
  c.fillStyle = near;
  c.fillRect(0, y, W, H - y);
  for (let q = -U * 0.02; q < W; q += U * 0.1) {
    c.beginPath();
    c.ellipse(q + U * 0.05, y, U * 0.055, U * 0.022, 0, 0, 7);
    c.fill();
  }
  x.lay('tail', 0.9, 'tail', [(X + s * 0.3) / W, (y - s * 0.05) / H]);
  c.strokeStyle = near;
  c.lineCap = 'round';
  c.lineWidth = s * 0.1;
  c.beginPath();
  c.moveTo(X + s * 0.25, y - s * 0.08);
  c.bezierCurveTo(X + s * 0.8, y + s * 0.1, X + s * 0.7, y - s * 0.6, X + s * 0.92, y - s * 0.62);
  c.stroke();
  x.lay('cat', 0.9, 'breathe');
  c.fillStyle = near;
  c.beginPath();
  c.moveTo(X - s * 0.3, y + 2);
  c.bezierCurveTo(X - s * 0.38, y - s * 0.7, X - s * 0.15, y - s * 0.8, X - s * 0.02, y - s * 0.82);
  c.bezierCurveTo(X + s * 0.3, y - s * 0.65, X + s * 0.42, y - s * 0.3, X + s * 0.36, y + 2);
  c.fill();
  c.beginPath();
  c.ellipse(X - s * 0.08, y - s * 0.95, s * 0.22, s * 0.19, 0, 0, 7);
  c.fill();
  poly(
    c,
    [
      [X - s * 0.28, y - s * 1.0],
      [X - s * 0.27, y - s * 1.3],
      [X - s * 0.08, y - s * 1.1],
    ],
    near,
  );
  poly(
    c,
    [
      [X - s * 0.07, y - s * 1.11],
      [X + s * 0.1, y - s * 1.3],
      [X + s * 0.13, y - s * 0.98],
    ],
    near,
  );
  x.lay('eyes', 0.9, 'blink', [0.5, (y - s * 0.95) / H]);
  c.fillStyle = '#ffd257';
  [-0.16, 0.02].forEach((d) => {
    c.beginPath();
    c.ellipse(X + d * s, y - s * 0.95, s * 0.04, s * 0.05, 0, 0, 7);
    c.fill();
  });
}
