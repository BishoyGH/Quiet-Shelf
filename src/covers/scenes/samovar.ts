// A table laid for tea, with a steaming samovar.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { glow } from '../parts/light';
import { room, wallOf } from '../parts/room';

export function samovar(x: Scene) {
  const { c, W, H, U, near, top, mid, hor, li } = x;
  const own = seeded(x.w.slug + 'room');
  room(x, H * 0.95, wallOf(x, own()), '#6b3d22');
  // a window with snow outside
  const wx = W * (own() < 0.5 ? 0.24 : 0.76),
    wy = H * 0.12,
    ww = U * 0.34,
    wh = U * 0.44;
  const g = c.createLinearGradient(0, wy, 0, wy + wh);
  g.addColorStop(0, top);
  g.addColorStop(0.6, mid);
  g.addColorStop(1, hor);
  c.fillStyle = g;
  c.fillRect(wx - ww / 2, wy, ww, wh);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i++) {
    c.globalAlpha = 0.4 + own() * 0.5;
    c.beginPath();
    c.arc(wx + (own() - 0.5) * ww, wy + own() * wh, U * (0.002 + own() * 0.003), 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  c.beginPath();
  c.moveTo(wx - ww / 2, wy + wh);
  c.lineTo(wx - ww / 2, wy + wh * 0.86);
  c.quadraticCurveTo(wx, wy + wh * 0.98, wx + ww / 2, wy + wh * 0.82);
  c.lineTo(wx + ww / 2, wy + wh);
  c.fill();
  const frame = mix('#e8d6b0', near, 0.35);
  c.strokeStyle = frame;
  c.lineWidth = U * 0.022;
  c.strokeRect(wx - ww / 2, wy, ww, wh);
  c.lineWidth = U * 0.012;
  c.beginPath();
  c.moveTo(wx, wy);
  c.lineTo(wx, wy + wh);
  c.moveTo(wx - ww / 2, wy + wh * 0.42);
  c.lineTo(wx + ww / 2, wy + wh * 0.42);
  c.stroke();
  x.lay('table', 0.8);
  const y = H * 0.8,
    cloth = mix('#f4ead2', near, 0.12);
  c.fillStyle = cloth;
  c.fillRect(0, y, W, H - y);
  c.fillStyle = al(li, 0.6);
  c.fillRect(0, y, W, U * 0.008);
  // a red border of small crosses on the cloth
  c.strokeStyle = mix('#b8433a', near, 0.1);
  c.lineWidth = U * 0.006;
  c.beginPath();
  for (let X = U * 0.02; X < W; X += U * 0.055)
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
    ] as const) {
      c.moveTo(X - a * U * 0.013, H * 0.93 + b * U * 0.013);
      c.lineTo(X + a * U * 0.013, H * 0.93 - b * U * 0.013);
    }
  c.stroke();
  c.fillStyle = mix('#b8433a', near, 0.1);
  c.fillRect(0, H * 0.897, W, U * 0.006);
  c.fillRect(0, H * 0.957, W, U * 0.006);
  x.lay('steam', 0.9, 'smoke');
  const X = W * 0.5,
    s = U * 0.27;
  for (let i = 0; i < 9; i++) {
    const px = X + s * 0.3 + Math.sin(i * 0.9) * s * 0.16,
      py = y - s * (2.05 + i * 0.17),
      R = s * (0.16 + i * 0.045);
    const q = c.createRadialGradient(px, py, 0, px, py, R);
    q.addColorStop(0, al('#ffffff', 0.42 - i * 0.03));
    q.addColorStop(1, al('#ffffff', 0));
    c.fillStyle = q;
    c.fillRect(px - R, py - R, R * 2, R * 2);
  }
  x.lay('samovar', 1);
  urn(x, X, y + U * 0.03, s);
  glass(x, X - U * 0.31, y + U * 0.055, U * 0.075);
  glass(x, X + U * 0.33, y + U * 0.045, U * 0.075);
  // rings of bread
  c.strokeStyle = '#c98a4a';
  c.lineWidth = U * 0.02;
  for (const [a, b] of [
    [0.18, 0.06],
    [0.235, 0.075],
    [0.21, 0.045],
  ] as const) {
    c.beginPath();
    c.ellipse(X + U * a, y + U * b, U * 0.026, U * 0.016, 0, 0, 7);
    c.stroke();
  }
  glow(x, X, y - s * 0.9, s * 2.2, '#ffbf62', 0.3);
}

function urn({ c, near }: Scene, X: number, Y: number, s: number) {
  const gold = '#d9a441',
    dark = mix('#8a5a1c', near, 0.15),
    pale = '#f8dc94';
  c.fillStyle = dark;
  c.fillRect(X - s * 0.32, Y - s * 0.08, s * 0.64, s * 0.08);
  c.fillRect(X - s * 0.13, Y - s * 0.3, s * 0.26, s * 0.24);
  // the handles
  c.strokeStyle = dark;
  c.lineWidth = s * 0.05;
  for (const d of [-1, 1]) {
    c.beginPath();
    c.ellipse(X + d * s * 0.5, Y - s * 1.12, s * 0.12, s * 0.15, 0, 0, 7);
    c.stroke();
  }
  c.fillStyle = gold;
  c.beginPath();
  c.moveTo(X - s * 0.42, Y - s * 1.4);
  c.lineTo(X + s * 0.42, Y - s * 1.4);
  c.bezierCurveTo(X + s * 0.56, Y - s * 0.95, X + s * 0.4, Y - s * 0.45, X + s * 0.17, Y - s * 0.27);
  c.lineTo(X - s * 0.17, Y - s * 0.27);
  c.bezierCurveTo(X - s * 0.4, Y - s * 0.45, X - s * 0.56, Y - s * 0.95, X - s * 0.42, Y - s * 1.4);
  c.fill();
  c.fillStyle = dark;
  c.fillRect(X - s * 0.46, Y - s * 1.45, s * 0.92, s * 0.07);
  c.fillStyle = pale;
  c.beginPath();
  c.ellipse(X - s * 0.24, Y - s * 0.98, s * 0.055, s * 0.28, 0.08, 0, 7);
  c.fill();
  // the lid and the chimney, with the teapot on it
  c.fillStyle = gold;
  c.beginPath();
  c.moveTo(X - s * 0.36, Y - s * 1.45);
  c.quadraticCurveTo(X, Y - s * 1.72, X + s * 0.36, Y - s * 1.45);
  c.fill();
  c.fillStyle = dark;
  c.fillRect(X - s * 0.17, Y - s * 1.68, s * 0.34, s * 0.09);
  c.fillStyle = '#f4ead2';
  c.beginPath();
  c.ellipse(X, Y - s * 1.84, s * 0.23, s * 0.17, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(X + s * 0.16, Y - s * 1.8);
  c.quadraticCurveTo(X + s * 0.33, Y - s * 1.82, X + s * 0.38, Y - s * 2);
  c.lineTo(X + s * 0.31, Y - s * 2);
  c.quadraticCurveTo(X + s * 0.28, Y - s * 1.9, X + s * 0.16, Y - s * 1.92);
  c.fill();
  c.strokeStyle = '#f4ead2';
  c.lineWidth = s * 0.04;
  c.beginPath();
  c.arc(X - s * 0.25, Y - s * 1.85, s * 0.09, 0, 7);
  c.stroke();
  c.fillStyle = '#b8433a';
  c.beginPath();
  c.arc(X, Y - s * 2.03, s * 0.04, 0, 7);
  c.arc(X, Y - s * 1.84, s * 0.07, 0, 7);
  c.fill();
  // the tap
  c.fillStyle = dark;
  c.fillRect(X - s * 0.045, Y - s * 0.62, s * 0.09, s * 0.17);
  c.fillRect(X - s * 0.1, Y - s * 0.67, s * 0.2, s * 0.05);
}

/** A glass of tea in its metal holder. */
function glass({ c, near }: Scene, X: number, Y: number, s: number) {
  c.fillStyle = al(near, 0.25);
  c.beginPath();
  c.ellipse(X, Y, s * 0.85, s * 0.17, 0, 0, 7);
  c.fill();
  c.fillStyle = '#b85a1e';
  c.fillRect(X - s * 0.36, Y - s * 1.15, s * 0.72, s * 1.1);
  c.fillStyle = '#ffffff66';
  c.fillRect(X - s * 0.4, Y - s * 1.35, s * 0.8, s * 0.22);
  c.fillStyle = mix('#c7ccd4', near, 0.15);
  c.fillRect(X - s * 0.42, Y - s * 0.75, s * 0.84, s * 0.75);
  c.strokeStyle = mix('#c7ccd4', near, 0.15);
  c.lineWidth = s * 0.1;
  c.beginPath();
  c.arc(X + s * 0.5, Y - s * 0.42, s * 0.2, -1.6, 1.6);
  c.stroke();
}
