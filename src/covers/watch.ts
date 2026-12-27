// Which covers move: only on the screen, only a few at a time, and drawn one by one while the browser has nothing else to
// do. The one under the pointer comes first, then the large ones, then those nearest the middle. The drawing code is
// loaded for the first of them, so a reader without motion never loads it.

import { motionOn } from '../data/theme';
import { readPlan } from './plan';

const phone = matchMedia('(max-width: 56rem)');
const mostCovers = () => (phone.matches ? 3 : 6);
const mostLayers = () => (phone.matches ? 6 : 8);
const LEAST_WIDTH = 90;

const visible = new Set<HTMLElement>();
/** With the width of the picture when it was drawn: at another width it is drawn again. */
const moving = new Map<HTMLElement, number>();
let engine: Promise<typeof import('./live')> | undefined;
let pointed: HTMLElement | null = null;
let busy = false;

function toMiddle(art: HTMLElement) {
  const box = art.getBoundingClientRect();
  return Math.hypot(box.left + box.width / 2 - innerWidth / 2, box.top + box.height / 2 - innerHeight / 2);
}
const rank = (art: HTMLElement) => (art === pointed ? -2e4 : art.closest('.arch, .window') ? -1e4 : 0) + toMiddle(art);
const byRank = (list: Iterable<HTMLElement>) => [...list].sort((a, b) => rank(a) - rank(b));

async function rest(art: HTMLElement) {
  if (moving.delete(art)) (await engine)?.lower(art);
}

function nextCover() {
  if (!motionOn()) return;
  const waiting = byRank(visible).find((art) => !moving.has(art) && art.offsetWidth >= LEAST_WIDTH);
  if (!waiting || moving.size < mostCovers()) return waiting;
  if (waiting !== pointed) return;
  const last = byRank(moving.keys()).at(-1);
  if (last) rest(last);
  return waiting;
}

// Drawing a cover holds the page for a moment, so it waits until the reader has stopped scrolling.
let scrolled = 0;
async function calm() {
  for (let left = 250; left > 0; left = scrolled + 250 - performance.now())
    await new Promise((next) => setTimeout(next, left));
  await idle();
}
const idle = () =>
  new Promise<unknown>((done) =>
    'requestIdleCallback' in window ? requestIdleCallback(done, { timeout: 500 }) : setTimeout(done, 60),
  );

async function start() {
  if (busy) return;
  busy = true;
  try {
    for (let art = nextCover(); art; art = nextCover()) {
      engine ??= import('./live');
      const { raise } = await engine;
      await calm();
      if (!visible.has(art) || !motionOn()) continue;
      const img = art.querySelector('img')!;
      moving.set(art, img.offsetWidth);
      const slug = /([^/]+?)(-wide)?\.webp/.exec(img.src)![1]!;
      raise(art, readPlan(slug, art.dataset.cover!), mostLayers());
    }
  } catch {
    // Offline without a saved copy of the drawing code: the still pictures stay.
    engine = undefined;
  }
  busy = false;
}

const onScreen = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      const art = target as HTMLElement;
      if (isIntersecting) visible.add(art);
      else {
        visible.delete(art);
        rest(art);
      }
    }
    start();
  },
  { rootMargin: '40px' },
);

// An arch that was pressed grows, and so does every cover when the window does.
const resized = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const art = target as HTMLElement;
    const drawn = moving.get(art);
    if (drawn && (drawn !== art.querySelector('img')!.offsetWidth || art.offsetWidth < LEAST_WIDTH)) rest(art);
  }
  start();
});

/** Nothing moves beside a text, so this is not for reading pages. */
export function watchCovers(page: HTMLElement) {
  const known = new WeakSet<Element>();
  const find = () => {
    for (const art of page.querySelectorAll('.art[data-cover]'))
      if (!known.has(art)) {
        known.add(art);
        onScreen.observe(art);
        resized.observe(art);
      }
    // Cards that were replaced are not on the screen any more
    for (const art of visible) if (!art.isConnected) visible.delete(art);
    for (const art of moving.keys()) if (!art.isConnected) rest(art);
  };
  find();
  addEventListener(
    'scroll',
    () => {
      scrolled = performance.now();
    },
    { passive: true },
  );
  new MutationObserver((changes) => {
    if (changes.some((c) => [...c.addedNodes].some((n) => n instanceof Element && !n.matches('.stage')))) find();
  }).observe(page, { childList: true, subtree: true });
  page.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return;
    const art = (event.target as Element).closest('a, button, .window')?.querySelector<HTMLElement>('.art[data-cover]');
    if (art === pointed) return;
    pointed = art ?? null;
    if (art && !moving.has(art)) start();
  });
  new MutationObserver(() => {
    if (motionOn()) start();
    else for (const art of [...moving.keys()]) rest(art);
  }).observe(document.documentElement, { attributeFilter: ['data-motion'] });
}
