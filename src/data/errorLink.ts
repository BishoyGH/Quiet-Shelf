import { site } from './site';
export function errorReportUrl(book: string, chapter: string, title: string) {
  const t = encodeURIComponent(`خطأ في الترجمة: ${title}`);
  const b = encodeURIComponent(`الكتاب: ${book}\nالفصل: ${chapter}\n\nالفقرة أو الجملة:\n\nالمشكلة أو الاقتراح:\n`);
  return `${site.repo}/issues/new?title=${t}&body=${b}`;
}
