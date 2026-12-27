// Pieces on a chessboard.

import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { poly } from '../parts/things';

export function chess(x: Scene) {
  const { c, W, H, U, near, li, hor, mid } = x;
  const y = H * 0.6,
    cx = W / 2;
  for (let i = 0; i < 9; i++) {
    const a = y + (H - y) * (i / 9) ** 1.9,
      b = y + (H - y) * ((i + 1) / 9) ** 1.9;
    for (let j = -9; j < 9; j++) {
      const k = (t: number) => 0.16 + t * 1.05,
        ta = (a - y) / (H - y),
        tb = (b - y) / (H - y),
        u = U * 0.3;
      poly(
        c,
        [
          [cx + j * u * k(ta), a],
          [cx + (j + 1) * u * k(ta), a],
          [cx + (j + 1) * u * k(tb), b + 1],
          [cx + j * u * k(tb), b + 1],
        ],
        (i + j) & 1 ? mix(near, mid, 0.12) : mix(li, hor, 0.35),
      );
    }
  }
  x.fog(y, U * 0.12, 0.8);
  const P = (X: number, Y: number, s: number, t: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(X, Y, s * 0.3, s * 0.08, 0, 0, 7);
    c.fill();
    c.fillRect(X - s * 0.27, Y - s * 0.12, s * 0.54, s * 0.12);
    c.beginPath();
    c.moveTo(X - s * 0.24, Y - s * 0.1);
    c.quadraticCurveTo(X - s * 0.07, Y - s * 0.4, X - s * 0.09, Y - s * t * 0.75);
    c.lineTo(X + s * 0.09, Y - s * t * 0.75);
    c.quadraticCurveTo(X + s * 0.07, Y - s * 0.4, X + s * 0.24, Y - s * 0.1);
    c.fill();
    c.fillRect(X - s * 0.17, Y - s * t * 0.78, s * 0.34, s * 0.06);
    if (t < 0.9) {
      c.beginPath();
      c.arc(X, Y - s * t * 0.96, s * 0.16, 0, 7);
      c.fill();
    } else {
      poly(
        c,
        [
          [X - s * 0.1, Y - s * t * 0.76],
          [X - s * 0.2, Y - s * t * 1.05],
          [X - s * 0.1, Y - s * t * 0.96],
          [X, Y - s * t * 1.1],
          [X + s * 0.1, Y - s * t * 0.96],
          [X + s * 0.2, Y - s * t * 1.05],
          [X + s * 0.1, Y - s * t * 0.76],
        ],
        col,
      );
      c.beginPath();
      c.arc(X, Y - s * t * 1.12, s * 0.045, 0, 7);
      c.fill();
    }
  };
  x.lay('back pieces', 0.5);
  const L = '#fff3dc',
    D = near;
  P(cx - U * 0.3, y + U * 0.06, U * 0.17, 0.8, D);
  P(cx + U * 0.33, y + U * 0.08, U * 0.2, 1.3, D);
  P(cx - U * 0.12, y + U * 0.05, U * 0.16, 1.3, mix(L, hor, 0.3));
  x.lay('front pieces', 1.15);
  P(cx + U * 0.12, H * 0.88, U * 0.44, 1.3, D);
  P(cx - U * 0.26, H * 0.9, U * 0.4, 0.8, L);
}
