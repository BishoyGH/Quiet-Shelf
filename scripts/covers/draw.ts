// Draws the covers of the works on a canvas: sky, sun or moon, clouds and birds, then the scene.
// Names follow the maths: W and H are the size, U the unit, r() the next random number, c the canvas.
import { type Canvas, createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import { seeded } from '../../src/data/random';
import { PALETTES, paletteOf, sceneOf } from '../../src/data/scenes';
import { scenes } from './scenes';

export type CoverWork = { slug: string; genres: readonly string[]; russian: boolean };
type Line = (x: number) => number;

/** What a scene gets to draw with. */
export type Scene = {
  c: SKRSContext2D;
  r: () => number;
  W: number;
  H: number;
  U: number;
  hz: number;
  mx: number; // where the sun or moon is, so that a subject can stand on the other side
  top: string;
  mid: string;
  hor: string;
  li: string;
  far: string;
  near: string;
  ridge: (base: number, height: number, sharp: boolean) => Line;
  fill: (line: Line, colour: string) => void;
  fog: (y: number, height: number, alpha: number) => void;
  win: (x: number, y: number, width: number, height: number) => void;
  house: (x: number, y: number, size: number, colour: string) => void;
  city: (y: number, size: number, colour: string, domes: boolean) => void;
  cols: (layer: number) => string;
  ys: (layer: number) => number;
  N: number;
  w: CoverWork;
};

const channels = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const to = channels(b);
  const mixed = channels(a).map((v, i) => Math.round(v + ((to[i] ?? 0) - v) * t));
  return '#' + mixed.map((v) => v.toString(16).padStart(2, '0')).join('');
};
export const al = (c: string, alpha: number) => `rgba(${channels(c)},${alpha})`;

let paper: Canvas | undefined;
/** Fine paper grain, laid over every picture. */
function grain(): Canvas {
  if (paper) return paper;
  paper = createCanvas(160, 160);
  const c = paper.getContext('2d');
  const d = c.createImageData(160, 160);
  const r = seeded('grain');
  for (let i = 0; i < d.data.length; i += 4) {
    d.data.fill(r() * 255, i, i + 3);
    d.data[i + 3] = 20;
  }
  c.putImageData(d, 0, 0);
  return paper;
}

/** Draws the cover of a work. The same work and size always give the same picture. */
export function drawCover(w: CoverWork, W: number, H: number): Canvas {
  const canvas = createCanvas(W, H);
  const c = canvas.getContext('2d');
  const r = seeded(w.slug + 'v');
  r();
  r();
  const kind = sceneOf(w);
  const colours = paletteOf(w, kind);
  const { top, mid, horizon: hor, light: li, far, near, night: nt } = PALETTES[colours];
  const U = Math.min(W, H * 1.1); // the unit that every subject is sized by
  const hz = H * 0.62; // the horizon
  let g = c.createLinearGradient(0, 0, 0, hz * 1.05);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, hor);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  if (nt) {
    for (let i = 0; i < (W * H) / 1500 + 40; i++) {
      const y = r() * r() * hz;
      c.globalAlpha = (0.25 + r() * 0.75) * (1 - y / hz);
      c.fillStyle = '#fff';
      const s = (r() > 0.96 ? 1.7 : 0.8) * Math.max(0.7, U / 420);
      c.beginPath();
      c.arc(r() * W, y, s * 0.6, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  if (kind === 'stars') {
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 9; i++) {
      const x = W * (0.1 + r() * 0.8),
        y = hz * (0.1 + r() * 0.75),
        R = U * (0.2 + r() * 0.35),
        q = c.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, al(i % 2 ? hor : mid, 0.4));
      q.addColorStop(1, al(mid, 0));
      c.fillStyle = q;
      c.fillRect(0, 0, W, H);
    }
    c.restore();
  }
  const sk = seeded(w.slug + 'sky')(),
    sky = /lamp|window|candle|corridor|stage|under|chess|cat/.test(kind)
      ? 'none'
      : kind === 'stars'
        ? 'full'
        : sk < 0.34
          ? 'none'
          : sk < 0.5
            ? 'cres'
            : sk < 0.72
              ? 'low'
              : 'full';
  const mx = W * (0.24 + r() * 0.52),
    my = sky === 'low' ? hz : hz * (0.3 + r() * 0.38),
    mr = U * (kind === 'stars' ? 0.2 : sky === 'low' ? 0.2 + r() * 0.07 : 0.055 + r() * 0.075);
  c.save();
  c.globalCompositeOperation = 'screen';
  g = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 5);
  g.addColorStop(0, al(li, 0.6));
  g.addColorStop(0.3, al(hor, 0.28));
  g.addColorStop(1, al(hor, 0));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();
  const cr = sky === 'cres';
  c.fillStyle = sky === 'none' ? 'transparent' : li;
  c.beginPath();
  if (cr) {
    c.arc(mx, my, mr * 0.85, -1.9, 1.25);
    c.quadraticCurveTo(mx + mr * 0.62, my + mr * 0.1, mx + Math.cos(-1.9) * mr * 0.85, my + Math.sin(-1.9) * mr * 0.85);
  } else c.arc(mx, my, mr, 0, 7);
  c.fill();
  if (nt && sky === 'full') {
    c.fillStyle = al(mid, 0.16);
    [
      [-0.3, -0.2, 0.26],
      [0.25, 0.3, 0.2],
      [0.2, -0.4, 0.13],
      [-0.15, 0.42, 0.11],
    ].forEach((q) => {
      c.beginPath();
      c.arc(mx + q[0] * mr, my + q[1] * mr, mr * q[2], 0, 7);
      c.fill();
    });
  }
  for (let i = 0; i < 5; i++) {
    const y = hz * (0.25 + r() * 0.65),
      x = r() * W,
      l = U * (0.3 + r() * 0.6);
    c.fillStyle = al(i % 2 ? hor : li, 0.13 + r() * 0.12);
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.ellipse(
        x + (r() - 0.5) * l * 0.7,
        y + (k - 2) * U * 0.011,
        l * (0.25 + r() * 0.4),
        U * (0.006 + r() * 0.012),
        0,
        0,
        7,
      );
      c.fill();
    }
  }
  if (r() > 0.35) {
    c.strokeStyle = al(near, 0.75);
    c.lineWidth = Math.max(1, U * 0.004);
    const bx = W * (0.2 + r() * 0.6),
      by = hz * (0.2 + r() * 0.35);
    for (let i = 0; i < 6; i++) {
      const x = bx + (r() - 0.5) * U * 0.3,
        y = by + (r() - 0.5) * U * 0.14,
        s = U * (0.012 + r() * 0.012);
      c.beginPath();
      c.moveTo(x - s, y - s * 0.5);
      c.quadraticCurveTo(x - s * 0.4, y - s * 0.6, x, y);
      c.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s, y - s * 0.5);
      c.stroke();
    }
  }
  const ridge = (b: number, a: number, sharp: boolean) => {
    const p = Array.from({ length: 7 }, () => r() * 6.28),
      q = r() * 3;
    return (at: number) => {
      const x = (at / U) * 2 + q;
      let v = 0;
      for (let i = 0; i < 7; i++)
        v +=
          (sharp ? Math.abs(Math.sin(x * (1.1 * 1.85 ** i) + p[i])) * 1.4 - 0.8 : Math.sin(x * (1 * 1.8 ** i) + p[i])) *
          (sharp ? 0.56 : 0.36) ** i;
      return b - a * v;
    };
  };
  const fill = (f: Line, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W + 4; x += Math.max(2, W / 260)) c.lineTo(x, f(x));
    c.lineTo(W, H);
    c.fill();
  };
  const fog = (y: number, h: number, a: number) => {
    const q = c.createLinearGradient(0, y - h, 0, y + h);
    q.addColorStop(0, al(hor, 0));
    q.addColorStop(0.6, al(hor, a));
    q.addColorStop(1, al(hor, 0));
    c.fillStyle = q;
    c.fillRect(0, y - h, W, h * 2);
  };
  const lit = '#ffd57a',
    win = (x: number, y: number, a: number, b: number) => {
      c.save();
      c.globalCompositeOperation = 'screen';
      const q = c.createRadialGradient(x + a / 2, y + b / 2, 0, x + a / 2, y + b / 2, b * 2.8);
      q.addColorStop(0, al(lit, 0.34));
      q.addColorStop(1, al(lit, 0));
      c.fillStyle = q;
      c.fillRect(x - b * 4, y - b * 4, b * 9, b * 9);
      c.restore();
      c.fillStyle = lit;
      c.fillRect(x, y, a, b);
    };
  const pine = (x: number, y: number, h: number, col: string) => {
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
  const bare = (x: number, y: number, l: number, a: number, d: number, col: string) => {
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
    bare(X, Y, l * (0.66 + r() * 0.14), a - 0.25 - r() * 0.4, d - 1, col);
    bare(X, Y, l * (0.62 + r() * 0.16), a + 0.25 + r() * 0.4, d - 1, col);
  };
  const house = (x: number, y: number, s: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(x - s * 0.5, y - s * 0.62, s, s * 0.9);
    c.beginPath();
    c.moveTo(x - s * 0.62, y - s * 0.6);
    c.lineTo(x - s * 0.16, y - s * 1.18);
    c.lineTo(x + s * 0.62, y - s * 0.6);
    c.fill();
    c.fillRect(x + s * 0.2, y - s * 1.2, s * 0.13, s * 0.5);
    c.fillRect(x + s * 0.45, y - s * 0.4, s * 0.5, s * 0.7);
    c.beginPath();
    c.moveTo(x + s * 0.42, y - s * 0.4);
    c.lineTo(x + s * 0.7, y - s * 0.72);
    c.lineTo(x + s * 1.02, y - s * 0.4);
    c.fill();
    win(x - s * 0.28, y - s * 0.42, s * 0.13, s * 0.2);
    win(x + s * 0.12, y - s * 0.42, s * 0.13, s * 0.2);
    if (r() > 0.4) win(x - s * 0.2, y - s * 0.82, s * 0.1, s * 0.13);
    if (r() > 0.4) win(x + s * 0.64, y - s * 0.24, s * 0.12, s * 0.15);
  };
  const castle = (x: number, y: number, s: number, col: string) => {
    c.fillStyle = col;
    [
      [-0.62, 0.24, 1],
      [-0.32, 0.34, 0.7],
      [0, 0.26, 1.55],
      [0.3, 0.34, 0.62],
      [0.56, 0.2, 1.15],
      [0.12, 0.16, 1.9],
    ].forEach(([dx, ww, hh]) => {
      const X = x + dx * s,
        wd = ww * s,
        h = hh * s;
      c.fillStyle = col;
      c.fillRect(X - wd / 2, y - h * 0.8, wd, h * 0.8 + s);
      if (hh > 0.9) {
        c.beginPath();
        c.moveTo(X - wd * 0.66, y - h * 0.8);
        c.lineTo(X, y - h * 0.8 - wd * 1.9);
        c.lineTo(X + wd * 0.66, y - h * 0.8);
        c.fill();
      } else
        for (let k = 0; k < 4; k++) c.fillRect(X - wd / 2 + k * wd * 0.27, y - h * 0.8 - s * 0.05, wd * 0.16, s * 0.06);
    });
    for (const [dx, up] of [
      [0, 1],
      [0.56, 0.7],
      [-0.62, 0.6],
      [0.12, 1.35],
      [-0.3, 0.3],
    ] as const)
      win(x + dx * s - s * 0.022, y - up * s, s * 0.045, s * 0.09);
  };
  const city = (y: number, s: number, col: string, domes: boolean) => {
    let x = -s * 0.2;
    while (x < W) {
      const b = s * (0.18 + r() * 0.24),
        h = s * (0.4 + r() * 0.75);
      c.fillStyle = col;
      c.fillRect(x, y - h, b + 1, h + s);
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
        if (r() > 0.45) win(x + b * (0.18 + (k % 2) * 0.42), y - h + b * (0.3 + k * 0.33), b * 0.15, b * 0.2);
      x += b * 1.02;
    }
  };
  const N = 4,
    cols = (i: number) => mix(far, near, (i / N) ** 1.25);
  const ys = (i: number) => hz + (H - hz) * (i / N) * 0.78;
  const peaks = kind === 'peaks' || (kind === 'snow' && r() > 0.5);
  if (peaks || kind === 'castle' || kind === 'stars') {
    const f = ridge(hz - U * 0.1, U * (peaks ? 0.3 : 0.15), true);
    fill(f, mix(far, hor, 0.45));
    if (peaks) {
      c.save();
      c.beginPath();
      c.moveTo(0, H);
      for (let x = 0; x <= W; x += 3) c.lineTo(x, f(x));
      c.lineTo(W, H);
      c.clip();
      const q = c.createLinearGradient(0, hz - U * 0.55, 0, hz);
      q.addColorStop(0, al(li, 0.85));
      q.addColorStop(0.5, al(li, 0.12));
      q.addColorStop(1, al(li, 0));
      c.fillStyle = q;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
    fog(hz, U * 0.14, 0.6);
  }
  const tt = seeded(w.slug + 'tree')();
  const tree = (x: number, y: number, h: number, col: string) => {
    if (tt < 0.4) return pine(x, y, h, col);
    c.fillStyle = col;
    if (tt < 0.7) {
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
  const scene = scenes[kind];
  if (scene)
    scene({ c, r, W, H, U, hz, mx, mid, top, hor, li, far, near, ridge, fill, fog, win, house, city, cols, ys, N, w });
  else if (kind === 'sea') {
    g = c.createLinearGradient(0, hz, 0, H);
    g.addColorStop(0, mix(hor, far, 0.35));
    g.addColorStop(0.4, mix(far, near, 0.45));
    g.addColorStop(1, near);
    c.fillStyle = g;
    c.fillRect(0, hz, W, H);
    for (let i = 0; i < 90; i++) {
      const t = r(),
        y = hz + t * t * (H - hz),
        s = 0.3 + t;
      c.fillStyle = al(li, (0.55 - t * 0.4) * r());
      c.fillRect(mx + (r() - 0.5) * mr * (2 + t * 7), y, U * 0.09 * s * r(), Math.max(1, U * 0.005 * s));
    }
    for (let i = 0; i < 60; i++) {
      const t = r(),
        y = hz + t * (H - hz);
      c.fillStyle = al(hor, 0.13 * r());
      c.fillRect(r() * W, y, U * 0.2 * t, Math.max(1, U * 0.004 * t));
    }
    const sx = W * (mx > W / 2 ? 0.28 + r() * 0.1 : 0.64 + r() * 0.1),
      sy = hz + (H - hz) * 0.16,
      s = U * 0.17;
    if (/innsmouth|moreau|beach|oyst|cthulhu/.test(w.slug)) {
      const f = ridge(hz + U * 0.02, U * 0.07, true);
      c.save();
      c.beginPath();
      c.rect(0, 0, W, hz + U * 0.035);
      c.clip();
      const X = mx > W / 2 ? W * 0.2 : W * 0.8;
      fill((x) => hz + U * 0.04 - Math.exp(-(((x - X) / (U * 0.3)) ** 2)) * (U * 0.3 + (hz - f(x)) * 1.6), cols(1.8));
      c.restore();
    } else {
      const col = mix(near, far, 0.12);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(sx - s * 0.75, sy - s * 0.16);
      c.quadraticCurveTo(sx, sy + s * 0.05, sx + s * 0.8, sy - s * 0.24);
      c.lineTo(sx + s * 0.58, sy + s * 0.12);
      c.lineTo(sx - s * 0.55, sy + s * 0.12);
      c.fill();
      [
        [-0.38, 0.85],
        [0.05, 1.15],
        [0.42, 0.8],
      ].forEach(([d, h]) => {
        c.fillRect(sx + d * s, sy - h * s, s * 0.025, h * s);
        for (let k = 0; k < 3; k++) {
          const y = sy - h * s * (0.94 - k * 0.27),
            q = s * (0.15 + k * 0.045);
          c.beginPath();
          c.moveTo(sx + d * s - q, y);
          c.lineTo(sx + d * s + q, y);
          c.quadraticCurveTo(sx + d * s + q * 1.5, y + h * s * 0.13, sx + d * s + q * 1.15, y + h * s * 0.23);
          c.lineTo(sx + d * s - q * 1.05, y + h * s * 0.23);
          c.quadraticCurveTo(sx + d * s - q * 0.5, y + h * s * 0.12, sx + d * s - q, y);
          c.fill();
        }
      });
      win(sx - s * 0.5, sy - s * 0.1, s * 0.05, s * 0.06);
    }
    const f = ridge(H * 0.95, U * 0.05, true);
    fill(f, near);
  } else {
    for (let i = 1; i <= N; i++) {
      const col = cols(i),
        y = ys(i - 1),
        d = kind === 'desert',
        f = ridge(y, U * (d ? 0.045 : 0.035 + (0.02 * i) / N), false);
      if (i === 2 && kind === 'city') city(y + U * 0.02, U * 0.5, cols(1.6), w.russian);
      if (i === 2 && d) {
        [
          [0.3, 0.34],
          [0.52, 0.22],
          [0.74, 0.15],
        ].forEach(([x, s]) => {
          const X = W * x,
            s2 = U * s;
          c.fillStyle = cols(1.1);
          c.beginPath();
          c.moveTo(X - s2, y + U * 0.05);
          c.lineTo(X, y - s2 * 0.95);
          c.lineTo(X + s2, y + U * 0.05);
          c.fill();
          c.fillStyle = cols(1.9);
          c.beginPath();
          c.moveTo(X, y - s2 * 0.95);
          c.lineTo(X + s2, y + U * 0.05);
          c.lineTo(X + s2 * 0.2, y + U * 0.05);
          c.fill();
        });
      }
      if (kind === 'castle' && i === 2) {
        const X = mx > W / 2 ? W * 0.33 : W * 0.66,
          _k = ridge(0, 1, false);
        fill(
          (x) => y + U * 0.06 - U * 0.2 * Math.exp(-(((x - X) / (U * 0.24)) ** 2)) + Math.sin((x / U) * 40) * U * 0.004,
          cols(1.8),
        );
        castle(X, y - U * 0.1, U * 0.23, cols(1.9));
      }
      if (kind === 'snow' && i >= 2) {
        fill(f, mix('#ffffff', cols(i), i === N ? 0.72 : 0.25 + 0.12 * i));
      } else fill(f, col);
      if ((kind === 'forest' || kind === 'snow' || kind === 'peaks' || kind === 'castle') && i >= 2) {
        const n = ((W / U) * (kind === 'forest' ? 24 : 11)) / (i * 0.6),
          s = U * (0.07 + 0.075 * i) * (kind === 'forest' ? 1.35 : 1);
        for (let k = 0; k < n; k++) {
          const x = r() * W;
          if (i === N && Math.abs(x - W / 2) < W * 0.2) continue;
          tree(x, f(x) + s * 0.06, s * (0.6 + r() * 0.7), kind === 'snow' ? cols(Math.min(N, i + 0.4)) : col);
        }
      }
      if ((kind === 'house' && i === 3) || (kind === 'snow' && i === 3)) {
        const X = mx > W / 2 ? W * 0.32 : W * 0.64;
        house(X, f(X) + U * 0.015, U * (kind === 'snow' ? 0.13 : 0.2), cols(3.3));
      }
      if (kind === 'graves' && i >= 3) {
        for (let k = 0; k < (W / U) * (i === N ? 6 : 10); k++) {
          const x = r() * W,
            s = U * (i === N ? 0.085 : 0.045) * (0.7 + r() * 0.6),
            Y = f(x) + s * 0.2;
          c.fillStyle = cols(Math.min(N, i + 0.3));
          if (r() > 0.45) {
            c.beginPath();
            c.moveTo(x - s * 0.4, Y);
            c.lineTo(x - s * 0.4, Y - s * 0.8);
            c.arc(x, Y - s * 0.8, s * 0.4, Math.PI, 0);
            c.lineTo(x + s * 0.4, Y);
            c.fill();
          } else {
            c.fillRect(x - s * 0.09, Y - s * 1.4, s * 0.18, s * 1.4);
            c.fillRect(x - s * 0.4, Y - s * 1.1, s * 0.8, s * 0.17);
          }
        }
      }
      if (i < N) fog(ys(i) - U * 0.01, U * 0.09, 0.42 - 0.09 * i);
    }
    if (/house|graves|city/.test(kind)) {
      const L = r() > 0.5;
      bare(L ? W * 0.08 : W * 0.93, H * 1.02, U * 0.24, -Math.PI / 2 + (L ? 0.13 : -0.13), 8, near);
    }
    if (kind === 'stars' || (r() > 0.72 && kind !== 'city')) {
      const x = W * (0.42 + r() * 0.16),
        y = H * 0.9,
        s = U * 0.075;
      c.fillStyle = near;
      fill((z) => y + U * 0.02 - Math.exp(-(((z - x) / (U * 0.35)) ** 2)) * U * 0.05, near);
      const Y = y - U * 0.02;
      c.fillStyle = mix(near, '#000000', 0.3);
      c.beginPath();
      c.arc(x, Y - s * 1.28, s * 0.16, 0, 7);
      c.fill();
      c.beginPath();
      c.moveTo(x - s * 0.13, Y - s * 1.12);
      c.lineTo(x + s * 0.13, Y - s * 1.12);
      c.lineTo(x + s * 0.33, Y);
      c.lineTo(x - s * 0.33, Y);
      c.fill();
      c.fillRect(x + s * 0.1, Y - s * 0.95, s * 0.34, s * 0.07);
      win(x + s * 0.4, Y - s * 0.92, s * 0.1, s * 0.15);
    }
  }
  if (kind === 'snow' || (kind === 'birch' && colours === 'snow')) {
    c.fillStyle = '#fff';
    for (let i = 0; i < (W * H) / 900; i++) {
      c.globalAlpha = 0.25 + r() * 0.6;
      c.beginPath();
      c.arc(r() * W, r() * H, U * (0.001 + r() * 0.004), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  c.globalCompositeOperation = 'overlay';
  c.fillStyle = c.createPattern(grain(), 'repeat') as CanvasPattern;
  c.fillRect(0, 0, W, H);
  return canvas;
}
