// Reading-time label for a chapter or story, from its Markdown text.
// Same pace as the library's length labels (180 words a minute, quiet Arabic reading).
const WPM = 180;

export function readingMinutes(body: string | undefined): number {
  const words = ((body ?? '').match(/\S+/g) || []).length;
  return Math.max(1, Math.round(words / WPM));
}

export function readingLabel(body: string | undefined): string {
  const m = readingMinutes(body);
  if (m >= 60) {
    const h = Math.round(m / 60);
    return h === 1
      ? 'زمن القراءة: نحو ساعة'
      : h === 2
        ? 'زمن القراءة: نحو ساعتين'
        : h <= 10
          ? `زمن القراءة: نحو ${h} ساعات`
          : `زمن القراءة: نحو ${h} ساعة`;
  }
  const n = m === 1 ? 'دقيقة واحدة' : m === 2 ? 'دقيقتان' : m <= 10 ? `${m} دقائق` : `${m} دقيقة`;
  return `زمن القراءة: ${n}`;
}
