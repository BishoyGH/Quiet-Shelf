// A night outside: people sitting around a fire.
import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { hills } from '../parts/land';
import { glow } from '../parts/light';
import { person } from '../parts/people';
import { tree } from '../parts/trees';

export function campfire(x: Scene) {
  const { c, W, H, U, r, near } = x;
  hills(x, 0.04);
  x.lay('trees', 0.7);
  for (const at of [-0.02, 0.1, 0.2, 0.83, 0.93, 1.03])
    tree(c, x.tree, W * at, H * (0.86 + r() * 0.02), U * (0.34 + r() * 0.16), x.cols(3));
  x.fill(x.ridge(H * 0.86, U * 0.02, false), x.cols(3.3));
  const X = W * 0.5,
    Y = H * 0.9,
    s = U * 0.15;
  c.fillStyle = mix(near, '#c4602a', 0.3);
  c.beginPath();
  c.ellipse(X, Y, U * 0.36, U * 0.06, 0, 0, 7);
  c.fill();
  glow(x, X, Y - s * 0.5, U * 0.5, '#ff9a3c', 0.75);
  x.lay('flame', 0.95, 'flame', [0.5, Y / H]);
  for (const [k, colour] of [
    [1, '#f0702a'],
    [0.7, '#ffb03c'],
    [0.38, '#fff0b0'],
  ] as const) {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(X - s * 0.42 * k, Y);
    c.quadraticCurveTo(X - s * 0.55 * k, Y - s * 0.55 * k, X - s * 0.12 * k, Y - s * 0.9 * k);
    c.quadraticCurveTo(X - s * 0.05 * k, Y - s * 1.1 * k, X + s * 0.05 * k, Y - s * 1.4 * k);
    c.quadraticCurveTo(X + s * 0.15 * k, Y - s * 0.9 * k, X + s * 0.32 * k, Y - s * 0.75 * k);
    c.quadraticCurveTo(X + s * 0.5 * k, Y - s * 0.35 * k, X + s * 0.42 * k, Y);
    c.fill();
  }
  x.lay('people', 1);
  c.strokeStyle = mix(near, '#5a2f1c', 0.5);
  c.lineCap = 'round';
  c.lineWidth = s * 0.16;
  c.beginPath();
  c.moveTo(X - s * 0.55, Y + s * 0.08);
  c.lineTo(X + s * 0.5, Y - s * 0.12);
  c.moveTo(X + s * 0.55, Y + s * 0.08);
  c.lineTo(X - s * 0.5, Y - s * 0.12);
  c.stroke();
  person(c, X - U * 0.27, Y + s * 0.1, s * 1.15, near);
  person(c, X + U * 0.25, Y + s * 0.05, s * 1.25, near);
  person(c, X + U * 0.36, Y + s * 0.25, s * 0.95, near);
  x.lay('near', 1.15);
  x.fill(x.ridge(H * 0.965, U * 0.02, false), near);
}
