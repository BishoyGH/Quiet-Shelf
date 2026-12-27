// A cave with shining crystals and dark water, and someone with a lantern.
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { glow } from '../parts/light';
import { walker } from '../parts/people';
import { poly } from '../parts/things';

export function cave(x: Scene) {
  const { c, W, H, U, r, near, li, hor, mid } = x;
  x.cover();
  const g = c.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.6);
  g.addColorStop(0, mix(hor, li, 0.25));
  g.addColorStop(0.35, mid);
  g.addColorStop(1, near);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // Three gates of stone, the nearest the darkest
  for (let i = 0; i < 3; i++) {
    x.lay('rock', 0.25 + i * 0.3);
    const t = i / 2,
      colour = mix(mix(mid, near, 0.55), near, t);
    const w = W * (0.2 + t * 0.2),
      up = H * (0.27 - t * 0.17);
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(W, 0);
    c.lineTo(W, H);
    const right: [number, number][] = [],
      left: [number, number][] = [];
    for (let k = 0; k <= 6; k++) {
      const y = H * 1.01 - ((H - up) * k) / 6,
        lean = Math.sin((k / 6) * 1.5) * W * 0.07;
      right.push([W / 2 + w - lean + (r() - 0.5) * U * 0.07, y]);
      left.push([W / 2 - w + lean + (r() - 0.5) * U * 0.07, y]);
    }
    for (const [X, Y] of right) c.lineTo(X, Y);
    // stone that hangs down
    const teeth = 5,
      from = right.at(-1)![0],
      to = left.at(-1)![0];
    for (let k = 0; k < teeth; k++) {
      const a = from + ((to - from) * k) / teeth,
        d = (to - from) / teeth;
      c.lineTo(a + d * 0.2, up - U * 0.02);
      c.lineTo(a + d * 0.5, up + U * (0.05 + r() * 0.13));
      c.lineTo(a + d * 0.8, up - U * 0.02);
    }
    for (const [X, Y] of left.reverse()) c.lineTo(X, Y);
    c.lineTo(0, H);
    c.closePath();
    c.fill();
    if (i === 0) {
      x.lay('pool', 0.35);
      const y = H * 0.74,
        q = c.createLinearGradient(0, y, 0, H);
      q.addColorStop(0, mix(hor, mid, 0.5));
      q.addColorStop(1, near);
      c.fillStyle = q;
      c.fillRect(0, y, W, H - y);
      x.lay('shine', 0.36, 'shimmer');
      for (let k = 0; k < 50; k++) {
        const s = r();
        c.fillStyle = al(li, 0.4 * (1 - s) * r());
        c.fillRect(W / 2 + (r() - 0.5) * W * 0.7, y + s * (H - y), U * 0.12 * r(), U * 0.005);
      }
    }
  }
  x.lay('crystals', 0.9);
  crystals(x, W * 0.13, H * 0.88, U * 0.19);
  crystals(x, W * 0.88, H * 0.84, U * 0.15);
  crystals(x, W * 0.73, H * 0.93, U * 0.1);
  const X = W * 0.44,
    Y = H * 0.935,
    tall = U * 0.2;
  glow(x, X + tall * 0.34, Y - tall * 0.43, U * 0.3, '#ffc661', 0.8);
  x.lay('figure', 1);
  x.fill((at) => H * 0.93 + Math.sin(at / (U * 0.11)) * U * 0.008, near);
  walker(c, X, Y, tall, mix(near, '#000000', 0.3), 1);
}

function crystals(x: Scene, X: number, Y: number, s: number) {
  const { c, r, li, hor } = x;
  for (const [lean, h] of [
    [-0.55, 0.7],
    [0.5, 0.75],
    [-0.22, 1.05],
    [0.2, 1.2],
    [0, 0.8],
  ] as const) {
    const tall = h * s * (0.85 + r() * 0.3),
      w = s * 0.13,
      tx = X + lean * s,
      ty = Y - tall;
    const base = X + lean * s * 0.35;
    const light = mix(li, hor, 0.35);
    poly(
      c,
      [
        [base - w, Y],
        [tx - w * 0.8, ty + w * 1.4],
        [tx, ty],
        [tx + w * 0.8, ty + w * 1.4],
        [base + w, Y],
      ],
      light,
    );
    poly(
      c,
      [
        [base, Y],
        [tx, ty],
        [tx + w * 0.8, ty + w * 1.4],
        [base + w, Y],
      ],
      mix(light, x.far, 0.5),
    );
  }
  glow(x, X, Y - s * 0.5, s * 1.5, li, 0.35);
}
