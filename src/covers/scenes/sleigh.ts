// A sleigh in the snow, with its horse and driver.
import type { Scene } from '../draw';
import { mix } from '../parts/colour';
import { hills } from '../parts/land';
import { glow } from '../parts/light';
import { pine } from '../parts/trees';

export function sleigh(x: Scene) {
  const { c, W, H, U, r, near, li, far, mx } = x;
  hills(x, 0.05);
  x.lay('pines', 0.6);
  for (let i = 0; i < 9; i++)
    pine(c, W * (i / 8 + (r() - 0.5) * 0.06), H * (0.79 + r() * 0.02), U * (0.17 + r() * 0.17), x.cols(2.3));
  x.lay('snow', 0.75);
  const snow = mix('#ffffff', far, x.night ? 0.45 : 0.22);
  x.fill((X) => H * 0.8 + Math.sin(X / (U * 0.4)) * U * 0.018, snow);
  // It goes to the side where the moon is not
  const d = mx > W / 2 ? -1 : 1,
    s = U * 0.21,
    X = W * 0.5 - d * s * 0.6,
    Y = H * 0.885;
  c.strokeStyle = mix(snow, near, 0.22);
  c.lineWidth = U * 0.008;
  c.beginPath();
  for (const o of [0, 0.03]) {
    c.moveTo(d > 0 ? 0 : W, Y + U * (0.03 + o));
    c.lineTo(X + d * s, Y + U * (0.012 + o));
  }
  c.stroke();
  x.lay('sleigh', 0.95, 'ride');
  c.save();
  c.translate(X, Y);
  c.scale(d, 1);
  horse(x, s * 1.75, s);
  body(x, s, li);
  c.restore();
  glow(x, X + d * s * 0.78, Y - s * 0.52, s * 1.1, '#ffc661', 0.7);
  x.lay('near', 1.15);
  x.fill((z) => H * 0.955 - Math.sin(z / (U * 0.3) + 1) * U * 0.02, mix(snow, '#ffffff', 0.35));
}

function body({ c, near }: Scene, s: number, light: string) {
  const red = mix('#9c2f38', near, 0.2);
  c.strokeStyle = mix(near, '#000000', 0.2);
  c.lineWidth = s * 0.05;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-s * 0.75, 0);
  c.lineTo(s * 0.6, 0);
  c.quadraticCurveTo(s * 0.98, -s * 0.02, s * 0.92, -s * 0.42);
  for (const a of [-0.45, 0.35]) {
    c.moveTo(s * a, 0);
    c.lineTo(s * a, -s * 0.25);
  }
  // the shafts, up to the horse
  c.moveTo(s * 0.5, -s * 0.24);
  c.lineTo(s * 1.75, -s * 0.5);
  c.stroke();
  // who sits in it, in furs
  c.fillStyle = mix(near, '#6b4a34', 0.4);
  c.beginPath();
  c.ellipse(-s * 0.24, -s * 0.62, s * 0.24, s * 0.34, 0.1, 0, 7);
  c.fill();
  c.beginPath();
  c.arc(-s * 0.2, -s * 0.98, s * 0.14, 0, 7);
  c.fill();
  c.fillStyle = near;
  c.beginPath();
  c.ellipse(s * 0.38, -s * 0.72, s * 0.19, s * 0.34, 0.12, 0, 7);
  c.fill();
  c.beginPath();
  c.arc(s * 0.42, -s * 1.1, s * 0.12, 0, 7);
  c.fill();
  c.fillRect(s * 0.28, -s * 1.27, s * 0.28, s * 0.12);
  c.fillStyle = red;
  c.beginPath();
  c.moveTo(-s * 0.95, -s * 0.95);
  c.quadraticCurveTo(-s * 0.7, -s * 0.92, -s * 0.62, -s * 0.5);
  c.lineTo(s * 0.35, -s * 0.46);
  c.quadraticCurveTo(s * 0.6, -s * 0.5, s * 0.72, -s * 0.72);
  c.quadraticCurveTo(s * 0.8, -s * 0.3, s * 0.5, -s * 0.2);
  c.lineTo(-s * 0.55, -s * 0.2);
  c.quadraticCurveTo(-s * 0.92, -s * 0.3, -s * 0.95, -s * 0.95);
  c.fill();
  c.strokeStyle = '#d9a441';
  c.lineWidth = s * 0.025;
  c.beginPath();
  c.moveTo(-s * 0.66, -s * 0.34);
  c.quadraticCurveTo(0, -s * 0.24, s * 0.56, -s * 0.36);
  // the whip
  c.moveTo(s * 0.52, -s * 0.8);
  c.quadraticCurveTo(s * 0.8, -s * 1.3, s * 1.2, -s * 1.42);
  c.stroke();
  c.fillStyle = light;
  c.fillRect(s * 0.73, -s * 0.6, s * 0.1, s * 0.15);
}

/** A trotting horse to the right, X in front of the sleigh, under its wooden bow. */
function horse({ c, near }: Scene, X: number, s: number) {
  const coat = mix(near, '#4a2a1c', 0.35);
  c.save();
  c.translate(X, 0);
  c.strokeStyle = coat;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.lineWidth = s * 0.085;
  c.beginPath();
  for (const leg of [
    [-0.3, -0.45, -0.42, -0.24, -0.34, 0],
    [-0.24, -0.45, -0.14, -0.24, -0.26, -0.03],
    [0.3, -0.45, 0.46, -0.3, 0.36, -0.12],
    [0.24, -0.45, 0.24, -0.22, 0.18, 0],
  ] as const) {
    c.moveTo(leg[0] * s, leg[1] * s);
    c.lineTo(leg[2] * s, leg[3] * s);
    c.lineTo(leg[4] * s, leg[5] * s);
  }
  c.stroke();
  c.fillStyle = coat;
  c.beginPath();
  c.ellipse(0, -s * 0.6, s * 0.43, s * 0.2, -0.06, 0, 7);
  c.fill();
  c.beginPath();
  c.moveTo(s * 0.16, -s * 0.7);
  c.quadraticCurveTo(s * 0.36, -s * 0.85, s * 0.46, -s * 1.18);
  c.lineTo(s * 0.52, -s * 1.29);
  c.lineTo(s * 0.57, -s * 1.17);
  c.quadraticCurveTo(s * 0.74, -s * 1.05, s * 0.82, -s * 0.93);
  c.quadraticCurveTo(s * 0.8, -s * 0.84, s * 0.72, -s * 0.87);
  c.quadraticCurveTo(s * 0.62, -s * 0.94, s * 0.56, -s * 0.94);
  c.quadraticCurveTo(s * 0.52, -s * 0.72, s * 0.38, -s * 0.48);
  c.fill();
  // mane and tail
  c.fillStyle = near;
  c.beginPath();
  c.moveTo(s * 0.49, -s * 1.22);
  c.quadraticCurveTo(s * 0.26, -s * 1.12, s * 0.12, -s * 0.72);
  c.quadraticCurveTo(s * 0.36, -s * 0.84, s * 0.49, -s * 1.22);
  c.fill();
  c.beginPath();
  c.moveTo(-s * 0.38, -s * 0.72);
  c.quadraticCurveTo(-s * 0.68, -s * 0.72, -s * 0.66, -s * 0.3);
  c.quadraticCurveTo(-s * 0.52, -s * 0.46, -s * 0.38, -s * 0.55);
  c.fill();
  c.strokeStyle = '#c8473c';
  c.lineWidth = s * 0.045;
  c.beginPath();
  c.arc(s * 0.2, -s * 0.98, s * 0.33, Math.PI * 0.94, Math.PI * 2.06);
  c.stroke();
  c.fillStyle = '#ffd98a';
  c.beginPath();
  c.arc(s * 0.2, -s * 1.25, s * 0.05, 0, 7);
  c.fill();
  c.restore();
}
