import { cloud, fireflies, grass, halo, hill, reflection, type SceneArt, sky, stars, W, wave } from './parts';

export default {
  focus: 560,
  draw: (id) =>
    sky(id, '#04201f', '#0b4543', '#2a7a6c') +
    stars(70, 'night stars') +
    `<defs>${halo(`${id}g`, '#f7edc088')}${halo(`${id}l`, '#ffd98acc')}</defs><circle class="glow" cx="560" cy="170" r="130" fill="url(#${id}g)"/><circle cx="560" cy="170" r="38" fill="#fbf0c9"/><circle cx="548" cy="162" r="7" fill="#e6d8a6"/><circle cx="573" cy="181" r="5" fill="#e6d8a6"/>` +
    cloud(192, 1, '#8fc0b0', 170, 60, 0.22) +
    hill(262, 30, 0.007, 2, '#1c6257') +
    hill(286, 18, 0.011, 4, '#134a42') +
    `<rect y="300" width="${W}" height="170" fill="#0f4a46"/>` +
    reflection(560, 308, 9, 18, 8, 13, '#f7eabb') +
    wave(372, 5, '#0a3b37', 26, 0.7) +
    wave(405, 6, '#072f2b', 20, 0.8) +
    `<g class="bob"><path d="M700 372h110q-12 24 -34 24h-46q-22 0 -30 -24z" fill="#031a17"/><rect x="750" y="338" width="16" height="22" rx="4" fill="#ffd98a"/><circle class="glow" cx="758" cy="349" r="60" fill="url(#${id}l)"/></g>` +
    grass(60, 'night grass', 105, ['#021613', '#04231e', '#063029']) +
    fireflies(id, 22, 'night lights', '#ffe79a', 250, 170),
} satisfies SceneArt;
