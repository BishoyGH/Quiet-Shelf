import { birds, cloud, falling, grass, hill, type SceneArt, sky, sun, time } from './parts';

export default {
  focus: 430,
  draw: (id) =>
    sky(id, '#bfe0d6', '#e4f1df', '#f8f3d8') +
    sun(id, 640, 165, 34, '#fff6cf', '#fff1b8cc') +
    cloud(122, 1.2, '#fff', 150, 20) +
    cloud(172, 0.8, '#fff', 190, 120) +
    cloud(102, 0.9, '#fff', 170, 85) +
    birds('#4d7a6c') +
    hill(270, 26, 0.006, 1, '#a9cfb9') +
    hill(310, 24, 0.008, 3, '#7fb497') +
    hill(350, 18, 0.007, 5, '#559577') +
    `<g class="sway" ${time(9)}><path d="M424 372q8 -60 2 -112h12q-4 60 6 112z" fill="#5c4a35"/><g class="breathe" ${time(6)}><circle cx="430" cy="215" r="58" fill="#3f8465"/><circle cx="385" cy="244" r="40" fill="#357558"/><circle cx="478" cy="240" r="43" fill="#4a9271"/><circle cx="445" cy="180" r="38" fill="#5aa37f"/></g></g>` +
    hill(386, 12, 0.009, 2, '#2f7458') +
    grass(64, 'green grass', 74, ['#1f5f47', '#2d7a5b', '#43926f', '#175040']) +
    falling(
      9,
      'green falling',
      (x, r) => `<path d="M${x} 0q9 -9 18 0q-9 9 -18 0z" fill="${r() > 0.5 ? '#8cbf6a' : '#d9b64f'}"/>`,
    ),
} satisfies SceneArt;
