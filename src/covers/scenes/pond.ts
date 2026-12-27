// A pond in summer: a frog on a leaf, reeds, and the float of a fishing line.
import type { Scene } from '../draw';
import { al, mix } from '../parts/colour';
import { hills } from '../parts/land';
import { tree } from '../parts/trees';

export function pond(x: Scene) {
  const { c, W, H, U, r, near, li, hor, far } = x;
  hills(x, 0.04);
  x.lay('trees', 0.45);
  for (const at of [0.05, 0.17, 0.28, 0.78, 0.9])
    tree(c, x.tree, W * at, H * (0.74 + r() * 0.01), U * (0.2 + r() * 0.12), x.cols(2.4));
  x.lay('pond', 0.6);
  const y = H * 0.85;
  const g = c.createLinearGradient(0, H * 0.72, 0, H);
  g.addColorStop(0, mix(hor, far, 0.25));
  g.addColorStop(1, mix(far, near, 0.55));
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(W * 0.5, y + H * 0.04, W * 0.62, H * 0.16, 0, 0, 7);
  c.fill();
  x.lay('ripples', 0.62, 'ripple');
  for (let i = 0; i < 36; i++) {
    c.fillStyle = al(li, 0.35 * r());
    c.fillRect(W * (0.1 + r() * 0.75), H * (0.76 + r() * 0.2), U * 0.12 * r(), U * 0.005);
  }
  const X = W * 0.68,
    Y = H * 0.81;
  x.lay('rings', 0.65, 'ring', [X / W, Y / H]);
  c.strokeStyle = al(li, 0.7);
  c.lineWidth = U * 0.005;
  for (const k of [0.05, 0.095]) {
    c.beginPath();
    c.ellipse(X, Y, U * k, U * k * 0.26, 0, 0, 7);
    c.stroke();
  }
  x.lay('float', 0.65);
  c.fillStyle = '#f4ead2';
  c.fillRect(X - U * 0.006, Y - U * 0.05, U * 0.012, U * 0.05);
  c.fillStyle = '#c8473c';
  c.beginPath();
  c.arc(X, Y - U * 0.012, U * 0.015, 0, 7);
  c.fill();
  x.lay('leaves', 0.9);
  for (const [at, down, s] of [
    [0.14, 0.86, 0.09],
    [0.52, 0.94, 0.08],
    [0.8, 0.9, 0.1],
  ] as const)
    leaf(x, W * at, H * down, U * s);
  leaf(x, W * 0.36, H * 0.89, U * 0.16);
  x.lay('frog', 0.9, 'breathe', [0.36, 0.89]);
  frog(x, W * 0.36, H * 0.885, U * 0.1);
  x.lay('reeds', 1.15, 'sway');
  for (let i = 0; i < 18; i++) {
    const at = W * (i % 2 ? r() * 0.14 : 0.88 + r() * 0.14),
      h = U * (0.2 + r() * 0.26),
      lean = (r() - 0.4) * U * 0.08;
    c.strokeStyle = mix(near, '#4f7d4a', 0.3);
    c.lineWidth = U * 0.008;
    c.beginPath();
    c.moveTo(at, H * 1.02);
    c.quadraticCurveTo(at, H - h * 0.5, at + lean, H - h);
    c.stroke();
    if (i % 3 === 0) {
      c.fillStyle = mix(near, '#7a4a26', 0.6);
      c.beginPath();
      c.ellipse(at + lean, H - h, U * 0.013, U * 0.04, lean / (U * 0.3), 0, 7);
      c.fill();
    }
  }
  // The rod comes in from the side
  x.lay('rod', 1.2);
  c.strokeStyle = mix('#7a4a26', near, 0.3);
  c.lineWidth = U * 0.012;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(W * 1.03, H * 0.72);
  c.quadraticCurveTo(W * 0.9, H * 0.52, X + U * 0.05, H * 0.45);
  c.stroke();
  c.strokeStyle = al(li, 0.75);
  c.lineWidth = U * 0.003;
  c.beginPath();
  c.moveTo(X + U * 0.05, H * 0.45);
  c.quadraticCurveTo(X + U * 0.045, H * 0.68, X, Y - U * 0.05);
  c.stroke();
}

function leaf({ c, near, far }: Scene, X: number, Y: number, s: number) {
  c.fillStyle = mix('#3f7d4a', mix(near, far, 0.4), 0.45);
  c.beginPath();
  c.moveTo(X, Y);
  c.ellipse(X, Y, s, s * 0.27, 0, -0.35, 5.6);
  c.fill();
}

function frog({ c, near }: Scene, X: number, Y: number, s: number) {
  const green = mix('#7fb03c', near, 0.12),
    dark = mix('#4a7a2c', near, 0.2);
  c.fillStyle = dark;
  for (const d of [-1, 1]) {
    c.beginPath();
    c.ellipse(X + d * s * 0.62, Y - s * 0.22, s * 0.36, s * 0.24, d * 0.5, 0, 7);
    c.fill();
    c.fillRect(X + d * s * 0.42 - s * 0.24, Y - s * 0.07, s * 0.48, s * 0.09);
  }
  c.fillStyle = green;
  c.beginPath();
  c.ellipse(X, Y - s * 0.42, s * 0.55, s * 0.44, 0, 0, 7);
  c.fill();
  c.beginPath();
  c.ellipse(X, Y - s * 0.78, s * 0.5, s * 0.32, 0, 0, 7);
  c.fill();
  c.fillStyle = mix('#e8e6a0', near, 0.08);
  c.beginPath();
  c.ellipse(X, Y - s * 0.3, s * 0.34, s * 0.27, 0, 0, 7);
  c.fill();
  for (const d of [-1, 1]) {
    c.fillStyle = green;
    c.beginPath();
    c.arc(X + d * s * 0.27, Y - s * 1.04, s * 0.17, 0, 7);
    c.fill();
    c.fillStyle = '#fffbe0';
    c.beginPath();
    c.arc(X + d * s * 0.27, Y - s * 1.06, s * 0.11, 0, 7);
    c.fill();
    c.fillStyle = '#1c1a12';
    c.beginPath();
    c.arc(X + d * s * 0.27, Y - s * 1.06, s * 0.055, 0, 7);
    c.fill();
  }
  c.strokeStyle = dark;
  c.lineWidth = s * 0.04;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(X, Y - s * 0.92, s * 0.26, 0.5, Math.PI - 0.5);
  c.stroke();
}
