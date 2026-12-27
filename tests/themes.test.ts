// Every theme is complete, readable, and has a scene.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { DAY_THEMES, THEME_COLORS, THEMES, type Theme, themeAt } from '../src/data/theme';
import { loadScene } from '../src/data/themeScenes';

const css = readFileSync('src/styles/theme.css', 'utf8');
const colours = (theme: Theme) => {
  const block = css.match(new RegExp(`\\[data-theme="${theme}"\\] \\{([^}]*)\\}`))?.[1] ?? '';
  return Object.fromEntries([...block.matchAll(/--([\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
};
const light = (hex: string) => {
  const full = hex.length < 6 ? [...hex.slice(1, 4)].map((c) => c + c).join('') : hex.slice(1, 7);
  const [r = 0, g = 0, b = 0] = [0, 2, 4]
    .map((i) => Number.parseInt(full.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a = '', b = '') => {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

test('every theme sets every colour, and the browser bar has its background', () => {
  const names = Object.keys(colours('green')).sort();
  for (const theme of THEMES) {
    expect([theme, Object.keys(colours(theme)).sort()]).toEqual([theme, names]);
    expect(colours(theme).bg).toBe(THEME_COLORS[theme]);
  }
});

test('text reaches 4.5:1 and the borders of controls 3:1', () => {
  const text = [
    ['fg', 'bg'],
    ['fg', 'card'],
    ['fg', 'page'],
    ['muted', 'bg'],
    ['muted', 'card'],
    ['muted', 'page'],
    ['gold-text', 'bg'],
    ['gold-text', 'card'],
    ['acc', 'bg'],
    ['on-acc', 'acc'],
    ['scene-ink', 'scene-shade'],
  ] as const;
  const low = THEMES.flatMap((theme) => {
    const c = colours(theme);
    const pairs = [
      ...text.map(([a, b]) => [a, b, 4.5] as const),
      ['ctl', 'bg', 3] as const,
      ['ctl', 'card', 3] as const,
    ];
    const bad = pairs.filter(([a, b, least]) => contrast(c[a], c[b]) < least).map(([a, b]) => `${theme}: ${a} on ${b}`);
    return contrast('#fbf3dc', c.panel) < 4.5 ? [...bad, `${theme}: words on the panel`] : bad;
  });
  expect(low).toEqual([]);
});

test('every theme has a scene that always draws the same', async () => {
  for (const theme of THEMES) {
    const art = await loadScene(theme);
    expect(art.draw('a')).toBe(art.draw('a'));
    expect(art.draw('a')).not.toMatch(/NaN|undefined/);
    expect(art.focus).toBeWithin(170, 1031);
  }
});

test('the theme follows the hour', () => {
  expect([0, 4, 5, 8, 9, 15, 16, 18, 19, 23].map(themeAt)).toEqual([
    'night',
    'night',
    'rose',
    'rose',
    'green',
    'green',
    'dusk',
    'dusk',
    'cairo',
    'cairo',
  ]);
  expect(DAY_THEMES.at(-1)?.[0]).toBe(24);
});
