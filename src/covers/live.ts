// Draws a cover again in the browser, one transparent canvas for each layer, so that its parts can move (live.css).
// The still picture stays underneath. watch.ts decides which covers get this.
import { COVERS } from '../data/covers';
import { draw, grain } from './draw';
import type { CoverPlan } from './plan';
import { type Canvas2D, join, layered } from './stack';

/** Motions that go on and on: a second copy follows the first. */
const ENDLESS = new Set(['fall', 'petals', 'rain', 'rise', 'water']);

const canvasOf = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  return canvas.getContext('2d')!;
};

let paper: HTMLCanvasElement | undefined;
function grained() {
  if (paper) return paper;
  const c = canvasOf(160, 160);
  const dots = c.createImageData(160, 160);
  grain(160, dots.data);
  c.putImageData(dots, 0, 0);
  paper = c.canvas;
  return paper;
}
function addGrain(c: Canvas2D) {
  c.globalAlpha = 0.7;
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = c.createPattern(grained(), 'repeat')!;
  c.fillRect(0, 0, 640, 650);
}

const span = (name: string) => {
  const el = document.createElement('span');
  el.className = name;
  return el;
};

/** Puts the moving cover over the picture in `art`. It has at most `most` layers. */
export function raise(art: HTMLElement, plan: CoverPlan, most = 8) {
  const img = art.querySelector('img')!;
  const { width, height } = COVERS.find((c) => c.width === Number(img.getAttribute('width')))!;
  const size = Math.max(img.offsetWidth / width, img.offsetHeight / height);
  const sharp = Math.min(1.6, size * Math.min(devicePixelRatio, 1.5));
  const stack = layered(() => {
    const c = canvasOf(width * sharp, height * sharp);
    c.scale(sharp, sharp);
    return c;
  });
  draw(plan, width, height, stack);

  const stage = span('stage');
  stage.style.cssText = `width:${width * size}px;height:${height * size}px`;
  for (const [i, layer] of join(stack.layers(), most).entries()) {
    const outer = span('layer');
    const inner = span(layer.motion && `moves ${layer.motion}`);
    outer.dataset.name = layer.name;
    outer.style.setProperty('--d', String(layer.depth));
    inner.style.setProperty('--n', String(i));
    if (layer.clip) outer.style.clipPath = `inset(${layer.clip.map((v) => `${v * 100}%`).join(' ')})`;
    if (layer.pivot) inner.style.transformOrigin = layer.pivot.map((v) => `${v * 100}%`).join(' ');
    if (layer.c) {
      addGrain(layer.c);
      inner.append(layer.c.canvas);
      if (ENDLESS.has(layer.motion)) {
        const next = canvasOf(width * sharp, height * sharp);
        next.drawImage(layer.c.canvas, 0, 0);
        next.canvas.className = 'next';
        inner.append(next.canvas);
      }
    }
    if (layer.light) {
      layer.light.canvas.className = 'lit';
      inner.append(layer.light.canvas);
    }
    outer.append(inner);
    stage.append(outer);
  }
  lower(art);
  img.after(stage);
  requestAnimationFrame(() => stage.classList.add('up'));
}

/** Only the still picture again. The canvases give their memory back at once. */
export function lower(art: HTMLElement) {
  const stage = art.querySelector('.stage');
  for (const canvas of stage?.querySelectorAll('canvas') ?? []) canvas.width = 0;
  stage?.remove();
}
