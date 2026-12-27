// The parts that the theme scenes are drawn with. Each returns SVG markup; the motions are classes in scenes.css.
// A scene is 1200 by 460. Its first element is the sky; what comes later is nearer and moves more (parallax).
import { seeded } from '../random';

export type SceneArt = {
  /** Where the subject is, for the narrow arched window. */
  focus: number;
  /** `id` is different for every drawing on a page: gradients are found by it. */
  draw: (id: string) => string;
};
export const W = 1200;
export const H = 460;

export const repeat = (times: number, draw: (i: number) => string) =>
  Array.from({ length: times }, (_, i) => draw(i)).join('');
/** How long a motion takes, and how far into it the picture starts. */
export const time = (seconds: number, into = 0) =>
  `style="animation-duration:${seconds.toFixed(1)}s;animation-delay:-${into.toFixed(1)}s"`;
const n = (value: number) => value.toFixed(0);

export const gradient = (id: string, ...colours: string[]) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${colours.map((c, i) => `<stop offset="${i / (colours.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
export const halo = (id: string, colour: string) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`;

export const sky = (id: string, ...colours: string[]) =>
  `<g><defs>${gradient(`${id}s`, ...colours)}</defs><rect width="${W}" height="${H}" fill="url(#${id}s)"/></g>`;
export const sun = (id: string, x: number, y: number, r: number, colour: string, light: string) =>
  `<defs>${halo(`${id}g`, light)}</defs><circle class="glow" cx="${x}" cy="${y}" r="${r * 3.6}" fill="url(#${id}g)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>`;

/** A line of hills across the picture. */
export function hill(y: number, height: number, width: number, phase: number, colour: string) {
  let line = `M0 ${H}`;
  for (let x = 0; x <= W; x += 20) {
    const up = height * Math.sin(x * width + phase) + height * 0.35 * Math.sin(x * width * 2.3 + phase * 2);
    line += `L${x} ${(y + up).toFixed(1)}`;
  }
  return `<path d="${line}V${H}z" fill="${colour}"/>`;
}
/** Water with a waving edge. It is one wave wider than the picture, so that the motion has no seam. */
export function wave(y: number, height: number, colour: string, seconds: number, opacity = 1) {
  let line = `M-200 ${y}`;
  for (let x = -200; x < W; x += 200) line += `q50 ${-height} 100 0t100 0`;
  return `<path class="wave" ${time(seconds)} opacity="${opacity}" d="${line}V${H + 20}H-200z" fill="${colour}"/>`;
}
export const cloud = (y: number, size: number, colour: string, seconds: number, into: number, opacity = 0.8) =>
  `<g class="cloud" ${time(seconds, into)}><g transform="translate(600 ${y}) scale(${size})" fill="${colour}" opacity="${opacity}"><ellipse rx="95" ry="17"/><ellipse cx="-28" cy="-13" rx="42" ry="22"/><ellipse cx="22" cy="-19" rx="36" ry="27"/><ellipse cx="60" cy="-6" rx="34" ry="15"/></g></g>`;
export function stars(count: number, seed: string, lowest = 230) {
  const r = seeded(seed);
  return `<g>${repeat(count, () => `<circle class="twinkle" ${time(3 + r() * 5, r() * 8)} cx="${n(r() * W)}" cy="${n(r() * lowest)}" r="${(0.7 + r() * 1.5).toFixed(1)}" fill="#fff8dc"/>`)}</g>`;
}
export const birds = (colour: string) =>
  repeat(
    3,
    (i) =>
      `<g class="bird" ${time(70, 18 + i * 2.2)}><path class="flap" ${time(1.4 + i * 0.2)} d="M0 ${140 + i * 17}q9 -11 18 0q9 -11 18 0" fill="none" stroke="${colour}" stroke-width="2.4" stroke-linecap="round"/></g>`,
  );
export function grass(count: number, seed: string, height: number, colours: string[]) {
  const r = seeded(seed);
  return `<g>${repeat(count, () => {
    const x = r() * W;
    const h = height * (0.5 + r() * 0.6);
    const lean = (r() - 0.5) * 26;
    const colour = colours[Math.floor(r() * colours.length)];
    return `<path class="sway" ${time(4 + r() * 4, r() * 7)} d="M${n(x)} ${H}q${n(lean * 0.3)} ${n(-h * 0.6)} ${n(lean)} ${n(-h)}q${n(4 - lean * 0.4)} ${n(h * 0.5)} ${n(5 - lean)} ${n(h)}z" fill="${colour}"/>`;
  })}</g>`;
}
/** Leaves, petals or snow. `shape` draws one at a place on the top edge. */
export function falling(count: number, seed: string, shape: (x: string, r: () => number) => string) {
  const r = seeded(seed);
  return `<g>${repeat(count, () => {
    const seconds = 13 + r() * 12;
    return `<g class="fall" ${time(seconds, r() * seconds)}><g ${time(3 + r() * 4, r() * 5)}>${shape(n(150 + r() * W), r)}</g></g>`;
  })}</g>`;
}
/** Small lights that wander: fireflies, or dust in the sun. */
export function fireflies(id: string, count: number, seed: string, colour: string, top: number, height: number) {
  const r = seeded(seed);
  return `<g><defs>${halo(`${id}f`, colour)}</defs>${repeat(count, () => {
    const at = `cx="${n(r() * W)}" cy="${n(top + r() * height)}"`;
    return `<g class="fly" ${time(8 + r() * 9, r() * 12)}><g class="twinkle" ${time(2 + r() * 3, r() * 4)}><circle ${at} r="13" fill="url(#${id}f)"/><circle ${at} r="2.2" fill="#fffbe0"/></g></g>`;
  })}</g>`;
}
export const sailingBoat = (x: number, y: number, size: number, hull: string, sail: string) =>
  `<g class="sail"><g class="bob"><g transform="translate(${x} ${y}) scale(${size})"><path d="M-46 0h92q-10 21 -28 21h-40q-18 0 -24 -21z" fill="${hull}"/><path d="M-4 -4V-96" stroke="${hull}" stroke-width="3"/><path d="M0 -118Q50 -66 44 -8H0z" fill="${sail}"/><path d="M-8 -92Q-34 -46 -36 -8H-8z" fill="${sail}" opacity=".8"/></g></g></g>`;
/** Light on water, under the moon or the sun: lines that grow wider (or narrower) as they come nearer. */
export const reflection = (
  x: number,
  y: number,
  count: number,
  half: number,
  wider: number,
  step: number,
  colour: string,
) =>
  `<g>${repeat(count, (i) => {
    const w = half + i * wider;
    return `<rect class="twinkle" ${time(4 + i * 0.4, i)} x="${n(x - w)}" y="${y + i * step}" width="${n(w * 2)}" height="3" rx="2" fill="${colour}"/>`;
  })}</g>`;
export const smoke = (x: number, y: number, colour: string, width: number) =>
  `<g>${repeat(3, (i) => `<path class="steam" ${time(8, i * 2.6)} d="M${x} ${y}q-13 -18 2 -35t4 -33" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" opacity=".6"/>`)}</g>`;
export const pine = (x: number, y: number, size: number, colour: string, snow = false) =>
  `<g class="sway" ${time(9, x % 7)}><g transform="translate(${x} ${y}) scale(${size})"><path d="M0 -120L26 -66H14L36 -28H20L44 10H-44L-20 -28H-36L-14 -66H-26z" fill="${colour}"/>${snow ? '<path d="M0 -120L26 -66Q12 -74 4 -64Q-10 -76 -26 -66zM14 -66L36 -28Q20 -40 6 -28Q-14 -42 -36 -28L-14 -66z" fill="#fff" opacity=".9"/>' : ''}</g></g>`;
export const palm = (x: number, y: number, size: number, colour: string, into: number) =>
  `<g class="sway" ${time(9, into)}><g transform="translate(${x} ${y}) scale(${size})" fill="${colour}"><path d="M-5 0Q4 -90 -2 -165l7 0Q14 -80 9 0z"/>${[-168, -150, -118, -78, -40, -12, 10].map((turn) => `<path transform="translate(1 -165) rotate(${turn})" d="M0 0Q38 -20 84 12Q40 -4 0 5z"/>`).join('')}</g></g>`;
