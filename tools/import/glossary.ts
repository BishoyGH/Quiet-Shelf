// glossary.md: table rows become glossary entries, everything else is kept as a style note.

export interface Section {
  heading: string | null; // null: before the first ## heading
  level: number;
  rows: { english: string; arabic: string; notes: string | null }[];
  prose: string;
  bad: string[]; // table lines that could not be read
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replaceAll('\\|', '|'));
const isRule = (line: string | undefined) => !!line && /^\s*\|[\s:|-]+\|\s*$/.test(line);

export function parseGlossary(source: string): Section[] {
  const lines = source.split('\n');
  let section: Section = { heading: null, level: 1, rows: [], prose: '', bad: [] };
  const sections = [section];
  let inTable = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const heading = line.match(/^(#{2,6})\s+(.*)$/);
    if (heading) {
      section = { heading: heading[2]!.trim(), level: heading[1]!.length, rows: [], prose: '', bad: [] };
      sections.push(section);
      inTable = false;
    } else if (line.startsWith('|')) {
      if (isRule(line)) continue;
      if (isRule(lines[i + 1])) {
        inTable = true; // the header row
        continue;
      }
      const [english, arabic, ...rest] = cells(line);
      if (inTable && english && arabic)
        section.rows.push({ english, arabic, notes: rest.filter(Boolean).join(' | ') || null });
      else section.bad.push(line);
    } else {
      inTable = false;
      if (!line.startsWith('# ')) section.prose += line + '\n';
    }
  }
  for (const s of sections) s.prose = s.prose.trim();
  return sections;
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\p{M}*_"«»']/gu, '')
    .replace(/[’]/g, '')
    .replace(/^(the|a|an) /, '')
    .trim();

// The works a heading names: whole pieces between punctuation must equal a title.
export function headingWorks(heading: string, works: { slug: string; title: string; original: string }[]): string[] {
  // "and" both joins two titles and sits inside one, so try it both ways.
  const parts = heading.split(/[/(),،;:.]/);
  const pieces = new Set(
    [...parts, ...parts.flatMap((p) => p.split(' and '))].map((p) => fold(p.trim())).filter(Boolean),
  );
  return works
    .filter((w) => [w.title, w.original, ...w.original.split(' / ')].some((t) => pieces.has(fold(t))))
    .map((w) => w.slug);
}
