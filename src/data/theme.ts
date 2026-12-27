// The theme and motion settings. Base.astro applies the saved values before the first paint; this module changes them.
import { loadScene } from './themeScenes';

export const THEME_LABELS = {
  green: 'نهار',
  sea: 'بحر',
  rose: 'ورد',
  lilac: 'خزامى',
  autumn: 'خريف',
  snow: 'ثلج',
  forest: 'غابة',
  sand: 'رمال',
  paper: 'ورق',
  dusk: 'غروب',
  rain: 'مطر',
  cairo: 'فوانيس',
  aurora: 'شفق',
  deep: 'أعماق',
  space: 'فضاء',
  night: 'ليل',
};
export type Theme = keyof typeof THEME_LABELS;
/** "auto" follows the device, "time" the hour of the day. */
export type ThemePref = Theme | 'auto' | 'time';
export const THEMES = Object.keys(THEME_LABELS) as Theme[];

/** The browser's bar takes the background colour of each theme (theme.css). */
export const THEME_COLORS: Record<Theme, string> = {
  green: '#edf3ef',
  sea: '#e7f1f6',
  rose: '#faecea',
  lilac: '#f0ecf7',
  autumn: '#f9eedd',
  snow: '#edf3f8',
  forest: '#e9eedb',
  sand: '#f8e6da',
  paper: '#f3ead6',
  dusk: '#2a1726',
  rain: '#0d1626',
  cairo: '#1a1430',
  aurora: '#071c26',
  deep: '#062746',
  space: '#101014',
  night: '#05261f',
};
/** The theme of each part of the day, with the hour at which it ends. Base.astro uses the same list. */
export const DAY_THEMES: [until: number, theme: Theme][] = [
  [5, 'night'],
  [9, 'rose'],
  [16, 'green'],
  [19, 'dusk'],
  [24, 'cairo'],
];
export const themeAt = (hour: number): Theme => DAY_THEMES.find(([until]) => hour < until)?.[1] ?? 'night';

export const motionOn = () => document.documentElement.dataset.motion !== 'off';

const isPref = (value: string | null): value is ThemePref =>
  value === 'auto' || value === 'time' || (value !== null && Object.hasOwn(THEME_LABELS, value));

function shownFor(pref: ThemePref): Theme {
  if (pref === 'time') return themeAt(new Date().getHours());
  if (pref === 'auto') return matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'green';
  return pref;
}

/** What the phone's night button goes back to: the choice made before night, unless that would show night again. */
export function themeBeforeNight(): ThemePref {
  let before: string | null = null;
  try {
    before = localStorage.getItem('qs-day');
  } catch {}
  return isPref(before) && shownFor(before) !== 'night' ? before : 'green';
}

let choices = 0;

/** Saves and shows a theme. The new colours open as a circle from `from`, the button that was pressed. */
export async function setTheme(pref: ThemePref, from?: Element) {
  const root = document.documentElement;
  const shown = shownFor(pref);
  const choice = ++choices;
  try {
    const before = root.dataset.themePref ?? 'auto';
    if (pref === 'night' && before !== 'night') localStorage.setItem('qs-day', before);
    localStorage.setItem('qs-theme', pref);
  } catch {}
  root.dataset.themePref = pref;
  const apply = () => {
    root.dataset.theme = shown;
    document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.setAttribute('content', THEME_COLORS[shown]);
    document.dispatchEvent(new Event('qs-theme-change'));
  };
  if (!from || !document.startViewTransition || !motionOn() || root.dataset.theme === shown) return apply();

  // The new scene is ready before the circle opens; a slow connection does not hold the colours back.
  if (document.querySelector('[data-shape]'))
    await Promise.race([loadScene(shown).catch(() => {}), new Promise((done) => setTimeout(done, 400))]);
  if (choice !== choices) return;

  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('theme-change');
  const change = document.startViewTransition(apply);
  change.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {});
  change.finished.finally(() => root.classList.remove('theme-change'));
}

export type MotionPref = 'auto' | 'on' | 'off';

export function motionPref(): MotionPref {
  try {
    const saved = localStorage.getItem('qs-motion');
    if (saved === 'on' || saved === 'off') return saved;
  } catch {}
  return 'auto';
}

/** Saves the choice and applies it at once. "auto" follows the device again. */
export function setMotion(pref: MotionPref) {
  try {
    if (pref === 'auto') localStorage.removeItem('qs-motion');
    else localStorage.setItem('qs-motion', pref);
  } catch {}
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.dataset.motion = pref === 'auto' ? (calm ? 'off' : 'on') : pref;
}
