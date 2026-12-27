import { hill, palm, repeat, type SceneArt, sky, sun, time } from './parts';

const camel = (x: number, y: number, size: number, load: string, i: number) =>
  `<g class="step" ${time(2.2, i * 0.7)}><g transform="translate(${x} ${y}) scale(${size})"><path d="M-17 -30L-20 -14L-17 0M-10 -28L-9 -13L-13 0M13 -28L10 -14L14 0M19 -30L23 -15L19 0" fill="none" stroke="#6b3f2a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M-26 -34Q-26 -46 -13 -47Q-4 -68 7 -47Q20 -48 25 -40Q35 -40 37 -60Q38 -70 47 -69Q58 -67 59 -61Q58 -57 47 -59Q48 -30 25 -26Q0 -20 -22 -26z" fill="#7d4b32"/><path d="M-26 -36q-7 8 -4 17" fill="none" stroke="#6b3f2a" stroke-width="2.4" stroke-linecap="round"/><path d="M-12 -52Q-3 -72 8 -52L11 -34H-15z" fill="${load}"/><path d="M-14 -40H10" stroke="#f6dfa8" stroke-width="2"/></g></g>`;

export default {
  focus: 440,
  draw: (id) =>
    sky(id, '#8fc6cf', '#f3d9c0', '#fbe6c4') +
    sun(id, 660, 178, 36, '#fff6dc', '#ffe0a0cc') +
    hill(262, 20, 0.007, 1, '#eec39c') +
    hill(290, 26, 0.0055, 3.6, '#e3a97d') +
    `<g class="sail">${[0, 1, 2, 3].map((i) => camel(330 + i * 92, 316 - i * 2, 0.95, ['#b8433a', '#1f7a78', '#d9a441', '#6a4a86'][i] as string, i)).join('')}</g>` +
    hill(328, 16, 0.008, 0.6, '#d58f62') +
    `<path d="M110 392q110 -30 250 0q-120 26 -250 0z" fill="#5fb0b4"/>${repeat(3, (i) => `<ellipse class="ring" ${time(5 + i, i * 2)} cx="${190 + i * 45}" cy="${390 + i * 2}" rx="24" ry="5" fill="none" stroke="#e6f6f2" stroke-width="1.6"/>`)}` +
    palm(150, 396, 0.95, '#3f6b4a', 2) +
    palm(205, 386, 0.7, '#4d7d56', 5) +
    hill(398, 13, 0.0065, 4.4, '#c47a4e') +
    `<g fill="none" stroke="#fff3dc" stroke-width="2" stroke-linecap="round">${repeat(6, (i) => `<path class="gust" ${time(9 + i, i * 2.3)} d="M${120 + i * 170} ${330 + ((i * 37) % 90)}q50 -9 100 0t90 -3"/>`)}</g>` +
    hill(430, 9, 0.009, 2, '#a9623c'),
} satisfies SceneArt;
