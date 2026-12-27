import { birds, cloud, hill, type SceneArt, sailingBoat, sky, sun, W, wave } from './parts';

export default {
  focus: 500,
  draw: (id) =>
    sky(id, '#a5d3ea', '#d9eef4', '#fdf3dc') +
    sun(id, 700, 172, 30, '#fffbe0', '#fff3bfcc') +
    cloud(122, 1.2, '#fff', 150, 20) +
    cloud(182, 0.8, '#fff', 200, 110) +
    birds('#4b7288') +
    hill(256, 9, 0.012, 1, '#9cc7d6') +
    `<rect y="262" width="${W}" height="200" fill="#6fb3cf"/>` +
    sailingBoat(520, 280, 1.05, '#7a4a35', '#fffaf0') +
    wave(292, 7, '#4f9dc0', 22, 0.8) +
    `<g transform="translate(60 32)"><path d="M130 340l14 -190h40l14 190z" fill="#fdf8ee"/><path d="M135 280h59l-3 -34h-53zM141 210h46l-3 -30h-40z" fill="#d1604f"/><rect x="143" y="122" width="42" height="28" fill="#ffe9a0"/><circle class="glow" cx="164" cy="136" r="80" fill="url(#${id}g)"/><path d="M137 122h54l-27 -26z" fill="#37506b"/><path d="M40 380q50 -60 130 -54t140 60v80H40z" fill="#5a7382"/></g>` +
    wave(334, 10, '#3585ab', 17, 0.88) +
    wave(378, 12, '#1f6a92', 13, 0.92) +
    wave(420, 11, '#124a6b', 10),
} satisfies SceneArt;
