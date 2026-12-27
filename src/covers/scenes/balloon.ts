// Three balloons over misty hills.
import type { Scene } from '../draw';
import { glow } from '../parts/light';

export function balloon(x: Scene) {
  const { W, H, U, r } = x;
  for (let i = 1; i <= x.N; i++) {
    x.lay('hill', 0.18 + i * 0.2);
    x.fill(x.ridge(x.ys(i - 0.3), U * 0.05, false), x.cols(i));
    if (i < x.N) x.fog(x.ys(i), U * 0.1, 0.55);
  }
  x.lay('balloon', 0.3, 'float');
  one(x, W * 0.8, H * 0.25, U * 0.09, '#3c7f8c', '#f4e3b8');
  x.lay('balloon', 0.55, 'float');
  one(x, W * 0.2, H * 0.36, U * 0.13, '#d9a441', '#fff3d8');
  x.lay('balloon', 1, 'float');
  one(x, W * (0.5 + r() * 0.08), H * 0.36, U * 0.27, '#c8473c', '#ffe6b8');
}

function one(x: Scene, X: number, Y: number, s: number, colour: string, stripes: string) {
  const { c } = x;
  c.beginPath();
  c.moveTo(X - s * 0.12, Y + s * 0.62);
  c.bezierCurveTo(X - s * 0.75, Y + s * 0.1, X - s * 0.55, Y - s * 0.62, X, Y - s * 0.62);
  c.bezierCurveTo(X + s * 0.55, Y - s * 0.62, X + s * 0.75, Y + s * 0.1, X + s * 0.12, Y + s * 0.62);
  c.fillStyle = colour;
  c.fill();
  c.fillStyle = stripes;
  for (const k of [-0.36, 0, 0.36]) {
    c.beginPath();
    c.ellipse(X + k * s * 1.02, Y - s * 0.02, s * 0.085, s * (k ? 0.5 : 0.6), k * -0.35, 0, 7);
    c.fill();
  }
  c.fillStyle = '#7a4a26';
  c.fillRect(X - s * 0.1, Y + s * 0.78, s * 0.2, s * 0.15);
  c.strokeStyle = '#7a4a26';
  c.lineWidth = s * 0.015;
  c.beginPath();
  for (const d of [-1, 1]) {
    c.moveTo(X + d * s * 0.1, Y + s * 0.62);
    c.lineTo(X + d * s * 0.09, Y + s * 0.78);
  }
  c.stroke();
  glow(x, X, Y + s * 0.6, s * 0.5, '#ffb648', 0.6);
}
