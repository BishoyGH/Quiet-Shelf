import { cloud, falling, hill, pine, type SceneArt, sky, smoke, sun, time } from './parts';

export default {
  focus: 560,
  draw: (id) =>
    sky(id, '#b5cfe6', '#dbe8f3', '#fdf3ea') +
    sun(id, 690, 190, 30, '#fffdf2', '#fff6dccc') +
    cloud(132, 1.2, '#fff', 180, 40, 0.8) +
    `<path d="M180 330L430 150l70 62 90 -86 260 204z" fill="#a8c1d8"/><path d="M430 150l70 62 -34 -8 -26 20 -30 -22 -46 18zM590 126l92 72 -34 -6 -28 18 -36 -22 -52 16z" fill="#fff"/>` +
    hill(312, 16, 0.007, 1, '#d5e3ef') +
    [90, 170, 300, 360, 760, 850, 960, 1080]
      .map((x, i) => pine(x, 352, 0.6 + (i % 3) * 0.18, '#4d7390', true))
      .join('') +
    hill(350, 14, 0.008, 4, '#e8f1f8') +
    `<g><path d="M510 366v-54h108v54z" fill="#7b5140"/><path d="M494 318L564 266l70 52z" fill="#fff"/><path d="M500 322h128v6h-128z" fill="#dbe8f3"/><rect x="590" y="268" width="15" height="32" fill="#5b3a2e"/><rect x="528" y="326" width="24" height="22" fill="#ffd98a"/><path d="M582 366v-34h22v34z" fill="#4c3026"/></g>` +
    smoke(598, 262, '#fff', 8) +
    hill(388, 10, 0.006, 2, '#f6fafd') +
    pine(210, 430, 1.2, '#335a76', true) +
    pine(940, 436, 1.35, '#335a76', true) +
    `<g class="bob" ${time(7)}><circle cx="716" cy="392" r="22" fill="#fff" stroke="#c9d9e7" stroke-width="2"/><circle cx="716" cy="358" r="15" fill="#fff" stroke="#c9d9e7" stroke-width="2"/><path d="M703 366q13 9 26 0l3 7q-16 10 -32 0z" fill="#c23f3a"/><path d="M716 359l14 3 -14 2z" fill="#e88a35"/><circle cx="711" cy="354" r="1.8" fill="#1b2c42"/><circle cx="720" cy="354" r="1.8" fill="#1b2c42"/></g>` +
    falling(60, 'snow falling', (x, q) => `<circle cx="${x}" cy="0" r="${(1.6 + q() * 3).toFixed(1)}" fill="#fff"/>`),
} satisfies SceneArt;
