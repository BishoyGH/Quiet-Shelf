// A tall clock with a swinging pendulum, and a candle on a small table.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { candle } from '../parts/light';
import { room, wallOf } from '../parts/room';
import { poly } from '../parts/things';

export function clock(x: Scene) {
  const { c, W, H, U, li, near } = x;
  const own = seeded(x.w.slug + 'room');
  const floor = H * 0.86;
  room(x, floor, wallOf(x, own()), '#6b3d22');
  // moonlight from a window that is not in the picture
  poly(
    c,
    [
      [W * 0.02, H * 0.2],
      [W * 0.3, H * 0.12],
      [W * 0.3, H * 0.5],
      [W * 0.02, H * 0.6],
    ],
    al(li, 0.16),
  );
  c.fillStyle = al(near, 0.4);
  c.fillRect(W * 0.153, H * 0.1, U * 0.012, H * 0.5);
  poly(
    c,
    [
      [0, H * 0.4],
      [W * 0.32, H * 0.31],
      [W * 0.32, H * 0.33],
      [0, H * 0.42],
    ],
    al(near, 0.4),
  );
  x.lay('clock', 0.7);
  const X = W * 0.62,
    w = Math.min(U * 0.17, H * 0.122),
    t = H * 0.14,
    wood = mix('#5a2a14', near, 0.2),
    pale = mix('#8a4a22', near, 0.1);
  c.fillStyle = wood;
  c.fillRect(X - w * 1.25, floor - w * 1.4, w * 2.5, w * 1.5);
  c.fillRect(X - w * 0.85, t + w * 2.3, w * 1.7, floor - t - w * 2.3);
  c.fillRect(X - w * 1.2, t + w * 0.35, w * 2.4, w * 2.25);
  c.beginPath();
  c.moveTo(X - w * 1.35, t + w * 0.4);
  c.quadraticCurveTo(X - w * 0.7, t + w * 0.25, X, t - w * 0.45);
  c.quadraticCurveTo(X + w * 0.7, t + w * 0.25, X + w * 1.35, t + w * 0.4);
  c.fill();
  c.fillStyle = pale;
  c.fillRect(X - w * 1.35, t + w * 0.36, w * 2.7, w * 0.1);
  c.fillRect(X - w * 1.3, t + w * 2.5, w * 2.6, w * 0.12);
  c.fillRect(X - w * 1.35, floor - w * 1.45, w * 2.7, w * 0.1);
  c.fillRect(X - w * 1.35, floor - w * 0.12, w * 2.7, w * 0.16);
  // the glass in front of the pendulum
  const top = t + w * 2.8,
    low = floor - w * 1.7;
  c.fillStyle = mix(near, '#000000', 0.25);
  c.fillRect(X - w * 0.6, top, w * 1.2, low - top);
  const fy = t + w * 1.45,
    R = w * 0.88;
  c.fillStyle = '#c99a45';
  c.beginPath();
  c.arc(X, fy, R * 1.1, 0, 7);
  c.fill();
  c.fillStyle = '#f8edd0';
  c.beginPath();
  c.arc(X, fy, R, 0, 7);
  c.fill();
  c.strokeStyle = '#3a2418';
  const hand = (turn: number, from: number, to: number, width: number) => {
    const a = turn * Math.PI * 2 - Math.PI / 2;
    c.lineWidth = R * width;
    c.beginPath();
    c.moveTo(X + Math.cos(a) * R * from, fy + Math.sin(a) * R * from);
    c.lineTo(X + Math.cos(a) * R * to, fy + Math.sin(a) * R * to);
    c.stroke();
  };
  for (let k = 0; k < 12; k++) hand(k / 12, 0.78, 0.92, k % 3 ? 0.04 : 0.09);
  // The hour of the title, or any other
  const four = /four/.test(x.w.slug),
    minute = four ? 0 : ((own() * 12) | 0) / 12,
    hour = four ? 4 : (own() * 12) | 0;
  c.lineCap = 'round';
  hand((hour + minute) / 12, 0, 0.5, 0.1);
  hand(minute, 0, 0.75, 0.06);
  c.lineCap = 'butt';
  x.lay('pendulum', 0.7, 'swing', [X / W, top / H]);
  const bob = low - w * 0.5;
  c.fillStyle = '#c99a45';
  c.fillRect(X - w * 0.035, top, w * 0.07, bob - top);
  c.beginPath();
  c.arc(X, bob, w * 0.27, 0, 7);
  c.fill();
  c.fillStyle = '#f3d68c';
  c.beginPath();
  c.arc(X - w * 0.07, bob - w * 0.07, w * 0.13, 0, 7);
  c.fill();
  x.lay('table', 1);
  x.table = 1;
  const Tx = W * 0.2,
    y = H * 0.76;
  c.fillStyle = mix(wood, near, 0.25);
  c.beginPath();
  c.ellipse(Tx, y, U * 0.17, U * 0.022, 0, 0, 7);
  c.fill();
  c.fillRect(Tx - U * 0.014, y, U * 0.028, H * 0.17);
  c.beginPath();
  c.moveTo(Tx - U * 0.1, H * 0.94);
  c.quadraticCurveTo(Tx, H * 0.87, Tx + U * 0.1, H * 0.94);
  c.lineTo(Tx + U * 0.08, H * 0.94);
  c.quadraticCurveTo(Tx, H * 0.9, Tx - U * 0.08, H * 0.94);
  c.fill();
  candle(x, Tx, y - U * 0.008, U * 0.17);
}
