// The subjects of the covers. Scenes that are not here (sea, city, forest and other landscapes) are drawn in draw.ts.

import { seeded } from '../../../../src/data/random';
import type { SceneKind } from '../../../../src/data/scenes';
import { al, mix, type Scene } from './draw';

const LIT = '#ffd57a'; // a lit window

const hills = (x: any, a = 0.05) => {
    for (let i = 1; i <= x.N; i++) {
      x.lay('hill', 0.22 + i * 0.17);
      const f = x.ridge(x.ys(i - 1), x.U * a, false);
      x.fill(f, x.cols(i));
      if (i < x.N) x.fog(x.ys(i), x.U * 0.08, 0.35 - 0.08 * i);
    }
  },
  poly = (c: Scene['c'], p: [number, number][], col: string | CanvasGradient) => {
    c.fillStyle = col;
    c.beginPath();
    for (const [x, y] of p) c.lineTo(x, y); // the first lineTo of a path only moves there
    c.fill();
  },
  glow = (x: any, X: number, Y: number, R: number, col: string, a = 0.7) => {
    const c = x.light();
    c.save();
    c.globalCompositeOperation = 'screen';
    const q = c.createRadialGradient(X, Y, 0, X, Y, R);
    q.addColorStop(0, al(col, a));
    q.addColorStop(1, al(col, 0));
    c.fillStyle = q;
    c.fillRect(X - R, Y - R, R * 2, R * 2);
    c.restore();
  },
  water = (x: any, y: number) => {
    const { c, W, H, U, r } = x,
      g = c.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, mix(x.hor, x.far, 0.45));
    g.addColorStop(1, mix(x.near, x.far, 0.15));
    c.fillStyle = g;
    c.fillRect(0, y, W, H - y);
    x.lay('ripples', 0.36, 'ripple');
    for (let i = 0; i < 80; i++) {
      const t = r(),
        Y = y + t * (H - y);
      c.fillStyle = al(x.li, 0.22 * r());
      c.fillRect(r() * W, Y, U * (0.04 + 0.16 * t * r()), Math.max(1, U * 0.005 * (0.4 + t)));
    }
  },
  books = (x: any, X: number, Y: number, s: number, n: number) => {
    const C = ['#b8433a', '#d9a441', '#2f7d6b', '#3c5c9c', '#e8dcc0'];
    let y = Y;
    for (let i = 0; i < n; i++) {
      const h = s * (0.13 + x.r() * 0.05),
        w = s * (0.8 + x.r() * 0.3),
        d = (x.r() - 0.5) * s * 0.16;
      x.c.fillStyle = mix(C[(x.r() * 5) | 0], x.near, 0.3);
      x.c.fillRect(X - w / 2 + d, y - h, w, h);
      x.c.fillStyle = '#ffffff30';
      x.c.fillRect(X - w / 2 + d + w * 0.1, y - h, w * 0.05, h);
      y -= h;
    }
    return y;
  },
  candle = (x: any, X: number, Y: number, s: number) => {
    const c = x.c;
    glow(x, X, Y - s * 1.15, s * 3.4, '#ffb648', 0.6);
    c.fillStyle = '#f4e6c4';
    c.fillRect(X - s * 0.09, Y - s * 0.95, s * 0.18, s * 0.95);
    const D0 = x.depth0 ?? 1; x.lay('flame', D0, 'flame', [X / x.W, (Y - s * 0.97) / x.H]);
    c.fillStyle = '#fff3c0';
    c.beginPath();
    c.moveTo(X, Y - s * 1.38);
    c.quadraticCurveTo(X + s * 0.13, Y - s * 1.08, X, Y - s * 0.97);
    c.quadraticCurveTo(X - s * 0.13, Y - s * 1.08, X, Y - s * 1.38);
    c.fill();
    x.lay('after', D0);
    c.fillStyle = '#c99a45';
    c.fillRect(X - s * 0.26, Y - s * 0.06, s * 0.52, s * 0.08);
  };
export const scenes: Partial<Record<SceneKind, (x: any) => void>> = {
  field(x) {
    const { c, W, H, U, r, near, hor } = x;
    hills(x, 0.03);
    x.lay('mill', 0.5);
    const X = W * (x.mx > W / 2 ? 0.28 : 0.7),
      Y = x.ys(1),
      s = U * 0.17,
      d = x.cols(2.7);
    if (r() > 0.4) {
      poly(
        c,
        [
          [X - s * 0.2, Y + s * 0.4],
          [X - s * 0.13, Y - s * 0.75],
          [X + s * 0.13, Y - s * 0.75],
          [X + s * 0.2, Y + s * 0.4],
        ],
        d,
      );
      poly(
        c,
        [
          [X - s * 0.17, Y - s * 0.72],
          [X, Y - s * 1.05],
          [X + s * 0.17, Y - s * 0.72],
        ],
        d,
      );
      x.lay('blades', 0.5, 'spin', [X / W, (Y - s * 0.76) / H]);
      const a = r();
      for (let k = 0; k < 4; k++) {
        c.save();
        c.translate(X, Y - s * 0.76);
        c.rotate(a + (k * Math.PI) / 2);
        c.fillStyle = d;
        c.fillRect(-s * 0.015, 0, s * 0.03, s * 0.95);
        c.fillRect(0, s * 0.2, s * 0.17, s * 0.72);
        c.restore();
      }
      x.lay('millwin', 0.5);
      x.win(X - s * 0.04, Y - s * 0.4, s * 0.08, s * 0.12);
    } else x.house(X, Y + s * 0.2, s * 0.8, d);
    x.lay('wheat', 0.85, 'sway');
    const y0 = x.ys(2.3);
    for (let i = 0; i < (W / U) * 260; i++) {
      const t = r(),
        y = y0 + t * (H - y0) * 1.15,
        h = U * (0.03 + 0.13 * t),
        X2 = r() * W,
        b = (r() - 0.4) * h * 0.4;
      c.strokeStyle = mix(mix(hor, '#e8b04a', 0.5), near, 0.25 + 0.55 * r() * t);
      c.lineWidth = Math.max(0.7, U * 0.004 * (0.5 + t));
      c.beginPath();
      c.moveTo(X2, y);
      c.quadraticCurveTo(X2, y - h * 0.6, X2 + b, y - h);
      c.stroke();
      c.fillStyle = c.strokeStyle;
      c.beginPath();
      c.ellipse(X2 + b, y - h, h * 0.05, h * 0.15, b / h, 0, 7);
      c.fill();
    }
  },
  birch(x) {
    const { c, W, H, U, r, near, hor } = x;
    hills(x, 0.03);
    const n = Math.round((W / U) * 6) + 2;
    for (let l = 0; l < 2; l++)
      for (const _ of [x.lay('birch', l ? 1 : 0.6)]) // a new layer per row
      for (let i = 0; i < n; i++) {
        const X = ((i + 0.2 + r() * 0.6) * W) / n,
          s = U * (l ? 0.05 : 0.024) * (0.7 + r() * 0.5),
          col = l ? mix('#f6f1e6', near, 0.06) : mix('#f0ebe2', x.far, 0.5),
          y = l ? H : x.ys(2.6);
        c.save();
        c.translate(X, y);
        c.rotate((r() - 0.5) * 0.09);
        c.fillStyle = col;
        c.fillRect(-s / 2, -H * 1.2, s, H * 1.2);
        c.fillStyle = al(near, l ? 0.3 : 0.12);
        c.fillRect(s * 0.2, -H * 1.2, s * 0.3, H * 1.2);
        c.fillStyle = l ? near : mix(near, x.far, 0.5);
        for (let k = 0; k < 13; k++) {
          const Y = -r() * H;
          c.beginPath();
          c.ellipse((r() - 0.5) * s * 0.7, Y, s * (0.18 + r() * 0.25), s * 0.07, 0, 0, 7);
          c.fill();
        }
        c.restore();
      }
    x.lay('leaves', 1.05, 'sway-top');
    const L = ['#e8792c', '#f3b23c', '#c94a2b', hor];
    for (let i = 0; i < (W * H) / 420; i++) {
      const Y = r() ** 1.7 * H * 0.75;
      c.fillStyle = al(L[(r() * 4) | 0].startsWith('#') ? L[(r() * 4) | 0] : hor, 0.8);
      c.beginPath();
      c.ellipse(r() * W, Y, U * 0.011, U * 0.006, r() * 3, 0, 7);
      c.fill();
    }
    x.lay('near', 1.2);
    x.fill(x.ridge(H * 0.95, U * 0.03, false), near);
  },
  flowers(x) {
    const { c, W, H, U, r, near } = x;
    hills(x, 0.045);
    const y0 = x.ys(1.6),
      C = [
        ['#e8412f', '#7c1220'],
        ['#f4f0ff', '#f3b23c'],
        ['#7a5bd0', '#f7d34a'],
        ['#ff8fb0', '#7c1240'],
      ][(r() * 4) | 0];
    for (let i = 0; i < (W / U) * 130; i++) {
      if (i % Math.ceil(((W / U) * 130) / 4) === 0) x.lay('flowers', 0.6 + 0.6 * (i / ((W / U) * 130)), 'sway');
      const t = i / ((W / U) * 130),
        y = y0 + t * t * (H * 1.06 - y0),
        s = U * (0.008 + 0.034 * t * t),
        X = r() * W;
      c.strokeStyle = mix(near, '#3f7a48', 0.4 * (1 - t) + 0.15);
      c.lineWidth = Math.max(0.6, s * 0.16);
      c.beginPath();
      c.moveTo(X, y + s * 4);
      c.quadraticCurveTo(X + s * 0.4, y + s * 2, X, y);
      c.stroke();
      c.fillStyle = mix(C[0], near, 0.3 * (1 - t) * r());
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257 + i;
        c.beginPath();
        c.ellipse(X + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.42, s * 0.55, s * 0.42, a, 0, 7);
        c.fill();
      }
      c.fillStyle = C[1];
      c.beginPath();
      c.arc(X, y, s * 0.28, 0, 7);
      c.fill();
    }
  },
  train(x) {
    const { c, W, H, U, r, near, li, hor } = x;
    hills(x, 0.06);
    x.lay('bridge', 0.6);
    const y = x.ys(2.2);
    const s = U * 0.13;
    const d = x.mx > W / 2 ? 1 : -1; // which way it travels
    const at = (a: number) => W * 0.5 + a * s * d;
    // the viaduct
    const span = U * 0.25;
    const deck = s * 0.34;
    c.fillStyle = x.cols(3.1);
    c.beginPath();
    c.rect(0, y, W, H - y);
    for (let X = (W % span) / 2 - span / 2; X < W + span; X += span) {
      const R = span * 0.39;
      c.moveTo(X + R, H);
      c.lineTo(X + R, y + deck + R);
      c.arc(X, y + deck + R, R, 0, Math.PI, true);
      c.lineTo(X - R, H);
    }
    c.fill('evenodd');
    c.fillStyle = near;
    c.fillRect(0, y - s * 0.03, W, s * 0.09);
    x.fog(H * 0.93, U * 0.16, 0.35);
    x.fill(x.ridge(H * 0.94, U * 0.045, false), near);
    x.lay('train', 0.6, 'rumble');
    // the engine
    const box = (a: number, width: number, top: number, height: number) => {
      c.fillStyle = near;
      c.fillRect(Math.min(at(a), at(a + width)), y - top * s, width * s, height * s);
    };
    box(-0.2, 1.25, 0.72, 0.55);
    box(-0.62, 0.52, 1.05, 0.9);
    box(0.7, 0.16, 1.12, 0.45);
    box(0.32, 0.13, 0.86, 0.2);
    c.beginPath();
    c.arc(at(1.05), y - s * 0.45, s * 0.27, 0, 7);
    c.fill();
    for (const q of [-0.42, 0.05, 0.45, 0.85]) {
      c.beginPath();
      c.arc(at(q), y - s * 0.1, s * 0.15, 0, 7);
      c.fill();
    }
    // the carriages
    for (let k = 0; k < 6; k++) {
      box(-2.15 - k * 1.6, 1.45, 0.85, 0.7);
      for (let j = 0; j < 4; j++) {
        const a = -2 - k * 1.6 + j * 0.34;
        x.win(Math.min(at(a), at(a + 0.18)), y - s * 0.7, s * 0.18, s * 0.22);
      }
    }
    x.win(at(-0.45) - s * 0.08, y - s * 0.92, s * 0.16, s * 0.2);
    glow(x, at(1.5), y - s * 0.45, s * 0.75, '#ffe2a0', 0.55);
    x.lay('smoke', 0.62, 'smoke');
    for (let k = 0; k < 16; k++) {
      c.fillStyle = al(mix(li, hor, 0.4), 0.34 - k * 0.016);
      c.beginPath();
      c.arc(
        at(0.78 - k * 0.24) + (r() - 0.5) * s * 0.2,
        y - s * (1.3 + k * 0.12 + r() * 0.2),
        s * (0.15 + k * 0.045),
        0,
        7,
      );
      c.fill();
    }
  },
  lighthouse(x) {
    const { c, W, H, U, near } = x;
    water(x, x.hz);
    const L = x.mx < W / 2,
      X = W * (L ? 0.72 : 0.28),
      Y = x.hz + U * 0.02,
      s = U * 0.44;
    x.lay('beam', 0.5, 'beam', [X / W, (Y - s * 1.02) / H]);
    const f = x.ridge(0, U * 0.03, true);
    c.save();
    c.globalCompositeOperation = 'screen';
    [
      [1, -0.1],
      [-1, 0.12],
    ].forEach(([d, t]) => {
      const q = c.createLinearGradient(X, 0, X + d * W * 0.8, 0);
      q.addColorStop(0, al('#fff1b8', 0.75));
      q.addColorStop(1, al('#fff1b8', 0));
      poly(
        c,
        [
          [X, Y - s * 1.02],
          [X + d * W, Y - s * (1.3 + t)],
          [X + d * W, Y - s * (0.72 + t)],
        ],
        q,
      );
    });
    c.restore();
    x.lay('tower', 0.5);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, x.hz + U * 0.09);
    c.clip();
    x.fill((q) => x.hz + U * 0.12 - Math.exp(-(((q - X) / (U * 0.3)) ** 2)) * U * 0.19 + f(q) * 0.5, x.cols(3));
    c.restore();
    const y = Y - U * 0.03;
    poly(
      c,
      [
        [X - s * 0.15, y],
        [X - s * 0.09, y - s * 0.88],
        [X + s * 0.09, y - s * 0.88],
        [X + s * 0.15, y],
      ],
      '#f5efe2',
    );
    [0, 2, 4].forEach((k) => {
      const a = y - s * (0.02 + k * 0.18),
        b = a - s * 0.17,
        w = (t: number) => s * (0.15 - 0.06 * ((y - t) / (s * 0.88)));
      poly(
        c,
        [
          [X - w(a), a],
          [X - w(b), b],
          [X + w(b), b],
          [X + w(a), a],
        ],
        '#c23f33',
      );
    });
    c.fillStyle = al(near, 0.25);
    poly(
      c,
      [
        [X + s * 0.02, y],
        [X + s * 0.02, y - s * 0.88],
        [X + s * 0.09, y - s * 0.88],
        [X + s * 0.15, y],
      ],
      al(near, 0.25),
    );
    c.fillStyle = near;
    c.fillRect(X - s * 0.12, y - s * 0.91, s * 0.24, s * 0.035);
    x.win(X - s * 0.06, y - s * 1.04, s * 0.12, s * 0.13);
    poly(
      c,
      [
        [X - s * 0.1, y - s * 1.03],
        [X, y - s * 1.17],
        [X + s * 0.1, y - s * 1.03],
      ],
      near,
    );
    glow(x, X, y - s * 0.98, s * 0.6, '#fff1b8', 0.9);
    x.lay('near', 1.1);
    x.fill(x.ridge(H * 0.96, U * 0.04, true), near);
  },
  bridge(x) {
    const { c, W, H, U, r, near } = x;
    const y = x.hz + U * 0.02;
    x.lay('city', 0.25);
    x.city(y, U * 0.4, x.cols(1.3), true);
    x.fog(y, U * 0.12, 0.5);
    x.lay('water', 0.35);
    water(x, y);
    x.lay('reflections', 0.36, 'shimmer');
    for (let i = 0; i < (W / U) * 26; i++) {
      const X = r() * W,
        l = U * (0.05 + r() * 0.22);
      const q = c.createLinearGradient(0, y, 0, y + l);
      q.addColorStop(0, al(LIT, 0.5));
      q.addColorStop(1, al(LIT, 0));
      c.fillStyle = q;
      c.fillRect(X, y, U * 0.008, l);
    }
    x.lay('bridge', 0.9);
    const b = H * 0.8,
      n = Math.max(2, Math.round((W / U) * 1.6)),
      d = x.cols(3.5),
      R = W / n;
    c.fillStyle = d;
    c.beginPath();
    c.rect(0, b - U * 0.15, W, U * 0.07 + U * 0.17);
    for (let i = 0; i < n; i++) {
      const X = (i + 0.5) * R;
      c.moveTo(X + R * 0.38, b + U * 0.1);
      c.arc(X, b + U * 0.1, Math.min(R * 0.38, U * 0.15), 0, Math.PI, true);
    }
    c.fill('evenodd');
    c.fillRect(0, b - U * 0.2, W, U * 0.018);
    for (let X = 0; X < W; X += U * 0.04) c.fillRect(X, b - U * 0.2, U * 0.007, U * 0.06);
    for (let i = 0; i <= n; i++) {
      const X = i * R;
      c.fillStyle = d;
      c.fillRect(X - U * 0.006, b - U * 0.42, U * 0.012, U * 0.25);
      x.win(X - U * 0.014, b - U * 0.46, U * 0.028, U * 0.045);
    }
    x.lay('people', 0.95);
    const p = W * (0.4 + r() * 0.2);
    c.fillStyle = near;
    [0, U * 0.055].forEach((o, k) => {
      c.beginPath();
      c.arc(p + o, b - U * (0.3 + k * 0.012), U * 0.018, 0, 7);
      c.fill();
      poly(
        c,
        [
          [p + o - U * 0.014, b - U * 0.285],
          [p + o + U * 0.014, b - U * 0.285],
          [p + o + U * (k ? 0.04 : 0.024), b - U * 0.14],
          [p + o - U * (k ? 0.03 : 0.024), b - U * 0.14],
        ],
        near,
      );
    });
  },
  window(x) {
    const { c, W, H, U, r, near } = x;
    hills(x, 0.05);
    x.lay('house', 0.45);
    x.house(W * (0.4 + r() * 0.25), x.ys(1.6), U * 0.09, x.cols(2.6));
    x.lay('wall', 0.95);
    const cx = W / 2,
      w = Math.min(W * 0.34, U * 0.36),
      t = H * 0.12,
      b = H * 0.72,
      wall = mix(near, mix(x.far, '#5a3020', 0.4), 0.34);
    c.fillStyle = wall;
    c.beginPath();
    c.rect(0, 0, W, H);
    c.moveTo(cx - w, b);
    c.lineTo(cx - w, t + w);
    c.arc(cx, t + w, w, Math.PI, 0);
    c.lineTo(cx + w, b);
    c.closePath();
    c.fill('evenodd');
    c.strokeStyle = mix(wall, '#e8cfa0', 0.35);
    c.lineWidth = U * 0.022;
    c.beginPath();
    c.moveTo(cx - w, b);
    c.lineTo(cx - w, t + w);
    c.arc(cx, t + w, w, Math.PI, 0);
    c.lineTo(cx + w, b);
    c.moveTo(cx, t);
    c.lineTo(cx, b);
    c.moveTo(cx - w, t + w);
    c.lineTo(cx + w, t + w);
    c.moveTo(cx - w, (t + w + b) / 2);
    c.lineTo(cx + w, (t + w + b) / 2);
    c.stroke();
    [-1, 1].forEach((d) => {
      x.lay('curtain', 1.1, d < 0 ? 'curtain' : 'curtain2');
      const q = c.createLinearGradient(cx + d * w * 0.7, 0, cx + d * w * 1.65, 0);
      const C = mix(['#9c2f35', '#2f6b5c', '#8a5a9c', '#b8803a'][(r() * 4) | 0], near, 0.25);
      q.addColorStop(0, mix(C, near, 0.5));
      q.addColorStop(0.35, C);
      q.addColorStop(0.6, mix(C, near, 0.45));
      q.addColorStop(1, C);
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(cx + d * w * 0.72, 0);
      c.quadraticCurveTo(cx + d * w * 0.75, H * 0.45, cx + d * w * 1.2, H * 0.55);
      c.quadraticCurveTo(cx + d * w * 1.05, H * 0.75, cx + d * w * 1.15, H);
      c.lineTo(cx + d * w * 1.75, H);
      c.lineTo(cx + d * w * 1.75, 0);
      c.fill();
    });
    x.lay('table', 1.05); x.depth0 = 1.15;
    c.fillStyle = mix(near, '#6b3d22', 0.5);
    c.fillRect(0, b, W, H - b);
    c.fillStyle = mix(near, '#c98a4a', 0.55);
    c.fillRect(0, b, W, U * 0.025);
    x.lay('things', 1.15);
    const s = U * 0.13;
    books(x, cx - w * 0.45, b + U * 0.07, s * 1.7, 3);
    candle(x, cx + w * 0.45, b + U * 0.07, s * 1.2);
  },
  candle(x) {
    const { c, W, H, U, r, near } = x;
    const g = c.createRadialGradient(W * 0.55, H * 0.42, 0, W * 0.55, H * 0.42, Math.max(W, H) * 0.75),
      B = mix(['#7a3b22', '#1f5a50', '#5a2f5c', '#7a5a1f'][(r() * 4) | 0], near, 0.1);
    g.addColorStop(0, mix(B, '#ffc36a', 0.45));
    g.addColorStop(0.45, B);
    g.addColorStop(1, mix(B, '#08060a', 0.78));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    x.lay('table', 0.6); x.depth0 = 1;
    const y = H * 0.76,
      s = U * 0.3;
    c.fillStyle = '#2a140c';
    c.fillRect(0, y, W, H - y);
    c.fillStyle = '#7a4a26';
    c.fillRect(0, y, W, U * 0.018);
    x.lay('things', 1);
    const X = W * 0.5,
      T = books(x, X - s * 0.75, y, s * 1.05, 2 + ((r() * 3) | 0));
    candle(x, X + s * 0.25, y, s * 0.95);
    const v = seeded(x.w.slug + 'obj')();
    if (v < 0.34) {
      c.fillStyle = '#1c0e0a';
      c.beginPath();
      c.ellipse(X + s * 1.05, y - s * 0.2, s * 0.2, s * 0.22, 0, 0, 7);
      c.fill();
      c.strokeStyle = '#f1dcae';
      c.lineWidth = s * 0.035;
      c.beginPath();
      c.moveTo(X + s * 1.05, y - s * 0.3);
      c.quadraticCurveTo(X + s * 1.2, y - s * 1.0, X + s * 1.55, y - s * 1.15);
      c.stroke();
      poly(
        c,
        [
          [X + s * 1.08, y - s * 0.5],
          [X + s * 1.6, y - s * 1.25],
          [X + s * 1.42, y - s * 0.72],
        ],
        '#f1dcae',
      );
    } else if (v < 0.67) {
      c.fillStyle = '#d9a94f';
      c.beginPath();
      c.arc(X + s * 1.05, y - s * 0.36, s * 0.35, 0, 7);
      c.fill();
      c.fillStyle = '#fff6df';
      c.beginPath();
      c.arc(X + s * 1.05, y - s * 0.36, s * 0.28, 0, 7);
      c.fill();
      c.strokeStyle = '#2a140c';
      c.lineWidth = s * 0.035;
      c.beginPath();
      c.moveTo(X + s * 0.92, y - s * 0.5);
      c.lineTo(X + s * 1.05, y - s * 0.36);
      c.lineTo(X + s * 1.05, y - s * 0.6);
      c.stroke();
      c.fillStyle = '#d9a94f';
      c.fillRect(X + s * 0.98, y - s * 0.82, s * 0.14, s * 0.13);
    } else {
      c.fillStyle = '#f7ecd0';
      c.beginPath();
      c.moveTo(X + s * 1.05, y - s * 0.03);
      c.quadraticCurveTo(X + s * 0.75, y - s * 0.25, X + s * 0.5, y - s * 0.1);
      c.lineTo(X + s * 0.5, y);
      c.lineTo(X + s * 1.6, y);
      c.lineTo(X + s * 1.6, y - s * 0.1);
      c.quadraticCurveTo(X + s * 1.35, y - s * 0.25, X + s * 1.05, y - s * 0.03);
      c.fill();
    }
    if (r() > 0.5) {
      books(x, X - s * 0.7, T, s * 0.6, 1);
    }
  },
  corridor(x) {
    const { c, W, H, U, near, li, hor, mid } = x;
    c.fillStyle = near;
    c.fillRect(0, 0, W, H);
    const cx = W / 2,
      n = 7;
    for (let i = 0; i < n; i++) {
      x.lay('arch', 1.3 - i * 0.18);
      const t = i / (n - 1),
        k = (1 - t) ** 1.35 * 0.94 + 0.09,
        w = Math.min(W * 0.6, U * 0.62) * k,
        h = H * 0.96 * k,
        b = H * (0.62 + 0.4 * k);
      c.fillStyle = i === n - 1 ? li : mix(near, mix(mid, hor, t), 0.12 + t * 0.62);
      c.beginPath();
      c.moveTo(cx - w, b);
      c.lineTo(cx - w, b - h + w);
      c.arc(cx, b - h + w, w, Math.PI, 0);
      c.lineTo(cx + w, b);
      c.fill();
      if (i < n - 1) {
        c.fillStyle = al(near, 0.35);
        c.fillRect(cx - w, b - h * 0.02, w * 2, h * 0.02);
        if (i % 2 === 0 && i < 5)
          [-1, 1].forEach((d) => {
            const X = cx + d * w * 0.9,
              Y = b - h * 0.52;
            glow(x, X, Y, U * 0.18 * k, '#ffb648', 0.9);
            c.fillStyle = '#ffe2a0';
            c.beginPath();
            c.ellipse(X, Y, U * 0.012 * k, U * 0.028 * k, 0, 0, 7);
            c.fill();
          });
      }
    }
    x.lay('figure', 0.35);
    glow(x, cx, H * 0.6, U * 0.5, hor, 0.8);
    const s = U * 0.12;
    c.fillStyle = near;
    c.beginPath();
    c.arc(cx, H * 0.7 - s * 1.05, s * 0.13, 0, 7);
    c.fill();
    poly(
      c,
      [
        [cx - s * 0.1, H * 0.7 - s * 0.93],
        [cx + s * 0.1, H * 0.7 - s * 0.93],
        [cx + s * 0.25, H * 0.7],
        [cx - s * 0.25, H * 0.7],
      ],
      near,
    );
  },
  lamp(x) {
    const { c, W, H, U, r, near } = x;
    x.lay('city', 0.25);
    x.city(x.hz + U * 0.06, U * 0.55, x.cols(1.2), x.w.russian);
    x.fog(x.hz, U * 0.2, 0.5);
    x.lay('street', 0.55);
    const y = H * 0.72;
    const g = c.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, x.cols(2));
    g.addColorStop(1, near);
    c.fillStyle = g;
    c.fillRect(0, y, W, H - y);
    const n = 4,
      L = r() > 0.5;
    for (let i = 0; i < n; i++) {
      x.lay('lamp', 0.5 + i * 0.22);
      const k = 0.35 + i * 0.3,
        X = L ? W * 0.5 + U * (-0.28 + 0.0 * i) + W * (0.36 - i * 0.24) : W * 0.5 - U * -0.28 - W * (0.36 - i * 0.24),
        b = y + U * 0.06 * i * i * 0.6 + U * 0.02,
        h = U * 0.62 * k,
        d = x.cols(2.2 + i * 0.6);
      c.fillStyle = d;
      c.fillRect(X - h * 0.018, b - h, h * 0.036, h);
      c.fillRect(X - h * 0.05, b - h * 0.05, h * 0.1, h * 0.05);
      c.fillRect(X - h * 0.09, b - h * 0.86, h * 0.18, h * 0.02);
      poly(
        c,
        [
          [X - h * 0.055, b - h],
          [X - h * 0.08, b - h * 1.16],
          [X + h * 0.08, b - h * 1.16],
          [X + h * 0.055, b - h],
        ],
        '#ffe7a8',
      );
      poly(
        c,
        [
          [X - h * 0.1, b - h * 1.15],
          [X, b - h * 1.26],
          [X + h * 0.1, b - h * 1.15],
        ],
        d,
      );
      glow(x, X, b - h * 1.08, h * 0.62, '#ffc661', 0.85);
      c.save();
      c.globalCompositeOperation = 'screen';
      c.fillStyle = al('#ffc661', 0.16);
      c.beginPath();
      c.ellipse(X, b, h * 0.5, h * 0.07, 0, 0, 7);
      c.fill();
      c.restore();
    }
    x.lay('walker', 1.05, 'breathe');
    const X = W * (L ? 0.36 : 0.64),
      s = U * 0.17,
      Y = H * 0.9;
    c.fillStyle = mix(near, '#000000', 0.4);
    c.beginPath();
    c.arc(X, Y - s * 1.12, s * 0.12, 0, 7);
    c.fill();
    c.fillRect(X - s * 0.2, Y - s * 1.2, s * 0.4, s * 0.04);
    c.fillRect(X - s * 0.12, Y - s * 1.4, s * 0.24, s * 0.22);
    poly(
      c,
      [
        [X - s * 0.16, Y - s],
        [X + s * 0.16, Y - s],
        [X + s * 0.24, Y - s * 0.25],
        [X + s * 0.1, Y],
        [X - s * 0.1, Y],
        [X - s * 0.24, Y - s * 0.25],
      ],
      mix(near, '#000000', 0.4),
    );
    if (r() > 0.45) {
      x.lay('rain', 1.2, 'rain');
      c.strokeStyle = al(x.li, 0.22);
      c.lineWidth = Math.max(0.6, U * 0.002);
      for (let i = 0; i < (W * H) / 1300; i++) {
        const a = r() * W,
          b = r() * H;
        c.beginPath();
        c.moveTo(a, b);
        c.lineTo(a - U * 0.012, b + U * 0.05);
        c.stroke();
      }
    }
  },
  cat(x) {
    const { c, W, H, U, near, li } = x;
    const R = Math.min(W * 0.42, U * 0.4),
      cy = H * 0.4;
    x.lay('moon', 0.1);
    glow(x, W / 2, cy, R * 2.1, li, 0.35);
    c.fillStyle = li;
    c.beginPath();
    c.arc(W / 2, cy, R, 0, 7);
    c.fill();
    x.lay('city', 0.4);
    x.city(H * 0.8, U * 0.24, x.cols(2), false);
    const y = H * 0.8,
      s = U * 0.32,
      X = W / 2;
    x.lay('roof', 0.9);
    c.fillStyle = near;
    c.fillRect(0, y, W, H - y);
    for (let q = -U * 0.02; q < W; q += U * 0.1) {
      c.beginPath();
      c.ellipse(q + U * 0.05, y, U * 0.055, U * 0.022, 0, 0, 7);
      c.fill();
    }
    x.lay('tail', 0.9, 'tail', [(X + s * 0.3) / W, (y - s * 0.05) / H]);
    c.strokeStyle = near;
    c.lineCap = 'round';
    c.lineWidth = s * 0.1;
    c.beginPath();
    c.moveTo(X + s * 0.25, y - s * 0.08);
    c.bezierCurveTo(X + s * 0.8, y + s * 0.1, X + s * 0.7, y - s * 0.6, X + s * 0.92, y - s * 0.62);
    c.stroke();
    x.lay('cat', 0.9, 'breathe'); c.fillStyle = near;
    c.beginPath();
    c.moveTo(X - s * 0.3, y + 2);
    c.bezierCurveTo(X - s * 0.38, y - s * 0.7, X - s * 0.15, y - s * 0.8, X - s * 0.02, y - s * 0.82);
    c.bezierCurveTo(X + s * 0.3, y - s * 0.65, X + s * 0.42, y - s * 0.3, X + s * 0.36, y + 2);
    c.fill();
    c.beginPath();
    c.ellipse(X - s * 0.08, y - s * 0.95, s * 0.22, s * 0.19, 0, 0, 7);
    c.fill();
    poly(
      c,
      [
        [X - s * 0.28, y - s * 1.0],
        [X - s * 0.27, y - s * 1.3],
        [X - s * 0.08, y - s * 1.1],
      ],
      near,
    );
    poly(
      c,
      [
        [X - s * 0.07, y - s * 1.11],
        [X + s * 0.1, y - s * 1.3],
        [X + s * 0.13, y - s * 0.98],
      ],
      near,
    );
    x.lay('eyes', 0.9, 'blink', [0.5, (y - s * 0.95) / H]);
    c.fillStyle = '#ffd257';
    [-0.16, 0.02].forEach((d) => {
      c.beginPath();
      c.ellipse(X + d * s, y - s * 0.95, s * 0.04, s * 0.05, 0, 0, 7);
      c.fill();
    });
  },
  under(x) {
    const { c, W, H, U, r, near, li, hor, mid, top, far } = x;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix(hor, mid, 0.3));
    g.addColorStop(0.45, mix(mid, top, 0.35));
    g.addColorStop(1, near);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    x.lay('rays', 0.2, 'rays');
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 7; i++) {
      const X = W * (0.05 + i * 0.15),
        q = c.createLinearGradient(0, 0, 0, H * 0.85);
      q.addColorStop(0, al(li, 0.34));
      q.addColorStop(1, al(li, 0));
      poly(
        c,
        [
          [X, -5],
          [X + U * (0.05 + r() * 0.09), -5],
          [X + U * (0.25 + r() * 0.2), H * 0.85],
          [X - U * 0.02, H * 0.85],
        ],
        q,
      );
    }
    c.restore();
    x.lay('columns', 0.45);
    const y = H * 0.74;
    for (let i = 0; i < 5; i++) {
      const X = W * (0.12 + i * 0.19),
        h = U * (0.2 + r() * 0.34),
        b = U * 0.034,
        d = mix(mid, near, 0.55);
      c.fillStyle = d;
      c.fillRect(X - b, y - h, b * 2, h + U * 0.1);
      if (r() > 0.35) {
        c.fillRect(X - b * 1.5, y - h - b * 0.8, b * 3, b * 0.9);
      }
    }
    x.fill(x.ridge(y + U * 0.02, U * 0.04, false), mix(mid, near, 0.72));
    x.lay('weeds', 0.9, 'sway');
    for (let i = 0; i < (W / U) * 15; i++) {
      const X = r() * W,
        h = U * (0.12 + r() * 0.3);
      c.strokeStyle = mix(near, far, 0.2 * r());
      c.lineWidth = U * 0.013;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(X, H);
      c.bezierCurveTo(X + U * 0.06, H - h * 0.4, X - U * 0.06, H - h * 0.7, X + U * 0.03, H - h);
      c.stroke();
    }
    x.lay('fish', 0.6, 'swim');
    for (let i = 0; i < 15; i++) {
      const X = W * (0.3 + r() * 0.45),
        Y = H * (0.28 + r() * 0.22),
        s = U * (0.016 + r() * 0.012);
      c.fillStyle = al(near, 0.75);
      c.beginPath();
      c.ellipse(X, Y, s, s * 0.42, 0, 0, 7);
      c.fill();
      poly(
        c,
        [
          [X + s * 0.8, Y],
          [X + s * 1.6, Y - s * 0.5],
          [X + s * 1.6, Y + s * 0.5],
        ],
        al(near, 0.75),
      );
    }
    x.lay('bubbles', 0.8, 'rise');
    for (let i = 0; i < 26; i++) {
      c.strokeStyle = al(li, 0.4);
      c.lineWidth = 1;
      c.beginPath();
      c.arc(W * r(), H * r(), U * (0.003 + r() * 0.01), 0, 7);
      c.stroke();
    }
    x.lay('near', 1.15);
    x.fill(x.ridge(H * 0.94, U * 0.04, false), near);
  },
  planet(x) {
    const { c, W, U, r, near, li, hor, mid, far } = x;
    const X = W * (0.35 + r() * 0.3),
      Y = x.hz * 0.5,
      R = U * (0.17 + r() * 0.09),
      a = -0.35 + r() * 0.3;
    x.lay('planet', 0.15, 'float');
    c.save();
    c.translate(X, Y);
    c.rotate(a);
    const ring = (s: number, e: number) => {
      for (let k = 0; k < 4; k++) {
        c.strokeStyle = al(mix(hor, li, k / 4), 0.75 - k * 0.12);
        c.lineWidth = R * 0.07;
        c.beginPath();
        c.ellipse(0, 0, R * (1.42 + k * 0.13), R * (0.34 + k * 0.032), 0, s, e);
        c.stroke();
      }
    };
    ring(Math.PI, 2 * Math.PI);
    const g = c.createLinearGradient(-R, -R, R, R);
    g.addColorStop(0, li);
    g.addColorStop(0.45, hor);
    g.addColorStop(1, mix(mid, near, 0.5));
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, R, 0, 7);
    c.fill();
    c.save();
    c.clip();
    for (let k = 0; k < 5; k++) {
      c.fillStyle = al(mid, 0.2);
      c.fillRect(-R, -R + R * (0.25 + k * 0.37), R * 2, R * (0.06 + r() * 0.13));
    }
    c.restore();
    ring(0, Math.PI);
    c.restore();
    c.fillStyle = mix(li, far, 0.3);
    c.beginPath();
    c.arc(W * (X > W / 2 ? 0.16 : 0.84), x.hz * 0.75, U * 0.035, 0, 7);
    c.fill();
    for (let i = 1; i <= x.N; i++) {
      x.lay('rocks', 0.22 + i * 0.2);
      const f = x.ridge(x.ys(i - 1), U * 0.11, true);
      x.fill(f, x.cols(i));
      if (i === 2)
        for (let k = 0; k < 4; k++) {
          const q = W * (0.1 + r() * 0.8),
            h = U * (0.1 + r() * 0.16);
          poly(
            c,
            [
              [q - h * 0.13, f(q) + U * 0.04],
              [q - h * 0.03, f(q) - h],
              [q + h * 0.06, f(q) - h * 0.8],
              [q + h * 0.16, f(q) + U * 0.04],
            ],
            x.cols(2.4),
          );
          glow(x, q, f(q) - h * 0.85, h * 0.5, li, 0.5);
        }
      if (i < x.N) x.fog(x.ys(i), U * 0.08, 0.3);
    }
  },
  shroom(x) {
    const { c, W, H, U, r, near, li } = x;
    hills(x, 0.04);
    for (let l = 0; l < 3; l++)
      for (const _ of [x.lay('shrooms', 0.55 + l * 0.22, 'breathe')])
      for (let i = 0; i < (W / U) * (4 - l) + 1; i++) {
        const s = U * (0.09 + l * 0.12) * (0.7 + r() * 0.6),
          X = W * (0.12 + r() * 0.76),
          y = x.ys(1.4 + l * 0.95) + U * 0.06,
          h = s * (1.1 + r() * 0.7),
          C = mix(['#e0463c', '#f08a3c', '#e85d8f', '#5fb8a8'][(r() * 4) | 0], mix(near, x.far, 0.4), 0.55 - l * 0.24);
        poly(
          c,
          [
            [X - s * 0.12, y],
            [X - s * 0.08, y - h],
            [X + s * 0.08, y - h],
            [X + s * 0.16, y],
          ],
          mix('#f8ead2', near, 0.42 - l * 0.16),
        );
        c.fillStyle = C;
        c.beginPath();
        c.ellipse(X, y - h, s * 0.62, s * 0.46, 0, Math.PI, 0);
        c.ellipse(X, y - h, s * 0.62, s * 0.1, 0, 0, Math.PI);
        c.fill();
        c.fillStyle = al('#fff6e0', 0.75);
        [
          [-0.3, -0.2, 0.07],
          [0, -0.32, 0.09],
          [0.3, -0.16, 0.06],
          [0.13, -0.1, 0.045],
          [-0.12, -0.09, 0.05],
        ].forEach((q) => {
          c.beginPath();
          c.ellipse(X + q[0] * s, y - h + q[1] * s, q[2] * s, q[2] * s * 0.75, 0, 0, 7);
          c.fill();
        });
      }
    x.lay('spores', 1, 'float');
    for (let i = 0; i < 30; i++) glow(x, r() * W, x.hz + r() * (H - x.hz) * 0.8, U * 0.03, li, 0.8);
    x.lay('near', 1.2);
    x.fill(x.ridge(H * 0.96, U * 0.03, false), near);
    const X = W * 0.5,
      s = U * 0.12,
      Y = H * 0.96;
    c.fillStyle = near;
    [-1, 1].forEach((d) => {
      c.beginPath();
      c.ellipse(X + d * s * 0.13, Y - s * 1.45, s * 0.075, s * 0.36, d * 0.14, 0, 7);
      c.fill();
    });
    c.beginPath();
    c.arc(X, Y - s * 1.0, s * 0.24, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(X, Y - s * 0.38, s * 0.33, s * 0.46, 0, 0, 7);
    c.fill();
  },
  chess(x) {
    const { c, W, H, U, near, li, hor, mid } = x;
    const y = H * 0.6,
      cx = W / 2;
    for (let i = 0; i < 9; i++) {
      const a = y + (H - y) * (i / 9) ** 1.9,
        b = y + (H - y) * ((i + 1) / 9) ** 1.9;
      for (let j = -9; j < 9; j++) {
        const k = (t: number) => 0.16 + t * 1.05,
          ta = (a - y) / (H - y),
          tb = (b - y) / (H - y),
          u = U * 0.3;
        poly(
          c,
          [
            [cx + j * u * k(ta), a],
            [cx + (j + 1) * u * k(ta), a],
            [cx + (j + 1) * u * k(tb), b + 1],
            [cx + j * u * k(tb), b + 1],
          ],
          (i + j) & 1 ? mix(near, mid, 0.12) : mix(li, hor, 0.35),
        );
      }
    }
    x.fog(y, U * 0.12, 0.8);
    const P = (X: number, Y: number, s: number, t: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(X, Y, s * 0.3, s * 0.08, 0, 0, 7);
      c.fill();
      c.fillRect(X - s * 0.27, Y - s * 0.12, s * 0.54, s * 0.12);
      c.beginPath();
      c.moveTo(X - s * 0.24, Y - s * 0.1);
      c.quadraticCurveTo(X - s * 0.07, Y - s * 0.4, X - s * 0.09, Y - s * t * 0.75);
      c.lineTo(X + s * 0.09, Y - s * t * 0.75);
      c.quadraticCurveTo(X + s * 0.07, Y - s * 0.4, X + s * 0.24, Y - s * 0.1);
      c.fill();
      c.fillRect(X - s * 0.17, Y - s * t * 0.78, s * 0.34, s * 0.06);
      if (t < 0.9) {
        c.beginPath();
        c.arc(X, Y - s * t * 0.96, s * 0.16, 0, 7);
        c.fill();
      } else {
        poly(
          c,
          [
            [X - s * 0.1, Y - s * t * 0.76],
            [X - s * 0.2, Y - s * t * 1.05],
            [X - s * 0.1, Y - s * t * 0.96],
            [X, Y - s * t * 1.1],
            [X + s * 0.1, Y - s * t * 0.96],
            [X + s * 0.2, Y - s * t * 1.05],
            [X + s * 0.1, Y - s * t * 0.76],
          ],
          col,
        );
        c.beginPath();
        c.arc(X, Y - s * t * 1.12, s * 0.045, 0, 7);
        c.fill();
      }
    };
    x.lay('back pieces', 0.5);
    const L = '#fff3dc',
      D = near;
    P(cx - U * 0.3, y + U * 0.06, U * 0.17, 0.8, D);
    P(cx + U * 0.33, y + U * 0.08, U * 0.2, 1.3, D);
    P(cx - U * 0.12, y + U * 0.05, U * 0.16, 1.3, mix(L, hor, 0.3));
    x.lay('front pieces', 1.15);
    P(cx + U * 0.12, H * 0.88, U * 0.44, 1.3, D);
    P(cx - U * 0.26, H * 0.9, U * 0.4, 0.8, L);
  },
  ruins(x) {
    const { c, W, H, U, r, near } = x;
    hills(x, 0.045);
    x.lay('temple', 0.6);
    const y = x.ys(1.7),
      s = U * 0.42,
      X = W * (x.mx > W / 2 ? 0.36 : 0.64),
      A = mix('#f5e9d0', x.far, 0.32),
      B = mix(A, near, 0.4);
    poly(
      c,
      [
        [X - s * 0.85, y + U * 0.13],
        [X - s * 0.72, y],
        [X + s * 0.72, y],
        [X + s * 0.85, y + U * 0.13],
      ],
      mix(A, near, 0.55),
    );
    [0.0, 0.035].forEach((k, i) => {
      c.fillStyle = i ? A : B;
      c.fillRect(X - s * (0.74 - k), y - s * (0.05 + k), s * (1.48 - k * 2), s * 0.05);
    });
    const n = 6,
      t = y - s * 0.09;
    for (let i = 0; i < n; i++) {
      const q = X - s * 0.62 + i * s * 0.248,
        h = i === n - 1 ? s * 0.4 : i === n - 2 ? s * 0.66 : s * 0.78,
        g = c.createLinearGradient(q - s * 0.05, 0, q + s * 0.05, 0);
      g.addColorStop(0, A);
      g.addColorStop(1, B);
      c.fillStyle = g;
      c.fillRect(q - s * 0.045, t - h, s * 0.09, h);
      if (i < n - 2) {
        c.fillStyle = A;
        c.fillRect(q - s * 0.07, t - h - s * 0.03, s * 0.14, s * 0.04);
      }
      c.fillStyle = al(near, 0.16);
      c.fillRect(q - s * 0.01, t - h, s * 0.012, h);
    }
    const b = t - s * 0.81;
    c.fillStyle = B;
    c.fillRect(X - s * 0.72, b - s * 0.09, s * 0.93, s * 0.09);
    poly(
      c,
      [
        [X - s * 0.74, b - s * 0.09],
        [X - s * 0.12, b - s * 0.33],
        [X + s * 0.06, b - s * 0.26],
        [X + s * 0.13, b - s * 0.09],
      ],
      A,
    );
    x.lay('ground', 0.85);
    x.fill(x.ridge(x.ys(2.5), U * 0.04, false), x.cols(3.2));
    x.lay('cypress', 0.9, 'sway');
    for (let i = 0; i < (W / U) * 5; i++) {
      const q = r() * W,
        h = U * (0.16 + r() * 0.26);
      if (Math.abs(q - X) < s * 0.55) continue;
      c.fillStyle = x.cols(3.3);
      c.beginPath();
      c.ellipse(q, x.ys(2.6) - h * 0.45, h * 0.1, h * 0.55, 0, 0, 7);
      c.fill();
    }
    x.lay('near', 1.15);
    x.fill(x.ridge(H * 0.92, U * 0.03, false), near);
  },
  stage(x) {
    const { c, W, H, U, near, li, mid } = x;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix(near, mid, 0.25));
    g.addColorStop(1, mix(near, mid, 0.6));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const y = H * 0.78,
      cx = W / 2;
    poly(
      c,
      [
        [0, H],
        [0, y + U * 0.04],
        [W * 0.14, y],
        [W * 0.86, y],
        [W, y + U * 0.04],
        [W, H],
      ],
      mix(near, '#7a4a26', 0.55),
    );
    x.lay('spot', 0.5, 'rays');
    c.save();
    c.globalCompositeOperation = 'screen';
    const q = c.createLinearGradient(0, 0, 0, y);
    q.addColorStop(0, al(li, 0.55));
    q.addColorStop(1, al(li, 0.12));
    poly(
      c,
      [
        [cx - U * 0.03, 0],
        [cx + U * 0.03, 0],
        [cx + U * 0.27, y + U * 0.05],
        [cx - U * 0.27, y + U * 0.05],
      ],
      q,
    );
    c.fillStyle = al(li, 0.55);
    c.beginPath();
    c.ellipse(cx, y + U * 0.05, U * 0.27, U * 0.045, 0, 0, 7);
    c.fill();
    c.restore();
    x.lay('player', 0.6, 'breathe');
    // Who is on the stage: a dancer, one mask, a pair of masks, or an empty chair with a hat on it.
    const v = seeded(x.w.slug + 'stage');
    const who = Math.floor(v() * 4);
    const s = U * 0.3;
    const Y = y + U * 0.05;
    const DARK = '#160a0e';
    const mask = (X: number, Z: number, size: number, tilt: number, happy: boolean) => {
      c.save();
      c.translate(X, Z);
      c.rotate(tilt);
      c.scale(size, size);
      c.fillStyle = happy ? '#fff4dd' : '#e9c987';
      c.beginPath();
      c.moveTo(-0.4, -0.45);
      c.quadraticCurveTo(0, -0.6, 0.4, -0.45);
      c.quadraticCurveTo(0.42, 0.3, 0, 0.55);
      c.quadraticCurveTo(-0.42, 0.3, -0.4, -0.45);
      c.fill();
      c.fillStyle = DARK;
      for (const d of [-1, 1]) {
        c.beginPath();
        c.ellipse(d * 0.17, -0.12, 0.1, 0.055, d * (happy ? -0.25 : 0.3), 0, 7);
        c.fill();
      }
      c.beginPath();
      if (happy) {
        c.arc(0, 0.08, 0.2, 0.25, Math.PI - 0.25);
        c.quadraticCurveTo(0, 0.2, 0.19, 0.13);
      } else {
        c.arc(0, 0.32, 0.18, Math.PI + 0.3, -0.3);
        c.quadraticCurveTo(0, 0.2, -0.17, 0.27);
      }
      c.fill();
      c.restore();
    };
    if (who === 0) {
      const d = v() < 0.5 ? 1 : -1;
      c.fillStyle = DARK;
      c.beginPath();
      c.arc(cx, Y - s * 1.08, s * 0.11, 0, 7);
      c.fill();
      const body: [number, number][] = [
        [-0.1, 0.98],
        [0.1, 0.98],
        [0.42, 0.02],
        [-0.42, 0.02],
      ];
      const arm: [number, number][] = [
        [0.05, 0.95],
        [0.55, 1.2],
        [0.57, 1.14],
        [0.12, 0.75],
      ];
      for (const part of [body, arm])
        poly(
          c,
          part.map(([px, py]) => [cx + d * px * s, Y - py * s]),
          DARK,
        );
    } else if (who === 1) mask(cx, Y - s * 0.75, s, 0, v() < 0.5);
    else if (who === 2) {
      mask(cx + s * 0.3, Y - s * 0.6, s * 0.8, 0.22, false);
      mask(cx - s * 0.25, Y - s * 0.9, s * 0.8, -0.18, true);
    } else {
      c.fillStyle = DARK;
      c.fillRect(cx - s * 0.3, Y - s * 0.5, s * 0.6, s * 0.08); // seat
      for (const q of [-0.3, 0.23]) c.fillRect(cx + q * s, Y - s * 0.5, s * 0.07, s * 0.5);
      c.fillRect(cx + s * 0.23, Y - s * 1.1, s * 0.07, s * 0.65); // back
      c.fillRect(cx - s * 0.26, Y - s * 0.56, s * 0.42, s * 0.06); // hat
      c.fillRect(cx - s * 0.17, Y - s * 0.8, s * 0.24, s * 0.26);
    }
    const C = mix(['#a81f2d', '#2f6b5c', '#b8642a', '#5a3a8c', '#8f1f4a'][Math.floor(v() * 5)] as string, near, 0.12);
    [-1, 1].forEach((d) => {
      x.lay('curtain', 1.1, d < 0 ? 'curtain' : 'curtain2');
      const X = d < 0 ? 0 : W;
      for (let k = 0; k < 6; k++) {
        const a = X - d * k * W * 0.055,
          b = X - d * (k + 1.1) * W * 0.055;
        const z = c.createLinearGradient(a, 0, b, 0);
        z.addColorStop(0, mix(C, near, 0.65));
        z.addColorStop(0.5, C);
        z.addColorStop(1, mix(C, near, 0.5));
        c.fillStyle = z;
        c.beginPath();
        c.moveTo(a, 0);
        c.lineTo(b, 0);
        c.quadraticCurveTo(b - d * W * 0.05, H * 0.5, a - d * (k < 4 ? 0 : -W * 0.06), H * 0.93);
        c.lineTo(X, H * 0.95);
        c.fill();
      }
    });
    x.lay('valance', 1.2);
    for (let k = 0; k < Math.ceil((W / U) * 3); k++) {
      const w = U * 0.36;
      c.fillStyle = mix(C, near, k % 2 ? 0.3 : 0.12);
      c.beginPath();
      c.ellipse(k * w + w * 0.4, 0, w * 0.62, U * 0.16, 0, 0, Math.PI);
      c.fill();
    }
    c.fillStyle = '#d9a94f';
    c.fillRect(0, 0, W, U * 0.022);
  },
};
