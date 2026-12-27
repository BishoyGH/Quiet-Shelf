import { seeded } from '../random';
import { birds, cloud, falling, hill, repeat, type SceneArt, sky, sun, time, W } from './parts';

export default {
  focus: 470,
  draw: (id) => {
    const r = seeded('autumn 9');
    const leaf = ['#d9622b', '#e88a35', '#c9452c', '#f0ad42'];
    return (
      sky(id, '#f3c98f', '#f9dfb2', '#fff2d9') +
      sun(id, 690, 175, 34, '#fffbe6', '#fff0c4dd') +
      cloud(132, 1.1, '#fff6e6', 170, 50, 0.7) +
      birds('#8a5a3a') +
      hill(276, 22, 0.006, 1, '#e9b878') +
      hill(312, 20, 0.008, 3, '#d8935a') +
      repeat(
        22,
        (i) =>
          `<circle cx="${20 + i * 56 + r() * 20}" cy="${322 + r() * 16}" r="${16 + r() * 14}" fill="${leaf[(r() * 4) | 0]}" opacity=".75"/>`,
      ) +
      hill(350, 14, 0.007, 5, '#b5673a') +
      `<g class="sway" ${time(10)}><path d="M452 392q18 -80 4 -150l18 0q0 30 4 52l26 -34 8 6 -32 46q0 40 10 80z" fill="#5a3322"/><g class="breathe" ${time(6)}>${[
        [470, 200, 62, 1],
        [418, 226, 44, 0],
        [524, 228, 48, 2],
        [492, 164, 40, 3],
        [440, 180, 36, 1],
        [548, 200, 30, 0],
      ]
        .map(([x, y, q, c]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${leaf[c]}"/>`)
        .join('')}</g></g>` +
      hill(392, 8, 0.009, 2, '#8f4a2a') +
      `<g><path d="M560 372h112v7h-112zM560 352h112v7h-112zM566 350h6v48h-6zM660 350h6v48h-6z" fill="#4a2a1c"/><path d="M596 372v-6h34v6z" fill="#355e53"/><path d="M600 366v-5h28v5z" fill="#c79a45"/></g><path d="M724 396v-124h6v124z" fill="#3f2418"/><path d="M714 272h26l-5 -26h-16z" fill="#ffe7a8"/><path d="M710 246h34l-17 -13z" fill="#3f2418"/><circle class="glow" cx="727" cy="260" r="70" fill="url(#${id}g)"/>` +
      repeat(
        40,
        () =>
          `<ellipse cx="${(r() * W).toFixed(0)}" cy="${(404 + r() * 50).toFixed(0)}" rx="7" ry="3" fill="${leaf[(r() * 4) | 0]}"/>`,
      ) +
      falling(
        26,
        'autumn falling',
        (x, q) => `<path d="M${x} 0q9 -10 19 0q-10 10 -19 0z" fill="${leaf[(q() * 4) | 0]}"/>`,
      )
    );
  },
} satisfies SceneArt;
