import { drawLayers } from './draw';
import works from './works.json';
const byslug = new Map((works as any[]).map((w) => [w.slug, w]));
const SIZE = { tall: [480, 650], wide: [640, 400] } as const;
const MAX = matchMedia("(max-width:56rem)").matches ? 3 : location.pathname === "/covers" ? 9 : 6; const alive = new Set<HTMLElement>(); const queue: HTMLElement[] = []; let busy = false;
const on = () => document.documentElement.dataset.motion !== 'off' && document.documentElement.dataset.covers !== 'off';
function build(img: HTMLImageElement) {
  const m = /covers\/(.+?)(-wide)?\.webp/.exec(img.src); let w = m && byslug.get(m[1]); const own = (img.closest(".art") as HTMLElement).dataset; if (w && own.scene) w = { ...w, slug: own.scene + (own.seed ?? ""), scene: own.scene, palette: own.palette }; if (!m || !w) return;
  const [W, H] = SIZE[m[2] ? 'wide' : 'tall'], bw = img.offsetWidth, bh = img.offsetHeight; if (bw < 90) return;
  const z = Math.max(bw / W, bh / H), k = Math.min(1.6, z * Math.min(devicePixelRatio, 1.5));
  const t0 = performance.now(), layers = drawLayers(w, W, H, k); (window as any).drawTimes?.push(+(performance.now() - t0).toFixed(1));
  const stage = document.createElement('span'); stage.className = 'stage'; stage.dataset.src = img.src;
  stage.style.cssText = `width:${W * z}px;height:${H * z}px`;
  layers.forEach((l, i) => {
    const el = document.createElement('span'); el.className = 'ly'; el.dataset.name = l.name; el.style.setProperty('--d', String(l.depth));
    const fx = document.createElement('span'); fx.className = 'fx ' + (l.fx ? 'fx-' + l.fx : ''); fx.style.setProperty('--n', String(i));
    if (l.clip) el.style.clipPath = `inset(${l.clip.map((v) => v * 100 + '%').join(' ')})`;
    if (l.at) fx.style.transformOrigin = `${l.at[0] * 100}% ${l.at[1] * 100}%`;
    if (l.used && l.ctx) { fx.append(l.ctx.canvas); if (/^(fall|rain|rise|petals|water)$/.test(l.fx)) { const c2 = l.ctx.canvas.cloneNode() as HTMLCanvasElement; c2.getContext('2d')!.drawImage(l.ctx.canvas, 0, 0); c2.className = 'again'; fx.append(c2); } }
    if (l.litUsed && l.lit) { l.lit.canvas.className = 'lit'; fx.append(l.lit.canvas); }
    el.append(fx); stage.append(el);
  });
  return stage;
}
function wake(art: HTMLElement) {
  const img = art.querySelector('img')!; const old = art.querySelector('.stage') as HTMLElement | null;
  if (old?.dataset.src === img.src) return; const s = build(img); if (!s) return; old?.remove(); img.after(s); if (!art.querySelector('.shine')) { const h = document.createElement('span'); h.className = 'shine'; art.append(h); } alive.add(art); requestAnimationFrame(() => s.classList.add('up'));
}
function sleep(art: HTMLElement) { art.querySelector('.stage')?.remove(); if (alive.delete(art)) { document.querySelectorAll<HTMLElement>('.art[data-vis]').forEach((a) => { if (!a.querySelector('.stage')) queue.push(a); }); pump(); } }
function pump() {
  if (busy) return; const art = queue.shift(); if (!art) return; busy = true;
  const go = () => { if (art.dataset.vis && on() && alive.size < MAX) wake(art); busy = false; pump(); };
  (window as any).requestIdleCallback ? requestIdleCallback(go, { timeout: 400 }) : setTimeout(go, 60);
}
const io = new IntersectionObserver((es) => es.forEach((e) => { const a = e.target as HTMLElement; if (e.isIntersecting) { a.dataset.vis = '1'; queue.push(a); pump(); } else { delete a.dataset.vis; sleep(a); } }), { rootMargin: '60px' });
const seen = new WeakSet<Element>();
const scan = () => document.querySelectorAll<HTMLElement>('.art').forEach((a) => { if (seen.has(a) || !a.querySelector('img')) return; seen.add(a); io.observe(a);
  const host = a.closest('a,button,.window,.hero') as HTMLElement ?? a;
  host.addEventListener('pointermove', (e) => { const b = a.getBoundingClientRect(); a.style.setProperty('--px', String(Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1)))); a.style.setProperty('--py', String(Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1)))); });
  host.addEventListener('pointerenter', () => { if (a.querySelector('.stage') || !on()) return; if (alive.size >= MAX) { const far = [...alive].find((x) => !x.closest('.hero')); if (far) { far.querySelector('.stage')?.remove(); alive.delete(far); } } queue.unshift(a); pump(); });
  host.addEventListener('pointermove', (e) => { const b = host.getBoundingClientRect(); host.style.setProperty('--px', String(((e.clientX - b.left) / b.width) * 2 - 1)); host.style.setProperty('--py', String(((e.clientY - b.top) / b.height) * 2 - 1)); });
  host.addEventListener('pointerleave', () => { a.style.setProperty('--px', '0'); a.style.setProperty('--py', '0'); }); });
scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
document.addEventListener('mk-covers', () => { if (on()) document.querySelectorAll<HTMLElement>('.art[data-vis]').forEach((a) => queue.push(a)), pump(); else [...alive].forEach(sleep); });
(window as any).liveBuild = build;
