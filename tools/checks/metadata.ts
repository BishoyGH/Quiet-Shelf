import type { Check, Finding } from './types';

export const metadata: Check = {
  name: 'metadata',
  version: 1,
  run({ work, chapter, sources, images, linkStatus, allow }) {
    const out: Finding[] = [];
    const fail = (message: string, value?: string) => out.push({ result: 'fail', message, ...(value && { value }) });
    for (const f of ['title', 'original', 'byline', 'bylineOriginal', 'year', 'blurb'] as const)
      if (!work[f]?.trim()) fail(`The work has no ${f}.`);
    if (!chapter.title.trim()) fail('The chapter has no title.');
    if (!sources.length) fail('The work has no source.');
    for (const s of sources) {
      if (!/^https?:\/\//.test(s.url)) fail(`The ${s.role} source address is not a link: ${s.url}`);
      else if (linkStatus.get(s.url) === 'dead' && !allow('metadata', s.url))
        fail(`The ${s.role} source link is dead: ${s.url}`, s.url);
    }
    for (const s of sources)
      if (!s.edition || !s.rights)
        out.push({ result: 'warn', message: `The ${s.role} source has no edition or rights note.` });
    const alts = new Map(images.map((i) => [i.file, i.alt]));
    for (const m of chapter.body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g))
      if (!m[1].trim() && !alts.get(m[2].split('/').pop() ?? '')?.trim()) fail(`Image ${m[2]} has no alt text.`);
    for (const m of chapter.body.matchAll(/<img\b[^>]*>/gi))
      if (!/\balt\s*=\s*["'][^"']+["']/i.test(m[0])) fail(`An <img> has no alt text: ${m[0].slice(0, 60)}`);
    for (const m of chapter.body.matchAll(/<figure\b[\s\S]*?<\/figure>/gi))
      if (!/<img\b/i.test(m[0])) fail('A <figure> has no image.');
    return out;
  },
};
