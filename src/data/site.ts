export const site = {
  name: 'الرف الهادئ',
  tagline: 'ترجمات عربية مجانية لأعمال من الملكية العامة',
  repo: 'https://github.com/BishoyGH/Quiet-Shelf',
  aiLabel: 'ترجمة ومراجعة بالذكاء الاصطناعي',
};

export interface Book {
  slug: string;
  title: string;
  original: string;
  author: string;
  authorOriginal: string;
  year: string;
  blurb: string;
}

// Add new books here; chapters live in src/content/chapters/<slug>/.
export const books: Book[] = [
  {
    slug: 'sample',
    title: 'نموذج تجريبي',
    original: 'Sample',
    author: 'الرف الهادئ',
    authorOriginal: 'Quiet Shelf',
    year: '—',
    blurb: 'عمل تجريبي لاختبار تصميم الموقع. ليس ترجمة لعمل حقيقي.',
  },
];
