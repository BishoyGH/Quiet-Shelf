import { cloud, falling, hill, type SceneArt, sky, sun, time } from './parts';

export default {
  focus: 690,
  draw: (id) =>
    sky(id, '#f3b9b8', '#fad7c8', '#fff0dc') +
    sun(id, 650, 215, 44, '#fff5e0', '#fff0d0dd') +
    cloud(152, 1.1, '#fff', 160, 50, 0.65) +
    `<path d="M330 330L560 165l58 40 60 -30 270 155z" fill="#d99aa6"/><path d="M560 165l58 40 60 -30 38 22 -40 6 -26 -10 -30 24 -34 -26 -52 14z" fill="#fff4ee"/>` +
    hill(312, 16, 0.007, 1, '#c98397') +
    hill(346, 18, 0.009, 4, '#a95d78') +
    `<path d="M0 392q300 -26 600 4t600 -8v80H0z" fill="#7a3653"/>` +
    [
      [830, 1],
      [905, 0.7],
      [360, 0.8],
    ]
      .map(
        ([x, s], i) =>
          `<g class="sway" ${time(8 + i, i * 2)}><g transform="translate(${x} 398) scale(${s})"><path d="M-7 0q8 -60 -6 -110l12 4 16 -34 5 4 -14 46q-4 50 2 90z" fill="#5a2f36"/>${[
            [0, -150, 42],
            [-40, -122, 32],
            [40, -140, 34],
            [22, -172, 30],
            [-22, -168, 28],
            [58, -112, 22],
          ]
            .map(
              ([a, b, r], k) =>
                `<circle cx="${a}" cy="${b}" r="${r}" fill="${['#f7b9c6', '#f3a5b7', '#fbd0d8'][k % 3]}"/>`,
            )
            .join('')}</g></g>`,
      )
      .join('') +
    falling(
      26,
      'rose falling',
      (x, r) => `<path d="M${x} 0q3 -9 11 -7q4 8 -3 13q-7 2 -8 -6z" fill="${r() > 0.5 ? '#fff0f2' : '#f58fa9'}"/>`,
    ),
} satisfies SceneArt;
