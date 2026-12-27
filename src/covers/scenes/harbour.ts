// A small harbour: houses on the quay, their lights in the water, two boats and a pier.
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { glow } from '../parts/light';
import { poly } from '../parts/things';
import { water } from '../parts/water';

const WALLS = ['#c9604a', '#e0a84e', '#5f8f9c', '#d98a6a', '#8f6aa0'];

export function harbour(x: Scene) {
  const { c, W, H, U, r, near, far, hz: y } = x;
  x.fill(x.ridge(y - U * 0.1, U * 0.08, false), x.cols(0.8));
  x.lay('houses', 0.35);
  const lights: number[] = [];
  for (let X = -U * 0.02; X < W; ) {
    const w = U * (0.1 + r() * 0.07),
      h = U * (0.16 + r() * 0.14);
    c.fillStyle = mix(WALLS[(r() * WALLS.length) | 0], near, 0.38);
    c.fillRect(X, y - h, w + 1, h + U * 0.02);
    poly(
      c,
      [
        [X - U * 0.008, y - h],
        [X + w / 2, y - h - U * 0.06],
        [X + w + U * 0.008, y - h],
      ],
      mix(near, far, 0.25),
    );
    for (let k = 0; k < 4; k++)
      if (r() > 0.35) {
        x.win(X + w * (0.2 + (k % 2) * 0.4), y - h + U * (0.03 + (k >> 1) * 0.07), w * 0.18, U * 0.03);
        lights.push(X + w * (0.25 + (k % 2) * 0.4));
      }
    X += w;
  }
  x.lay('water', 0.35);
  water(x, y);
  x.lay('reflections', 0.36, 'shimmer');
  for (const X of lights) {
    const l = U * (0.08 + r() * 0.16),
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, al('#ffd57a', 0.55));
    g.addColorStop(1, al('#ffd57a', 0));
    c.fillStyle = g;
    c.fillRect(X, y, U * 0.01, l);
  }
  x.lay('boat', 0.55, 'bob');
  boat(x, W * 0.68, y + U * 0.09, U * 0.07, '#8c3a34');
  x.lay('boat', 0.85, 'bob');
  boat(x, W * 0.32, y + U * 0.22, U * 0.12, '#2f6b7c');
  x.lay('pier', 1.15);
  c.fillStyle = near;
  c.fillRect(0, H * 0.9, W, H * 0.1 + 2);
  for (let k = 0; k < 7; k++) c.fillRect(W * (0.06 + k * 0.15), H * 0.85, U * 0.025, H * 0.1);
  const L = W * 0.86;
  c.fillRect(L, H * 0.52, U * 0.012, H * 0.4);
  poly(
    c,
    [
      [L - U * 0.025, H * 0.52],
      [L - U * 0.02, H * 0.46],
      [L + U * 0.032, H * 0.46],
      [L + U * 0.037, H * 0.52],
    ],
    '#ffe7a8',
  );
  glow(x, L + U * 0.006, H * 0.49, U * 0.22, '#ffc661', 0.8);
}

function boat(x: Scene, X: number, Y: number, s: number, hull: string) {
  const { c } = x;
  c.fillStyle = hull;
  c.beginPath();
  c.moveTo(X - s, Y - s * 0.3);
  c.quadraticCurveTo(X - s * 0.7, Y + s * 0.15, X, Y + s * 0.12);
  c.quadraticCurveTo(X + s * 0.8, Y + s * 0.15, X + s * 1.1, Y - s * 0.42);
  c.fill();
  c.fillStyle = '#f4e6c4';
  c.fillRect(X - s * 0.35, Y - s * 0.62, s * 0.5, s * 0.4);
  c.fillStyle = x.near;
  c.fillRect(X + s * 0.3, Y - s * 1.7, s * 0.04, s * 1.45);
  x.win(X - s * 0.24, Y - s * 0.52, s * 0.14, s * 0.14);
}
