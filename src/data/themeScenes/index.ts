// The scene of each theme, drawn into an element. A scene is loaded the first time it is needed, so that a page carries
// only its own. The markup is in Scene.astro, the motion in scenes.css, and the colours around a scene in theme.css.
import type { Theme } from '../theme';
import type { SceneArt } from './parts';

const LOAD: Record<Theme, () => Promise<{ default: SceneArt }>> = {
  green: () => import('./green'),
  sea: () => import('./sea'),
  rose: () => import('./rose'),
  lilac: () => import('./lilac'),
  autumn: () => import('./autumn'),
  snow: () => import('./snow'),
  forest: () => import('./forest'),
  sand: () => import('./sand'),
  paper: () => import('./paper'),
  dusk: () => import('./dusk'),
  rain: () => import('./rain'),
  cairo: () => import('./cairo'),
  aurora: () => import('./aurora'),
  deep: () => import('./deep'),
  space: () => import('./space'),
  night: () => import('./night'),
};
const loaded = new Map<Theme, SceneArt>();

export async function loadScene(theme: Theme): Promise<SceneArt> {
  const art = loaded.get(theme) ?? (await LOAD[theme]()).default;
  loaded.set(theme, art);
  return art;
}

export type SceneShape = 'wide' | 'window';
let drawings = 0;

function paint(box: HTMLElement, art: SceneArt, shape: SceneShape) {
  const view = shape === 'window' ? `${art.focus - 170} 0 340 460` : '20 95 1160 350';
  box.innerHTML = `<svg viewBox="${view}" preserveAspectRatio="xMidYMid slice">${art.draw(`scene${drawings++}`)}</svg>`;
  const parts = [...box.firstElementChild!.children] as SVGElement[];
  for (const [i, part] of parts.entries()) part.style.setProperty('--depth', (i / parts.length).toFixed(2));
}

/** Draws the scene of `theme` into `box`. Without a connection and without a saved copy, the plain sky stays. */
export async function drawScene(box: HTMLElement, theme: Theme, shape: SceneShape) {
  box.dataset.scene = theme;
  const art = loaded.get(theme);
  if (art) return paint(box, art, shape);
  box.replaceChildren(); // the plain sky, and not the scene of another theme, while it loads
  try {
    const late = await loadScene(theme);
    if (box.dataset.scene === theme) paint(box, late, shape);
  } catch {
    if (box.dataset.scene === theme) box.replaceChildren();
  }
}

const shown = () => document.documentElement.dataset.theme as Theme;
// Made on first use: the build and the tests also load this module, and have no such observer.
let rest: IntersectionObserver | undefined;

/** Keeps the scene of the chosen theme in `box`. It rests while it is off screen. */
export function keepScene(box: HTMLElement) {
  const draw = () => drawScene(box, shown(), box.dataset.shape as SceneShape);
  document.addEventListener('qs-theme-change', draw);
  rest ??= new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) target.classList.toggle('still', !isIntersecting);
  });
  rest.observe(box);
  draw();
}
