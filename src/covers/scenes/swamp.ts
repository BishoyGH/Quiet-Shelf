// Still water at night, with reeds, white flowers and small lights.
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { glow } from '../parts/light';
import { bare } from '../parts/trees';
import { water } from '../parts/water';

export function swamp(x: Scene) {
  const { c, W, H, U, r, near, li, mx, mr, hz } = x;
  x.fill(x.ridge(hz - U * 0.03, U * 0.05, false), x.cols(1));
  x.fog(hz, U * 0.13, 0.6);
  x.lay('water', 0.34);
  water(x, hz);
  x.lay('shine', 0.36, 'shimmer');
  for (let i = 0; i < 24; i++) {
    const t = i / 24,
      w = mr * (0.8 + t * 1.3) * (0.5 + r() * 0.5);
    c.fillStyle = al(li, 0.5 * (1 - t));
    c.fillRect(mx - w, hz + t * (H - hz) * 0.8, w * 2, Math.max(1, U * 0.006));
  }
  x.lay('tree', 0.7);
  const side = mx > W / 2 ? 0.16 : 0.84;
  c.lineCap = 'round';
  bare(x, W * side, H * 0.84, U * 0.2, -Math.PI / 2 + (side < 0.5 ? 0.15 : -0.15), 6, x.cols(3.2));
  c.fillStyle = x.cols(3.2);
  c.beginPath();
  c.ellipse(W * side, H * 0.85, U * 0.2, U * 0.03, 0, 0, 7);
  c.fill();
  x.fog(H * 0.86, U * 0.12, 0.35);
  x.lay('lights', 0.8, 'float');
  for (let i = 0; i < 5; i++)
    glow(x, W * (0.2 + r() * 0.6), hz + U * (0.02 + r() * 0.2), U * (0.04 + r() * 0.03), '#dfffb0', 0.9);
  x.lay('flowers', 0.95);
  for (const [at, y, s] of [
    [0.36, 0.83, 0.05],
    [0.62, 0.87, 0.065],
    [0.45, 0.92, 0.08],
  ] as const)
    lotus(x, W * at, H * y, U * s);
  x.lay('reeds', 1.15, 'sway');
  for (let i = 0; i < 26; i++) {
    const left = i % 2,
      X = W * (left ? r() * 0.3 : 1 - r() * 0.3),
      h = U * (0.14 + r() * 0.24),
      lean = (r() - 0.5) * U * 0.07;
    c.strokeStyle = near;
    c.lineWidth = U * 0.007;
    c.beginPath();
    c.moveTo(X, H * 1.02);
    c.quadraticCurveTo(X, H - h * 0.5, X + lean, H - h);
    c.stroke();
    if (i % 3 === 0) {
      c.fillStyle = mix(near, '#7a4a26', 0.45);
      c.beginPath();
      c.ellipse(X + lean, H - h, U * 0.011, U * 0.036, lean / (U * 0.3), 0, 7);
      c.fill();
    }
  }
}

function lotus({ c, near, far, li }: Scene, X: number, Y: number, s: number) {
  c.fillStyle = mix(near, far, 0.35);
  c.beginPath();
  c.ellipse(X, Y, s * 1.5, s * 0.36, 0, 0.35, 6.1);
  c.lineTo(X, Y);
  c.fill();
  for (const [lean, h, colour] of [
    [-0.8, 0.55, mix('#f3b8cc', far, 0.25)],
    [0.8, 0.55, mix('#f3b8cc', far, 0.25)],
    [-0.42, 0.85, '#f8d4de'],
    [0.42, 0.85, '#f8d4de'],
    [0, 1, li],
  ] as const) {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(X, Y);
    c.quadraticCurveTo(X + (lean - 0.35) * s, Y - h * s * 0.6, X + lean * s, Y - h * s);
    c.quadraticCurveTo(X + (lean + 0.35) * s, Y - h * s * 0.6, X, Y);
    c.fill();
  }
}
