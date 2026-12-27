// A desk by candlelight.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { candle } from '../parts/light';
import { books, poly } from '../parts/things';

export function desk(x: Scene) {
  const { c, W, H, U, r, near } = x;
  const g = c.createRadialGradient(W * 0.55, H * 0.42, 0, W * 0.55, H * 0.42, Math.max(W, H) * 0.75),
    B = mix(['#7a3b22', '#1f5a50', '#5a2f5c', '#7a5a1f'][(r() * 4) | 0], near, 0.1);
  g.addColorStop(0, mix(B, '#ffc36a', 0.45));
  g.addColorStop(0.45, B);
  g.addColorStop(1, mix(B, '#08060a', 0.78));
  x.cover();
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  x.lay('table', 0.6);
  x.table = 1;
  const y = H * 0.76,
    s = U * 0.3;
  c.fillStyle = '#2a140c';
  c.fillRect(0, y, W, H - y);
  c.fillStyle = '#7a4a26';
  c.fillRect(0, y, W, U * 0.018);
  x.lay('things', 1);
  const X = W * 0.5,
    T = books(x, X - s * 0.75, y, s * 1.05, 2 + ((r() * 3) | 0));
  candle(x, X + s * 0.25, y, s * 0.95);
  const v = seeded(x.w.slug + 'obj')();
  if (v < 0.34) {
    c.fillStyle = '#1c0e0a';
    c.beginPath();
    c.ellipse(X + s * 1.05, y - s * 0.2, s * 0.2, s * 0.22, 0, 0, 7);
    c.fill();
    c.strokeStyle = '#f1dcae';
    c.lineWidth = s * 0.035;
    c.beginPath();
    c.moveTo(X + s * 1.05, y - s * 0.3);
    c.quadraticCurveTo(X + s * 1.2, y - s * 1.0, X + s * 1.55, y - s * 1.15);
    c.stroke();
    poly(
      c,
      [
        [X + s * 1.08, y - s * 0.5],
        [X + s * 1.6, y - s * 1.25],
        [X + s * 1.42, y - s * 0.72],
      ],
      '#f1dcae',
    );
  } else if (v < 0.67) {
    c.fillStyle = '#d9a94f';
    c.beginPath();
    c.arc(X + s * 1.05, y - s * 0.36, s * 0.35, 0, 7);
    c.fill();
    c.fillStyle = '#fff6df';
    c.beginPath();
    c.arc(X + s * 1.05, y - s * 0.36, s * 0.28, 0, 7);
    c.fill();
    c.strokeStyle = '#2a140c';
    c.lineWidth = s * 0.035;
    c.beginPath();
    c.moveTo(X + s * 0.92, y - s * 0.5);
    c.lineTo(X + s * 1.05, y - s * 0.36);
    c.lineTo(X + s * 1.05, y - s * 0.6);
    c.stroke();
    c.fillStyle = '#d9a94f';
    c.fillRect(X + s * 0.98, y - s * 0.82, s * 0.14, s * 0.13);
  } else {
    c.fillStyle = '#f7ecd0';
    c.beginPath();
    c.moveTo(X + s * 1.05, y - s * 0.03);
    c.quadraticCurveTo(X + s * 0.75, y - s * 0.25, X + s * 0.5, y - s * 0.1);
    c.lineTo(X + s * 0.5, y);
    c.lineTo(X + s * 1.6, y);
    c.lineTo(X + s * 1.6, y - s * 0.1);
    c.quadraticCurveTo(X + s * 1.35, y - s * 0.25, X + s * 1.05, y - s * 0.03);
    c.fill();
  }
  if (r() > 0.5) {
    books(x, X - s * 0.7, T, s * 0.6, 1);
  }
}
