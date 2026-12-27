// An old mirror over a table, and something in the glass that is not the room.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { candle } from '../parts/light';
import { room, wallOf } from '../parts/room';

export function mirror(x: Scene) {
  const { c, W, H, U, top, mid, hor, li, near } = x;
  const own = seeded(x.w.slug + 'room');
  room(x, H * 0.88, wallOf(x, own()), '#5a2f1c');
  const cx = W * 0.5,
    cy = H * 0.4,
    b = Math.min(U * 0.35, H * 0.295),
    a = b * 0.71;
  x.lay('mirror', 0.5);
  c.fillStyle = mix('#c99a45', near, 0.12);
  c.beginPath();
  c.ellipse(cx, cy, a * 1.2, b * 1.14, 0, 0, 7);
  c.fill();
  for (let k = 0; k < 28; k++) {
    const t = (k / 28) * Math.PI * 2;
    c.fillStyle = k % 2 ? '#e8c878' : mix('#c99a45', near, 0.3);
    c.beginPath();
    c.arc(cx + Math.cos(t) * a * 1.17, cy + Math.sin(t) * b * 1.12, U * 0.021, 0, 7);
    c.fill();
  }
  c.save();
  c.beginPath();
  c.ellipse(cx, cy, a, b, 0, 0, 7);
  c.clip();
  const g = c.createLinearGradient(0, cy - b, 0, cy + b);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, hor);
  c.fillStyle = g;
  c.fillRect(cx - a, cy - b, a * 2, b * 2);
  c.fillStyle = al(li, 0.9);
  c.beginPath();
  c.arc(cx + a * 0.3, cy - b * 0.4, a * 0.2, 0, 7);
  c.fill();
  c.fillStyle = mix(near, mid, 0.4);
  c.beginPath();
  c.moveTo(cx - a, cy + b);
  c.lineTo(cx - a, cy + b * 0.35);
  c.quadraticCurveTo(cx, cy + b * 0.7, cx + a, cy + b * 0.3);
  c.lineTo(cx + a, cy + b);
  c.fill();
  // Someone on the other side
  c.fillStyle = near;
  c.beginPath();
  c.arc(cx - a * 0.1, cy + b * 0.02, a * 0.16, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(cx - a * 0.55, cy + b);
  c.quadraticCurveTo(cx - a * 0.48, cy + b * 0.2, cx - a * 0.1, cy + b * 0.17);
  c.quadraticCurveTo(cx + a * 0.28, cy + b * 0.2, cx + a * 0.35, cy + b);
  c.fill();
  c.restore();
  x.lay('shine', 0.5, 'shimmer');
  c.save();
  c.beginPath();
  c.ellipse(cx, cy, a * 0.97, b * 0.97, 0, 0, 7);
  c.clip();
  c.fillStyle = al('#ffffff', 0.13);
  for (const [at, w] of [
    [-0.75, 0.34],
    [-0.25, 0.1],
    [0.45, 0.2],
  ] as const) {
    c.beginPath();
    c.moveTo(cx + a * (at + 0.6), cy - b);
    c.lineTo(cx + a * (at + 0.6 + w), cy - b);
    c.lineTo(cx + a * (at + w - 0.5), cy + b);
    c.lineTo(cx + a * (at - 0.5), cy + b);
    c.fill();
  }
  c.restore();
  x.lay('table', 0.9);
  x.table = 0.9;
  const y = H * 0.8,
    wood = mix('#4a2412', near, 0.3);
  c.fillStyle = wood;
  c.fillRect(cx - U * 0.4, y, U * 0.8, U * 0.045);
  c.fillStyle = mix(wood, '#c98a4a', 0.25);
  c.fillRect(cx - U * 0.4, y, U * 0.8, U * 0.012);
  c.fillStyle = wood;
  for (const d of [-1, 1]) c.fillRect(cx + d * U * 0.35 - U * 0.018, y, U * 0.036, H);
  c.fillRect(cx - U * 0.35, y + U * 0.04, U * 0.7, U * 0.07);
  c.fillStyle = '#c99a45';
  c.beginPath();
  c.arc(cx, y + U * 0.078, U * 0.012, 0, 7);
  c.fill();
  vase(x, cx + U * 0.27, y, U * 0.12);
  candle(x, cx - U * 0.27, y, U * 0.17);
}

function vase({ c, near }: Scene, X: number, Y: number, s: number) {
  c.strokeStyle = mix('#4f7d4a', near, 0.3);
  c.lineWidth = s * 0.06;
  for (const [a, b] of [
    [-0.5, 1.9],
    [0, 2.2],
    [0.55, 1.8],
  ] as const) {
    c.beginPath();
    c.moveTo(X, Y - s * 0.8);
    c.quadraticCurveTo(X, Y - s * 1.4, X + a * s, Y - b * s);
    c.stroke();
    c.fillStyle = mix('#d9536a', near, 0.12);
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      c.arc(X + a * s + Math.cos(k * 1.26) * s * 0.13, Y - b * s + Math.sin(k * 1.26) * s * 0.13, s * 0.13, 0, 7);
      c.fill();
    }
    c.fillStyle = '#ffd98a';
    c.beginPath();
    c.arc(X + a * s, Y - b * s, s * 0.09, 0, 7);
    c.fill();
  }
  c.fillStyle = mix('#3c7f8c', near, 0.15);
  c.beginPath();
  c.moveTo(X - s * 0.2, Y - s);
  c.lineTo(X + s * 0.2, Y - s);
  c.quadraticCurveTo(X + s * 0.12, Y - s * 0.75, X + s * 0.36, Y - s * 0.45);
  c.quadraticCurveTo(X + s * 0.42, Y - s * 0.12, X + s * 0.18, Y);
  c.lineTo(X - s * 0.18, Y);
  c.quadraticCurveTo(X - s * 0.42, Y - s * 0.12, X - s * 0.36, Y - s * 0.45);
  c.quadraticCurveTo(X - s * 0.12, Y - s * 0.75, X - s * 0.2, Y - s);
  c.fill();
}
