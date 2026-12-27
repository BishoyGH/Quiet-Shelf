import { seeded } from '../random';
import { cloud, halo, repeat, type SceneArt, sky, stars, time, W } from './parts';

export default {
  focus: 600,
  draw: (id) => {
    const r = seeded('cairo 17');
    const dome = (x: number, y: number, size: number, colour: string) =>
      `<path transform="translate(${x} ${y}) scale(${size})" d="M-40 60V0Q-46 -34 0 -62Q46 -34 40 0V60zM-2 -62v-16h4v16z" fill="${colour}"/><path transform="translate(${x} ${y - 86 * size}) scale(${size})" d="M4 -6a7 7 0 1 0 0 12a8 8 0 0 1 0 -12z" fill="#e8bd66"/>`;
    const minaret = (x: number, y: number, size: number, colour: string) =>
      `<path transform="translate(${x} ${y}) scale(${size})" d="M-10 0V-110H-16V-118H-9V-170H-14V-177H-7V-205Q0 -226 7 -205V-177H14V-170H9V-118H16V-110H10V0z" fill="${colour}"/>`;
    const lantern = (x: number, cord: number, size: number, i: number) =>
      `<g class="hang" ${time(7 + i, i * 2)}><path d="M${x} 80V${80 + cord}" stroke="#e8bd66" stroke-width="2"/><g transform="translate(${x} ${80 + cord}) scale(${size})"><circle class="glow" cx="0" cy="36" r="74" fill="url(#${id}l)"/><path d="M-6 0h12l12 16h-36z" fill="#c9963f"/><path d="M-18 16h36l6 34 -12 14h-24l-12 -14z" fill="${['#ffcf70', '#ff9d6b', '#8fe0d0'][i % 3]}"/><path d="M-18 16l6 48M18 16l-6 48M0 16v48M-24 50h48" stroke="#8a5f22" stroke-width="2.4"/><path d="M-12 64h24l-6 9h-12z" fill="#c9963f"/></g></g>`;
    return (
      sky(id, '#120d28', '#33245f', '#8a4f86', '#e79a78') +
      `<defs>${halo(`${id}l`, '#ffcf7a88')}</defs>` +
      stars(60, 'cairo stars', 260) +
      `<path transform="translate(-66 -4)" d="M676 150a34 34 0 1 0 22 58a28 28 0 1 1 -22 -58z" fill="#fdf0c8"/>` +
      cloud(162, 1, '#c58ab0', 190, 70, 0.25) +
      `<g opacity=".75">${repeat(20, (i) => `<rect x="${i * 62}" y="${(296 + r() * 40).toFixed(0)}" width="63" height="170" fill="#5d3f78"/>`)}${dome(300, 300, 0.8, '#5d3f78')}${minaret(370, 330, 0.8, '#5d3f78')}${dome(860, 304, 0.7, '#5d3f78')}${minaret(800, 330, 0.75, '#5d3f78')}</g>` +
      `<g>${repeat(16, (i) => `<rect x="${i * 78 - 10}" y="${(350 + r() * 34).toFixed(0)}" width="79" height="130" fill="#2c1f4d"/>`)}${dome(560, 336, 1.25, '#2c1f4d')}${minaret(470, 380, 1.12, '#2c1f4d')}${minaret(655, 380, 1.2, '#2c1f4d')}${dome(1010, 352, 0.9, '#2c1f4d')}</g>` +
      repeat(
        54,
        () =>
          `<rect class="twinkle" ${time(4 + r() * 6, r() * 9)} x="${(r() * W).toFixed(0)}" y="${(372 + r() * 70).toFixed(0)}" width="6" height="10" rx="3" fill="#ffd27a"/>`,
      ) +
      lantern(110, 40, 1, 0) +
      lantern(235, 84, 0.75, 1) +
      lantern(350, 26, 0.62, 2) +
      lantern(450, 58, 0.5, 0)
    );
  },
} satisfies SceneArt;
