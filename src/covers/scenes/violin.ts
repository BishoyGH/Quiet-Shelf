// A violin by the round window of an attic, and its music in the air.
import { seeded } from '../../data/random';
import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { room, wallOf } from '../parts/room';

export function violin(x: Scene) {
  const { c, W, H, U, top, mid, hor, li, near } = x;
  const own = seeded(x.w.slug + 'room');
  room(x, H * 0.84, wallOf(x, own()), '#6b3d22');
  // the window
  const cx = W * 0.5,
    cy = H * 0.34,
    R = U * 0.3;
  c.save();
  c.beginPath();
  c.arc(cx, cy, R, 0, 7);
  c.clip();
  const g = c.createLinearGradient(0, cy - R, 0, cy + R);
  g.addColorStop(0, top);
  g.addColorStop(0.6, mid);
  g.addColorStop(1, hor);
  c.fillStyle = g;
  c.fillRect(cx - R, cy - R, R * 2, R * 2);
  c.fillStyle = li;
  for (let i = 0; i < 40; i++) {
    c.globalAlpha = 0.3 + own() * 0.7;
    c.beginPath();
    c.arc(cx + (own() - 0.5) * R * 2, cy - R + own() * R * 1.3, U * (0.001 + own() * 0.003), 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  c.beginPath();
  c.arc(cx - R * 0.4, cy - R * 0.35, R * 0.17, 0, 7);
  c.fill();
  c.fillStyle = mix(near, mid, 0.2);
  for (let X = cx - R; X < cx + R; ) {
    const w = U * (0.05 + own() * 0.06),
      h = U * (0.06 + own() * 0.09);
    c.beginPath();
    c.moveTo(X, cy + R);
    c.lineTo(X, cy + R * 0.95 - h);
    c.lineTo(X + w / 2, cy + R * 0.95 - h - U * 0.04);
    c.lineTo(X + w, cy + R * 0.95 - h);
    c.lineTo(X + w, cy + R);
    c.fill();
    X += w;
  }
  c.restore();
  c.strokeStyle = mix('#6b3d22', near, 0.3);
  c.lineWidth = U * 0.03;
  c.beginPath();
  c.arc(cx, cy, R, 0, 7);
  c.stroke();
  c.lineWidth = U * 0.012;
  c.beginPath();
  c.moveTo(cx, cy - R);
  c.lineTo(cx, cy + R);
  c.moveTo(cx - R, cy);
  c.lineTo(cx + R, cy);
  c.stroke();
  x.lay('violin', 0.9);
  instrument(x, W * 0.5, H * 0.72, U * 0.36);
  x.lay('notes', 1.2, 'float');
  c.fillStyle = li;
  c.strokeStyle = li;
  for (let i = 0; i < 5; i++) {
    const X = cx + U * (-0.36 + i * 0.18),
      Y = H * 0.42 + Math.sin(i * 1.9) * U * 0.1,
      n = U * (0.022 + own() * 0.008);
    c.globalAlpha = 0.92;
    c.beginPath();
    c.ellipse(X, Y, n, n * 0.72, -0.4, 0, 7);
    c.fill();
    c.lineWidth = n * 0.26;
    c.beginPath();
    c.moveTo(X + n * 0.88, Y - n * 0.2);
    c.lineTo(X + n * 0.88, Y - n * 3.6);
    c.quadraticCurveTo(X + n * 1.2, Y - n * 2.8, X + n * 2.1, Y - n * 2.3);
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** Standing on its end and leaning a little, s high from its middle to the top of its neck. */
function instrument({ c, near }: Scene, X: number, Y: number, s: number) {
  const dark = mix('#2a120a', near, 0.4);
  c.save();
  c.translate(X, Y);
  c.rotate(0.2);
  c.fillStyle = dark;
  c.fillRect(-s * 0.035, -s * 0.98, s * 0.07, s * 0.75);
  c.beginPath();
  c.arc(0, -s, s * 0.06, 0, 7);
  c.fill();
  for (const y of [-0.93, -0.86]) c.fillRect(-s * 0.1, s * y, s * 0.2, s * 0.025);
  c.fillStyle = '#a8501f';
  c.beginPath();
  c.moveTo(0, -s * 0.36);
  c.bezierCurveTo(s * 0.3, -s * 0.38, s * 0.27, -s * 0.12, s * 0.15, -s * 0.04);
  c.bezierCurveTo(s * 0.13, s * 0.04, s * 0.36, s * 0.04, s * 0.3, s * 0.24);
  c.bezierCurveTo(s * 0.25, s * 0.42, s * 0.08, s * 0.42, 0, s * 0.42);
  c.bezierCurveTo(-s * 0.08, s * 0.42, -s * 0.25, s * 0.42, -s * 0.3, s * 0.24);
  c.bezierCurveTo(-s * 0.36, s * 0.04, -s * 0.13, s * 0.04, -s * 0.15, -s * 0.04);
  c.bezierCurveTo(-s * 0.27, -s * 0.12, -s * 0.3, -s * 0.38, 0, -s * 0.36);
  c.fill();
  c.fillStyle = '#c96a2c';
  c.beginPath();
  c.ellipse(0, s * 0.2, s * 0.2, s * 0.15, 0, 0, 7);
  c.ellipse(0, -s * 0.2, s * 0.15, s * 0.1, 0, 0, 7);
  c.fill();
  c.fillStyle = dark;
  c.fillRect(-s * 0.035, -s * 0.36, s * 0.07, s * 0.28);
  c.fillRect(-s * 0.09, s * 0.08, s * 0.18, s * 0.025);
  c.beginPath();
  c.moveTo(-s * 0.05, s * 0.18);
  c.lineTo(s * 0.05, s * 0.18);
  c.lineTo(s * 0.025, s * 0.38);
  c.lineTo(-s * 0.025, s * 0.38);
  c.fill();
  c.strokeStyle = dark;
  c.lineWidth = s * 0.016;
  c.beginPath();
  for (const d of [-1, 1]) {
    c.moveTo(d * s * 0.12, s * 0.02);
    c.quadraticCurveTo(d * s * 0.17, s * 0.1, d * s * 0.13, s * 0.17);
  }
  c.stroke();
  c.strokeStyle = '#f4e6c4';
  c.lineWidth = s * 0.006;
  c.beginPath();
  for (const d of [-0.02, 0, 0.02]) {
    c.moveTo(d * s, -s * 0.93);
    c.lineTo(d * s * 1.6, s * 0.2);
  }
  c.stroke();
  // the bow
  c.strokeStyle = mix('#7a3b1c', near, 0.2);
  c.lineWidth = s * 0.022;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(s * 0.52, s * 0.3);
  c.quadraticCurveTo(s * 0.36, -s * 0.25, s * 0.36, -s * 0.85);
  c.stroke();
  c.strokeStyle = '#f4e6c4';
  c.lineWidth = s * 0.01;
  c.beginPath();
  c.moveTo(s * 0.54, s * 0.28);
  c.lineTo(s * 0.39, -s * 0.84);
  c.stroke();
  c.restore();
}
