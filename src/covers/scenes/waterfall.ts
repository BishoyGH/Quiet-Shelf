// A waterfall between cliffs, with pines in front.
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { poly } from '../parts/things';
import { pine } from '../parts/trees';

export function waterfall(x: Scene) {
  const { c, W, H, U, r, near, hor, far, li } = x;
  for (const i of [1, 2]) x.fill(x.ridge(x.hz - U * (0.1 - i * 0.05), U * 0.12, true), x.cols(i));
  const cx = W * 0.5,
    w = U * 0.13,
    t = H * 0.3,
    b = H * 0.8;
  x.lay('pool', 0.45);
  const g = c.createLinearGradient(0, b, 0, H);
  g.addColorStop(0, mix(hor, far, 0.3));
  g.addColorStop(1, x.cols(3));
  c.fillStyle = g;
  c.fillRect(0, b - U * 0.02, W, H);
  const left = cx - w * 1.2,
    wide = w * 2.4;
  c.fillStyle = mix(hor, far, 0.35);
  c.fillRect(left, t, wide, b - t);
  // The moving water is cut off by its layer, which it runs through; the still water has to be cut here
  x.lay('water', 0.5, 'water', undefined, [t / H, 1 - (left + wide) / W, 1 - b / H, left / W]);
  c.save();
  if (!x.live) {
    c.beginPath();
    c.rect(left, t, wide, b - t);
    c.clip();
  }
  for (let i = 0; i < 170; i++) {
    c.fillStyle = al(i % 3 ? '#ffffff' : li, 0.2 + r() * 0.5);
    c.fillRect(left + r() * wide, r() * H, U * (0.002 + r() * 0.007), U * (0.05 + r() * 0.2));
  }
  c.restore();
  x.lay('cliffs', 0.55);
  for (const d of [-1, 1]) {
    const edge = d < 0 ? 0 : W;
    const p: [number, number][] = [
      [edge, H * 0.24],
      [cx + d * w * 1.5, t - U * 0.02],
      [cx + d * w * 1.05, t + U * 0.03],
    ];
    for (let k = 1; k < 7; k++) p.push([cx + d * w * (1.05 + (k % 2) * 0.28 + r() * 0.15), t + ((b - t) * k) / 6]);
    p.push([edge, b + U * 0.06]);
    poly(c, p, x.cols(2.6));
  }
  x.lay('mist', 0.6, 'haze');
  for (let i = 0; i < 9; i++) {
    const X = cx + (r() - 0.5) * w * 4,
      R = U * (0.07 + r() * 0.1),
      q = c.createRadialGradient(X, b, 0, X, b, R);
    q.addColorStop(0, al('#ffffff', 0.5));
    q.addColorStop(1, al('#ffffff', 0));
    c.fillStyle = q;
    c.fillRect(X - R, b - R, R * 2, R * 2);
  }
  x.lay('ripples', 0.6, 'ripple');
  for (let i = 0; i < 40; i++) {
    c.fillStyle = al(li, 0.35 * r());
    c.fillRect(r() * W, b + r() * (H - b), U * 0.1 * r(), U * 0.005);
  }
  x.lay('pines', 1.15, 'sway');
  for (const z of [0.05, 0.14, 0.22, 0.8, 0.88, 0.97]) pine(c, W * z, H * 0.93, U * (0.3 + r() * 0.16), near);
  x.lay('bank', 1.15);
  x.fill((z) => H * 0.97 - (Math.abs(z - cx) / W) * U * 0.22, near);
}
