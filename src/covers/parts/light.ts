import type { Scene } from '../draw';
import { al, LIT } from './colour';

/** Light around a flame or a lamp. It lies on the current layer, and flickers there. */
export const glow = (x: Scene, X: number, Y: number, R: number, col: string, a = 0.7) => {
  const c = x.light();
  c.save();
  c.globalCompositeOperation = 'screen';
  const q = c.createRadialGradient(X, Y, 0, X, Y, R);
  q.addColorStop(0, al(col, a));
  q.addColorStop(1, al(col, 0));
  c.fillStyle = q;
  c.fillRect(X - R, Y - R, R * 2, R * 2);
  c.restore();
};

/** A lit window with a little light around it. */
export const win = (s: Scene, x: number, y: number, a: number, b: number) => {
  const c = s.light();
  c.save();
  c.globalCompositeOperation = 'screen';
  const q = c.createRadialGradient(x + a / 2, y + b / 2, 0, x + a / 2, y + b / 2, b * 2.8);
  q.addColorStop(0, al(LIT, 0.34));
  q.addColorStop(1, al(LIT, 0));
  c.fillStyle = q;
  c.fillRect(x - b * 4, y - b * 4, b * 9, b * 9);
  c.restore();
  s.c.fillStyle = LIT;
  s.c.fillRect(x, y, a, b);
};

/** A burning candle, on the layer of the table it stands on (`x.table`). */
export const candle = (x: Scene, X: number, Y: number, s: number) => {
  const c = x.c;
  glow(x, X, Y - s * 1.15, s * 3.4, '#ffb648', 0.6);
  x.lay('candle', x.table);
  c.fillStyle = '#f4e6c4';
  c.fillRect(X - s * 0.09, Y - s * 0.95, s * 0.18, s * 0.95);
  const depth = x.table;
  x.lay('flame', depth, 'flame', [X / x.W, (Y - s * 0.97) / x.H]);
  c.fillStyle = '#fff3c0';
  c.beginPath();
  c.moveTo(X, Y - s * 1.38);
  c.quadraticCurveTo(X + s * 0.13, Y - s * 1.08, X, Y - s * 0.97);
  c.quadraticCurveTo(X - s * 0.13, Y - s * 1.08, X, Y - s * 1.38);
  c.fill();
  x.lay('candle', depth);
  c.fillStyle = '#c99a45';
  c.fillRect(X - s * 0.26, Y - s * 0.06, s * 0.52, s * 0.08);
};
