// What is in the air in front of a scene. All but the snow is only in the moving version, and has its own random
// numbers, so that the still picture does not change.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { al } from './colour';

export function snow(s: Scene) {
  const { c, r, W, H, U } = s;
  s.lay('snow', 1.2, 'fall');
  c.fillStyle = '#fff';
  for (let i = 0; i < (W * H) / 900; i++) {
    c.globalAlpha = 0.25 + r() * 0.6;
    c.beginPath();
    c.arc(r() * W, r() * H, U * (0.001 + r() * 0.004), 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}

/** Now and then a shooting star. */
export function meteor(s: Scene) {
  const { c, W, U, hz } = s;
  const r = seeded(s.w.slug + 'meteor');
  s.lay('meteor', 0.1, 'meteor');
  const x = W * (0.3 + r() * 0.4),
    y = hz * 0.3,
    tail = c.createLinearGradient(x, y, x + U * 0.24, y - U * 0.15);
  tail.addColorStop(0, '#ffffff');
  tail.addColorStop(1, '#ffffff00');
  c.strokeStyle = tail;
  c.lineWidth = U * 0.005;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + U * 0.24, y - U * 0.15);
  c.stroke();
}

/** Dust in the light of a room, fireflies or petals outside. */
export function particles(s: Scene) {
  const { c, W, H, U, night } = s;
  const { kind, slug } = s.w;
  const r = seeded(slug + 'air');
  const dots = (count: number, colour: string, size: number, from: number) => {
    for (let i = 0; i < count; i++) {
      const x = r() * W,
        y = H * (from + r() * (1 - from)),
        R = U * size * (0.6 + r());
      const q = c.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, al(colour, 0.9));
      q.addColorStop(0.25, al(colour, 0.4));
      q.addColorStop(1, al(colour, 0));
      c.fillStyle = q;
      c.fillRect(x - R, y - R, R * 2, R * 2);
    }
  };
  if (/library|clock|mirror|samovar|violin|cave|window|candle|corridor|stage|chess/.test(kind)) {
    s.lay('dust', 1.3, 'dust');
    dots(12, '#ffe6b0', 0.012, 0.1);
    dots(8, '#fff2d0', 0.02, 0.1);
  } else if (/field|forest|house|flowers|castle|graves|shroom|swamp|pond/.test(kind)) {
    const colour = night ? '#ffe98a' : '#fffbe0';
    s.lay('fireflies', 1.3, 'dust');
    dots(9, colour, 0.018, 0.5);
    dots(7, colour, 0.028, 0.5);
  }
  if (kind === 'campfire') {
    s.lay('sparks', 1.1, 'rise');
    for (let i = 0; i < 26; i++) {
      c.fillStyle = al(i % 3 ? '#ffb03c' : '#fff0b0', 0.4 + r() * 0.5);
      c.beginPath();
      c.arc(W / 2 + (r() - 0.5) * U * 0.34, r() * H, U * (0.002 + r() * 0.003), 0, 7);
      c.fill();
    }
  }
  if (/castle|graves/.test(kind)) {
    s.lay('bats', 0.5, 'bats');
    c.fillStyle = s.near;
    for (let i = 0; i < 5; i++) bat(c, W * (0.3 + r() * 0.4), s.hz * (0.25 + r() * 0.4), U * (0.018 + r() * 0.014));
  }
  if (/flowers|birch|ruins/.test(kind)) {
    s.lay('petals', 1.35, 'petals');
    c.fillStyle = al(kind === 'birch' ? '#e8792c' : '#ffd0da', 0.9);
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.ellipse(r() * W, r() * H, U * 0.014, U * 0.007, r() * 3, 0, 7);
      c.fill();
    }
  }
}

const bat = (c: Scene['c'], x: number, y: number, s: number) => {
  c.beginPath();
  c.moveTo(x, y + s * 0.4);
  for (const d of [1, -1]) {
    if (d < 0) c.moveTo(x, y + s * 0.4);
    c.quadraticCurveTo(x + d * s * 0.4, y - s * 0.1, x + d * s * 0.9, y + s * 0.35);
    c.quadraticCurveTo(x + d * s * 1.1, y, x + d * s * 1.7, y + s * 0.1);
    c.quadraticCurveTo(x + d * s * 1.1, y - s * 0.75, x + d * s * 0.2, y - s * 0.1);
    c.lineTo(x, y - s * 0.3);
  }
  c.fill();
};
