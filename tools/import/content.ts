// The text files: frontmatter, body and the illustrations inside it.
import { normalise } from '../db/hash';

export function parseText(source: string) {
  const match = normalise(source.replace(/^\uFEFF/, '')).match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) throw new Error('no frontmatter');
  const data = Bun.YAML.parse(match[1]!) as { title?: string; order?: number; note?: string };
  if (!data.title) throw new Error('no title');
  const body = match.input!.slice(match[0].length).replace(/^\n+/, '');
  return { title: data.title, order: data.order, note: data.note ?? null, body };
}

const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

export function parseImages(body: string) {
  const found: { file: string; alt: string; caption: string | null }[] = [];
  // A figure with its caption, or a bare <img>.
  for (const [block] of body.matchAll(/<figure[\s\S]*?<\/figure>|<img\b[^>]*>/g)) {
    const caption = block.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/)?.[1]?.trim() || null;
    for (const [tag] of block.matchAll(/<img\b[^>]*>/g)) {
      const src = attribute(tag, 'src');
      if (src) found.push({ file: src.split('/').pop()!, alt: attribute(tag, 'alt') ?? '', caption });
    }
  }
  return found;
}
