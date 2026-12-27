export const LIT = '#ffd57a'; // a lit window

const channels = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const to = channels(b);
  const mixed = channels(a).map((v, i) => Math.round(v + ((to[i] ?? 0) - v) * t));
  return '#' + mixed.map((v) => v.toString(16).padStart(2, '0')).join('');
};
export const al = (c: string, alpha: number) => `rgba(${channels(c)},${alpha})`;
