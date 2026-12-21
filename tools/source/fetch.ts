// Downloads a source text and cleans it into paragraphs separated by one blank line.
import { normalise } from '../db/hash';

export type Fetcher = (url: string) => Promise<{ body: string; type: string }>;

export const fetchUrl: Fetcher = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': 'QuietShelf-source-fetch/1.0' } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}.`);
  const type = res.headers.get('content-type') ?? '';
  if (/pdf/i.test(type) || /\.pdf($|\?)/i.test(url))
    throw new Error(`${url} is a PDF. Save its text by hand into data/sources/ instead.`);
  return { body: await res.text(), type };
};

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  laquo: '«',
  raquo: '»',
  mdash: '—',
  ndash: '–',
  hellip: '…',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1));
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
    }
    return ENTITIES[e.toLowerCase()] ?? all;
  });
}

export function htmlToText(html: string): string {
  const text = html
    .replace(/<(script|style|sup|noscript)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(
      /<(?:div|span)[^>]*class="[^"]*\b(?:noprint|mw-editsection|ws-noexport|toc)\b[^"]*"[^>]*>[\s\S]*?<\/(?:div|span)>/gi,
      '',
    )
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|h[1-6]|li|tr|blockquote|pre)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');
  return decodeEntities(text);
}

// Paragraphs: blank-line separated, lines inside one joined, whitespace collapsed.
export function toParagraphs(text: string): string[] {
  return normalise(text)
    .replace(/\u00a0/g, ' ')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

export function stripGutenberg(text: string): string {
  const start = /\*\*\* ?START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\n/i.exec(text);
  const end = /\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG/i.exec(text);
  const from = start ? start.index + start[0].length : 0;
  return text.slice(from, end && end.index > from ? end.index : undefined);
}

export type Kind = 'gutenberg' | 'wikisource' | 'html';

export function plan(url: string): { kind: Kind; fetchFrom: string } {
  const u = new URL(url);
  const book = /^\/(?:ebooks|cache\/epub)\/(\d+)/.exec(u.pathname);
  if (/(^|\.)gutenberg\.org$/.test(u.hostname) && book)
    return { kind: 'gutenberg', fetchFrom: `https://www.gutenberg.org/cache/epub/${book[1]}/pg${book[1]}.txt` };
  const wiki = /^([a-z-]+)\.wikisource\.org$/.exec(u.hostname);
  if (wiki && u.pathname.startsWith('/wiki/')) {
    const page = decodeURIComponent(u.pathname.slice(6));
    const api = new URL(`https://${u.hostname}/w/api.php`);
    for (const [k, v] of Object.entries({
      action: 'parse',
      page,
      prop: 'text',
      format: 'json',
      redirects: '1',
      formatversion: '2',
    }))
      api.searchParams.set(k, v);
    return { kind: 'wikisource', fetchFrom: api.href };
  }
  return { kind: 'html', fetchFrom: url };
}

export async function fetchSource(url: string, get: Fetcher = fetchUrl): Promise<string[]> {
  const { kind, fetchFrom } = plan(url);
  const { body, type } = await get(fetchFrom);
  let paragraphs: string[];
  if (kind === 'gutenberg') paragraphs = toParagraphs(stripGutenberg(body));
  else if (kind === 'wikisource') {
    const html = (JSON.parse(body) as { parse?: { text?: string } }).parse?.text;
    if (!html) throw new Error(`${url} has no page text (does the page exist?).`);
    paragraphs = toParagraphs(htmlToText(html));
  } else paragraphs = toParagraphs(/html/i.test(type) || /<html|<body|<p[ >]/i.test(body) ? htmlToText(body) : body);
  if (!paragraphs.length) throw new Error(`${url} gave no text.`);
  return paragraphs;
}
