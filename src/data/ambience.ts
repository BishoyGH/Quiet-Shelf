// What moves in front of the scene in a large arch: stars at night, clouds outside, candlelight indoors
// (`ambienceOf` in scenes.ts chooses). Styles: covers.css. It rests while it is off screen.
import type { ambienceOf } from './scenes';

const between = (from: number, to: number) => (from + Math.random() * (to - from)).toFixed(1);
const repeat = (times: number, draw: (i: number) => string) =>
  Array.from({ length: times }, (_, i) => draw(i)).join('');

const watch = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) target.classList.toggle('still', !isIntersecting);
});

/** Puts the moving layer into `art`, in place of an earlier one. */
export function addAmbience(art: Element, kind: ReturnType<typeof ambienceOf>) {
  art.querySelector('.am')?.remove();
  const layer = document.createElement('span');
  layer.className = 'am still';
  const clouds = repeat(
    3,
    (i) =>
      `<s style="top:${between(16 + i * 9, 21 + i * 9)}%;width:${between(46, 80)}%;animation-delay:-${between(0, 50)}s;animation-duration:${between(46, 72)}s"></s>`,
  );
  const stars = () =>
    repeat(
      11,
      () =>
        `<i style="left:${between(22, 78)}%;top:${between(5, 29)}%;scale:${between(0.5, 1.2)};animation-delay:-${between(0, 6)}s;animation-duration:${between(3, 7)}s"></i>`,
    );
  layer.innerHTML = kind === 'light' ? '<u></u>' : kind === 'stars' ? stars() + clouds : clouds;
  art.append(layer);
  watch.observe(layer);
}
