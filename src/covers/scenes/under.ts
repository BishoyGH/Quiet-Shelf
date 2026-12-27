// Under the sea.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { poly } from '../parts/things';

export function under(x: Scene) {
  const { c, W, H, U, r, near, li, hor, mid, top, far } = x;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(hor, mid, 0.3));
  g.addColorStop(0.45, mix(mid, top, 0.35));
  g.addColorStop(1, near);
  x.cover();
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  x.lay('rays', 0.2, 'rays');
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let i = 0; i < 7; i++) {
    const X = W * (0.05 + i * 0.15),
      q = c.createLinearGradient(0, 0, 0, H * 0.85);
    q.addColorStop(0, al(li, 0.34));
    q.addColorStop(1, al(li, 0));
    poly(
      c,
      [
        [X, -5],
        [X + U * (0.05 + r() * 0.09), -5],
        [X + U * (0.25 + r() * 0.2), H * 0.85],
        [X - U * 0.02, H * 0.85],
      ],
      q,
    );
  }
  c.restore();
  x.lay('columns', 0.45);
  const y = H * 0.74;
  for (let i = 0; i < 5; i++) {
    const X = W * (0.12 + i * 0.19),
      h = U * (0.2 + r() * 0.34),
      b = U * 0.034,
      d = mix(mid, near, 0.55);
    c.fillStyle = d;
    c.fillRect(X - b, y - h, b * 2, h + U * 0.1);
    if (r() > 0.35) {
      c.fillRect(X - b * 1.5, y - h - b * 0.8, b * 3, b * 0.9);
    }
  }
  x.fill(x.ridge(y + U * 0.02, U * 0.04, false), mix(mid, near, 0.72));
  x.lay('weeds', 0.9, 'sway');
  for (let i = 0; i < (W / U) * 15; i++) {
    const X = r() * W,
      h = U * (0.12 + r() * 0.3);
    c.strokeStyle = mix(near, far, 0.2 * r());
    c.lineWidth = U * 0.013;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(X, H);
    c.bezierCurveTo(X + U * 0.06, H - h * 0.4, X - U * 0.06, H - h * 0.7, X + U * 0.03, H - h);
    c.stroke();
  }
  x.lay('fish', 0.6, 'swim');
  for (let i = 0; i < 15; i++) {
    const X = W * (0.3 + r() * 0.45),
      Y = H * (0.28 + r() * 0.22),
      s = U * (0.016 + r() * 0.012);
    c.fillStyle = al(near, 0.75);
    c.beginPath();
    c.ellipse(X, Y, s, s * 0.42, 0, 0, 7);
    c.fill();
    poly(
      c,
      [
        [X + s * 0.8, Y],
        [X + s * 1.6, Y - s * 0.5],
        [X + s * 1.6, Y + s * 0.5],
      ],
      al(near, 0.75),
    );
  }
  x.lay('bubbles', 0.8, 'rise');
  for (let i = 0; i < 26; i++) {
    c.strokeStyle = al(li, 0.4);
    c.lineWidth = 1;
    c.beginPath();
    c.arc(W * r(), H * r(), U * (0.003 + r() * 0.01), 0, 7);
    c.stroke();
  }
  x.lay('near', 1.15);
  x.fill(x.ridge(H * 0.94, U * 0.04, false), near);
}
