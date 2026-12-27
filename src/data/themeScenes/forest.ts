import { seeded } from '../random';
import { fireflies, gradient, grass, hill, repeat, type SceneArt, sky, time, W } from './parts';

export default {
  focus: 470,
  draw: (id) => {
    const r = seeded('forest 7');
    const trunks = (count: number, width: number, foot: number, colour: string) =>
      `<g fill="${colour}">${repeat(count, (i) => {
        const x = Math.round(((i + 0.2 + r() * 0.6) * W) / count);
        const w = width * (0.7 + r() * 0.6);
        return Math.abs(x - 480) < width * 3 && width > 20
          ? ''
          : `<path d="M${x} 0h${w.toFixed(0)}q-2 ${foot - 40} ${(w * 0.5).toFixed(0)} ${foot}h${(-w * 1.9).toFixed(0)}q${(w * 0.6).toFixed(0)} -60 ${(w * 0.4).toFixed(0)} ${-foot}z"/>`;
      })}</g>`;
    const leaves = (y: number, size: number, colour: string, seconds: number) =>
      `<g class="breathe" ${time(seconds)} fill="${colour}">${repeat(16, (i) => `<circle cx="${i * 80}" cy="${(y + r() * size * 0.5).toFixed(0)}" r="${(size * (0.8 + r() * 0.5)).toFixed(0)}"/>`)}</g>`;
    return (
      sky(id, '#cfe0a8', '#eef2cc', '#fbf6da') +
      `<defs>${gradient(`${id}r`, '#fffbd8cc', '#fffbd800')}</defs>` +
      leaves(60, 74, '#b9d08c', 9) +
      trunks(17, 13, 330, '#b7c489') +
      hill(318, 9, 0.01, 1, '#a8bd7c') +
      trunks(11, 21, 350, '#8fa364') +
      `<g>${[230, 420, 600, 790].map((x, i) => `<path class="ray" ${time(8 + i * 2, i * 3)} d="M${x} 40h70l-130 340h-120z" fill="url(#${id}r)"/>`).join('')}</g>` +
      hill(346, 10, 0.008, 4, '#86a05c') +
      // a deer that listens
      `<g class="breathe" ${time(5)}><g transform="translate(470 366)"><path d="M-30 -48L-34 -22L-30 0M-22 -46L-19 -22L-23 0M20 -48L17 -22L20 0M29 -50L32 -24L28 0" fill="none" stroke="#7a4f30" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-37 -58Q-36 -74 -12 -73Q14 -72 24 -78Q34 -92 36 -112Q42 -122 52 -116L66 -106Q66 -98 54 -99Q50 -72 38 -52Q22 -40 -26 -44Q-37 -46 -37 -58z" fill="#97633c"/><path d="M-37 -62q-8 -6 -6 6z" fill="#fff6e0"/><path d="M38 -114l-11 -7l5 12z" fill="#7a4f30"/><circle cx="51" cy="-109" r="2" fill="#2a1a10"/><path d="M42 -117Q32 -132 40 -152M37 -134L26 -142M48 -118Q56 -130 54 -152M54 -134L64 -144" fill="none" stroke="#6b4427" stroke-width="3" stroke-linecap="round"/><g fill="#f4e2be"><circle cx="-18" cy="-64" r="2.6"/><circle cx="-6" cy="-60" r="2.4"/><circle cx="5" cy="-65" r="2.6"/><circle cx="-24" cy="-56" r="2"/></g></g></g>` +
      trunks(5, 44, 400, '#5c6f3c') +
      leaves(26, 66, '#6f8a45', 7) +
      hill(396, 9, 0.011, 2, '#5c7a3c') +
      [
        [330, 414, 1],
        [356, 420, 0.7],
        [628, 412, 0.85],
        [92, 418, 1.1],
      ]
        .map(
          ([x, y, s]) =>
            `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0Q-3 -16 -5 -24H6Q4 -14 6 0z" fill="#f8eed6"/><path d="M-22 -22Q-18 -46 0 -46T22 -22Q0 -15 -22 -22z" fill="#c4513c"/><g fill="#fff3dc"><circle cx="-9" cy="-32" r="3.4"/><circle cx="4" cy="-38" r="2.8"/><circle cx="12" cy="-28" r="3"/></g></g>`,
        )
        .join('') +
      grass(70, 'forest grass', 52, ['#3f5a28', '#4f6e33', '#6a8a45', '#33491f']) +
      fireflies(id, 9, 'forest light', '#fff6b8', 190, 190)
    );
  },
} satisfies SceneArt;
