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
