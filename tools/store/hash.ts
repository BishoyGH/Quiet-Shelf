import { createHash } from 'node:crypto';

export const normalise = (text: string) => text.replace(/\r\n?/g, '\n');
// SHA-256 of the text after normalising line endings.
export const hashText = (text: string) => createHash('sha256').update(normalise(text), 'utf8').digest('hex');
// Everything of a chapter that a reader sees: what a review or an approval is about.
export const contentHash = (c: { title: string; note: string | null; body: string }) =>
  hashText(JSON.stringify([c.title, c.note ?? '', normalise(c.body)]));
