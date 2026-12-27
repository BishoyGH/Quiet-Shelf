import { gradient, halo, hill, repeat, type SceneArt, sky, stars, time } from './parts';

export default {
  focus: 500,
  draw: (id) =>
    sky(id, '#08080f', '#17142b', '#33264f') +
    `<defs>${halo(`${id}n`, '#8a6cd055')}${halo(`${id}m`, '#d06c9a44')}${gradient(`${id}p`, '#f3c98a', '#dd8f6a', '#9c5574')}<clipPath id="${id}c"><circle cx="500" cy="212" r="66"/></clipPath></defs>` +
    `<g class="aurora" ${time(38)}><ellipse cx="330" cy="180" rx="330" ry="120" fill="url(#${id}n)"/><ellipse cx="760" cy="250" rx="360" ry="110" fill="url(#${id}m)"/></g>` +
    stars(130, 'space stars', 340) +
    `<path class="meteor" d="M700 130l96 -36" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` +
    `<g><circle cx="242" cy="168" r="17" fill="#7fc4c9"/><path d="M242 151a17 17 0 0 1 0 34a24 24 0 0 0 0 -34z" fill="#3f7f8c"/></g>` +
    // the planet, with its ring behind and in front, and a moon around it
    `<g class="float"><path d="M392 236a118 24 -13 0 1 216 -48" fill="none" stroke="#e9cfa0" stroke-width="9" opacity=".55"/><circle cx="500" cy="212" r="66" fill="url(#${id}p)"/><g clip-path="url(#${id}c)" fill="none" stroke="#fff1d0" opacity=".35"><path d="M430 186q70 22 140 -8" stroke-width="7"/><path d="M430 214q74 22 144 -6" stroke-width="4"/><path d="M430 240q70 20 140 -6" stroke-width="9"/></g><path d="M392 236a118 24 -13 0 0 216 -48" fill="none" stroke="#f6e2b4" stroke-width="9"/><g class="spin" ${time(70)}><circle cx="500" cy="212" r="124" fill="none"/><circle cx="500" cy="98" r="10" fill="#e6e2f2"/><circle cx="497" cy="95" r="3" fill="#b9b2cf"/></g></g>` +
    hill(352, 12, 0.009, 2, '#4a4264') +
    hill(384, 9, 0.012, 5, '#5f5680') +
    `<g fill="#4a4264">${[
      [120, 412, 40],
      [262, 432, 26],
      [560, 428, 34],
      [820, 414, 46],
      [1040, 432, 30],
    ]
      .map(
        ([x = 0, y = 0, w = 0]) =>
          `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.22}"/><path d="M${x - w} ${y}a${w} ${w * 0.22} 0 0 0 ${w * 2} 0" fill="none" stroke="#8d84ad" stroke-width="2.4"/>`,
      )
      .join('')}</g>` +
    // someone who found a quiet place to read
    `<g class="breathe" ${time(5)}><g transform="translate(400 402)"><path d="M-30 -8Q-34 -52 -4 -54Q20 -52 20 -20L50 -16Q58 -6 48 0H-22Q-30 0 -30 -8z" fill="#f1eef8"/><path d="M-30 -14q-13 -2 -13 -18v-14q2 -9 14 -7z" fill="#b9b2cf"/><path d="M4 -34Q18 -24 32 -30" fill="none" stroke="#d5cfe6" stroke-width="9" stroke-linecap="round"/><circle cy="-70" cx="0" r="23" fill="#f1eef8"/><path d="M-4 -84Q22 -88 22 -69Q21 -54 -2 -57Q-12 -70 -4 -84z" fill="#2a2350"/><path d="M2 -80Q14 -82 16 -72" fill="none" stroke="#c3b1ff" stroke-width="2.6" stroke-linecap="round"/><path d="M26 -40l19 9l17 -13v21l-17 13l-19 -9z" fill="#e0a84e"/><path d="M45 -31v21" stroke="#9c6a24" stroke-width="2"/></g></g>` +
    repeat(
      9,
      (i) =>
        `<circle class="twinkle" ${time(4 + (i % 4), i)} cx="${90 + i * 128}" cy="${400 + ((i * 29) % 44)}" r="1.8" fill="#e6e2f2"/>`,
    ),
} satisfies SceneArt;
