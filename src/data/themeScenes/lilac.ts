import { seeded } from '../random';
import { cloud, hill, repeat, type SceneArt, sky, sun, time } from './parts';

export default {
  focus: 520,
  draw: (id) => {
    const r = seeded('lilac 12');
    return (
      sky(id, '#c5bdea', '#e6d9f0', '#fdebdc') +
      sun(id, 700, 170, 32, '#fff8e4', '#fff1d0cc') +
      cloud(132, 1.1, '#fff', 170, 40, 0.7) +
      cloud(182, 0.7, '#fff', 200, 130, 0.7) +
      hill(266, 22, 0.006, 2, '#b6a8dc') +
      hill(300, 16, 0.008, 5, '#95b08c') +
      `<path d="M492 318l9 -112h38l9 112z" fill="#f8efe2"/><path d="M497 206h46l-23 -28z" fill="#8a4f5c"/><rect x="513" y="284" width="14" height="34" rx="7" fill="#7b5a4a"/><g class="spin"><circle cx="520" cy="204" r="78" fill="none"/>${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 20} 520 204)"><path d="M518 204v-76h4v76z" fill="#6d5148"/><path d="M523 196v-66h17v58z" fill="#fff" opacity=".9"/></g>`).join('')}</g>` +
      hill(322, 8, 0.01, 1, '#8a74c4') +
      [338, 362, 392, 430]
        .map((y, row) =>
          repeat(30, (i) => {
            const x = i * 42 + (row % 2) * 16 + r() * 8,
              s = 0.55 + row * 0.27;
            return `<g class="sway" ${time(4 + r() * 3, r() * 6)}><g transform="translate(${x.toFixed(0)} ${y + 26 * s}) scale(${s})"><path d="M0 0v-34" stroke="#5d8060" stroke-width="3"/>${[0, 1, 2, 3].map((k) => `<ellipse cx="0" cy="${-32 - k * 8}" rx="${7 - k * 1.3}" ry="6" fill="${['#6d55b5', '#8068c8', '#957fd8', '#5a4499'][(k + row) % 4]}"/>`).join('')}</g></g>`;
          }),
        )
        .join('') +
      repeat(
        5,
        (i) =>
          `<g class="fly" ${time(9 + i * 2, i * 3)}><g transform="translate(${260 + i * 150} ${300 - (i % 3) * 34})"><g class="flap" ${time(0.9)}><path d="M0 0q-14 -18 -18 -4q-1 12 18 6q19 6 18 -6q-4 -14 -18 4z" fill="${i % 2 ? '#fff6d8' : '#f0a7c0'}"/></g></g></g>`,
      )
    );
  },
} satisfies SceneArt;
