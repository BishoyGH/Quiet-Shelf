import {
  birds,
  cloud,
  grass,
  hill,
  palm,
  reflection,
  type SceneArt,
  sailingBoat,
  sky,
  stars,
  sun,
  W,
  wave,
} from './parts';

export default {
  focus: 610,
  draw: (id) =>
    sky(id, '#43254f', '#a84f63', '#f09a62', '#ffd08a') +
    stars(22, 'dusk stars', 90) +
    sun(id, 610, 258, 54, '#ffedbb', '#ffdf9acc') +
    cloud(152, 1.2, '#ffc79a', 170, 50, 0.35) +
    cloud(207, 0.8, '#ffd9ae', 200, 130, 0.4) +
    birds('#4a2340') +
    hill(286, 10, 0.012, 1, '#8c3f58') +
    `<rect y="294" width="${W}" height="170" fill="#c56a5c"/>` +
    reflection(610, 300, 10, 50, -2.6, 11, '#ffe3a6') +
    sailingBoat(700, 312, 1, '#3a1a30', '#ffe9cc') +
    wave(338, 6, '#9c4a58', 24, 0.6) +
    wave(372, 8, '#6f3150', 18, 0.75) +
    wave(414, 8, '#4a2142', 15, 0.95) +
    `<path d="M0 400q120 -40 330 4q60 14 90 60H0z" fill="#2a1228"/>` +
    palm(130, 408, 1.35, '#2a1228', 0) +
    palm(225, 412, 1, '#331530', 3) +
    palm(60, 415, 0.85, '#331530', 5) +
    grass(40, 'dusk grass', 60, ['#1f0d1e', '#2a1228']),
} satisfies SceneArt;
