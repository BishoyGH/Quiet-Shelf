// A tall room of books with a window, a ladder and an armchair under a lamp.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { glow } from '../parts/light';
import { poly } from '../parts/things';

const CHAIRS = ['#8c2f38', '#2f6b5c', '#35507f', '#a06a2c'];
const BOOKS = ['#b8433a', '#d9a441', '#2f7d6b', '#3c5c9c', '#e8dcc0', '#7a4a86'];

export function library(x: Scene) {
  const { c, W, H, U, near, li, mid, hor } = x;
  const own = seeded(x.w.slug + 'room');
  const wood = mix('#5a2f1c', near, 0.35);
  x.cover();
  c.fillStyle = mix(wood, near, 0.5);
  c.fillRect(0, 0, W, H);
  const cx = W / 2,
    w = U * 0.17,
    t = H * 0.1,
    b = H * 0.66;
  const g = c.createLinearGradient(0, t, 0, b);
  g.addColorStop(0, mid);
  g.addColorStop(1, hor);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(cx - w, b);
  c.lineTo(cx - w, t + w);
  c.arc(cx, t + w, w, Math.PI, 0);
  c.lineTo(cx + w, b);
  c.fill();
  c.fillStyle = li;
  c.beginPath();
  c.arc(cx + w * 0.3, t + w * 1.1, w * 0.28, 0, 7);
  c.fill();
  c.strokeStyle = wood;
  c.lineWidth = U * 0.014;
  c.beginPath();
  c.moveTo(cx, t);
  c.lineTo(cx, b);
  c.moveTo(cx - w, (t + b) / 2);
  c.lineTo(cx + w, (t + b) / 2);
  c.stroke();
  x.lay('shelves', 0.5);
  shelves(x, 0, cx - w * 1.35, wood);
  shelves(x, cx + w * 1.35, W, wood);
  x.lay('rays', 0.55, 'rays');
  const q = c.createLinearGradient(0, t, 0, H);
  q.addColorStop(0, al(li, 0.34));
  q.addColorStop(1, al(li, 0));
  poly(
    c,
    [
      [cx - w * 0.8, t + w],
      [cx + w * 0.8, t + w],
      [cx + w * 2, H],
      [cx - w * 2, H],
    ],
    q,
  );
  x.lay('ladder', 0.75);
  ladder(x, W * (own() < 0.5 ? 0.8 : 0.13));
  c.fillStyle = mix(near, '#6b3d22', 0.35);
  c.fillRect(0, H * 0.8, W, H * 0.3);
  x.lay('chair', 1.1);
  armchair(x, W * 0.36, H * 0.93, U * 0.26, CHAIRS[(own() * CHAIRS.length) | 0]!);
}

function shelves({ c, H, U, r, near }: Scene, from: number, to: number, wood: string) {
  c.fillStyle = wood;
  c.fillRect(from, 0, to - from, H * 0.8);
  const rows = 6,
    h = (H * 0.78) / rows;
  for (let k = 1; k <= rows; k++) {
    const y = k * h;
    c.fillStyle = mix(near, wood, 0.25);
    c.fillRect(from + U * 0.02, y - h + U * 0.02, to - from - U * 0.04, h - U * 0.03);
    for (let X = from + U * 0.03; X < to - U * 0.05; ) {
      const bw = U * (0.014 + r() * 0.02),
        bh = h * (0.52 + r() * 0.28);
      if (r() > 0.12) {
        c.fillStyle = mix(BOOKS[(r() * BOOKS.length) | 0], near, 0.28);
        c.fillRect(X, y - U * 0.01 - bh, bw, bh);
        c.fillStyle = '#ffffff2e';
        c.fillRect(X, y - U * 0.01 - bh * 0.8, bw, bh * 0.05);
      }
      X += bw + U * 0.003;
    }
  }
}

function ladder({ c, H, U, near }: Scene, X: number) {
  c.strokeStyle = mix('#c98a4a', near, 0.25);
  c.lineWidth = U * 0.014;
  c.beginPath();
  c.moveTo(X, H * 0.86);
  c.lineTo(X - U * 0.09, H * 0.1);
  c.moveTo(X + U * 0.12, H * 0.86);
  c.lineTo(X + U * 0.03, H * 0.1);
  for (let k = 1; k < 9; k++) {
    const y = H * (0.86 - k * 0.085),
      lean = (U * 0.09 * k * 0.085) / 0.76;
    c.moveTo(X - lean, y);
    c.lineTo(X + U * 0.12 - lean, y);
  }
  c.stroke();
}

function armchair(x: Scene, X: number, Y: number, s: number, colour: string) {
  const { c, near } = x;
  const cloth = mix(colour, near, 0.2);
  c.fillStyle = cloth;
  c.beginPath();
  c.moveTo(X - s * 0.45, Y);
  c.lineTo(X - s * 0.5, Y - s * 0.95);
  c.quadraticCurveTo(X - s * 0.45, Y - s * 1.2, X - s * 0.1, Y - s * 1.12);
  c.quadraticCurveTo(X + s * 0.05, Y - s * 1.05, X, Y - s * 0.5);
  c.lineTo(X + s * 0.5, Y - s * 0.5);
  c.quadraticCurveTo(X + s * 0.6, Y - s * 0.45, X + s * 0.52, Y);
  c.fill();
  c.fillStyle = mix(cloth, '#ffffff', 0.12);
  c.fillRect(X - s * 0.12, Y - s * 0.42, s * 0.6, s * 0.13);
  const L = X + s * 0.95;
  c.fillStyle = '#c99a45';
  c.fillRect(L - s * 0.02, Y - s * 1.3, s * 0.04, s * 1.3);
  c.fillRect(L - s * 0.14, Y - s * 0.03, s * 0.28, s * 0.04);
  poly(
    c,
    [
      [L - s * 0.24, Y - s * 1.22],
      [L - s * 0.13, Y - s * 1.55],
      [L + s * 0.13, Y - s * 1.55],
      [L + s * 0.24, Y - s * 1.22],
    ],
    '#ffe0a0',
  );
  glow(x, L, Y - s * 1.25, s * 2, '#ffbf62', 0.6);
}
