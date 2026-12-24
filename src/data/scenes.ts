// Which scene and colours the cover of a work is drawn with. The drawing itself is in scripts/covers/;
// the site uses this file to know what may move in front of a cover (stars, clouds or candlelight).

import { seeded } from './random';

export type Palette = {
  top: string;
  mid: string;
  horizon: string;
  light: string;
  far: string;
  near: string;
  night: boolean;
};
const palette = (top: string, mid: string, horizon: string, light: string, far: string, near: string, night = false) =>
  ({ top, mid, horizon, light, far, near, night }) satisfies Palette;

export const PALETTES = {
  mint: palette('#1f6f78', '#8ed0c0', '#fbf1d0', '#fffdf0', '#5fb0a4', '#0b3238'),
  lilac: palette('#5d4a8c', '#b79ad6', '#fde4d8', '#fffaf0', '#9279bb', '#241845'),
  coral: palette('#d9604a', '#f7a57a', '#fff0d0', '#fffdf2', '#d9785a', '#4a1420'),
  olive: palette('#4b5a2c', '#a9ad5a', '#f8ecb4', '#fffbe4', '#87914a', '#1c240e'),
  night: palette('#071330', '#1b3a6b', '#5f8fb0', '#fdf3cf', '#46749a', '#050b1c', true),
  teal: palette('#04211f', '#0d5250', '#5fae96', '#f4ffd9', '#3d8a7c', '#020f10', true),
  blood: palette('#24040c', '#8b1426', '#f0633a', '#ffd9a0', '#b3283a', '#16030a', true),
  violet: palette('#160b33', '#54307f', '#e58aa0', '#ffe6c4', '#8a539a', '#0d0620', true),
  dusk: palette('#2b2a5e', '#c4547a', '#ffb35c', '#fff0c0', '#a54a74', '#1a1236'),
  gold: palette('#9c4a1c', '#ea9a3a', '#ffe09a', '#fffbe0', '#cf7c35', '#3a1509'),
  rose: palette('#7a3a72', '#f08a9c', '#ffd6b8', '#fff6e0', '#cc6c8e', '#3a1236'),
  snow: palette('#3b5b86', '#8fb2cf', '#e9f1f5', '#ffffff', '#a9c3d8', '#16273f'),
  winter: palette('#0d1c3c', '#37598c', '#b9cfe0', '#fff9e2', '#7fa0c4', '#0a1530', true),
  day: palette('#2a8fc7', '#8fd6e8', '#fdf6d0', '#ffffff', '#6dbcb8', '#0d4a50'),
  lime: palette('#1c5a4a', '#7cc08a', '#f4f0b0', '#fffde0', '#5fa67c', '#0a2a25'),
  ember: palette('#1a1420', '#6a3a3f', '#f29a55', '#ffe2a8', '#8a4a48', '#120b12', true),
  ice: palette('#0b3a52', '#3f9db5', '#d8f3ee', '#ffffff', '#7cc4cd', '#06222f'),
};
export type PaletteName = keyof typeof PALETTES;

export type SceneKind =
  | 'birch'
  | 'bridge'
  | 'candle'
  | 'castle'
  | 'cat'
  | 'chess'
  | 'city'
  | 'corridor'
  | 'desert'
  | 'field'
  | 'flowers'
  | 'forest'
  | 'graves'
  | 'house'
  | 'lamp'
  | 'lighthouse'
  | 'peaks'
  | 'planet'
  | 'ruins'
  | 'sea'
  | 'shroom'
  | 'snow'
  | 'stage'
  | 'stars'
  | 'train'
  | 'under'
  | 'window';

type Work = { slug: string; genres: readonly string[] };

// The first pattern that matches the slug decides. A work that matches none gets a scene of its first genre (BY_GENRE),
// or one of FALLBACK.
const BY_SLUG: [RegExp, SceneKind][] = [
  [/signal-man|first-class|champagne|gone-astray$/, 'train'],
  [/night-ocean|martins-beach|high-house|lady-with-the-dog/, 'lighthouse'],
  [/^white-nights|the-nose|the-overcoat|government-clerk|queen-of/, 'bridge'],
  [/huntsman|agafya|darling|trifle|avenger|malefactor|sorrow$/, 'birch'],
  [/how-much-land|gooseb|country-cottage|bezhin|student|happy-ending|jumping-frog|agricult/, 'field'],
  [
    /wallpaper|^sleepy$|the-bet|picture-in|tell-tale|lottery|turn-of-the|in-an-hotel|^the-looking-glass$|shunned|ivan-ily|statement-of|ladies/,
    'window',
  ],
  [
    /diary|old-age|hush|the-book|necronom|ward-no|album|orator|inquiry|blunder|ibid|three-questions|coffee|my-watch|slander/,
    'candle',
  ],
  [
    /pendulum|amontillado|outsider|in-the-vault|rats-in|beast-in|nameless-city|gates-of|unnamable|^from-beyond$|evil-cler/,
    'corridor',
  ],
  [
    /^he$|red-hook|jekyll|the-kiss|chameleon|small-fry|zann|the-street|invisible-man|thing-on|darkness|public|beggar|misery/,
    'lamp',
  ],
  [/ulthar|black-cat/, 'cat'],
  [/the-temple|dagon|innsmouth|oysters/, 'under'],
  [/green-meadow|joy|pink-stock|about-love|sweet-erm|boons|good-little/, 'flowers'],
  [/eryx|cosmoses|wall-of-sleep|azathoth|challenge-from|nyarl|the-crawling/, 'planet'],
  [/wonderland/, 'shroom'],
  [/through-the-looking|minds-in/, 'chess'],
  [/myths|poetry|other-gods|hypnos|the-tree$|sarnath|medusa|aphlar|iranon/, 'ruins'],
  [/phantom|tragic-actor|after-the-the|king-in-y|rothschild|masque|peculiar|museum/, 'stage'],
  [/dagon|ship|ocean|beach|temple|innsmouth|gusev|cthulhu|seas|moreau|oysters/, 'sea'],
  [/mountain|kadath|gods|high-house|aeons|hill|wendigo/, 'peaks'],
  [/dracula|carmilla|outsider|alchemist|masque|celephais|usher|pendulum|queen-of|sarnath|otranto|shadow-out/, 'castle'],
  [/grave|vault|tomb|bury|requiem|hound|disinter|dead|ghoul|pickman/, 'graves'],
  [/city|pharaoh|eryx|surat|yig|vikram|camel/, 'desert'],
  [/misery|master-and|frost|carol|vanka|huntsman|agafya|death-of-ivan|bet$|schoolmistress/, 'snow'],
  [/house|walls|door|shunned|hotel|cottage|witch|wallpaper|picture|screw|colour|dunwich|horror-at-m|paw/, 'house'],
  [
    /nose|overcoat|nights|^he$|red-hook|street|clerk|zann|dorian|jekyll|darling|kiss|lady-with|invisible|opera|cask|erich|madman/,
    'city',
  ],
  [/meadow|tree|hollow|bog|lurking|fear|pan$|wonderland|glass|ulthar|student|tales|gooseb|fiddle/, 'forest'],
  [/polaris|moon|space|cosmos|azathoth|nyarl|beyond|sleep|hypnos|frankenstein|iranon|oblivion|silver-key/, 'stars'],
];
// For the genres where a random scene would mislead: a history book is not a story about a train.
const BY_GENRE: Record<string, SceneKind[]> = {
  مغامرات: ['sea', 'peaks', 'desert', 'forest'],
  رحلات: ['sea', 'peaks', 'lighthouse', 'snow'],
  تاريخ: ['ruins', 'castle', 'city'],
  'سير ومذكرات': ['candle', 'window', 'lamp'],
  علوم: ['stars', 'planet', 'flowers'],
  'فلسفة وفكر': ['candle', 'peaks', 'stars'],
  'علم نفس': ['window', 'corridor', 'lamp'],
  'مجتمع واقتصاد': ['city', 'bridge', 'lamp'],
};
const FALLBACK: SceneKind[] = [
  'lamp',
  'birch',
  'field',
  'window',
  'candle',
  'bridge',
  'flowers',
  'house',
  'train',
  'city',
  'ruins',
  'peaks',
  'lighthouse',
  'corridor',
];

const BY_KIND: Partial<Record<SceneKind, PaletteName[]>> = {
  under: ['teal', 'ice', 'mint'],
  birch: ['coral', 'gold', 'mint', 'olive', 'snow'],
  field: ['gold', 'mint', 'day', 'coral', 'olive', 'lilac'],
  flowers: ['mint', 'lilac', 'coral', 'lime'],
  shroom: ['lilac', 'violet'],
  chess: ['coral'],
  planet: ['violet', 'teal', 'ember', 'blood'],
  ruins: ['mint', 'gold', 'dusk', 'lilac', 'night'],
  stage: ['blood', 'violet', 'ember'],
  bridge: ['lilac', 'dusk', 'ice', 'winter'],
  lamp: ['night', 'ember', 'teal', 'winter', 'violet'],
  train: ['dusk', 'winter', 'coral', 'ember'],
  lighthouse: ['ice', 'dusk', 'night', 'mint'],
  cat: ['violet', 'ember'],
  snow: ['snow', 'winter', 'winter', 'dusk'],
  desert: ['gold', 'ember', 'dusk'],
  sea: ['teal', 'night', 'ice', 'dusk', 'blood'],
  stars: ['violet', 'night', 'teal'],
};

const pick = <T>(list: readonly T[], r: () => number) => list[Math.floor(r() * list.length)] as T;

export const sceneOf = (work: Work): SceneKind =>
  BY_SLUG.find(([slug]) => slug.test(work.slug))?.[1] ??
  pick(BY_GENRE[work.genres[0] ?? ''] ?? FALLBACK, seeded(work.slug + 'kk'));

export function paletteOf(work: Work, kind = sceneOf(work)): PaletteName {
  const r = seeded(work.slug + 'p');
  r();
  const is = (genre: string) => work.genres.includes(genre);
  const names: PaletteName[] =
    BY_KIND[kind] ??
    (is('رومانسي')
      ? ['rose', 'dusk', 'day']
      : is('حكايات شعبية') || (is('خيال') && !is('رعب'))
        ? ['lime', 'day', 'gold', 'violet']
        : is('فكاهي')
          ? ['day', 'gold', 'lime', 'rose']
          : is('رعب') || is('قوطي')
            ? ['night', 'blood', 'teal', 'violet', 'ember', 'night']
            : ['dusk', 'gold', 'ice', 'winter', 'rose', 'ember']);
  return pick(names, r);
}

const INDOORS: SceneKind[] = ['candle', 'corridor', 'chess', 'stage', 'window', 'under'];

/** What may move in front of the cover: flickering light indoors, clouds outside, and stars at night. */
export function ambienceOf(work: Work): 'light' | 'clouds' | 'stars' {
  const kind = sceneOf(work);
  if (INDOORS.includes(kind)) return 'light';
  return PALETTES[paletteOf(work, kind)].night ? 'stars' : 'clouds';
}
