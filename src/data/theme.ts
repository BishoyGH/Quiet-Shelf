// The theme and motion settings. Base.astro applies the saved values before the first paint; this module changes them.
export type Theme = 'green' | 'paper' | 'night';
export type ThemePref = Theme | 'auto';

/** The browser's bar takes the background colour of each theme (theme.css). */
export const THEME_COLORS: Record<Theme, string> = { green: '#edf3ef', paper: '#f3ead6', night: '#05261f' };
export const THEME_LABELS: Record<Theme, string> = { green: 'نهار', paper: 'ورق', night: 'ليل' };

export const motionOn = () => document.documentElement.dataset.motion !== 'off';

const shownFor = (pref: ThemePref): Theme =>
  pref !== 'auto' ? pref : matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'green';

/** What the phone's night button goes back to: the choice made before night, unless that would show night again. */
export function themeBeforeNight(): ThemePref {
  let before: string | null = null;
  try {
    before = localStorage.getItem('qs-day');
  } catch {}
  if (before === 'paper') return before;
  return before === 'auto' && shownFor('auto') !== 'night' ? 'auto' : 'green';
}

/** Saves and shows a theme. The new colours open as a circle from `from`, the button that was pressed. */
export function setTheme(pref: ThemePref, from?: Element) {
  const root = document.documentElement;
  const shown = shownFor(pref);
  const apply = () => {
    root.dataset.theme = shown;
    try {
      const before = root.dataset.themePref ?? 'auto';
      if (pref === 'night' && before !== 'night') localStorage.setItem('qs-day', before);
      localStorage.setItem('qs-theme', pref);
    } catch {}
    root.dataset.themePref = pref;
    document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.setAttribute('content', THEME_COLORS[shown]);
    document.dispatchEvent(new Event('qs-theme-change'));
  };
  if (!from || !document.startViewTransition || !motionOn() || root.dataset.theme === shown) return apply();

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
