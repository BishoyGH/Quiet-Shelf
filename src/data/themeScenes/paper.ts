import { fireflies, gradient, halo, repeat, type SceneArt, sky, time, W } from './parts';

export default {
  focus: 600,
  draw: (id) =>
    sky(id, '#ecd9b3', '#e3c998') +
    `<defs>${gradient(`${id}w`, '#f8dfa6', '#f2bd7e')}${halo(`${id}c`, '#ffe9a8')}</defs><g transform="translate(0 42)"><path d="M170 330V170a90 90 0 0 1 180 0v160z" fill="url(#${id}w)" stroke="#8a6238" stroke-width="9"/><circle class="glow" cx="285" cy="190" r="40" fill="#fff3c9"/><path d="M260 82v248M170 210h180" stroke="#8a6238" stroke-width="6"/></g><path d="M130 80q34 140 -6 275h70q14 -150 -22 -275z" class="sway" ${time(11)} fill="#b9744a" opacity=".85"/><rect y="350" width="${W}" height="110" fill="#7c5231"/><rect y="350" width="${W}" height="9" fill="#9a6a42"/>` +
    `<g><rect x="500" y="324" width="215" height="26" rx="4" fill="#355e53"/><rect x="514" y="300" width="190" height="24" rx="4" fill="#a4473c"/><rect x="508" y="278" width="200" height="22" rx="4" fill="#c79a45"/><path d="M520 324v26M694 324v26M530 300v24M526 278v22" stroke="#fff5" stroke-width="4"/></g>` +
    `<g class="breathe"><path d="M528 278q-6 -62 62 -66q88 -4 98 66z" fill="#51433a"/><path d="M530 278q-20 -30 2 -52l4 -20 15 12q10 -3 18 0l14 -12 4 22q12 26 -12 48z" fill="#5f5046"/><path d="M541 246q6 5 11 0M563 246q6 5 11 0" stroke="#e8d3ae" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M555 255h6l-3 4z" fill="#d99a8c"/></g><path class="tail" d="M680 272q46 4 40 44q-3 18 -16 16q10 -34 -26 -44z" fill="#51433a"/>` +
    `<path d="M800 308h66v22q0 20 -20 20h-26q-20 0 -20 -20z" fill="#f7ecd2"/><path d="M866 314q24 0 18 16q-5 10 -20 8" fill="none" stroke="#f7ecd2" stroke-width="7"/><ellipse cx="833" cy="309" rx="30" ry="5" fill="#8f4a22"/>` +
    repeat(
      3,
      (i) =>
        `<path class="steam" ${time(6, i * 2)} d="M${818 + i * 14} 296q-12 -18 0 -34t0 -34" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/>`,
    ) +
    `<circle class="glow" ${time(3)} cx="425" cy="272" r="105" fill="url(#${id}c)"/><rect x="412" y="296" width="26" height="54" rx="4" fill="#fbf1d8"/><path class="flame" d="M425 246q15 24 0 46q-15 -20 0 -46z" fill="#f29a38"/><path class="flame" d="M425 264q7 14 0 27q-7 -12 0 -27z" fill="#fff0b0"/>` +
    fireflies(id, 16, 'paper lights', '#fff8da', 90, 220),
} satisfies SceneArt;
