// The land of the other scenes: a castle, a city, a desert, a forest, snow, mountains, a house, graves, or the stars.

import type { Scene } from '../draw';
import { castle } from '../parts/buildings';
import { mix } from '../parts/colour';
import { bare, tree } from '../parts/trees';

export function landscape(scene: Scene) {
  const { c, r, W, H, U, mx, near, w, ridge, fill, fog, win, house, city, cols, ys, N, lay } = scene;
  const { kind } = w;
  for (let i = 1; i <= N; i++) {
    const depth = 0.22 + i * 0.19;
    lay('hill', depth);
    const col = cols(i),
      y = ys(i - 1),
      d = kind === 'desert',
      f = ridge(y, U * (d ? 0.045 : 0.035 + (0.02 * i) / N), false);
    if (i === 2 && kind === 'city') {
      lay('city', 0.42);
      city(y + U * 0.02, U * 0.5, cols(1.6), w.russian);
      lay('hill', depth);
    }
    if (i === 2 && d) {
      [
        [0.3, 0.34],
        [0.52, 0.22],
        [0.74, 0.15],
      ].forEach(([x, s]) => {
        const X = W * x,
          s2 = U * s;
        c.fillStyle = cols(1.1);
        c.beginPath();
        c.moveTo(X - s2, y + U * 0.05);
        c.lineTo(X, y - s2 * 0.95);
        c.lineTo(X + s2, y + U * 0.05);
        c.fill();
        c.fillStyle = cols(1.9);
        c.beginPath();
        c.moveTo(X, y - s2 * 0.95);
        c.lineTo(X + s2, y + U * 0.05);
        c.lineTo(X + s2 * 0.2, y + U * 0.05);
        c.fill();
      });
    }
    if (kind === 'castle' && i === 2) {
      const X = mx > W / 2 ? W * 0.33 : W * 0.66,
        _k = ridge(0, 1, false);
      fill(
        (x) => y + U * 0.06 - U * 0.2 * Math.exp(-(((x - X) / (U * 0.24)) ** 2)) + Math.sin((x / U) * 40) * U * 0.004,
        cols(1.8),
      );
      castle(scene, X, y - U * 0.1, U * 0.23, cols(1.9));
    }
    if (kind === 'snow' && i >= 2) {
      fill(f, mix('#ffffff', cols(i), i === N ? 0.72 : 0.25 + 0.12 * i));
    } else fill(f, col);
    if ((kind === 'forest' || kind === 'snow' || kind === 'peaks' || kind === 'castle') && i >= 2) {
      lay('trees', depth + 0.05, 'sway');
      const n = ((W / U) * (kind === 'forest' ? 24 : 11)) / (i * 0.6),
        s = U * (0.07 + 0.075 * i) * (kind === 'forest' ? 1.35 : 1);
      for (let k = 0; k < n; k++) {
        const x = r() * W;
        if (i === N && Math.abs(x - W / 2) < W * 0.2) continue;
        tree(
          c,
          scene.tree,
          x,
          f(x) + s * 0.06,
          s * (0.6 + r() * 0.7),
          kind === 'snow' ? cols(Math.min(N, i + 0.4)) : col,
        );
      }
    }
    lay('place', depth + 0.06);
    if ((kind === 'house' && i === 3) || (kind === 'snow' && i === 3)) {
      const X = mx > W / 2 ? W * 0.32 : W * 0.64;
      house(X, f(X) + U * 0.015, U * (kind === 'snow' ? 0.13 : 0.2), cols(3.3));
    }
    if (kind === 'graves' && i >= 3) {
      for (let k = 0; k < (W / U) * (i === N ? 6 : 10); k++) {
        const x = r() * W,
          s = U * (i === N ? 0.085 : 0.045) * (0.7 + r() * 0.6),
          Y = f(x) + s * 0.2;
        c.fillStyle = cols(Math.min(N, i + 0.3));
        if (r() > 0.45) {
          c.beginPath();
          c.moveTo(x - s * 0.4, Y);
          c.lineTo(x - s * 0.4, Y - s * 0.8);
          c.arc(x, Y - s * 0.8, s * 0.4, Math.PI, 0);
          c.lineTo(x + s * 0.4, Y);
          c.fill();
        } else {
          c.fillRect(x - s * 0.09, Y - s * 1.4, s * 0.18, s * 1.4);
          c.fillRect(x - s * 0.4, Y - s * 1.1, s * 0.8, s * 0.17);
        }
      }
    }
    if (i < N) fog(ys(i) - U * 0.01, U * 0.09, 0.42 - 0.09 * i);
  }
  lay('branch', 1.15, 'sway');
  if (/house|graves|city/.test(kind)) {
    const L = r() > 0.5;
    bare(scene, L ? W * 0.08 : W * 0.93, H * 1.02, U * 0.24, -Math.PI / 2 + (L ? 0.13 : -0.13), 8, near);
  }
  lay('figure', 1);
  if (kind === 'stars' || (r() > 0.72 && kind !== 'city')) {
    const x = W * (0.42 + r() * 0.16),
      y = H * 0.9,
      s = U * 0.075;
    c.fillStyle = near;
    fill((z) => y + U * 0.02 - Math.exp(-(((z - x) / (U * 0.35)) ** 2)) * U * 0.05, near);
    const Y = y - U * 0.02;
    c.fillStyle = mix(near, '#000000', 0.3);
    c.beginPath();
    c.arc(x, Y - s * 1.28, s * 0.16, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(x - s * 0.13, Y - s * 1.12);
    c.lineTo(x + s * 0.13, Y - s * 1.12);
    c.lineTo(x + s * 0.33, Y);
    c.lineTo(x - s * 0.33, Y);
    c.fill();
    c.fillRect(x + s * 0.1, Y - s * 0.95, s * 0.34, s * 0.07);
    win(x + s * 0.4, Y - s * 0.92, s * 0.1, s * 0.15);
  }
}
