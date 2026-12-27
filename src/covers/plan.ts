import type { SceneKind } from '../data/scenes';
import type { PaletteName } from './palettes';

/** All that the drawing needs to know of a work. The slug is the seed of its random numbers. */
export type CoverPlan = { slug: string; kind: SceneKind; colours: PaletteName; russian: boolean };

/** The plan as the pages carry it (data-cover); the slug is in the address of the picture. */
export const writePlan = ({ kind, colours, russian }: CoverPlan) => `${kind} ${colours}${russian ? ' ru' : ''}`;
export function readPlan(slug: string, text: string): CoverPlan {
  const [kind, colours, russian] = text.split(' ');
  return { slug, kind: kind as SceneKind, colours: colours as PaletteName, russian: russian === 'ru' };
}
