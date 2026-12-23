// The drawn covers in public/images/covers/, made by scripts/covers.ts.
export const COVERS = [
  { name: 'tall', width: 480, height: 650 },
  { name: 'wide', width: 640, height: 400 },
] as const;
export type CoverShape = (typeof COVERS)[number]['name'];

export const coverPath = (slug: string, shape: CoverShape = 'tall') =>
  `/images/covers/${slug}${shape === 'wide' ? '-wide' : ''}.webp`;
