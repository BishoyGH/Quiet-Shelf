// A room with a window, curtains and a candle.

import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { hills } from '../parts/land';
import { candle } from '../parts/light';
import { books } from '../parts/things';

export function window(x: Scene) {
  const { c, W, H, U, r, near } = x;
  hills(x, 0.05);
  x.lay('house', 0.45);
  x.house(W * (0.4 + r() * 0.25), x.ys(1.6), U * 0.09, x.cols(2.6));
  x.lay('wall', 0.95);
  const cx = W / 2,
    w = Math.min(W * 0.34, U * 0.36),
    t = H * 0.12,
    b = H * 0.72,
    wall = mix(near, mix(x.far, '#5a3020', 0.4), 0.34);
  c.fillStyle = wall;
  c.beginPath();
  c.rect(0, 0, W, H);
  c.moveTo(cx - w, b);
  c.lineTo(cx - w, t + w);
  c.arc(cx, t + w, w, Math.PI, 0);
  c.lineTo(cx + w, b);
  c.closePath();
  c.fill('evenodd');
  c.strokeStyle = mix(wall, '#e8cfa0', 0.35);
  c.lineWidth = U * 0.022;
  c.beginPath();
  c.moveTo(cx - w, b);
  c.lineTo(cx - w, t + w);
  c.arc(cx, t + w, w, Math.PI, 0);
  c.lineTo(cx + w, b);
  c.moveTo(cx, t);
  c.lineTo(cx, b);
  c.moveTo(cx - w, t + w);
  c.lineTo(cx + w, t + w);
  c.moveTo(cx - w, (t + w + b) / 2);
  c.lineTo(cx + w, (t + w + b) / 2);
  c.stroke();
  [-1, 1].forEach((d) => {
    x.lay('curtain', 1.1, d < 0 ? 'curtain' : 'curtain2');
    const q = c.createLinearGradient(cx + d * w * 0.7, 0, cx + d * w * 1.65, 0);
    const C = mix(['#9c2f35', '#2f6b5c', '#8a5a9c', '#b8803a'][(r() * 4) | 0], near, 0.25);
    q.addColorStop(0, mix(C, near, 0.5));
    q.addColorStop(0.35, C);
    q.addColorStop(0.6, mix(C, near, 0.45));
    q.addColorStop(1, C);
    c.fillStyle = q;
    c.beginPath();
    c.moveTo(cx + d * w * 0.72, 0);
    c.quadraticCurveTo(cx + d * w * 0.75, H * 0.45, cx + d * w * 1.2, H * 0.55);
    c.quadraticCurveTo(cx + d * w * 1.05, H * 0.75, cx + d * w * 1.15, H);
    c.lineTo(cx + d * w * 1.75, H);
    c.lineTo(cx + d * w * 1.75, 0);
    c.fill();
  });
  x.lay('table', 1.05);
  x.table = 1.15;
  c.fillStyle = mix(near, '#6b3d22', 0.5);
  c.fillRect(0, b, W, H - b);
  c.fillStyle = mix(near, '#c98a4a', 0.55);
  c.fillRect(0, b, W, U * 0.025);
  x.lay('things', 1.15);
  const s = U * 0.13;
  books(x, cx - w * 0.45, b + U * 0.07, s * 1.7, 3);
  candle(x, cx + w * 0.45, b + U * 0.07, s * 1.2);
}
