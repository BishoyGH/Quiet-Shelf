import { fireflies, gradient, halo, hill, pine, repeat, type SceneArt, sky, stars, time, W, wave } from './parts';

export default {
  focus: 540,
  draw: (id) => {
    const ribbon = (y: number, colour: string, seconds: number, i: number) =>
      `<g class="aurora" ${time(seconds, i * 3)}><path d="M-60 ${y}q170 -70 330 -10t330 -20t330 10t340 -20v150q-170 50 -340 10t-330 20t-330 -10t-330 20z" fill="url(#${id}${colour})"/></g>`;
    return (
      sky(id, '#041019', '#0a2c3c', '#17596a') +
      `<defs>${gradient(`${id}a`, '#7fe0c000', '#7fe0c0aa', '#4fb8e000')}${gradient(`${id}b`, '#b48cf000', '#b48cf088', '#7fe0c000')}${halo(`${id}t`, '#ffc97a99')}</defs>` +
      stars(90, 'aurora stars', 260) +
      ribbon(130, 'b', 16, 0) +
      ribbon(150, 'a', 12, 1) +
      ribbon(190, 'a', 19, 2) +
      `<path class="meteor" d="M760 120l90 -34" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` +
      hill(296, 34, 0.011, 2, '#12434f') +
      hill(318, 18, 0.014, 5, '#0d333e') +
      `<rect y="336" width="${W}" height="130" fill="#0f4552"/><g opacity=".5">${repeat(7, (i) => `<rect class="twinkle" ${time(4 + i * 0.5, i)} x="${330 + i * 22 - i * i}" y="${346 + i * 9}" width="${360 - i * 30}" height="4" rx="2" fill="#7fe0c0"/>`)}</g>` +
      wave(388, 5, '#0b3440', 24, 0.8) +
      `<path d="M0 418q260 -30 560 -6t640 4v60H0z" fill="#061a22"/>` +
      `<circle class="glow" cx="520" cy="394" r="92" fill="url(#${id}t)"/><path d="M462 420L520 346l58 74z" fill="#f0a95c"/><path d="M520 346l58 74h-34z" fill="#c97f3e"/><path d="M520 372l-18 48h36z" fill="#5a3418"/>` +
      [60, 150, 250, 330, 760, 860, 980, 1090]
        .map((x, i) => pine(x, 430, 0.8 + ((i * 7) % 5) * 0.14, '#05161d'))
        .join('') +
      fireflies(id, 10, 'aurora lights', '#ffd98a', 330, 90)
    );
  },
} satisfies SceneArt;
