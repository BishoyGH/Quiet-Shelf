// Client-side reading progress, read from the qs-* keys the reading pages write.
export const lsGet = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
export function lsJson<T>(k: string, fallback: T): T {
  try {
    return (JSON.parse(lsGet(k) || 'null') as T) ?? fallback;
  } catch {
    return fallback;
  }
}
export const readMap = () => lsJson<Record<string, number>>('qs-read', {});
export const pos = (url: string) => parseFloat(lsGet('qs-pos:' + url) || '0') || 0;
export const countRead = (chapters: string[], read: Record<string, number>) => chapters.filter((u) => read[u]).length;

export function workStatus(chapters: string[], read: Record<string, number>) {
  const n = countRead(chapters, read);
  if (n === chapters.length) return 'done';
  return n > 0 || chapters.some((u) => pos(u) > 0.01) ? 'reading' : 'new';
}

// Share of the work read: by chapters, or by scroll position for a single page.
export function fraction(chapters: string[], read: Record<string, number>) {
  if (chapters.length > 1) return countRead(chapters, read) / chapters.length;
  return read[chapters[0]] ? 1 : pos(chapters[0]);
}

// The chapter to reopen: the last one opened, or the next unread one if that was finished.
export function resumeUrl(chapters: string[], read: Record<string, number>, lastOpened?: string) {
  const i = lastOpened ? chapters.indexOf(lastOpened) : -1;
  if (i >= 0 && !read[chapters[i]]) return chapters[i];
  return chapters.slice(i + 1).find((u) => !read[u]) ?? chapters.find((u) => !read[u]) ?? chapters[0];
}

/** The works the reader has opened, the latest first, with the page to go on from. */
export function startedWorks<T extends { chapters: string[] }>(works: T[]) {
  const read = readMap();
  const seen = lsJson<Record<string, number>>('qs-seen', {});
  const last = lsJson<{ url?: string }>('qs-last', {}).url;
  // Data saved before qs-seen existed has no times; the last opened page still sorts first.
  const time = (u: string) => (u === last ? Infinity : seen[u] || 0);
  return works
    .map((work) => {
      const { chapters } = work;
      const latest = chapters.reduce((a, b) => (time(b) > time(a) ? b : a));
      const at = time(latest);
      let status = workStatus(chapters, read);
      if (status === 'new' && at) status = 'reading';
      return {
        work,
        status,
        at,
        chaptersRead: countRead(chapters, read),
        share: fraction(chapters, read),
        next: resumeUrl(chapters, read, at ? latest : undefined),
      };
    })
    .filter((w) => w.status !== 'new')
    .sort((a, b) => (b.at > a.at ? 1 : b.at < a.at ? -1 : 0));
}
