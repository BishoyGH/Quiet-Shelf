import type { Scene } from '../draw';
import { al, mix } from './colour';

/** Water from y down, with ripples. */
export const water = (x: Scene, y: number) => {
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
};
