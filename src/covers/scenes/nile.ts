// A wide warm river with palms, a dome and a minaret, and boats with slanting sails.
import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { poly } from '../parts/things';
import { water } from '../parts/water';

export function nile(x: Scene) {
  const { c, W, H, U, near, hor, far, hz: y } = x;
  x.fill(x.ridge(y - U * 0.02, U * 0.035, false), x.cols(1));
  const FAR_PALMS: [number, number][] = [
    [0.1, 0.16],
    [0.16, 0.2],
    [0.76, 0.13],
    [0.82, 0.18],
    [0.9, 0.14],
  ];
  for (const [at, s] of FAR_PALMS) palm(c, W * at, y, U * s, x.cols(1.6));
  c.fillStyle = x.cols(1.4);
  c.beginPath();
  c.arc(W * 0.5, y - U * 0.03, U * 0.05, Math.PI, 0);
  c.fill();
  c.fillRect(W * 0.5 - U * 0.06, y - U * 0.035, U * 0.12, U * 0.05);
  c.fillRect(W * 0.5 + U * 0.075, y - U * 0.17, U * 0.014, U * 0.19);
  x.lay('water', 0.35);
  water(x, y);
  x.lay('felucca', 0.45, 'bob');
  felucca(x, W * 0.74, y + U * 0.06, U * 0.12, x.cols(3), mix('#fff6e0', hor, 0.35));
  x.lay('felucca', 0.8, 'bob');
  felucca(x, W * 0.46, y + U * 0.2, U * 0.27, mix(near, far, 0.12), '#fff6e0');
  x.lay('palms', 1.15, 'sway');
  palm(c, W * 0.1, H * 0.93, U * 0.55, near);
  palm(c, W * 0.2, H * 0.95, U * 0.4, near);
  x.lay('shore', 1.15);
  x.fill((z) => H * 0.98 - Math.max(0, 1 - z / (W * 0.5)) * U * 0.12, near);
}

function palm(c: Scene['c'], X: number, Y: number, s: number, colour: string) {
  const top = X + s * 0.03;
  c.strokeStyle = colour;
  c.lineCap = 'round';
  c.lineWidth = s * 0.05;
  c.beginPath();
  c.moveTo(X, Y);
  c.quadraticCurveTo(X + s * 0.12, Y - s * 0.5, top, Y - s);
  c.stroke();
  c.fillStyle = colour;
  for (const a of [-2.9, -2.5, -2, -1.2, -0.7, -0.25, 0.1, 3.2]) {
    const ex = top + Math.cos(a) * s * 0.46,
      ey = Y - s * 0.86 + Math.sin(a) * s * 0.26,
      high = Math.min(ey, Y - s);
    c.beginPath();
    c.moveTo(top, Y - s);
    c.quadraticCurveTo((X + ex) / 2, high - s * 0.16, ex, ey);
    c.quadraticCurveTo((X + ex) / 2, high - s * 0.06, top, Y - s * 0.97);
    c.fill();
  }
}

function felucca({ c, far }: Scene, X: number, Y: number, s: number, hull: string, sail: string) {
  const foot: [number, number] = [X - s * 0.05, Y - s * 0.06],
    top: [number, number] = [X + s * 0.34, Y - s * 1.2];
  poly(c, [foot, top, [X + s * 0.42, Y - s * 0.1]], sail);
  poly(c, [foot, top, [X + s * 0.12, Y - s * 0.07]], mix(sail, far, 0.3));
  c.fillStyle = hull;
  c.beginPath();
  c.moveTo(X - s * 0.5, Y - s * 0.1);
  c.quadraticCurveTo(X, Y + s * 0.2, X + s * 0.55, Y - s * 0.12);
  c.quadraticCurveTo(X, Y - s * 0.02, X - s * 0.5, Y - s * 0.1);
  c.fill();
}
