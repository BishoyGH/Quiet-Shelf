import type { Scene } from '../draw';
import { al, mix } from './colour';

/** A wall with stripes of paper and a floor from y down. It hides the sky. */
export function room(x: Scene, y: number, wall: string, wood: string) {
  const { c, W, H, U, near } = x;
  x.cover();
  const g = c.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, Math.max(W, H) * 0.75);
  g.addColorStop(0, wall);
  g.addColorStop(1, mix(wall, near, 0.75));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = al(near, 0.13);
  const step = U * 0.11;
  for (let X = ((W / 2) % step) - step * 0.75; X < W; X += step) c.fillRect(X, 0, step * 0.5, y);
  c.fillStyle = mix(wood, near, 0.45);
  c.fillRect(0, y, W, H - y);
  c.fillStyle = mix(wood, near, 0.15);
  c.fillRect(0, y - U * 0.035, W, U * 0.035);
}
/** The colour of the walls, not the same for every work. */
export const wallOf = (x: Scene, at: number) =>
  mix(['#7a3b32', '#2f5f5a', '#4c4478', '#7a5a2c'][(at * 4) | 0] as string, x.mid, 0.25);
