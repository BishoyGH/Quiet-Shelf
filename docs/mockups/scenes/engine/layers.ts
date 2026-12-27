// A stack of transparent canvases. lay() starts a new layer; everything drawn after it lands there.
export type Layer = { name: string; depth: number; fx: string; at?: [number, number]; ctx?: CanvasRenderingContext2D; lit?: CanvasRenderingContext2D; clip?: [number, number, number, number]; used?: boolean; litUsed?: boolean };
const PAINT = /^(fill|stroke|fillRect|drawImage|strokeRect)$/;
export function stack(W: number, H: number, k: number) {
  const list: Layer[] = [];
  let cur: Layer = { name: 'sky', depth: 0, fx: '' };
  list.push(cur);
  let state: Record<string, unknown> = {};
  const make = () => { const el = document.createElement('canvas'); el.width = Math.ceil(W * k); el.height = Math.ceil(H * k); const c = el.getContext('2d')!; c.scale(k, k); return c; };
  const ctx = () => { if (!cur.ctx) { cur.ctx = make(); Object.assign(cur.ctx, state); } return cur.ctx; };
  const lay = (name: string, depth: number, fx = '', at?: [number, number], clip?: [number, number, number, number]) => {
    if (cur.ctx) { const { fillStyle, strokeStyle, lineWidth, lineCap } = cur.ctx; state = { fillStyle, strokeStyle, lineWidth, lineCap }; }
    cur = { name, depth, fx, at, clip }; list.push(cur);
  };
  const c = new Proxy({}, {
    get: (_, p: string) => { const x = ctx() as any, v = x[p]; if (typeof v !== 'function') return v; if (PAINT.test(p)) cur.used = true; return v.bind(x); },
    set: (_, p: string, v) => { (ctx() as any)[p] = v; return true; },
  }) as CanvasRenderingContext2D;
  /** Light that belongs to the current layer: it lies on it and flickers. */
  const light = () => { cur.litUsed = true; return (cur.lit ??= make()); };
  return { c, lay, light, depth: () => cur.depth, list };
}
