import { seeded } from '../random';
import { halo, hill, pine, repeat, type SceneArt, sky, smoke, time } from './parts';

/** One drop, repeated down the picture, so that the motion has no seam. */
const drops = (x: number, y: number) =>
  repeat(6, (i) => `<path d="M${Math.round(x - (i - 1) * 24)} ${Math.round(y + (i - 1) * 120)}l-4 20"/>`);

export default {
  focus: 600,
  draw: (id) => {
    const r = seeded('rain 31');
    return (
      sky(id, '#101d35', '#263f66', '#4a6a90') +
      `<defs>${halo(`${id}l`, '#ffcf7a99')}</defs>` +
      `<g class="cloud" ${time(240, 120)}><g fill="#1c2f50" opacity=".85"><ellipse cx="300" cy="24" rx="330" ry="50"/><ellipse cx="850" cy="14" rx="380" ry="58"/></g></g>` +
      hill(270, 30, 0.006, 1, '#2c4870') +
      hill(304, 20, 0.009, 4, '#1f3656') +
      repeat(16, (i) => {
        const x = Math.round(30 + i * 76 + r() * 30);
        const s = 0.7 + r() * 0.7;
        return Math.abs(x - 600) < 110 ? '' : pine(x, 352, s, '#162a47');
      }) +
      `<path d="M530 360v-66h140v66z" fill="#3a2f3a"/><path d="M512 300L600 236l88 64z" fill="#251f2e"/><rect x="634" y="238" width="18" height="38" fill="#251f2e"/>` +
      smoke(643, 232, '#b9c7dc', 8) +
      `<circle class="glow" cx="566" cy="326" r="110" fill="url(#${id}l)"/><rect x="550" y="310" width="32" height="30" rx="3" fill="#ffd98a"/><path d="M566 310v30M550 325h32" stroke="#3a2f3a" stroke-width="3"/><path d="M622 360v-32a14 14 0 0 1 28 0v32z" fill="#7b4f3a"/>` +
      hill(362, 6, 0.01, 2, '#122440') +
      `<path d="M280 420q300 -44 640 0q-300 44 -640 0z" fill="#38587f"/><path d="M545 412h44v14h-44z" fill="#ffd98a" class="twinkle" opacity=".4"/>` +
      repeat(
        9,
        (i) =>
          `<ellipse class="ring" ${time(3 + r() * 2, r() * 4)} cx="${360 + i * 58}" cy="${412 + r() * 16}" rx="26" ry="6" fill="none" stroke="#c9dbf2" stroke-width="1.6"/>`,
      ) +
      repeat(
        3,
        (k) =>
          `<g class="rain" ${time(1.3 + k * 0.5)} stroke="#c9dbf2" stroke-width="${1.6 - k * 0.35}" opacity="${0.5 - k * 0.1}" stroke-linecap="round">${repeat(22, () => drops(r() * 1260, r() * 120))}</g>`,
      )
    );
  },
} satisfies SceneArt;
