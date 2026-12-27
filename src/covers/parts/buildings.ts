import type { Scene } from '../draw';

export const house = (s: Scene, x: number, y: number, size: number, col: string) => {
  const { c, r } = s;
  c.fillStyle = col;
  c.fillRect(x - size * 0.5, y - size * 0.62, size, size * 0.9);
  c.beginPath();
  c.moveTo(x - size * 0.62, y - size * 0.6);
  c.lineTo(x - size * 0.16, y - size * 1.18);
  c.lineTo(x + size * 0.62, y - size * 0.6);
  c.fill();
  c.fillRect(x + size * 0.2, y - size * 1.2, size * 0.13, size * 0.5);
  c.fillRect(x + size * 0.45, y - size * 0.4, size * 0.5, size * 0.7);
  c.beginPath();
  c.moveTo(x + size * 0.42, y - size * 0.4);
  c.lineTo(x + size * 0.7, y - size * 0.72);
  c.lineTo(x + size * 1.02, y - size * 0.4);
  c.fill();
  s.win(x - size * 0.28, y - size * 0.42, size * 0.13, size * 0.2);
  s.win(x + size * 0.12, y - size * 0.42, size * 0.13, size * 0.2);
  if (r() > 0.4) s.win(x - size * 0.2, y - size * 0.82, size * 0.1, size * 0.13);
  if (r() > 0.4) s.win(x + size * 0.64, y - size * 0.24, size * 0.12, size * 0.15);
};

export const castle = (s: Scene, x: number, y: number, size: number, col: string) => {
  const { c } = s;
  c.fillStyle = col;
  [
    [-0.62, 0.24, 1],
    [-0.32, 0.34, 0.7],
    [0, 0.26, 1.55],
    [0.3, 0.34, 0.62],
    [0.56, 0.2, 1.15],
    [0.12, 0.16, 1.9],
  ].forEach(([dx, ww, hh]) => {
    const X = x + dx * size,
      wd = ww * size,
      h = hh * size;
    c.fillStyle = col;
    c.fillRect(X - wd / 2, y - h * 0.8, wd, h * 0.8 + size);
    if (hh > 0.9) {
      c.beginPath();
      c.moveTo(X - wd * 0.66, y - h * 0.8);
      c.lineTo(X, y - h * 0.8 - wd * 1.9);
      c.lineTo(X + wd * 0.66, y - h * 0.8);
      c.fill();
    } else
      for (let k = 0; k < 4; k++)
        c.fillRect(X - wd / 2 + k * wd * 0.27, y - h * 0.8 - size * 0.05, wd * 0.16, size * 0.06);
  });
  for (const [dx, up] of [
    [0, 1],
    [0.56, 0.7],
    [-0.62, 0.6],
    [0.12, 1.35],
    [-0.3, 0.3],
  ] as const)
    s.win(x + dx * size - size * 0.022, y - up * size, size * 0.045, size * 0.09);
};

/** A row of houses across the picture, with onion domes for a Russian work. */
export const city = (s: Scene, y: number, size: number, col: string, domes: boolean) => {
  const { c, r, W } = s;
  let x = -size * 0.2;
  while (x < W) {
    const b = size * (0.18 + r() * 0.24),
      h = size * (0.4 + r() * 0.75);
    c.fillStyle = col;
    c.fillRect(x, y - h, b + 1, h + size);
    const t = r();
    if (domes && t < 0.2) {
      c.beginPath();
      c.moveTo(x + b * 0.1, y - h);
      c.bezierCurveTo(x - b * 0.25, y - h - b * 0.6, x + b * 0.35, y - h - b * 0.75, x + b / 2, y - h - b * 1.5);
      c.bezierCurveTo(x + b * 0.65, y - h - b * 0.75, x + b * 1.25, y - h - b * 0.6, x + b * 0.9, y - h);
      c.fill();
      c.fillRect(x + b * 0.47, y - h - b * 1.8, b * 0.06, b * 0.4);
    } else if (t < 0.55) {
      c.beginPath();
      c.moveTo(x - b * 0.05, y - h);
      c.lineTo(x + b / 2, y - h - b * 0.55);
      c.lineTo(x + b * 1.05, y - h);
      c.fill();
      c.fillRect(x + b * 0.7, y - h - b * 0.5, b * 0.12, b * 0.4);
    }
    for (let k = 0; k < 5; k++)
      if (r() > 0.45) s.win(x + b * (0.18 + (k % 2) * 0.42), y - h + b * (0.3 + k * 0.33), b * 0.15, b * 0.2);
    x += b * 1.02;
  }
};
