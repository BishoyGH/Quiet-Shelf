import type { Scene } from '../draw';

export const pine = (c: Scene['c'], x: number, y: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(x - h * 0.02, y - h * 0.15, h * 0.04, h * 0.2);
  for (let k = 0; k < 5; k++) {
    const q = h * (0.23 - k * 0.04),
      t = y - h * (0.08 + k * 0.17);
    c.beginPath();
    c.moveTo(x - q, t);
    c.lineTo(x, t - h * 0.31);
    c.lineTo(x + q, t);
    c.lineTo(x, t - h * 0.04);
    c.fill();
  }
};

/** A bare tree: each branch splits in two, `d` times. */
export const bare = (s: Scene, x: number, y: number, l: number, a: number, d: number, col: string) => {
  const { c, r } = s;
  if (!d) return;
  const X = x + Math.cos(a) * l,
    Y = y + Math.sin(a) * l;
  c.strokeStyle = col;
  c.lineCap = 'round';
  c.lineWidth = Math.max(0.6, l * 0.14 * (d / 6));
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
  bare(s, X, Y, l * (0.66 + r() * 0.14), a - 0.25 - r() * 0.4, d - 1, col);
  bare(s, X, Y, l * (0.62 + r() * 0.16), a + 0.25 + r() * 0.4, d - 1, col);
};

/** One kind of tree for each work, which `kind` (0 to 1) chooses. */
export const tree = (c: Scene['c'], kind: number, x: number, y: number, h: number, col: string) => {
  if (kind < 0.4) return pine(c, x, y, h, col);
  c.fillStyle = col;
  if (kind < 0.7) {
    c.beginPath();
    c.ellipse(x, y - h * 0.5, h * 0.11, h * 0.5, 0, 0, 7);
    c.fill();
  } else {
    c.fillRect(x - h * 0.025, y - h * 0.45, h * 0.05, h * 0.5);
    [
      [0, 0.72, 0.24],
      [-0.15, 0.56, 0.18],
      [0.15, 0.58, 0.19],
    ].forEach((q) => {
      c.beginPath();
      c.arc(x + q[0] * h, y - q[1] * h, q[2] * h, 0, 7);
      c.fill();
    });
  }
};
