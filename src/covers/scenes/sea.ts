// A ship on the sea, or a dark coast.

import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';

export function sea(x: Scene) {
  const { c, r, W, H, U, hz, mx, mr, hor, li, far, near, w, ridge, fill, win, cols, lay } = x;
  const g = c.createLinearGradient(0, hz, 0, H);
  g.addColorStop(0, mix(hor, far, 0.35));
  g.addColorStop(0.4, mix(far, near, 0.45));
  g.addColorStop(1, near);
  c.fillStyle = g;
  c.fillRect(0, hz, W, H);
  lay('shimmer', 0.32, 'shimmer');
  for (let i = 0; i < 90; i++) {
    const t = r(),
      y = hz + t * t * (H - hz),
      s = 0.3 + t;
    c.fillStyle = al(li, (0.55 - t * 0.4) * r());
    c.fillRect(mx + (r() - 0.5) * mr * (2 + t * 7), y, U * 0.09 * s * r(), Math.max(1, U * 0.005 * s));
  }
  lay('ripples', 0.36, 'ripple');
  for (let i = 0; i < 60; i++) {
    const t = r(),
      y = hz + t * (H - hz);
    c.fillStyle = al(hor, 0.13 * r());
    c.fillRect(r() * W, y, U * 0.2 * t, Math.max(1, U * 0.004 * t));
  }
  lay('boat', 0.55, 'bob');
  const sx = W * (mx > W / 2 ? 0.28 + r() * 0.1 : 0.64 + r() * 0.1),
    sy = hz + (H - hz) * 0.16,
    s = U * 0.17;
  if (/innsmouth|moreau|beach|oyst|cthulhu/.test(w.slug)) {
    lay('rock', 0.45);
    const f = ridge(hz + U * 0.02, U * 0.07, true);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, hz + U * 0.035);
    c.clip();
    const X = mx > W / 2 ? W * 0.2 : W * 0.8;
    fill((x) => hz + U * 0.04 - Math.exp(-(((x - X) / (U * 0.3)) ** 2)) * (U * 0.3 + (hz - f(x)) * 1.6), cols(1.8));
    c.restore();
  } else {
    const col = mix(near, far, 0.12);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(sx - s * 0.75, sy - s * 0.16);
    c.quadraticCurveTo(sx, sy + s * 0.05, sx + s * 0.8, sy - s * 0.24);
    c.lineTo(sx + s * 0.58, sy + s * 0.12);
    c.lineTo(sx - s * 0.55, sy + s * 0.12);
    c.fill();
    [
      [-0.38, 0.85],
      [0.05, 1.15],
      [0.42, 0.8],
    ].forEach(([d, h]) => {
      c.fillRect(sx + d * s, sy - h * s, s * 0.025, h * s);
      for (let k = 0; k < 3; k++) {
        const y = sy - h * s * (0.94 - k * 0.27),
          q = s * (0.15 + k * 0.045);
        c.beginPath();
        c.moveTo(sx + d * s - q, y);
        c.lineTo(sx + d * s + q, y);
        c.quadraticCurveTo(sx + d * s + q * 1.5, y + h * s * 0.13, sx + d * s + q * 1.15, y + h * s * 0.23);
        c.lineTo(sx + d * s - q * 1.05, y + h * s * 0.23);
        c.quadraticCurveTo(sx + d * s - q * 0.5, y + h * s * 0.12, sx + d * s - q, y);
        c.fill();
      }
    });
    win(sx - s * 0.5, sy - s * 0.1, s * 0.05, s * 0.06);
  }
  lay('near', 1);
  const f = ridge(H * 0.95, U * 0.05, true);
  fill(f, near);
}
