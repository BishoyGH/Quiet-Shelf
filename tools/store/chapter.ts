// A chapter file: title, order and reader note between two lines of ---, then the text.
import { normalise } from './hash';

type Chapter = { title: string; position: number; note: string | null; body: string };

// Quoted when the plain words would mean something else to a reader of YAML.
const plain = (value: string) =>
  /^[\p{L}\p{N}«(…][^\n\r\t\u0085\u2028\u2029]*$/u.test(value) && !/: |:$| #|\s$/.test(value);
// JSON leaves some characters as they are that end a line for other programs.
const quoted = (value: string) =>
  JSON.stringify(value).replace(/[\u0085\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const line = (name: string, value: string) => `${name}: ${plain(value) ? value : quoted(value)}\n`;

export const chapterText = (c: Chapter) =>
  `---\n${line('title', c.title)}order: ${c.position}\n${c.note === null ? '' : line('note', c.note)}---\n\n${normalise(c.body)}`;

export function parseChapter(file: string): Chapter {
  const text = normalise(file).replace(/^\uFEFF/, '');
  const [head, fields] = text.match(/^---\n([\s\S]*?)\n---\n\n?/) ?? [];
  if (head === undefined) throw new Error('must start with its title and order between two lines of ---');
  const found = new Map<string, string>();
  for (const one of fields!.split('\n')) {
    const [, name, value] = one.match(/^(title|order|note): *([^\n]*?) *$/) ?? [];
    if (!name || found.has(name)) throw new Error(`has a line that is not a title, order or note: ${one}`);
    found.set(name, value!.startsWith('"') ? JSON.parse(value!) : value!);
  }
  const title = found.get('title');
  const position = Number(found.get('order'));
  if (!title) throw new Error('has no title');
  if (!Number.isInteger(position) || position < 1) throw new Error('needs an order, a whole number from 1');
  const body = text.slice(head.length);
  if (!body.trim()) throw new Error('has no text');
  return { title, position, note: found.get('note') || null, body };
}
