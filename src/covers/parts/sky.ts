// The sky of a cover: its colours, stars, the sun or moon and its halo, clouds, birds.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { meteor } from './air';
import { al } from './colour';

export function sky(s: Scene) {
  const { c, r, W, H, U, hz, top, mid, hor, li, near, night } = s;
  const { kind } = s.w;
  let g = c.createLinearGradient(0, 0, 0, hz * 1.05);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, hor);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  if (night) {
    const third = Math.ceil(((W * H) / 1500 + 40) / 3); // three groups, so that they do not twinkle together
    for (let i = 0; i < (W * H) / 1500 + 40; i++) {
      if (i % third === 0) s.lay('stars', 0.05, 'twinkle');
      const y = r() * r() * hz;
      c.globalAlpha = (0.25 + r() * 0.75) * (1 - y / hz);
      c.fillStyle = '#fff';
      const size = (r() > 0.96 ? 1.7 : 0.8) * Math.max(0.7, U / 420);
      c.beginPath();
      c.arc(r() * W, y, size * 0.6, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  if (kind === 'stars') {
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 9; i++) {
      const x = W * (0.1 + r() * 0.8),
        y = hz * (0.1 + r() * 0.75),
        R = U * (0.2 + r() * 0.35),
        q = c.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, al(i % 2 ? hor : mid, 0.4));
      q.addColorStop(1, al(mid, 0));
      c.fillStyle = q;
      c.fillRect(0, 0, W, H);
    }
    c.restore();
  }
  const sk = seeded(s.w.slug + 'sky')(),
    moon = /library|cave|clock|mirror|samovar|violin|lamp|window|candle|corridor|stage|under|chess|cat/.test(kind)
      ? 'none'
      : kind === 'stars'
        ? 'full'
        : sk < 0.34
          ? 'none'
          : sk < 0.5
            ? 'cres'
            : sk < 0.72
              ? 'low'
              : 'full';
  const mx = W * (0.24 + r() * 0.52),
    my = moon === 'low' ? hz : hz * (0.3 + r() * 0.38),
    mr = U * (kind === 'stars' ? 0.2 : moon === 'low' ? 0.2 + r() * 0.07 : 0.055 + r() * 0.075);
  if (s.live && night && moon !== 'none') meteor(s);
  s.lay('halo', 0.08, 'glow', [mx / W, my / H]);
  c.save();
  c.globalCompositeOperation = 'screen';
  g = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 5);
  g.addColorStop(0, al(li, 0.6));
  g.addColorStop(0.3, al(hor, 0.28));
  g.addColorStop(1, al(hor, 0));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();
  s.lay('sun', 0.08);
  const cr = moon === 'cres';
  c.fillStyle = moon === 'none' ? 'transparent' : li;
  c.beginPath();
  if (cr) {
    c.arc(mx, my, mr * 0.85, -1.9, 1.25);
    c.quadraticCurveTo(mx + mr * 0.62, my + mr * 0.1, mx + Math.cos(-1.9) * mr * 0.85, my + Math.sin(-1.9) * mr * 0.85);
  } else c.arc(mx, my, mr, 0, 7);
  c.fill();
  if (night && moon === 'full') {
    c.fillStyle = al(mid, 0.16);
    [
      [-0.3, -0.2, 0.26],
      [0.25, 0.3, 0.2],
      [0.2, -0.4, 0.13],
      [-0.15, 0.42, 0.11],
    ].forEach((q) => {
      c.beginPath();
      c.arc(mx + q[0] * mr, my + q[1] * mr, mr * q[2], 0, 7);
      c.fill();
    });
  }
  for (let i = 0; i < 5; i++) {
    if (i === 0 || i === 3) s.lay('clouds', 0.16 + i * 0.03, 'drift');
    const y = hz * (0.25 + r() * 0.65),
      x = r() * W,
      l = U * (0.3 + r() * 0.6);
    c.fillStyle = al(i % 2 ? hor : li, 0.13 + r() * 0.12);
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.ellipse(
        x + (r() - 0.5) * l * 0.7,
        y + (k - 2) * U * 0.011,
        l * (0.25 + r() * 0.4),
        U * (0.006 + r() * 0.012),
        0,
        0,
        7,
      );
      c.fill();
    }
  }
  if (r() > 0.35) {
    s.lay('birds', 0.22, 'birds');
    c.strokeStyle = al(near, 0.75);
    c.lineWidth = Math.max(1, U * 0.004);
    const bx = W * (0.2 + r() * 0.6),
      by = hz * (0.2 + r() * 0.35);
    for (let i = 0; i < 6; i++) {
      const x = bx + (r() - 0.5) * U * 0.3,
        y = by + (r() - 0.5) * U * 0.14,
        b = U * (0.012 + r() * 0.012);
      c.beginPath();
      c.moveTo(x - b, y - b * 0.5);
      c.quadraticCurveTo(x - b * 0.4, y - b * 0.6, x, y);
      c.quadraticCurveTo(x + b * 0.4, y - b * 0.6, x + b, y - b * 0.5);
      c.stroke();
    }
  }
  s.mx = mx;
  s.mr = mr;
}
