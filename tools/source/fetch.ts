// Downloads a source text and cleans it into paragraphs separated by one blank line.
import { readFileSync } from 'node:fs';
import { normalise } from '../store/hash';

export type Fetcher = (url: string) => Promise<{ body: string; type: string }>;

// Pages are decoded with the charset the server or the page declares (old Russian sites use windows-1251 or KOI8-R).
export function declaredCharset(type: string, head: string): string {
  const fromType = /charset=["']?([\w-]+)/i.exec(type)?.[1];
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  return (fromType ?? fromMeta ?? 'utf-8').toLowerCase();
}

export function decodeBody(bytes: Uint8Array, type: string): string {
  const charset = declaredCharset(type, new TextDecoder('latin1').decode(bytes.slice(0, 2048)));
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

export const fetchUrl: Fetcher = async (url) => {
  let res: Response | undefined;
  // Wikisource answers 429 when pages are asked for quickly: wait and try again.
  for (let attempt = 0; attempt < 5; attempt++) {
    res = await fetch(url, { headers: { 'User-Agent': 'QuietShelf-source-fetch/1.0' } });
    if (res.status !== 429) break;
    await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
  }
  if (!res?.ok) throw new Error(`${url} answered ${res?.status}.`);
  const type = res.headers.get('content-type') ?? '';
  if (/pdf/i.test(type) || /\.pdf($|\?)/i.test(url))
    throw new Error(
      `${url} is a PDF. Save its text by hand into data/sources/<slug>/<role>.txt, then run \`qs source record <slug>\`.`,
    );
  return { body: decodeBody(new Uint8Array(await res.arrayBuffer()), type), type };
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
  bull: '•',
  deg: '°',
  prime: '′',
  times: '×',
  eacute: 'é',
  egrave: 'è',
  agrave: 'à',
  acirc: 'â',
  ecirc: 'ê',
  icirc: 'î',
  ccedil: 'ç',
  euml: 'ë',
  iuml: 'ï',
  ouml: 'ö',
  uuml: 'ü',
  auml: 'ä',
  ldquo: '“',
  rdquo: '”',
  bdquo: '„',
  lsquo: '‘',
  rsquo: '’',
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
  // The page number of the printed book. A paragraph that goes on after it is one paragraph (rvb.ru, feb-web.ru).
  const PAGE = String.raw`<(div|span)\s[^>]*class=["']?page\b[^>]*>\s*\d+\s*</\1>`;
  let page = html
    .replace(
      new RegExp(
        String.raw`(?:</p>)?\s*(?:<p>\s*)?${PAGE}\s*(?:</p>)?\s*<p\s[^>]*class=["']?(?:text-continuation|text0)\b[^>]*>`,
        'gi',
      ),
      ' ',
    )
    .replace(new RegExp(PAGE, 'gi'), '')
    // The links beside each paragraph, and the page numbers, of tekster.kb.dk.
    .replace(/<span class="symbol[^"]*"[^>]*>[^<]*<\/span>|<small>\d+<\/small>/gi, '');
  // Old pages open a paragraph and never close it.
  const count = (tag: RegExp) => page.match(tag)?.length ?? 0;
  if (count(/<p\b/gi) > 2 * count(/<\/p>/gi)) page = page.replace(/<p\b/gi, '\n\n<p');
  const text = page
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

// A stored source text. Windows PowerShell 5.1 starts a UTF-8 file with a byte order mark, which is not text.
export const readSource = (file: string) => normalise(readFileSync(file, 'utf8')).replace(/^\uFEFF/, '');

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
      prop: 'text|links',
      format: 'json',
      redirects: '1',
      formatversion: '2',
    }))
      api.searchParams.set(k, v);
    return { kind: 'wikisource', fetchFrom: api.href };
  }
  return { kind: 'html', fetchFrom: url };
}

async function wikiPage(body: string, url: string): Promise<{ html: string; links: string[] }> {
  const parse = (JSON.parse(body) as { parse?: { text?: string; links?: { title: string }[] } }).parse;
  if (!parse?.text) throw new Error(`${url} has no page text (does the page exist?).`);
  return { html: parse.text, links: (parse.links ?? []).map((l) => l.title) };
}

// The parts of one text each repeat the menus of the site above and below it. The text is the longest stretch between
// them. A line that all parts have can also be speech («— Да.»), so only two in a row count as a menu.
// (Such a line right beside a menu is still lost.)
export function withoutMenus(pages: string[][]): string[][] {
  const [, ...parts] = pages; // the first page can be only a contents page
  const everywhere = new Set(parts[0]?.filter((p) => parts.every((page) => page.includes(p))));
  const chars = (ps: string[]) => ps.reduce((n, p) => n + p.length, 0);
  return pages.map((page) => {
    const menu = (i: number) => i >= 0 && i < page.length && everywhere.has(page[i]);
    let run: string[] = [];
    let longest = run;
    page.forEach((p, i) => {
      if (menu(i) && (menu(i - 1) || menu(i + 1))) run = [];
      else run.push(p);
      if (chars(run) > chars(longest)) longest = run;
    });
    return longest;
  });
}

export async function fetchSource(url: string, get: Fetcher = fetchUrl): Promise<string[]> {
  const { kind, fetchFrom } = plan(url);
  const { body, type } = await get(fetchFrom);
  let paragraphs: string[];
  if (kind === 'gutenberg') paragraphs = toParagraphs(stripGutenberg(body));
  else if (kind === 'wikisource') {
    const first = await wikiPage(body, url);
    const wiki = new URL(fetchFrom);
    const page = (wiki.searchParams.get('page') ?? '').replace(/_/g, ' ');
    // A work split into chapter subpages has only a contents page: read the subpages in order.
    // The API lists links alphabetically: put them in the order the contents page shows them.
    const shown = [...first.html.matchAll(/href="\/wiki\/([^"#?]+)/g)].map((m) =>
      decodeURIComponent(m[1] ?? '').replace(/_/g, ' '),
    );
    const order = (t: string) => {
      const i = shown.indexOf(t);
      return i < 0 ? Number.MAX_SAFE_INTEGER : i;
    };
    let subs = [...new Set(first.links.filter((t) => t.startsWith(`${page}/`)))].sort((x, y) => order(x) - order(y));
    // Some works have a page with the whole text: use it alone.
    const whole = subs.find((t) => /\/(?:texte (?:entier|intégral)|полный текст|full text)$/i.test(t));
    if (whole) subs = [whole];
    const htmls = [first.html];
    if (subs.length) {
      htmls.length = 0;
      for (const sub of subs) {
        wiki.searchParams.set('page', sub);
        htmls.push((await wikiPage((await get(wiki.href)).body, sub)).html);
      }
    }
    paragraphs = toParagraphs(htmlToText(htmls.join('\n\n')));
  } else {
    let page = body;
    let base = fetchFrom;
    // A frameset (feb-web.ru) holds the text in its "doctext" frame.
    const frame =
      /<frame[^>]+name=["']?doctext["']?[^>]*>/i.exec(page)?.[0] ??
      /<frame[^>]+src=["']([^"']+)["'][^>]+name=["']?doctext/i.exec(page)?.[0];
    const frameSrc = frame && /src=["']?([^"'\s>]+)/i.exec(frame)?.[1];
    if (frameSrc) {
      base = new URL(frameSrc, fetchFrom).href;
      page = (await get(base)).body;
    }
    // A text split into numbered parts (rvb.ru: 0280.htm, 0280-01.htm, ...) is read part by part.
    const stem = /([^/]+)\.htm$/i.exec(new URL(base).pathname)?.[1];
    const parts = stem
      ? [...new Set([...page.matchAll(/href=["']([^"'#]*?)["']/gi)].map((m) => m[1] ?? ''))].filter((h) =>
          new RegExp(`^(?:\\./)?${stem}-\\d+\\.htm$`, 'i').test(h),
        )
      : [];
    const texts = [page];
    for (const part of parts) texts.push((await get(new URL(part, base).href)).body);
    const pages = texts.map((t) =>
      toParagraphs(/html/i.test(type) || /<html|<body|<p[ >]/i.test(t) ? htmlToText(t) : t),
    );
    paragraphs = (parts.length > 1 ? withoutMenus(pages) : pages).flat();
  }
  if (!paragraphs.length) throw new Error(`${url} gave no text.`);
  return paragraphs;
}
