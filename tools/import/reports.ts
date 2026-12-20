// The old revision reports: one note per ## section, and their open points.

const OPEN = /doubtful|still open|left open|weak spot|known risk|judge?ment call|left as is|not done|checks to do/i;

export function parseReport(source: string) {
  const sections: { heading: string; text: string }[] = [];
  let heading = source.match(/^# (.*)$/m)?.[1]?.trim() ?? '';
  let lines: string[] = [];
  const close = () => {
    const text = lines.join('\n').replace(/^---$/gm, '').trim();
    if (text) sections.push({ heading, text });
    lines = [];
  };
  for (const line of source.split('\n')) {
    const next = line.match(/^## (.*)$/);
    if (next) {
      close();
      heading = next[1]!.trim();
    } else if (!line.startsWith('# ')) lines.push(line);
  }
  close();
  return sections;
}

// List items under a heading (or a bold lead-in) that says they are still open.
export function openPoints(source: string) {
  const points: { heading: string; text: string }[] = [];
  let heading: string | null = null; // the open section we are in
  let item: string[] = [];
  let plain: string[] = [];
  let listed = false;
  let depth = 0; // heading level of the open section; a bold lead-in counts as 7
  const flushItem = () => {
    if (heading && item.length) points.push({ heading, text: item.join('\n').trim() });
    item = [];
  };
  const close = () => {
    flushItem();
    const text = plain.join('\n').trim();
    if (heading && !listed && text) points.push({ heading, text });
    heading = null;
    plain = [];
    listed = false;
  };
  for (const line of source.split('\n')) {
    const hashes = line.match(/^(#{1,6})\s+(.*)$/);
    const title = hashes?.[2] ?? line.match(/^\*\*(.+?)\*\*/)?.[1];
    if (title !== undefined) {
      const level = hashes ? hashes[1]!.length : 7;
      // A subheading or lead-in inside an open section belongs to it.
      if (heading && level > depth) {
        flushItem();
        const rest = hashes ? '' : line.replace(/^\*\*.+?\*\*:?/, '').trim();
        if (rest) plain.push(rest);
        continue;
      }
      close();
      if (!OPEN.test(title)) continue;
      depth = level;
      heading = title.replace(/[.:]$/, '').trim();
      // "**Left open.** text" carries its point on the same line.
      const rest = line.startsWith('**') ? line.replace(/^\*\*.+?\*\*:?/, '').trim() : '';
      if (rest) plain.push(rest);
      continue;
    }
    if (!heading) continue;
    const start = line.match(/^(?:[-*]|\d+\.)\s+(.*)$/);
    if (start) {
      flushItem();
      listed = true;
      item = [start[1]!];
    } else if (item.length && /^\s+\S/.test(line)) item.push(line);
    else {
      flushItem();
      if (line !== '---') plain.push(line);
    }
  }
  close();
  return points;
}

// Report file → the works whose backlog row in TASKS.md links to it.
export function backlogLinks(tasks: string) {
  const links = new Map<string, string[]>();
  for (const line of tasks.split('\n')) {
    const slug = line.match(/^\| `([a-z0-9-]+)` \|/)?.[1];
    if (!slug) continue;
    for (const [, file] of line.matchAll(/\((docs\/revision-[a-z0-9-]+\.md)\)/g))
      links.set(file!, [...(links.get(file!) ?? []), slug]);
  }
  return links;
}
