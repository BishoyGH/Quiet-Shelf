// A night train.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { hills } from '../parts/land';
import { glow } from '../parts/light';

export function train(x: Scene) {
  const { c, W, H, U, r, near, li, hor } = x;
  hills(x, 0.06);
  x.lay('bridge', 0.6);
  const y = x.ys(2.2);
  const s = U * 0.13;
  const d = x.mx > W / 2 ? 1 : -1; // which way it travels
  const at = (a: number) => W * 0.5 + a * s * d;
  // the viaduct
  const span = U * 0.25;
  const deck = s * 0.34;
  c.fillStyle = x.cols(3.1);
  c.beginPath();
  c.rect(0, y, W, H - y);
  for (let X = (W % span) / 2 - span / 2; X < W + span; X += span) {
    const R = span * 0.39;
    c.moveTo(X + R, H);
    c.lineTo(X + R, y + deck + R);
    c.arc(X, y + deck + R, R, 0, Math.PI, true);
    c.lineTo(X - R, H);
  }
  c.fill('evenodd');
  c.fillStyle = near;
  c.fillRect(0, y - s * 0.03, W, s * 0.09);
  x.fog(H * 0.93, U * 0.16, 0.35);
  x.fill(x.ridge(H * 0.94, U * 0.045, false), near);
  x.lay('train', 0.6, 'rumble');
  // the engine
  const box = (a: number, width: number, top: number, height: number) => {
    c.fillStyle = near;
    c.fillRect(Math.min(at(a), at(a + width)), y - top * s, width * s, height * s);
  };
  box(-0.2, 1.25, 0.72, 0.55);
  box(-0.62, 0.52, 1.05, 0.9);
  box(0.7, 0.16, 1.12, 0.45);
  box(0.32, 0.13, 0.86, 0.2);
  c.beginPath();
  c.arc(at(1.05), y - s * 0.45, s * 0.27, 0, 7);
  c.fill();
  for (const q of [-0.42, 0.05, 0.45, 0.85]) {
    c.beginPath();
    c.arc(at(q), y - s * 0.1, s * 0.15, 0, 7);
    c.fill();
  }
  // the carriages
  for (let k = 0; k < 6; k++) {
    box(-2.15 - k * 1.6, 1.45, 0.85, 0.7);
    for (let j = 0; j < 4; j++) {
      const a = -2 - k * 1.6 + j * 0.34;
      x.win(Math.min(at(a), at(a + 0.18)), y - s * 0.7, s * 0.18, s * 0.22);
    }
  }
  x.win(at(-0.45) - s * 0.08, y - s * 0.92, s * 0.16, s * 0.2);
  glow(x, at(1.5), y - s * 0.45, s * 0.75, '#ffe2a0', 0.55);
  x.lay('smoke', 0.62, 'smoke');
  for (let k = 0; k < 16; k++) {
    c.fillStyle = al(mix(li, hor, 0.4), 0.34 - k * 0.016);
    c.beginPath();
    c.arc(
      at(0.78 - k * 0.24) + (r() - 0.5) * s * 0.2,
      y - s * (1.3 + k * 0.12 + r() * 0.2),
      s * (0.15 + k * 0.045),
      0,
      7,
    );
    c.fill();
  }
}
