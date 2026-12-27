// The moving covers: few layers, and the motions that the scenes are about are kept.
import { expect, test } from 'bun:test';
import { createCanvas } from '@napi-rs/canvas';
import { dumpedWorks } from '../scripts/covers';
import { draw } from '../src/covers/draw';
import { readPlan, writePlan } from '../src/covers/plan';
import { type Canvas2D, join, type Layer, layered } from '../src/covers/stack';
import { KINDS } from '../src/data/scenes';

// Every work, and the scenes that no work has yet
const works = dumpedWorks();
for (const kind of KINDS)
  if (!works.some((w) => w.kind === kind)) works.push({ slug: kind, kind, colours: 'ice', russian: false });
const canvases = (layers: Layer[]) => layers.flatMap((l) => [l.c, l.light]).filter(Boolean).length;
// Joining draws on the layers, so each limit needs them new
const layersOf = (plan: (typeof works)[number]) => {
  const stack = layered(() => createCanvas(24, 33).getContext('2d') as unknown as Canvas2D);
  draw(plan, 24, 33, stack);
  return stack.layers();
};

const ALWAYS = [
  'beam',
  'blink',
  'bob',
  'fall',
  'flame',
  'petals',
  'rain',
  'rise',
  'smoke',
  'ride',
  'spin',
  'swim',
  'swing',
  'tail',
  'water',
];

const INDOORS = 'candle cave clock corridor library mirror samovar stage under violin'.split(' ');

for (const most of [6, 8])
  test(`a cover of ${most} layers keeps the motions that it is about`, () => {
    for (const plan of works) {
      const layers = layersOf(plan);
      const joined = join(layers, most);
      expect(canvases(joined), plan.slug).toBeLessThanOrEqual(most);
      const kept = new Set<string>(joined.map((l) => l.motion));
      const lost = layers.map((l) => l.motion as string).filter((m) => ALWAYS.includes(m) && !kept.has(m));
      expect(lost, plan.slug).toEqual([]);
    }
  }, 30_000); // every cover is drawn

test('an indoor scene leaves out the sky that its wall hides', () => {
  for (const plan of works.filter((w) => INDOORS.includes(w.kind)))
    expect(
      layersOf(plan).some((l) => l.motion === 'drift' || l.motion === 'birds'),
      plan.slug,
    ).toBe(false);
});

test('a plan is the same after it was written into the page', () => {
  for (const plan of works) expect(readPlan(plan.slug, writePlan(plan))).toEqual(plan);
  expect(works.every((w) => KINDS.includes(w.kind))).toBe(true);
});
