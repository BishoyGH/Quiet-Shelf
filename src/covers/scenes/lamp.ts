// Street lamps.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { glow } from '../parts/light';
import { poly } from '../parts/things';

export function lamp(x: Scene) {
  const { c, W, H, U, r, near } = x;
  x.lay('city', 0.25);
  x.city(x.hz + U * 0.06, U * 0.55, x.cols(1.2), x.w.russian);
  x.fog(x.hz, U * 0.2, 0.5);
  x.lay('street', 0.55);
  const y = H * 0.72;
  const g = c.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, x.cols(2));
  g.addColorStop(1, near);
  c.fillStyle = g;
  c.fillRect(0, y, W, H - y);
  const n = 4,
    L = r() > 0.5;
  for (let i = 0; i < n; i++) {
    x.lay('lamp', 0.5 + i * 0.22);
    const k = 0.35 + i * 0.3,
      X = L ? W * 0.5 + U * (-0.28 + 0.0 * i) + W * (0.36 - i * 0.24) : W * 0.5 - U * -0.28 - W * (0.36 - i * 0.24),
      b = y + U * 0.06 * i * i * 0.6 + U * 0.02,
      h = U * 0.62 * k,
      d = x.cols(2.2 + i * 0.6);
    c.fillStyle = d;
    c.fillRect(X - h * 0.018, b - h, h * 0.036, h);
    c.fillRect(X - h * 0.05, b - h * 0.05, h * 0.1, h * 0.05);
    c.fillRect(X - h * 0.09, b - h * 0.86, h * 0.18, h * 0.02);
    poly(
      c,
      [
        [X - h * 0.055, b - h],
        [X - h * 0.08, b - h * 1.16],
        [X + h * 0.08, b - h * 1.16],
        [X + h * 0.055, b - h],
      ],
      '#ffe7a8',
    );
    poly(
      c,
      [
        [X - h * 0.1, b - h * 1.15],
        [X, b - h * 1.26],
        [X + h * 0.1, b - h * 1.15],
      ],
      d,
    );
    glow(x, X, b - h * 1.08, h * 0.62, '#ffc661', 0.85);
    c.save();
    c.globalCompositeOperation = 'screen';
    c.fillStyle = al('#ffc661', 0.16);
    c.beginPath();
    c.ellipse(X, b, h * 0.5, h * 0.07, 0, 0, 7);
    c.fill();
    c.restore();
  }
  x.lay('walker', 1.05, 'breathe');
  const X = W * (L ? 0.36 : 0.64),
    s = U * 0.17,
    Y = H * 0.9;
  c.fillStyle = mix(near, '#000000', 0.4);
  c.beginPath();
  c.arc(X, Y - s * 1.12, s * 0.12, 0, 7);
  c.fill();
  c.fillRect(X - s * 0.2, Y - s * 1.2, s * 0.4, s * 0.04);
  c.fillRect(X - s * 0.12, Y - s * 1.4, s * 0.24, s * 0.22);
  poly(
    c,
    [
      [X - s * 0.16, Y - s],
      [X + s * 0.16, Y - s],
      [X + s * 0.24, Y - s * 0.25],
      [X + s * 0.1, Y],
      [X - s * 0.1, Y],
      [X - s * 0.24, Y - s * 0.25],
    ],
    mix(near, '#000000', 0.4),
  );
  if (r() > 0.45) {
    x.lay('rain', 1.2, 'rain');
    c.strokeStyle = al(x.li, 0.22);
    c.lineWidth = Math.max(0.6, U * 0.002);
    for (let i = 0; i < (W * H) / 1300; i++) {
      const a = r() * W,
        b = r() * H;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(a - U * 0.012, b + U * 0.05);
      c.stroke();
    }
  }
}
