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
    slug: 'frankenstein',
    title: 'فرانكنشتاين، أو بروميثيوس الحديث',
    original: 'Frankenstein; or, The Modern Prometheus',
    author: 'ماري شيلي',
    authorOriginal: 'Mary Wollstonecraft Shelley',
    year: '1818',
    blurb: 'عالم شاب يبعث الحياة في جسد صنعه بيديه، ثم يهرب منه، فيطارده مخلوقه وحيدًا غاضبًا من جبال الألب إلى جليد القطب.',
  },
  {
    kind: 'book',
    slug: 'carmilla',
    title: 'كارميلا',
    original: 'Carmilla',
    author: 'جوزيف شريدان لو فانو',
    authorOriginal: 'Joseph Sheridan Le Fanu',
    year: '1872',
    blurb: 'في قلعة منعزلة وسط غابات ستيريا، تنزل فتاة غامضة ضيفةً على أسرة لورا، فتنشأ بين الاثنتين صداقة غريبة، وتبدأ في الأرجاء أمراض لا يفسّرها أحد.',
  },
  {
    kind: 'book',
    slug: 'jekyll-and-hyde',
    title: 'الدكتور جيكل والسيد هايد',
    original: 'Strange Case of Dr Jekyll and Mr Hyde',
    author: 'روبرت لويس ستيفنسون',
    authorOriginal: 'Robert Louis Stevenson',
    year: '1886',
    blurb: 'محامٍ هادئ يتتبّع صلة غامضة بين صديقه الطبيب الوجيه ورجل قصير بغيض يدوس الأطفال في ليالي لندن، فينتهي إلى سرّ مروّع في مختبر خلف باب مقفل.',
  },
  {
    kind: 'book',
    slug: 'dorian-gray',
    title: 'صورة دوريان غراي',
    original: 'The Picture of Dorian Gray',
    author: 'أوسكار وايلد',
    authorOriginal: 'Oscar Wilde',
    year: '1891',
    blurb: 'شابٌّ فائق الجمال يتمنّى أن تهرم صورته بدلًا منه، فيتحقّق ما تمنّى، وفي الظلّ يبدأ وجه اللوحة يحمل كلّ ما يرتكبه صاحبها.',
  },
];

export const workUrl = (w: Pick<Book, 'kind' | 'slug'>) =>
  w.kind === 'story' ? `/stories/${w.slug}/` : `/books/${w.slug}/`;
