// Every work has its drawn covers, and the drawing stays repeatable.
import { expect, test } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { dumpedWorks } from '../scripts/covers';
import { drawCover } from '../scripts/covers/draw';
import { COVERS, coverPath } from '../src/data/covers';
import { sceneOf } from '../src/data/scenes';

const works = dumpedWorks();
const expected = works.flatMap((w) => COVERS.map((c) => coverPath(w.slug, c.name)));

test('every work has a tall and a wide cover (bun run covers)', () => {
  expect(expected.filter((path) => !existsSync(`public${path}`))).toEqual([]);
});

test('no cover is left of a work that is gone', () => {
  const known = new Set(expected);
  expect(readdirSync('public/images/covers').filter((f) => !known.has(`/images/covers/${f}`))).toEqual([]);
});

test('covers have the sizes that the pages declare', async () => {
  const slug = works[0]?.slug ?? '';
  for (const { name, width, height } of COVERS)
    expect(await sharp(`public${coverPath(slug, name)}`).metadata()).toMatchObject({ width, height });
});

test('every kind of scene draws, and the same work always gives the same picture', () => {
  const one = [...new Map(works.map((w) => [sceneOf(w), w])).values()];
  for (const w of one)
    expect(
      drawCover(w, 48, 65)
        .data()
        .equals(drawCover(w, 48, 65).data()),
    ).toBe(true);
});
