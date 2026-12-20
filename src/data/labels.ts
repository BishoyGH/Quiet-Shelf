// Arabic labels shared by library and shelf pages.
export const hoursLabel = (m: number) => {
  if (m < 60) return 'أقل من ساعة';
  const h = Math.round(m / 60);
  return h === 1 ? 'نحو ساعة' : h === 2 ? 'نحو ساعتين' : h <= 10 ? `نحو ${h} ساعات` : `نحو ${h} ساعة`;
};
export const chapLabel = (n: number) =>
  n === 1 ? 'فصل واحد' : n === 2 ? 'فصلان' : n <= 10 ? `${n} فصول` : `${n} فصلًا`;
export const formLabel: Record<string, string> = { novel: 'رواية', collection: 'مجموعة', book: 'كتاب' };
// 0, 1, 2, then 3-10 / 11-99 / round hundreds, judged by the last two digits from 100 up.
export const countLabel = (n: number) => {
  if (n <= 2) return ['لا أعمال', 'عمل واحد', 'عملان'][n];
  const r = n % 100;
  return `${n} ${r >= 3 && r <= 10 ? 'أعمال' : r >= 11 ? 'عملًا' : 'عمل'}`;
};
