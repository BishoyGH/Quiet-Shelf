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
  genres: string[];   // from GENRES below
  color: string;      // cover colour
}

// One fixed list so spelling stays consistent. Add a genre here before using it on a work.
export const GENRES = ['رعب', 'قوطي', 'خيال علمي', 'غموض', 'فلسفي'] as const;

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
    genres: ['رعب', 'خيال علمي'],
    color: '#5c4a1e',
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
    genres: ['رعب'],
    color: '#4b3b2e',
  },
  {
    kind: 'story',
    slug: 'the-festival',
    title: 'المهرجان',
    original: 'The Festival',
    author: 'هـ. ف. لافكرافت',
    authorOriginal: 'H. P. Lovecraft',
    year: '1925',
    blurb: 'غريب يعود في عيد الميلاد إلى بلدة ساحلية عتيقة كان أجداده منها، فيتبع موكبًا صامتًا من المقنّعين إلى كنيسة، ثم إلى ما تحت الأرض.',
    genres: ['رعب', 'قوطي'],
    color: '#3b4a3a',
  },
  {
    kind: 'story',
    slug: 'the-quest-of-iranon',
    title: 'سعي إيرانون',
    original: 'The Quest of Iranon',
    author: 'هـ. ف. لافكرافت',
    authorOriginal: 'H. P. Lovecraft',
    year: '1935',
    blurb: 'مغنٍّ شاب مكلّل بالكرم يجوب المدن بحثًا عن إيرا، مدينة الرخام والزبرجد التي يذكر أنه كان أميرها، وعن أناس يفهمون أغانيه.',
    genres: ['فلسفي', 'غموض'],
    color: '#4a4a6a',
  },
  {
    kind: 'story',
    slug: 'he',
    title: 'هو',
    original: 'He',
    author: 'هـ. ف. لافكرافت',
    authorOriginal: 'H. P. Lovecraft',
    year: '1926',
    blurb: 'شاعر يائس في نيويورك يلتقي ليلًا رجلًا غامضًا بثياب القرن الثامن عشر، فيقوده إلى بيت قديم ويعده برؤية أزمنة أخرى من نافذته.',
    genres: ['رعب', 'غموض'],
    color: '#2e3b4a',
  },
  {
    kind: 'story',
    slug: 'the-call-of-cthulhu',
    title: 'نداء كثولهو',
    original: 'The Call of Cthulhu',
    author: 'هـ. ف. لافكرافت',
    authorOriginal: 'H. P. Lovecraft',
    year: '1928',
    blurb: 'وريث أستاذ مات في ظروف غامضة يجمع من أوراقه حلم نحّات وتمثالًا من مستنقع وخبرًا عن سفينة مهجورة، فتتصل خيوطها بكائن نائم تحت البحر.',
    genres: ['رعب', 'خيال علمي'],
    color: '#1f4a4a',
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
    genres: ['خيال علمي', 'قوطي'],
    color: '#6b3a2e',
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
    genres: ['رعب', 'قوطي'],
    color: '#2f4a3f',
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
    genres: ['غموض', 'خيال علمي'],
    color: '#3d3d5c',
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
    genres: ['قوطي', 'فلسفي'],
    color: '#7a3b4a',
  },
  {
    kind: 'book',
    slug: 'the-king-in-yellow',
    title: 'الملك في الأصفر',
    original: 'The King in Yellow',
    author: 'روبرت و. تشامبرز',
    authorOriginal: 'Robert W. Chambers',
    year: '1895',
    blurb: 'مسرحية ملعونة تدفع كل من يقرؤها إلى الجنون، وعلامة صفراء تطارد فنانين وجنودًا وعشّاقًا في باريس ونيويورك، وعشر حكايات تتسلّل منها مدينة كاركوزا وكتلة الظلّ التي تقف خلفها.',
    genres: ['رعب', 'غموض'],
    color: '#8a6d1f',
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
    genres: ['رعب', 'قوطي'],
    color: '#5a2a30',
  },
];

export const workUrl = (w: Pick<Book, 'kind' | 'slug'>) =>
  w.kind === 'story' ? `/stories/${w.slug}/` : `/books/${w.slug}/`;
