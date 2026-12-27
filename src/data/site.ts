export const site = {
  name: 'الرف الهادئ',
  tagline: 'ترجمات عربية مجانية لأعمال من الملكية العامة',
  repo: 'https://github.com/BishoyGH/Quiet-Shelf',
  aiLabel: 'ترجمة ومراجعة بالذكاء الاصطناعي',
};

// 'story' = single short story at /stories/<slug>/
// 'novel' = multi-chapter fiction, 'collection' = linked or framed story collection,
// 'book' = multi-chapter non-fiction.
//           Both live at /books/<slug>/chapter-NN/; only the label differs.
export const WORK_KINDS = ['story', 'novel', 'collection', 'book'] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

export interface Book {
  kind: WorkKind;
  slug: string;
  title: string;
  original: string;
  author: string;
  authorOriginal: string;
  authors?: string[]; // each credited author (incl. reviser) as a separate filter entry; defaults to [author]
  year: string;
  source: string; // URL of the original text
  relay?: string; // URL of the English version, for a work translated through one
  blurb: string;
  genres: string[]; // from GENRES below
  color: string; // cover colour
}

// One fixed list so spelling stays consistent. Add a genre here before using it on a work.
export const GENRES = [
  'رعب',
  'قوطي',
  'خيال علمي',
  'غموض',
  'فلسفي',
  'أساطير',
  'رومانسي',
  'حكايات شعبية',
  'خيال',
  'فكاهي',
  'مغامرات',
  'اجتماعي',
  'تاريخ',
  'سير ومذكرات',
  'رحلات',
  'علوم',
  'فلسفة وفكر',
  'علم نفس',
  'مجتمع واقتصاد',
] as const;

export const workUrl = (w: Pick<Book, 'kind' | 'slug'>) =>
  w.kind === 'story' ? `/stories/${w.slug}/` : `/books/${w.slug}/`;

export const isMultiChapter = (w: { kind: WorkKind }) => w.kind !== 'story';

export const authorsOf = (b: Book): string[] => b.authors ?? [b.author];

// ---- Shelves: curated collections of works. Membership is computed from `match`, so a new
// translation joins a shelf automatically (by author or genre). `slugs` hand-picks extra works.
// Not to be confused with kind: 'collection' (a single work that is a story collection).
export interface Shelf {
  slug: string;
  title: string;
  blurb: string;
  color: string;
  match: { authors?: string[]; genres?: string[]; slugs?: string[] };
}

export const shelves: Shelf[] = [
  {
    slug: 'lovecraft',
    title: 'عالم لافكرافت',
    blurb: 'قصص الرعب الكوني لهـ. ف. لافكرافت، وما كتبه بالتعاون مع غيره أو نقّحه لهم.',
    color: '#2f3a35',
    match: { authors: ['هـ. ف. لافكرافت'] },
  },
  {
    slug: 'russian-literature',
    title: 'الأدب الروسي',
    blurb: 'قصص وروايات قصيرة لتشيخوف وتولستوي وغوغول وتورغينيف ودوستويفسكي وبوشكين.',
    color: '#4a3a2a',
    match: {
      authors: [
        'أنطون تشيخوف',
        'ليف تولستوي',
        'نيقولاي غوغول',
        'إيفان تورغينيف',
        'فيودور دوستويفسكي',
        'ألكسندر بوشكين',
      ],
    },
  },
  {
    slug: 'gothic-horror',
    title: 'الرعب القوطي',
    blurb: 'قلاع وأشباح ومصاصو دماء وأسرار قديمة، من كلاسيكيات الأدب القوطي.',
    color: '#3a2f4a',
    match: { genres: ['قوطي'] },
  },
  {
    slug: 'alice',
    title: 'عالم أليس',
    blurb: 'رحلتا أليس لويس كارول: إلى بلاد العجائب عبر جحر أرنب، وإلى ما وراء المرآة عبر لوحة شطرنج، بريشة جون تينيل.',
    color: '#3a4a5c',
    match: { authors: ['لويس كارول'] },
  },
  {
    slug: 'poe',
    title: 'حكايات إدغار آلان بو',
    blurb: 'رواة لا يُوثق بعقولهم، وسراديب وقصور متصدّعة، من أشهر قصص بو القصيرة.',
    color: '#5a2a2a',
    match: { authors: ['إدغار آلان بو'] },
  },
  {
    slug: 'chekhov',
    title: 'قصص تشيخوف',
    blurb: 'لحظات صغيرة من حياة موظفين وفلاحين وأطباء وعشّاق، تقول أكثر مما يبدو.',
    color: '#3d4a5c',
    match: { authors: ['أنطون تشيخوف'] },
  },
  {
    slug: 'dreamlands',
    title: 'أرض الأحلام',
    blurb: 'الوجه الحالم من لافكرافت: مدن من رخام، وسفن تبحر إلى ما وراء العالم، وحالمون لا يريدون أن يستيقظوا.',
    color: '#34405e',
    match: {
      slugs: [
        'polaris',
        'the-white-ship',
        'the-doom-that-came-to-sarnath',
        'the-cats-of-ulthar',
        'celephais',
        'ex-oblivione',
        'the-quest-of-iranon',
        'azathoth',
        'the-other-gods',
        'hypnos',
        'the-dream-quest-of-unknown-kadath',
        'the-silver-key',
        'through-the-gates-of-the-silver-key',
        'the-strange-high-house-in-the-mist',
      ],
    },
  },
  {
    slug: 'early-science-fiction',
    title: 'بدايات الخيال العلمي',
    blurb: 'علماء تجاوزوا الحدود: من مختبر فرانكنشتاين إلى جزيرة الدكتور مورو.',
    color: '#2f4f4a',
    match: { slugs: ['frankenstein', 'jekyll-and-hyde', 'the-island-of-doctor-moreau', 'the-invisible-man'] },
  },
  {
    slug: 'tales-and-myths',
    title: 'حكايات وأساطير',
    blurb: 'أساطير اليونان وروما، وحكايات هندية ودنماركية، ورحلتا أليس.',
    color: '#6a4a24',
    match: { genres: ['حكايات شعبية'], slugs: ['myths-of-greece-and-rome'] },
  },
  {
    slug: 'love-stories',
    title: 'قصص الحب',
    blurb: 'حب يأتي متأخرًا، أو يمرّ خطفًا، أو يغيّر حياة كاملة.',
    color: '#6b2f45',
    match: { genres: ['رومانسي'] },
  },
  {
    slug: 'adventures',
    title: 'مغامرات',
    blurb: 'خرائط كنوز وبحار بعيدة ورحلات لا يعرف أصحابها كيف تنتهي.',
    color: '#2f5a5a',
    match: { genres: ['مغامرات', 'رحلات'] },
  },
  {
    slug: 'history-and-lives',
    title: 'تاريخ وسير',
    blurb: 'أحداث غيّرت العالم، وناس حكوا حياتهم بأنفسهم.',
    color: '#5c4630',
    match: { genres: ['تاريخ', 'سير ومذكرات'] },
  },
  {
    slug: 'science',
    title: 'علوم',
    blurb: 'علماء يشرحون ما اكتشفوه بكلامهم.',
    color: '#28506a',
    match: { genres: ['علوم'] },
  },
  {
    slug: 'ideas',
    title: 'أفكار',
    blurb: 'كتب في الفلسفة والنفس والمجتمع، عن كيف نفكر وكيف نعيش معًا.',
    color: '#4a4560',
    match: { genres: ['فلسفة وفكر', 'علم نفس', 'مجتمع واقتصاد'] },
  },
];

export const inShelf = (s: Shelf, b: Book): boolean =>
  !!s.match.slugs?.includes(b.slug) ||
  !!s.match.authors?.some((a) => authorsOf(b).includes(a)) ||
  !!s.match.genres?.some((g) => b.genres.includes(g));

export const worksOf = <T extends Book>(s: Shelf, list: T[]): T[] => list.filter((b) => inShelf(s, b));
export const shelvesOf = (b: Book): Shelf[] => shelves.filter((s) => inShelf(s, b));

/** A Russian work gets onion domes on its cover. */
export const isRussian = (b: Book) => shelvesOf(b).some((s) => s.slug === 'russian-literature');
