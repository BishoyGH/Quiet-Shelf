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
    slug: 'cool-air',
    title: 'الهواء البارد',
    original: 'Cool Air',
    author: 'هـ. ف. لافكرافت',
    authorOriginal: 'H. P. Lovecraft',
    year: '1939',
    blurb: 'حكاية من العلم المظلم عن طبيب إسباني غامض يحاول هزيمة الموت بالتبريد.',
  },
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
