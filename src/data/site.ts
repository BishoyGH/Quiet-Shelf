export const site = {
  name: 'الرف الهادئ',
  tagline: 'ترجمات عربية مجانية لأعمال من الملكية العامة',
  repo: 'https://github.com/BishoyGH/Quiet-Shelf',
  aiLabel: 'ترجمة ومراجعة بالذكاء الاصطناعي',
};

// 'story' = single short story at /stories/<slug>/ (src/content/stories/<slug>.md)
// 'book'  = multi-chapter work at /books/<slug>/chapter-NN/ (src/content/chapters/<slug>/)
export type WorkKind = 'story' | 'book';

export interface Book {
  kind: WorkKind;
  slug: string;
  title: string;
  original: string;
  author: string;
  authorOriginal: string;
  year: string;
  blurb: string;
}

// Add new works here (stories and books alike).
export const books: Book[] = [
  {
    kind: 'story',
    slug: 'cool-air',
    title: 'الهواء البارد',
    original: 'Cool Air',
    author: 'هـ. ف. لافكرافت',
    authorOriginal: 'H. P. Lovecraft',
    year: '1939',
    blurb: 'حكاية من العلم المظلم عن طبيب إسباني غامض يحاول هزيمة الموت بالتبريد.',
  },
  {
    kind: 'story',
    slug: 'the-picture-in-the-house',
    title: 'الصورة في البيت',
    original: 'The Picture in the House',
    author: 'هـ. ف. لافكرافت',
    authorOriginal: 'H. P. Lovecraft',
    year: '1921',
    blurb: 'مطر غزير يدفع مسافرًا إلى بيت ريفي معزول، وكتاب قديم يفتح على صورة لا يحب أحد النظر إليها.',
  },
  {
    kind: 'book',
    slug: 'dracula',
    title: 'دراكولا',
    original: 'Dracula',
    author: 'برام ستوكر',
    authorOriginal: 'Bram Stoker',
    year: '1897',
    blurb: 'محامٍ إنجليزي شاب يسافر إلى قلعة في جبال الكاربات ليتم صفقة عقارية، فيجد نفسه في قبضة كونت غامض. رواية رسائل ويوميات من أشهر روايات الرعب.',
  },
];

export const workUrl = (w: Pick<Book, 'kind' | 'slug'>) =>
  w.kind === 'story' ? `/stories/${w.slug}/` : `/books/${w.slug}/`;
