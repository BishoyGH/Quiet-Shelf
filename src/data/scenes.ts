// Which scene and colours the cover of a work is drawn with. The drawing itself is in src/covers/.
import type { PaletteName } from '../covers/palettes';
import type { CoverPlan } from '../covers/plan';
import { seeded } from './random';

export const KINDS = [
  'balloon',
  'birch',
  'bridge',
  'campfire',
  'candle',
  'castle',
  'cat',
  'cave',
  'chess',
  'city',
  'clock',
  'corridor',
  'desert',
  'field',
  'flowers',
  'forest',
  'graves',
  'harbour',
  'house',
  'lamp',
  'library',
  'lighthouse',
  'mirror',
  'nile',
  'peaks',
  'planet',
  'pond',
  'ruins',
  'samovar',
  'sea',
  'shroom',
  'sleigh',
  'snow',
  'stage',
  'stars',
  'swamp',
  'train',
  'under',
  'violin',
  'waterfall',
  'window',
] as const;
export type SceneKind = (typeof KINDS)[number];

type Work = { slug: string; genres: readonly string[] };

// The first pattern that matches the slug decides. A work that matches none gets a scene of its first genre (BY_GENRE),
// or one of FALLBACK.
const BY_SLUG: [RegExp, SceneKind][] = [
  [/bezhin|^the-student$/, 'campfire'],
  [/zann|fiddle/, 'violin'],
  [/^the-looking-glass$|^the-trap$|dorian/, 'mirror'],
  [/four-oclock|my-watch|three-questions/, 'clock'],
  [/in-the-cave|juan-romero/, 'cave'],
  [/moon-bog|moon-brings|deaf-dumb/, 'swamp'],
  [/marshals-widow|lottery|a-slander|a-blunder/, 'samovar'],
  [/^misery$|master-and|^sorrow$/, 'sleigh'],
  [/albion|jumping-frog/, 'pond'],
  [/history-of-the-necro|^the-book$|^ibid$|descendant|samuel-johnson/, 'library'],
  [/terrible-old-man|the-festival|lady-with-the-dog/, 'harbour'],
  [/coffee-house/, 'nile'],
  [/^memory$|man-of-stone/, 'waterfall'],
  [/signal-man|first-class|champagne|gone-astray$/, 'train'],
  [/night-ocean|martins-beach|high-house/, 'lighthouse'],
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
  مغامرات: ['sea', 'peaks', 'desert', 'forest', 'waterfall', 'balloon'],
  رحلات: ['sea', 'peaks', 'lighthouse', 'snow', 'harbour', 'nile', 'balloon'],
  تاريخ: ['ruins', 'castle', 'city', 'library'],
  'سير ومذكرات': ['candle', 'window', 'lamp'],
  علوم: ['stars', 'planet', 'flowers'],
  'فلسفة وفكر': ['candle', 'peaks', 'stars', 'library'],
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
  library: ['ember', 'dusk', 'violet', 'gold'],
  waterfall: ['teal', 'mint', 'lilac', 'ice'],
  balloon: ['ice', 'coral', 'day', 'gold'],
  harbour: ['dusk', 'night', 'winter', 'violet'],
  nile: ['gold', 'dusk', 'coral'],
  campfire: ['night', 'violet', 'teal', 'winter'],
  violin: ['night', 'violet', 'winter', 'dusk'],
  mirror: ['violet', 'night', 'teal', 'dusk'],
  clock: ['night', 'winter', 'dusk', 'ember'],
  cave: ['teal', 'violet', 'winter', 'blood'],
  swamp: ['teal', 'night', 'violet'],
  samovar: ['winter', 'snow', 'dusk', 'rose'],
  sleigh: ['winter', 'snow', 'night', 'dusk'],
  pond: ['mint', 'day', 'lime', 'gold'],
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

export function planOf(work: Work & { russian: boolean }): CoverPlan {
  const kind = sceneOf(work);
  return { slug: work.slug, kind, colours: paletteOf(work, kind), russian: work.russian };
}
