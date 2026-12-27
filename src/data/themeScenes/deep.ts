import { seeded } from '../random';
import { gradient, grass, hill, repeat, type SceneArt, sky, time } from './parts';

const jelly = (x: number, y: number, size: number, colour: string, i: number) =>
  `<g class="fly" ${time(17 + i * 4, i * 5)}><g transform="translate(${x} ${y}) scale(${size})"><g fill="none" stroke="${colour}" stroke-width="2.6" stroke-linecap="round" opacity=".75">${[-16, -6, 5, 15].map((at, k) => `<path class="hang" ${time(3.4 + k * 0.5, k)} d="M${at} 0q${k % 2 ? 9 : -9} 18 0 34t${k % 2 ? -5 : 5} 30"/>`).join('')}</g><path class="pulse" ${time(2.8 + i * 0.4, i)} d="M-30 4Q-30 -34 0 -34T30 4Q22 -3 15 4Q8 -3 0 4Q-8 -3 -15 4Q-22 -3 -30 4z" fill="${colour}" opacity=".85"/></g></g>`;
const fish = (x: number, y: number, size: number, colour: string) =>
  `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-18 0Q0 -13 20 0Q0 13 -18 0z" fill="${colour}"/><path class="flap" ${time(0.5, (x % 7) / 7)} d="M16 0l13 -9v18z" fill="${colour}"/><circle cx="-10" cy="-2" r="1.7" fill="#04203a"/></g>`;
const coral = (x: number, y: number, size: number, colour: string) =>
  `<path class="sway" ${time(9, x % 6)} transform-origin="${x} ${y}" d="M${x} ${y}v${-34 * size}M${x} ${y - 10 * size}q${-20 * size} ${-4 * size} ${-20 * size} ${-34 * size}M${x} ${y - 16 * size}q${20 * size} ${-4 * size} ${18 * size} ${-38 * size}M${x} ${y - 30 * size}q${-9 * size} ${-6 * size} ${-6 * size} ${-26 * size}M${x} ${y - 30 * size}q${9 * size} ${-6 * size} ${5 * size} ${-20 * size}" fill="none" stroke="${colour}" stroke-width="${9 * size}" stroke-linecap="round"/>`;

export default {
  focus: 520,
  draw: (id) => {
    const r = seeded('deep 4');
    return (
      sky(id, '#1a7fae', '#0d5488', '#062a4a') +
      `<defs>${gradient(`${id}r`, '#c9f4ff77', '#c9f4ff00')}</defs><g>${[200, 380, 560, 760, 930].map((x, i) => `<path class="ray" ${time(7 + i * 2, i * 3)} d="M${x} 0h54l${-60 + i * 30} 380h-130z" fill="url(#${id}r)"/>`).join('')}</g>` +
      // a whale that takes its time
      `<g class="sail" ${time(120, 60)}><g class="bob" ${time(11)}><g transform="translate(520 210)"><path class="tail" ${time(4)} d="M112 -6Q150 -14 160 -46Q172 -28 194 -34Q188 -10 160 -4Q140 10 108 10z" fill="#0b3f69"/><path d="M-130 4Q-126 -48 -50 -52Q50 -54 130 -6Q60 34 -30 40Q-122 44 -130 4z" fill="#0f4c7c"/><path d="M-129 10Q-60 26 20 22Q60 18 96 6Q40 36 -30 40Q-116 44 -129 10z" fill="#a9d3e6"/><g stroke="#7fb4cf" stroke-width="2" fill="none"><path d="M-112 22Q-60 32 -6 30M-96 30Q-56 38 -18 36"/></g><path class="hang" ${time(5)} d="M-40 18Q-28 56 6 66Q8 40 -8 20z" fill="#0b3f69"/><circle cx="-92" cy="-2" r="4" fill="#041c33"/></g></g></g>` +
      hill(350, 18, 0.008, 1, '#0a3d68') +
      `<g class="cross" ${time(64, 20)}>${repeat(11, (i) => fish(150 + (i % 4) * 46 + r() * 16, 292 + Math.floor(i / 4) * 24 + r() * 10, 0.62 + r() * 0.25, i % 3 ? '#ffc46b' : '#ff9d8a'))}</g>` +
      jelly(330, 180, 1.05, '#ffb3c7', 0) +
      jelly(262, 268, 0.68, '#c9b1ff', 1) +
      jelly(700, 296, 0.78, '#8fe3e0', 2) +
      hill(384, 12, 0.011, 3, '#08345a') +
      coral(190, 418, 1.25, '#e8727a') +
      coral(420, 424, 1, '#f0a35c') +
      coral(652, 420, 1.15, '#b779d6') +
      coral(980, 420, 1.2, '#e8727a') +
      hill(416, 8, 0.013, 5, '#052440') +
      grass(46, 'deep weed', 92, ['#1d8a84', '#157069', '#2ea79a', '#0f5654']) +
      `<g fill="none" stroke="#d9f6ff" stroke-width="1.6">${repeat(22, () => `<circle class="bubble" ${time(9 + r() * 9, r() * 18)} cx="${(r() * 1200).toFixed(0)}" cy="440" r="${(2.5 + r() * 6).toFixed(1)}"/>`)}</g>`
    );
  },
} satisfies SceneArt;
