// A stage and its curtains.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { poly } from '../parts/things';

export function stage(x: Scene) {
  const { c, W, H, U, near, li, mid } = x;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(near, mid, 0.25));
  g.addColorStop(1, mix(near, mid, 0.6));
  x.cover();
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const y = H * 0.78,
    cx = W / 2;
  poly(
    c,
    [
      [0, H],
      [0, y + U * 0.04],
      [W * 0.14, y],
      [W * 0.86, y],
      [W, y + U * 0.04],
      [W, H],
    ],
    mix(near, '#7a4a26', 0.55),
  );
  x.lay('spot', 0.5, 'rays');
  c.save();
  c.globalCompositeOperation = 'screen';
  const q = c.createLinearGradient(0, 0, 0, y);
  q.addColorStop(0, al(li, 0.55));
  q.addColorStop(1, al(li, 0.12));
  poly(
    c,
    [
      [cx - U * 0.03, 0],
      [cx + U * 0.03, 0],
      [cx + U * 0.27, y + U * 0.05],
      [cx - U * 0.27, y + U * 0.05],
    ],
    q,
  );
  c.fillStyle = al(li, 0.55);
  c.beginPath();
  c.ellipse(cx, y + U * 0.05, U * 0.27, U * 0.045, 0, 0, 7);
  c.fill();
  c.restore();
  x.lay('player', 0.6, 'breathe');
  // Who is on the stage: a dancer, one mask, a pair of masks, or an empty chair with a hat on it.
  const v = seeded(x.w.slug + 'stage');
  const who = Math.floor(v() * 4);
  const s = U * 0.3;
  const Y = y + U * 0.05;
  const DARK = '#160a0e';
  const mask = (X: number, Z: number, size: number, tilt: number, happy: boolean) => {
    c.save();
    c.translate(X, Z);
    c.rotate(tilt);
    c.scale(size, size);
    c.fillStyle = happy ? '#fff4dd' : '#e9c987';
    c.beginPath();
    c.moveTo(-0.4, -0.45);
    c.quadraticCurveTo(0, -0.6, 0.4, -0.45);
    c.quadraticCurveTo(0.42, 0.3, 0, 0.55);
    c.quadraticCurveTo(-0.42, 0.3, -0.4, -0.45);
    c.fill();
    c.fillStyle = DARK;
    for (const d of [-1, 1]) {
      c.beginPath();
      c.ellipse(d * 0.17, -0.12, 0.1, 0.055, d * (happy ? -0.25 : 0.3), 0, 7);
      c.fill();
    }
    c.beginPath();
    if (happy) {
      c.arc(0, 0.08, 0.2, 0.25, Math.PI - 0.25);
      c.quadraticCurveTo(0, 0.2, 0.19, 0.13);
    } else {
      c.arc(0, 0.32, 0.18, Math.PI + 0.3, -0.3);
      c.quadraticCurveTo(0, 0.2, -0.17, 0.27);
    }
    c.fill();
    c.restore();
  };
  if (who === 0) {
    const d = v() < 0.5 ? 1 : -1;
    c.fillStyle = DARK;
    c.beginPath();
    c.arc(cx, Y - s * 1.08, s * 0.11, 0, 7);
    c.fill();
    const body: [number, number][] = [
      [-0.1, 0.98],
      [0.1, 0.98],
      [0.42, 0.02],
      [-0.42, 0.02],
    ];
    const arm: [number, number][] = [
      [0.05, 0.95],
      [0.55, 1.2],
      [0.57, 1.14],
      [0.12, 0.75],
    ];
    for (const part of [body, arm])
      poly(
        c,
        part.map(([px, py]) => [cx + d * px * s, Y - py * s]),
        DARK,
      );
  } else if (who === 1) mask(cx, Y - s * 0.75, s, 0, v() < 0.5);
  else if (who === 2) {
    mask(cx + s * 0.3, Y - s * 0.6, s * 0.8, 0.22, false);
    mask(cx - s * 0.25, Y - s * 0.9, s * 0.8, -0.18, true);
  } else {
    c.fillStyle = DARK;
    c.fillRect(cx - s * 0.3, Y - s * 0.5, s * 0.6, s * 0.08); // seat
    for (const q of [-0.3, 0.23]) c.fillRect(cx + q * s, Y - s * 0.5, s * 0.07, s * 0.5);
    c.fillRect(cx + s * 0.23, Y - s * 1.1, s * 0.07, s * 0.65); // back
    c.fillRect(cx - s * 0.26, Y - s * 0.56, s * 0.42, s * 0.06); // hat
    c.fillRect(cx - s * 0.17, Y - s * 0.8, s * 0.24, s * 0.26);
  }
  const C = mix(['#a81f2d', '#2f6b5c', '#b8642a', '#5a3a8c', '#8f1f4a'][Math.floor(v() * 5)] as string, near, 0.12);
  [-1, 1].forEach((d) => {
    x.lay('curtain', 1.1, d < 0 ? 'curtain' : 'curtain2');
    const X = d < 0 ? 0 : W;
    for (let k = 0; k < 6; k++) {
      const a = X - d * k * W * 0.055,
        b = X - d * (k + 1.1) * W * 0.055;
      const z = c.createLinearGradient(a, 0, b, 0);
      z.addColorStop(0, mix(C, near, 0.65));
      z.addColorStop(0.5, C);
      z.addColorStop(1, mix(C, near, 0.5));
      c.fillStyle = z;
      c.beginPath();
      c.moveTo(a, 0);
      c.lineTo(b, 0);
      c.quadraticCurveTo(b - d * W * 0.05, H * 0.5, a - d * (k < 4 ? 0 : -W * 0.06), H * 0.93);
      c.lineTo(X, H * 0.95);
      c.fill();
    }
  });
  x.lay('valance', 1.2);
  for (let k = 0; k < Math.ceil((W / U) * 3); k++) {
    const w = U * 0.36;
    c.fillStyle = mix(C, near, k % 2 ? 0.3 : 0.12);
    c.beginPath();
    c.ellipse(k * w + w * 0.4, 0, w * 0.62, U * 0.16, 0, 0, Math.PI);
    c.fill();
  }
  c.fillStyle = '#d9a94f';
  c.fillRect(0, 0, W, U * 0.022);
}
